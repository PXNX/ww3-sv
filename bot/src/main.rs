use std::collections::HashMap;
use std::net::SocketAddr;
use std::time::{SystemTime, UNIX_EPOCH};

use anyhow::{Context, Result, anyhow};
use axum::extract::ws::{CloseFrame, Message as WsMessage, WebSocket, WebSocketUpgrade};
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, options};
use axum::{Json, Router};
use hmac::{Hmac, Mac};
use rand::RngCore;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use sqlx::postgres::PgPoolOptions;
use sqlx::{PgPool, Row};
use tokio::net::TcpListener;

mod progress;
mod rivals;

type HmacSha256 = Hmac<Sha256>;

const MAX_AGE: i64 = 24 * 3600;
/// Clock skew allowance for an init data timestamp slightly ahead of the server
const MAX_FUTURE_SKEW: i64 = 300;
/// Invoices one player may open per minute
const INVOICES_PER_MINUTE: i64 = 5;
/// The largest request body the Mini App API reads
const MAX_BODY_BYTES: usize = progress::MAX_SNAPSHOT_BYTES + 16 * 1024;

fn now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

fn env(name: &str) -> Option<String> {
    std::env::var(name).ok().filter(|v| !v.is_empty())
}
fn env_or(name: &str, default: &str) -> String {
    env(name).unwrap_or_else(|| default.to_string())
}

#[derive(Clone)]
struct Config {
    token: String,
    database_url: String,
    api_port: u16,
    api_origins: Vec<String>,
    app_url: String,
    admin_ids: Vec<i64>,
    litfass_feed_url: String,
    litfass_stats_token: String,
    bot_username: String,
}

impl Config {
    fn load() -> Result<Self> {
        // load .env from cwd and bot dir style
        let _ = dotenvy::dotenv();
        let token = env("TELEGRAM").ok_or_else(|| anyhow!("TELEGRAM is required"))?;
        let database_url =
            env("DATABASE_URL").ok_or_else(|| anyhow!("DATABASE_URL is required"))?;
        let api_port: u16 = env_or("API_PORT", "3790").parse().context("API_PORT")?;
        let api_origins = env_or("API_ORIGINS", "https://ww3-sv.vercel.app")
            .split(',')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();
        let (app_url, admin_ids, bot_username) = load_local_config();
        Ok(Self {
            token,
            database_url,
            api_port,
            api_origins,
            app_url,
            admin_ids,
            litfass_feed_url: env("LITFASS_FEED_URL").unwrap_or_default(),
            litfass_stats_token: env("LITFASS_STATS_TOKEN").unwrap_or_default(),
            bot_username,
        })
    }
}

fn load_local_config() -> (String, Vec<i64>, String) {
    let path = env("CONFIG_PATH").unwrap_or_else(|| "config.local.json".to_string());
    let raw = std::fs::read_to_string(&path)
        .or_else(|_| std::fs::read_to_string("config.example.json"))
        .unwrap_or_else(|_| "{}".to_string());
    parse_local_config(&raw)
}

fn parse_local_config(raw: &str) -> (String, Vec<i64>, String) {
    let v: Value = serde_json::from_str(raw).unwrap_or(json!({}));
    let app_url = v
        .get("appUrl")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim_end_matches('/')
        .to_string();
    let admin_ids = v
        .get("adminIds")
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|x| {
                    x.as_i64()
                        .or_else(|| x.as_str().and_then(|s| s.parse().ok()))
                })
                .collect()
        })
        .unwrap_or_default();
    let bot_username = v
        .get("botUsername")
        .and_then(Value::as_str)
        .unwrap_or("game_ww3_bot")
        .to_string();
    (app_url, admin_ids, bot_username)
}

/// The advert feed as last fetched, and when
type FeedCache = std::sync::Arc<tokio::sync::Mutex<Option<(std::time::Instant, Value)>>>;

/// Who had the Mini App open lately: user id → (last heartbeat in seconds, in a raid). Kept only in
/// memory, as the squad contract asks
type Presence = std::sync::Arc<std::sync::Mutex<HashMap<i64, (i64, bool)>>>;

/// A player is online for this long after their last heartbeat
const ONLINE_WINDOW: i64 = 60;
/// Stale heartbeats are dropped once this many players have reported one
const PRESENCE_PRUNE_AT: usize = 1000;
/// How long a device stays signed in after a Telegram login, renewed on every call
const SESSION_TTL: i64 = 180 * 86_400;

/// Members per squad, the leader included (the client's SQUAD_SIZE)
const SQUAD_SIZE: i64 = 3;
/// How long an invite can be answered
const INVITE_TTL_MS: i64 = 60_000;
/// How long a shared squad link can be used to join
const SQUAD_LINK_TTL_MS: i64 = 60 * 60_000;
/// The largest relay frame a squad mate may send, matching the contract
const RELAY_MAX_BYTES: usize = 16 * 1024;
/// Relay frames per sender per second; excess frames are dropped, not the line
const RELAY_PER_SECOND: u32 = 40;

/// The open squad sockets of every player: user id → one sender per tab. The
/// endpoints push events here, the socket loop takes them out.
#[derive(Clone, Default)]
struct SquadHub {
    sockets: std::sync::Arc<
        std::sync::Mutex<HashMap<i64, Vec<tokio::sync::mpsc::UnboundedSender<Value>>>>,
    >,
}

impl SquadHub {
    fn connect(&self, user_id: i64, tx: tokio::sync::mpsc::UnboundedSender<Value>) {
        let mut map = self.sockets.lock().unwrap_or_else(|e| e.into_inner());
        map.entry(user_id).or_default().push(tx);
    }

    fn disconnect(&self, user_id: i64, tx: &tokio::sync::mpsc::UnboundedSender<Value>) {
        let mut map = self.sockets.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(list) = map.get_mut(&user_id) {
            list.retain(|entry| !entry.same_channel(tx));
            if list.is_empty() {
                map.remove(&user_id);
            }
        }
    }

    /// Delivers to every tab of a player; a closed tab is skipped
    fn send(&self, user_id: i64, message: &Value) {
        let map = self.sockets.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(list) = map.get(&user_id) {
            for tx in list {
                let _ = tx.send(message.clone());
            }
        }
    }
}

#[derive(Clone)]
struct AppState {
    cfg: Config,
    db: PgPool,
    http: reqwest::Client,
    ads_feed: FeedCache,
    presence: Presence,
    squad_hub: SquadHub,
}

/// How long a fetched advert feed is served before it is fetched again
const ADS_FEED_TTL: std::time::Duration = std::time::Duration::from_secs(60);
/// Calls to the advert server must not hold an open endpoint for long
const ADS_TIMEOUT: std::time::Duration = std::time::Duration::from_secs(5);

impl AppState {
    fn new(cfg: Config, db: PgPool, http: reqwest::Client) -> Self {
        Self {
            cfg,
            db,
            http,
            ads_feed: FeedCache::default(),
            presence: Presence::default(),
            squad_hub: SquadHub::default(),
        }
    }

    /// Records a heartbeat of a player
    fn report_presence(&self, user_id: i64, in_raid: bool, at: i64) {
        let mut map = self.presence.lock().unwrap_or_else(|e| e.into_inner());
        map.insert(user_id, (at, in_raid));
        if map.len() > PRESENCE_PRUNE_AT {
            map.retain(|_, (seen, _)| at - *seen <= ONLINE_WINDOW);
        }
    }

    /// (online, in a raid) of a player; in a raid only counts while online
    fn presence_of(&self, user_id: i64, at: i64) -> (bool, bool) {
        let map = self.presence.lock().unwrap_or_else(|e| e.into_inner());
        match map.get(&user_id) {
            Some((seen, in_raid)) if at - seen <= ONLINE_WINDOW => (true, *in_raid),
            _ => (false, false),
        }
    }

    fn api(&self, method: &str) -> String {
        format!("https://api.telegram.org/bot{}/{}", self.cfg.token, method)
    }
}

/// Reqwest puts the request URL into its errors, and Telegram's URL carries the bot token: strip it
/// before an error can reach a log line or a caller
fn redact(error: reqwest::Error) -> reqwest::Error {
    error.without_url()
}

async fn tg_call(state: &AppState, method: &str, body: &Value) -> Result<Value> {
    let resp = state
        .http
        .post(state.api(method))
        .json(body)
        .send()
        .await
        .map_err(redact)?
        .error_for_status()
        .map_err(redact)?;
    let v: Value = resp.json().await.map_err(redact)?;
    if !v.get("ok").and_then(Value::as_bool).unwrap_or(false) {
        tracing::warn!(method, response=%v, "telegram call failed");
    }
    Ok(v)
}

async fn tg_send_message(
    state: &AppState,
    chat_id: i64,
    text: &str,
    markup: Option<Value>,
) -> Result<()> {
    let mut body = json!({"chat_id": chat_id, "text": text});
    if let Some(m) = markup {
        body["reply_markup"] = m;
    }
    tg_call(state, "sendMessage", &body).await?;
    Ok(())
}

fn webapp_button(text: &str, url: &str) -> Value {
    json!({"inline_keyboard": [[{"text": text, "web_app": {"url": url}}]]})
}

fn verify_init_data(raw: Option<&str>, token: &str) -> Option<Value> {
    let raw = raw?;
    let mut fields: HashMap<String, String> = HashMap::new();
    for (k, v) in urlencoded_pairs(raw) {
        fields.insert(k, v);
    }
    let received = fields.remove("hash")?;
    if received.len() != 64 || !received.chars().all(|c| c.is_ascii_hexdigit()) {
        return None;
    }
    let mut keys: Vec<_> = fields.keys().cloned().collect();
    keys.sort();
    let check = keys
        .iter()
        .map(|k| format!("{}={}", k, fields.get(k).unwrap()))
        .collect::<Vec<_>>()
        .join("\n");
    let mut secret_mac = HmacSha256::new_from_slice(b"WebAppData").ok()?;
    secret_mac.update(token.as_bytes());
    let secret = secret_mac.finalize().into_bytes();
    let mut mac = HmacSha256::new_from_slice(&secret).ok()?;
    mac.update(check.as_bytes());
    let expected = hex::encode(mac.finalize().into_bytes());
    if !constant_time_eq(expected.as_bytes(), received.to_lowercase().as_bytes()) {
        return None;
    }
    let auth_date: i64 = fields.get("auth_date")?.parse().ok()?;
    let current = now();
    if auth_date > current + MAX_FUTURE_SKEW || current.saturating_sub(auth_date) > MAX_AGE {
        return None;
    }
    let user: Value =
        serde_json::from_str(fields.get("user").map(|s| s.as_str()).unwrap_or("null")).ok()?;
    let id = user.get("id")?.as_i64()?;
    if id <= 0 {
        return None;
    }
    let mut out = serde_json::Map::new();
    for (k, v) in fields {
        out.insert(k, Value::String(v));
    }
    out.insert("user".to_string(), user);
    Some(Value::Object(out))
}

fn urlencoded_pairs(s: &str) -> Vec<(String, String)> {
    // parse_qsl keep_blank_values
    fn decode(x: &str) -> String {
        let bytes = x.as_bytes();
        let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
        let mut i = 0;
        while i < bytes.len() {
            match bytes[i] {
                b'+' => {
                    out.push(b' ');
                    i += 1;
                }
                b'%' if i + 2 < bytes.len() => {
                    if let (Ok(h), Ok(l)) = (
                        u8::from_str_radix(
                            std::str::from_utf8(&bytes[i + 1..i + 2]).unwrap_or(""),
                            16,
                        ),
                        u8::from_str_radix(
                            std::str::from_utf8(&bytes[i + 2..i + 3]).unwrap_or(""),
                            16,
                        ),
                    ) {
                        out.push((h << 4) | l);
                        i += 3;
                        continue;
                    }
                    out.push(bytes[i]);
                    i += 1;
                }
                b => {
                    out.push(b);
                    i += 1;
                }
            }
        }
        String::from_utf8_lossy(&out).into_owned()
    }
    s.split('&')
        .filter(|p| !p.is_empty())
        .map(|p| {
            let mut it = p.splitn(2, '=');
            let k = decode(it.next().unwrap_or(""));
            let v = decode(it.next().unwrap_or(""));
            (k, v)
        })
        .collect()
}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for i in 0..a.len() {
        diff |= a[i] ^ b[i];
    }
    diff == 0
}

mod hex {
    pub fn encode(bytes: impl AsRef<[u8]>) -> String {
        const LUT: &[u8; 16] = b"0123456789abcdef";
        let bytes = bytes.as_ref();
        let mut out = String::with_capacity(bytes.len() * 2);
        for &b in bytes {
            out.push(LUT[(b >> 4) as usize] as char);
            out.push(LUT[(b & 0x0f) as usize] as char);
        }
        out
    }
}

const SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS accounts (
    user_id bigint PRIMARY KEY,
    username text,
    first_name text,
    language text,
    first_seen bigint DEFAULT extract(epoch FROM now())::bigint,
    pro_until bigint
);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS avatar jsonb;
CREATE TABLE IF NOT EXISTS consents (
    id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    user_id bigint NOT NULL,
    version text NOT NULL,
    source text NOT NULL,
    created_at bigint DEFAULT extract(epoch FROM now())::bigint,
    UNIQUE (user_id, version)
);
CREATE TABLE IF NOT EXISTS invoices (
    id text PRIMARY KEY,
    user_id bigint NOT NULL,
    sku text NOT NULL,
    stars integer NOT NULL,
    created_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_invoices_user_created ON invoices (user_id, created_at);
CREATE TABLE IF NOT EXISTS purchases (
    charge_id text PRIMARY KEY,
    provider_charge_id text,
    user_id bigint NOT NULL,
    sku text NOT NULL,
    stars integer NOT NULL,
    invoice_id text NOT NULL,
    revives integer NOT NULL DEFAULT 0,
    recurring boolean NOT NULL DEFAULT false,
    created_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_purchases_user ON purchases (user_id);
CREATE TABLE IF NOT EXISTS spends (
    id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    user_id bigint NOT NULL,
    revives integer NOT NULL,
    reason text NOT NULL,
    created_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_spends_user ON spends (user_id);
CREATE TABLE IF NOT EXISTS streaks (
    user_id bigint PRIMARY KEY,
    streak integer NOT NULL,
    expires_at bigint,
    reminded_for bigint NOT NULL DEFAULT 0,
    language text NOT NULL DEFAULT 'en',
    muted boolean NOT NULL DEFAULT false,
    blocked boolean NOT NULL DEFAULT false,
    updated_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_streaks_expires ON streaks (expires_at);
CREATE TABLE IF NOT EXISTS pro_gifts (
    code text PRIMARY KEY,
    from_user bigint NOT NULL,
    days integer NOT NULL,
    created_at bigint NOT NULL,
    claimed_at bigint,
    claimed_by bigint
);
CREATE TABLE IF NOT EXISTS look_gifts (
    code text PRIMARY KEY,
    from_user bigint NOT NULL,
    to_user bigint,
    part text NOT NULL,
    value text NOT NULL,
    created_at bigint NOT NULL,
    claimed_at bigint,
    claimed_by bigint
);
CREATE TABLE IF NOT EXISTS gifts (
    user_id bigint NOT NULL,
    code text NOT NULL,
    revives integer NOT NULL,
    created_at bigint NOT NULL,
    PRIMARY KEY (user_id, code)
);
CREATE TABLE IF NOT EXISTS referrals (
    invitee_id bigint PRIMARY KEY,
    referrer_id bigint NOT NULL,
    revives integer NOT NULL,
    created_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON referrals (referrer_id);
CREATE TABLE IF NOT EXISTS friendships (
    user_id bigint NOT NULL,
    friend_id bigint NOT NULL,
    created_at bigint NOT NULL,
    PRIMARY KEY (user_id, friend_id)
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id bigint NOT NULL,
    created_at bigint NOT NULL,
    last_seen bigint NOT NULL,
    expires_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions (expires_at);
CREATE TABLE IF NOT EXISTS login_requests (
    code text PRIMARY KEY,
    secret_hash text NOT NULL,
    address_key text NOT NULL,
    user_id bigint,
    created_at bigint NOT NULL,
    expires_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_requests_expires ON login_requests (expires_at);
CREATE TABLE IF NOT EXISTS game_sessions (
    id text PRIMARY KEY,
    user_id bigint NOT NULL,
    first_name text,
    language text,
    game text NOT NULL,
    chat_id bigint NOT NULL,
    message_id bigint NOT NULL,
    created_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_game_sessions_created ON game_sessions (created_at);
CREATE TABLE IF NOT EXISTS group_scores (
    id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    chat_id bigint NOT NULL,
    game text NOT NULL,
    user_id bigint NOT NULL,
    first_name text NOT NULL,
    score bigint NOT NULL,
    updated_at bigint NOT NULL,
    UNIQUE (chat_id, game, user_id)
);
CREATE INDEX IF NOT EXISTS idx_group_scores_chat_game_score ON group_scores (chat_id, game, score);
CREATE TABLE IF NOT EXISTS contest_scores (
    day text NOT NULL,
    game text NOT NULL,
    user_id bigint NOT NULL,
    first_name text NOT NULL,
    score bigint NOT NULL,
    updated_at bigint NOT NULL,
    PRIMARY KEY (day, game, user_id)
);
CREATE INDEX IF NOT EXISTS idx_contest_scores_day_game_score ON contest_scores (day, game, score);
CREATE TABLE IF NOT EXISTS beachhead_bases (
    user_id bigint PRIMARY KEY,
    base jsonb NOT NULL,
    level integer NOT NULL DEFAULT 1,
    wood bigint NOT NULL DEFAULT 0,
    stone bigint NOT NULL DEFAULT 0,
    iron bigint NOT NULL DEFAULT 0,
    gold bigint NOT NULL DEFAULT 0,
    shielded_until bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS beachhead_attacks (
    id text PRIMARY KEY,
    attacker_id bigint NOT NULL,
    target_id bigint NOT NULL,
    base jsonb NOT NULL,
    loot jsonb NOT NULL,
    revenge boolean NOT NULL DEFAULT false,
    outcome text,
    created_at bigint NOT NULL,
    settled_at bigint
);
CREATE TABLE IF NOT EXISTS grove_presence (
    room text NOT NULL,
    user_id bigint NOT NULL,
    x double precision NOT NULL DEFAULT 0,
    y double precision NOT NULL DEFAULT 0,
    look jsonb,
    updated_at bigint NOT NULL,
    PRIMARY KEY (room, user_id)
);
CREATE INDEX IF NOT EXISTS idx_grove_presence_room_time ON grove_presence (room, updated_at);
CREATE INDEX IF NOT EXISTS idx_grove_presence_updated ON grove_presence (updated_at);
CREATE TABLE IF NOT EXISTS squads (
    id text PRIMARY KEY,
    leader_id bigint NOT NULL,
    created_at bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS squad_members (
    squad_id text NOT NULL REFERENCES squads(id) ON DELETE CASCADE,
    user_id bigint PRIMARY KEY,
    joined_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_squad_members_squad ON squad_members (squad_id);
CREATE TABLE IF NOT EXISTS squad_invites (
    id text PRIMARY KEY,
    from_id bigint NOT NULL,
    to_id bigint NOT NULL,
    expires_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_squad_invites_to ON squad_invites (to_id, expires_at);
CREATE INDEX IF NOT EXISTS idx_squad_invites_from ON squad_invites (from_id, expires_at);
CREATE TABLE IF NOT EXISTS squad_links (
    user_id bigint PRIMARY KEY,
    code text NOT NULL UNIQUE,
    expires_at bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS hacker_rigs (
    user_id bigint PRIMARY KEY,
    ip text NOT NULL UNIQUE,
    bank bigint NOT NULL DEFAULT 0,
    firewall integer NOT NULL DEFAULT 1,
    hacks integer NOT NULL DEFAULT 0,
    look jsonb,
    shielded_until bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS hacker_hacks (
    id text PRIMARY KEY,
    attacker_id bigint NOT NULL,
    target_id bigint NOT NULL,
    attacker_ip text NOT NULL,
    revenge boolean NOT NULL DEFAULT false,
    stolen bigint NOT NULL DEFAULT 0,
    outcome text,
    created_at bigint NOT NULL,
    settled_at bigint
);
CREATE TABLE IF NOT EXISTS progress_saves (
    user_id bigint PRIMARY KEY,
    data text NOT NULL,
    updated_at bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS progress_transfers (
    code text PRIMARY KEY,
    data text,
    address_key text NOT NULL,
    created_at bigint NOT NULL,
    claimed_at bigint,
    claimed_by bigint
);
CREATE INDEX IF NOT EXISTS idx_progress_transfers_created ON progress_transfers (created_at);
CREATE TABLE IF NOT EXISTS mode_telemetry (
    user_id bigint NOT NULL,
    mode text NOT NULL,
    sessions bigint NOT NULL DEFAULT 0,
    total_ms bigint NOT NULL DEFAULT 0,
    last_at bigint NOT NULL DEFAULT 0,
    updated_at bigint NOT NULL,
    PRIMARY KEY (user_id, mode)
);
CREATE TABLE IF NOT EXISTS mode_telemetry_daily (
    day date NOT NULL,
    mode text NOT NULL,
    sessions bigint NOT NULL DEFAULT 0,
    total_ms bigint NOT NULL DEFAULT 0,
    users bigint NOT NULL DEFAULT 0,
    PRIMARY KEY (day, mode)
);
"#;

async fn init_db(pool: &PgPool) -> Result<()> {
    // execute statements one by one
    for stmt in SCHEMA.split(';') {
        let s = stmt.trim();
        if s.is_empty() {
            continue;
        }
        sqlx::query(s)
            .execute(pool)
            .await
            .with_context(|| format!("schema: {}", &s[..s.len().min(60)]))?;
    }
    Ok(())
}

fn iso_week() -> (i64, i64) {
    iso_week_at(now())
}

fn iso_week_at(ts: i64) -> (i64, i64) {
    use chrono::Datelike;
    match chrono::DateTime::from_timestamp(ts, 0) {
        Some(dt) => {
            let week = dt.iso_week();
            (week.year() as i64, week.week() as i64)
        }
        None => (1970, 1),
    }
}

const LOOK_SKUS: [&str; 7] = [
    "look_tinfoil",
    "look_laser",
    "look_gold",
    "look_neon",
    "look_cowboy",
    "look_beard",
    "look_clown",
];
fn weekly_sku() -> &'static str {
    let (year, week) = iso_week();
    weekly_sku_for(year, week)
}
fn weekly_sku_for(year: i64, week: i64) -> &'static str {
    let len = LOOK_SKUS.len() as i64;
    LOOK_SKUS[(((year * 53 + week) % len) + len) as usize % LOOK_SKUS.len()]
}

#[derive(Clone)]
struct Product {
    sku: &'static str,
    title: &'static str,
    description: &'static str,
    de_title: &'static str,
    de_description: &'static str,
    stars: i64,
    revives: i64,
    subscription: bool,
    pro_days: i64,
    one_time: bool,
    gift: bool,
    look: Option<(&'static str, &'static str)>,
}

fn products() -> Vec<Product> {
    vec![
        Product {
            sku: "revive_1",
            title: "Revival token",
            description: "Continue one crashed run in World War 3.",
            de_title: "Revival-Token",
            de_description: "Setze einen gescheiterten Lauf in World War 3 fort.",
            stars: 25,
            revives: 1,
            subscription: false,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: None,
        },
        Product {
            sku: "revive_5",
            title: "Revival token pack",
            description: "Five revival tokens for World War 3 at a bundle price.",
            de_title: "Revival-Token-Paket",
            de_description: "Fünf Revival-Token für World War 3 zum Paketpreis.",
            stars: 100,
            revives: 5,
            subscription: false,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: None,
        },
        Product {
            sku: "pro_30d",
            title: "World War 3 Pro",
            description: "10 revival tokens every 30 days, and no adverts once the game shows them. Renews monthly until cancelled in Telegram.",
            de_title: "World War 3 Pro",
            de_description: "10 Revival-Token alle 30 Tage und keine Werbung, sobald das Spiel welche zeigt. Verlängert sich monatlich, bis du es in Telegram kündigst.",
            stars: 250,
            revives: 10,
            subscription: true,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: None,
        },
        Product {
            sku: "look_tinfoil",
            title: "Tinfoil hat",
            description: "A hat for your agent that keeps the mind-control rays out. Yours for good.",
            de_title: "Aluhut",
            de_description: "Ein Hut für deinen Agenten, der die Gedankenkontroll-Strahlen abhält. Gehört dir dauerhaft.",
            stars: 50,
            revives: 0,
            subscription: false,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: Some(("hat", "tinfoil")),
        },
        Product {
            sku: "look_laser",
            title: "Laser eyes",
            description: "Glowing red laser eyes for your agent. Yours for good.",
            de_title: "Laseraugen",
            de_description: "Rot glühende Laseraugen für deinen Agenten. Gehören dir dauerhaft.",
            stars: 50,
            revives: 0,
            subscription: false,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: Some(("eyes", "laser")),
        },
        Product {
            sku: "look_gold",
            title: "Gold shirt",
            description: "A solid gold colour for your agent's shirt. Yours for good.",
            de_title: "Goldenes Shirt",
            de_description: "Pures Gold als Farbe für das Shirt deines Agenten. Gehört dir dauerhaft.",
            stars: 30,
            revives: 0,
            subscription: false,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: Some(("shirtColor", "#d4a017")),
        },
        Product {
            sku: "look_neon",
            title: "Neon pink hair",
            description: "Neon pink hair colour for your agent. Yours for good.",
            de_title: "Neonpinke Haare",
            de_description: "Neonpinke Haarfarbe für deinen Agenten. Gehört dir dauerhaft.",
            stars: 30,
            revives: 0,
            subscription: false,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: Some(("hairColor", "#ff4fa3")),
        },
        Product {
            sku: "look_cowboy",
            title: "Cowboy hat",
            description: "A wide-brimmed cowboy hat for your agent. Yours for good.",
            de_title: "Cowboyhut",
            de_description: "Ein Cowboyhut mit breiter Krempe für deinen Agenten. Gehört dir dauerhaft.",
            stars: 60,
            revives: 0,
            subscription: false,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: Some(("hat", "cowboy")),
        },
        Product {
            sku: "look_beard",
            title: "Full beard",
            description: "A magnificent full beard for your agent. Yours for good.",
            de_title: "Vollbart",
            de_description: "Ein prächtiger Vollbart für deinen Agenten. Gehört dir dauerhaft.",
            stars: 40,
            revives: 0,
            subscription: false,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: Some(("facial", "beard")),
        },
        Product {
            sku: "look_clown",
            title: "Clown nose",
            description: "A bright red clown nose for your agent. Yours for good.",
            de_title: "Clown-Nase",
            de_description: "Eine knallrote Clown-Nase für deinen Agenten. Gehört dir dauerhaft.",
            stars: 30,
            revives: 0,
            subscription: false,
            pro_days: 0,
            one_time: false,
            gift: false,
            look: Some(("nose", "clown")),
        },
        Product {
            sku: "starter_pack",
            title: "Starter Pack",
            description: "Five revival tokens, seven days of Pro and no ads for a week. One time only.",
            de_title: "Starter-Paket",
            de_description: "Fünf Revival-Token, sieben Tage Pro und eine Woche ohne Werbung. Nur einmalig.",
            stars: 60,
            revives: 5,
            subscription: false,
            pro_days: 7,
            one_time: true,
            gift: false,
            look: None,
        },
        Product {
            sku: "pro_gift",
            title: "Gift a month of Pro",
            description: "Send 30 days of Pro to a friend. You get a gift link to share after paying.",
            de_title: "Ein Monat Pro verschenken",
            de_description: "Schicke einem Freund 30 Tage Pro. Nach der Zahlung erhältst du einen Geschenklink.",
            stars: 250,
            revives: 0,
            subscription: false,
            pro_days: 30,
            one_time: false,
            gift: true,
            look: None,
        },
    ]
}

fn effective_price(sku: &str, stars: i64) -> i64 {
    if sku == weekly_sku() {
        ((stars as f64) * 0.7).round().max(1.0) as i64
    } else {
        stars
    }
}
fn product(sku: &str) -> Option<Product> {
    products().into_iter().find(|p| p.sku == sku)
}
fn is_cosmetic(p: &Product) -> bool {
    p.look.is_some()
}

fn lang_of(user: &Value) -> String {
    let code = user
        .get("language_code")
        .and_then(Value::as_str)
        .unwrap_or("");
    if code.to_lowercase().starts_with("de") {
        "de".into()
    } else {
        "en".into()
    }
}

async fn upsert_account(db: &PgPool, user: &Value) -> Result<()> {
    let id = user.get("id").and_then(Value::as_i64).unwrap_or(0);
    let username = user.get("username").and_then(Value::as_str);
    let first = user.get("first_name").and_then(Value::as_str).unwrap_or("");
    let lang = lang_of(user);
    sqlx::query("INSERT INTO accounts (user_id, username, first_name, language, first_seen) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (user_id) DO UPDATE SET username=EXCLUDED.username, first_name=EXCLUDED.first_name, language=EXCLUDED.language")
        .bind(id).bind(username).bind(first).bind(lang).bind(now()).execute(db).await?;
    Ok(())
}

async fn has_consent(db: &PgPool, user_id: i64) -> Result<bool> {
    let row = sqlx::query("SELECT 1 FROM consents WHERE user_id=$1 AND version=$2 LIMIT 1")
        .bind(user_id)
        .bind("v1")
        .fetch_optional(db)
        .await?;
    Ok(row.is_some())
}
async fn record_consent(db: &PgPool, user_id: i64, source: &str) -> Result<()> {
    sqlx::query("INSERT INTO consents (user_id, version, source, created_at) VALUES ($1,'v1',$2,$3) ON CONFLICT DO NOTHING")
        .bind(user_id).bind(source).bind(now()).execute(db).await?;
    Ok(())
}

async fn wallet(db: &PgPool, user_id: i64) -> Result<(i64, bool, Option<i64>)> {
    let mut conn = db.acquire().await?;
    wallet_on(&mut conn, user_id).await
}

async fn wallet_on(db: &mut sqlx::PgConnection, user_id: i64) -> Result<(i64, bool, Option<i64>)> {
    let bought: i64 =
        sqlx::query("SELECT COALESCE(SUM(revives),0) AS s FROM purchases WHERE user_id=$1")
            .bind(user_id)
            .fetch_one(&mut *db)
            .await?
            .try_get("s")?;
    let referred: i64 =
        sqlx::query("SELECT COALESCE(SUM(revives),0) AS s FROM referrals WHERE referrer_id=$1")
            .bind(user_id)
            .fetch_one(&mut *db)
            .await?
            .try_get("s")?;
    let gifted: i64 =
        sqlx::query("SELECT COALESCE(SUM(revives),0) AS s FROM gifts WHERE user_id=$1")
            .bind(user_id)
            .fetch_one(&mut *db)
            .await?
            .try_get("s")?;
    let spent: i64 =
        sqlx::query("SELECT COALESCE(SUM(revives),0) AS s FROM spends WHERE user_id=$1")
            .bind(user_id)
            .fetch_one(&mut *db)
            .await?
            .try_get("s")?;
    let pro_until: Option<i64> = sqlx::query("SELECT pro_until FROM accounts WHERE user_id=$1")
        .bind(user_id)
        .fetch_optional(&mut *db)
        .await?
        .and_then(|r| r.try_get("pro_until").ok());
    let pro = pro_until.map(|t| t > now()).unwrap_or(false);
    let revives = (bought + referred + gifted - spent).max(0);
    Ok((revives, pro, pro_until))
}

async fn owned_looks(db: &PgPool, user_id: i64) -> Result<Vec<String>> {
    let rows = sqlx::query("SELECT DISTINCT sku FROM purchases WHERE user_id=$1")
        .bind(user_id)
        .fetch_all(db)
        .await?;
    let mut bought = std::collections::HashSet::new();
    for row in rows {
        bought.insert(row.try_get::<String, _>("sku")?);
    }
    Ok(products()
        .into_iter()
        .filter(|p| p.look.is_some() && bought.contains(p.sku))
        .map(|p| p.sku.to_string())
        .collect())
}

async fn claimed_gift_codes(db: &PgPool, user_id: i64) -> Result<Vec<String>> {
    let rows = sqlx::query(
        "SELECT DISTINCT part, value FROM look_gifts \
         WHERE claimed_by=$1 AND claimed_at IS NOT NULL",
    )
    .bind(user_id)
    .fetch_all(db)
    .await?;
    let mut codes = Vec::new();
    for row in rows {
        let part: String = row.try_get("part")?;
        let value: String = row.try_get("value")?;
        let Some(code) = gift_code_for_look(&part, &value) else {
            continue;
        };
        if !codes.iter().any(|entry: &String| entry == code) {
            codes.push(code.to_string());
        }
    }
    codes.sort();
    Ok(codes)
}

async fn spend_revive(db: &PgPool, user_id: i64, reason: &str) -> Result<Option<(i64, bool)>> {
    // The balance is read and the spend written under a per-player lock, so parallel requests
    // cannot all pass the check and spend the same token twice
    let mut tx = db.begin().await?;
    sqlx::query("SELECT pg_advisory_xact_lock($1)")
        .bind(user_id)
        .execute(&mut *tx)
        .await?;
    let (revives, pro, _) = wallet_on(&mut tx, user_id).await?;
    if revives <= 0 {
        return Ok(None);
    }
    sqlx::query("INSERT INTO spends (user_id, revives, reason, created_at) VALUES ($1,1,$2,$3)")
        .bind(user_id)
        .bind(reason)
        .bind(now())
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(Some((revives - 1, pro)))
}

async fn invite_stats(db: &PgPool, user_id: i64, bot_username: &str) -> Result<Value> {
    let friends: i64 =
        sqlx::query("SELECT COUNT(*)::bigint AS c FROM referrals WHERE referrer_id=$1")
            .bind(user_id)
            .fetch_one(db)
            .await?
            .try_get("c")?;
    Ok(
        json!({"link": format!("https://t.me/{}?start=ref_{}", bot_username, user_id), "friends": friends, "cap": 10, "revives_per_friend": 1}),
    )
}

fn api_error(status: StatusCode, typ: &str, desc: &str, code: Option<&str>) -> Response {
    let mut body = json!({"ok":false, "type":typ, "description":desc});
    if let Some(c) = code {
        body["parameters"] = json!({"code":c});
    }
    (status, Json(body)).into_response()
}
fn api_ok(result: Value) -> Response {
    (StatusCode::OK, Json(json!({"ok":true,"result":result}))).into_response()
}

fn cors_headers(headers: &HeaderMap, origins: &[String]) -> HeaderMap {
    let mut out = HeaderMap::new();
    if let Some(origin) = headers.get("origin").and_then(|v| v.to_str().ok())
        && origins.iter().any(|o| o == origin)
    {
        out.insert("access-control-allow-origin", origin.parse().unwrap());
        out.insert(
            "access-control-allow-headers",
            "content-type, x-telegram-init-data, x-session-token"
                .parse()
                .unwrap(),
        );
        out.insert("access-control-allow-methods", "POST".parse().unwrap());
        out.insert("access-control-max-age", "86400".parse().unwrap());
        out.insert("vary", "origin".parse().unwrap());
    }
    out
}
fn with_cors(mut resp: Response, cors: HeaderMap) -> Response {
    resp.headers_mut().extend(cors);
    resp
}

async fn preflight(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let cors = cors_headers(&headers, &state.cfg.api_origins);
    let mut resp = StatusCode::NO_CONTENT.into_response();
    resp.headers_mut().extend(cors);
    resp
}

async fn endpoint_handler(
    State(state): State<AppState>,
    Path(name): Path<String>,
    headers: HeaderMap,
    extensions: axum::http::Extensions,
    body: axum::body::Bytes,
) -> Response {
    let cors = cors_headers(&headers, &state.cfg.api_origins);
    let data: Value = serde_json::from_slice(&body).unwrap_or(json!({}));
    let data = if data.is_object() { data } else { json!({}) };
    let open = matches!(
        name.as_str(),
        "gamescore" | "ads" | "adevent" | "progress_transfer" | "login_start" | "login_poll"
    );
    let init_data = if open {
        None
    } else {
        let raw = headers
            .get("x-telegram-init-data")
            .and_then(|v| v.to_str().ok());
        // A Telegram launch signs every call; a device that logged in once keeps a session token
        let identity = match verify_init_data(raw, &state.cfg.token) {
            Some(identity) => Some(identity),
            None => {
                let session = headers
                    .get("x-session-token")
                    .and_then(|v| v.to_str().ok())
                    .unwrap_or("");
                match session_identity(&state, session).await {
                    Ok(identity) => identity,
                    Err(e) => {
                        tracing::error!(error=%format!("{e:#}"), "session lookup failed");
                        return with_cors(
                            api_error(
                                StatusCode::INTERNAL_SERVER_ERROR,
                                "UNKNOWN",
                                "Internal error",
                                None,
                            ),
                            cors,
                        );
                    }
                }
            }
        };
        if identity.is_none() {
            return with_cors(
                api_error(
                    StatusCode::UNAUTHORIZED,
                    "UNAUTHORIZED",
                    "Invalid init data",
                    None,
                ),
                cors,
            );
        }
        identity
    };
    let result = match name.as_str() {
        "me" => ep_me(&state, &data, init_data.as_ref().unwrap()).await,
        "session" => ep_session(&state, &data, init_data.as_ref().unwrap()).await,
        "spend" => ep_spend(&state, &data, init_data.as_ref().unwrap()).await,
        "redeem" => ep_redeem(&state, &data, init_data.as_ref().unwrap()).await,
        "streak" => ep_streak(&state, &data, init_data.as_ref().unwrap()).await,
        "invoice" => ep_invoice(&state, &data, init_data.as_ref().unwrap()).await,
        "gamescore" => ep_gamescore(&state, &data).await,
        "contestboard" => ep_contestboard(&state, &data, init_data.as_ref().unwrap()).await,
        "ads" => ep_ads(&state).await,
        "adevent" => ep_adevent(&state, &data).await,
        "friends" => ep_friends(&state, init_data.as_ref().unwrap()).await,
        "presence" => ep_presence(&state, &data, init_data.as_ref().unwrap()).await,
        "avatar_set" => ep_avatar_set(&state, &data, init_data.as_ref().unwrap()).await,
        "squad_state" => ep_squad_state(&state, init_data.as_ref().unwrap()).await,
        "squad_invite" => ep_squad_invite(&state, &data, init_data.as_ref().unwrap()).await,
        "squad_respond" => ep_squad_respond(&state, &data, init_data.as_ref().unwrap()).await,
        "squad_leave" => ep_squad_leave(&state, init_data.as_ref().unwrap()).await,
        "squad_kick" => ep_squad_kick(&state, &data, init_data.as_ref().unwrap()).await,
        "squad_link" => ep_squad_link(&state, init_data.as_ref().unwrap()).await,
        "squad_join" => ep_squad_join(&state, &data, init_data.as_ref().unwrap()).await,
        "squad_join_friend" => {
            ep_squad_join_friend(&state, &data, init_data.as_ref().unwrap()).await
        }
        "grove_join" => ep_grove_join(&state, &data, init_data.as_ref().unwrap()).await,
        "grove_move" => ep_grove_move(&state, &data, init_data.as_ref().unwrap()).await,
        "grove_world" => ep_grove_world(&state, &data, init_data.as_ref().unwrap()).await,
        "grove_leave" => ep_grove_leave(&state, &data, init_data.as_ref().unwrap()).await,
        "admin_stats" => ep_admin_stats(&state, init_data.as_ref().unwrap()).await,
        "telemetry_report" => ep_telemetry_report(&state, &data, init_data.as_ref().unwrap()).await,
        "beachhead_publish" | "beachhead_rivals" | "beachhead_attack" | "beachhead_result"
        | "beachhead_log" | "hackers_publish" | "hackers_targets" | "hackers_lookup"
        | "hackers_hack" | "hackers_result" | "hackers_firewall" => {
            ep_rival(&state, &name, &data, init_data.as_ref().unwrap()).await
        }
        "progress_load" => progress::load(&state.db, user_id(init_data.as_ref().unwrap())).await,
        "progress_save" => {
            progress::save(&state.db, user_id(init_data.as_ref().unwrap()), &data).await
        }
        "progress_import" => {
            progress::import(&state.db, user_id(init_data.as_ref().unwrap()), &data).await
        }
        "progress_transfer" => {
            progress::transfer(&state.db, &client_address(&headers, &extensions), &data).await
        }
        "login_start" => ep_login_start(&state, &client_address(&headers, &extensions)).await,
        "login_poll" => ep_login_poll(&state, &data).await,
        "gift_look" => ep_gift_look(&state, &data, init_data.as_ref().unwrap()).await,
        "claim_gift" => ep_claim_gift(&state, &data, init_data.as_ref().unwrap()).await,
        _ => {
            return with_cors(
                api_error(StatusCode::NOT_FOUND, "NOT_FOUND", "Not found", None),
                cors,
            );
        }
    };
    match result {
        Ok(v) => with_cors(api_ok(v), cors),
        Err(e) => {
            if let Some(api) = e.downcast_ref::<ApiErr>() {
                return with_cors(
                    api_error(
                        StatusCode::BAD_REQUEST,
                        "ENDPOINT_ERROR",
                        &api.message,
                        Some(&api.code),
                    ),
                    cors,
                );
            }
            tracing::error!(endpoint=%name, error=%format!("{e:#}"), "endpoint failed");
            with_cors(
                api_error(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "UNKNOWN",
                    "Internal error",
                    None,
                ),
                cors,
            )
        }
    }
}

/// The caller's address for rate limits: the first hop a reverse proxy reports, else the peer
fn client_address(headers: &HeaderMap, extensions: &axum::http::Extensions) -> String {
    let forwarded = headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(',').next())
        .map(str::trim)
        .filter(|v| !v.is_empty());
    if let Some(address) = forwarded {
        return address.to_string();
    }
    extensions
        .get::<axum::extract::ConnectInfo<SocketAddr>>()
        .map(|c| c.0.ip().to_string())
        .unwrap_or_default()
}

#[derive(Debug)]
struct ApiErr {
    code: String,
    message: String,
}
impl std::fmt::Display for ApiErr {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.message)
    }
}
impl std::error::Error for ApiErr {}
fn api_err(code: &str, message: &str) -> anyhow::Error {
    ApiErr {
        code: code.to_string(),
        message: message.to_string(),
    }
    .into()
}

fn user_of(init_data: &Value) -> &Value {
    init_data.get("user").unwrap()
}
fn user_id(init_data: &Value) -> i64 {
    user_of(init_data)
        .get("id")
        .and_then(Value::as_i64)
        .unwrap_or(0)
}

/// A time in seconds as the ISO string the client reads (`2026-01-02T03:04:05.000Z`)
fn iso_time(t: i64) -> String {
    let dt = chrono::DateTime::<chrono::Utc>::from_timestamp(t, 0).unwrap_or_default();
    dt.format("%Y-%m-%dT%H:%M:%S.000Z").to_string()
}

async fn ep_me(state: &AppState, _data: &Value, init_data: &Value) -> Result<Value> {
    let user = user_of(init_data);
    let uid = user_id(init_data);
    upsert_account(&state.db, user).await?;
    let (revives, pro, pro_until) = wallet(&state.db, uid).await?;
    let invite = invite_stats(&state.db, uid, &state.cfg.bot_username).await?;
    let pro_until_str = pro_until.map(iso_time);
    let owned = owned_looks(&state.db, uid).await?;
    let gift_codes = claimed_gift_codes(&state.db, uid).await?;
    let starter_bought =
        sqlx::query("SELECT 1 FROM purchases WHERE user_id=$1 AND sku='starter_pack' LIMIT 1")
            .bind(uid)
            .fetch_optional(&state.db)
            .await?
            .is_some();
    let consented = has_consent(&state.db, uid).await?;
    let weekly = weekly_sku();
    let catalogue: Vec<Value> = products()
        .iter()
        .map(|p| {
            let mut o = json!({
                "sku": p.sku,
                "title": if lang_of(user)=="de" { p.de_title } else { p.title },
                "description": if lang_of(user)=="de" { p.de_description } else { p.description },
                "stars": effective_price(p.sku, p.stars),
                "revives": p.revives,
                "subscription": p.subscription,
                "weekly": p.sku == weekly,
            });
            if let Some(days) = (p.pro_days > 0).then_some(p.pro_days) {
                o["pro_days"] = json!(days);
            }
            if p.one_time {
                o["one_time"] = json!(true);
            }
            if p.gift {
                o["gift"] = json!(true);
            }
            if let Some((part, value)) = p.look {
                o["look"] = json!({"part":part,"value":value});
            }
            o
        })
        .collect();
    let consent_text = legal_text("datenschutz");
    let terms = page_url(&state.cfg.app_url, "agb");
    let withdrawal = page_url(&state.cfg.app_url, "widerruf");
    let pending_gifts = pending_look_gifts(&state.db, uid).await?;
    Ok(json!({
        "user": {"id": uid, "username": user.get("username").and_then(Value::as_str), "first_name": user.get("first_name").and_then(Value::as_str).unwrap_or("")},
        "wallet": {"revives": revives},
        "pro": pro,
        "pro_until": pro_until_str,
        "consented": consented,
        "admin": state.cfg.admin_ids.contains(&uid),
        "invite": invite,
        "consent": {"version":"v1", "text": consent_text, "terms": terms, "withdrawal": withdrawal},
        "giftedLooks": pending_gifts,
        "giftCodes": gift_codes,
        "catalogue": catalogue,
        "owned": owned,
        "starterBought": starter_bought
    }))
}

fn page_url(app_url: &str, page: &str) -> String {
    if app_url.is_empty() {
        String::new()
    } else {
        format!(
            "{}/legal/{}",
            app_url,
            match page {
                "agb" => "terms",
                "widerruf" => "withdrawal",
                "datenschutz" => "privacy",
                "impressum" => "imprint",
                other => other,
            }
        )
    }
}
fn legal_text(name: &str) -> String {
    std::fs::read_to_string(format!("legal/{}.txt", name)).unwrap_or_default()
}

async fn pending_look_gifts(db: &PgPool, user_id: i64) -> Result<Vec<Value>> {
    // Only gifts addressed to this user are listed; link-only ("anyone") gifts are claimed by code.
    let rows = sqlx::query("SELECT code, part, value, from_user FROM look_gifts WHERE to_user=$1 AND claimed_at IS NULL ORDER BY created_at DESC LIMIT 20").bind(user_id).fetch_all(db).await?;
    let mut out = Vec::new();
    for r in rows {
        out.push(json!({"code": r.try_get::<String,_>("code")?, "part": r.try_get::<String,_>("part")?, "value": r.try_get::<String,_>("value")?, "from": r.try_get::<i64,_>("from_user")?}));
    }
    Ok(out)
}

async fn ep_spend(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let mode = data
        .get("mode")
        .and_then(Value::as_str)
        .unwrap_or("unknown");
    let safe: String = mode
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .take(32)
        .collect();
    let reason = format!("revive:{}", if safe.is_empty() { "unknown" } else { &safe });
    upsert_account(&state.db, user_of(init_data)).await?;
    match spend_revive(&state.db, uid, &reason).await? {
        Some((revives, pro)) => Ok(json!({"wallet":{"revives":revives},"pro":pro})),
        None => Err(api_err("NO_REVIVES", "No revival tokens left")),
    }
}

async fn ep_redeem(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let code = data
        .get("code")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim();
    upsert_account(&state.db, user_of(init_data)).await?;
    if code.is_empty() {
        return Err(api_err("UNKNOWN_GIFT", "Unknown gift code"));
    }
    // known gift codes
    let (revives, pro_until_grant, status) = if code.eq_ignore_ascii_case("MN5") {
        (5i64, None, "ok")
    } else if code.eq_ignore_ascii_case("PRO6M") {
        (5i64, Some(180i64 * 86400), "ok")
    } else {
        return Err(api_err("UNKNOWN_GIFT", "Unknown gift code"));
    };
    let inserted = sqlx::query("INSERT INTO gifts (user_id, code, revives, created_at) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING")
        .bind(uid).bind(code.to_uppercase()).bind(revives).bind(now()).execute(&state.db).await?;
    let status = if inserted.rows_affected() == 0 {
        "used"
    } else {
        status
    };
    if status == "ok"
        && let Some(days_secs) = pro_until_grant
    {
        let new_until = now() + days_secs;
        sqlx::query(
            "UPDATE accounts SET pro_until = GREATEST(COALESCE(pro_until,0), $2) WHERE user_id=$1",
        )
        .bind(uid)
        .bind(new_until)
        .execute(&state.db)
        .await?;
    }
    let (rev, pro, pro_until) = wallet(&state.db, uid).await?;
    // The client reads `pro_until` as an ISO time, as `me` sends it
    let pro_until = pro_until.map(iso_time);
    Ok(
        json!({"status":status, "revives": if status=="ok"{revives}else{0}, "pro_until": pro_until, "wallet":{"revives":rev, "pro":pro, "pro_until":pro_until}}),
    )
}

async fn ep_streak(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let user = user_of(init_data);
    upsert_account(&state.db, user).await?;
    let streak = data
        .get("streak")
        .and_then(Value::as_i64)
        .ok_or_else(|| api_err("INVALID_INPUT", "Invalid input"))?;
    let expires_at = data.get("expires_at").and_then(Value::as_i64);
    if !(0..=100000).contains(&streak) {
        return Err(api_err("INVALID_INPUT", "Invalid input"));
    }
    let lang = lang_of(user);
    let muted = false;
    sqlx::query("INSERT INTO streaks (user_id, streak, expires_at, language, muted, updated_at) VALUES ($1,$2,$3,$4,$5,$6)
        ON CONFLICT (user_id) DO UPDATE SET streak=EXCLUDED.streak, expires_at=EXCLUDED.expires_at, language=EXCLUDED.language, updated_at=EXCLUDED.updated_at")
        .bind(uid).bind(streak as i32).bind(expires_at).bind(lang).bind(muted).bind(now()).execute(&state.db).await?;
    let reminder = expires_at.map(|e| e - 2 * 3600).filter(|t| *t > now());
    Ok(json!({"reminder": reminder}))
}

async fn ep_invoice(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let user = user_of(init_data);
    let sku = data.get("sku").and_then(Value::as_str).unwrap_or("");
    let Some(p) = product(sku) else {
        return Err(api_err("UNKNOWN_SKU", "Unknown item"));
    };
    upsert_account(&state.db, user).await?;
    if !has_consent(&state.db, uid).await? {
        if data.get("consent").and_then(Value::as_bool) != Some(true) {
            return Err(api_err(
                "CONSENT_REQUIRED",
                "Consent to immediate delivery is required",
            ));
        }
        record_consent(&state.db, uid, "mini_app").await?;
    }
    // one-time purchase guard
    if p.one_time {
        let exists = sqlx::query("SELECT 1 FROM purchases WHERE user_id=$1 AND sku=$2 LIMIT 1")
            .bind(uid)
            .bind(p.sku)
            .fetch_optional(&state.db)
            .await?
            .is_some();
        if exists {
            return Err(api_err("ALREADY_OWNED", "Already owned"));
        }
    }
    if is_cosmetic(&p) {
        let exists = sqlx::query("SELECT 1 FROM purchases WHERE user_id=$1 AND sku=$2 LIMIT 1")
            .bind(uid)
            .bind(p.sku)
            .fetch_optional(&state.db)
            .await?
            .is_some();
        if exists {
            return Err(api_err("ALREADY_OWNED", "Already owned"));
        }
    }
    let title = if lang_of(user) == "de" {
        p.de_title
    } else {
        p.title
    };
    let description = if lang_of(user) == "de" {
        p.de_description
    } else {
        p.description
    };
    // Every invoice is a call to Telegram and a stored row: a handful a minute is plenty for a player
    let recent: i64 = sqlx::query(
        "SELECT COUNT(*)::bigint AS c FROM invoices WHERE user_id=$1 AND created_at > $2",
    )
    .bind(uid)
    .bind(now() - 60)
    .fetch_one(&state.db)
    .await?
    .try_get("c")?;
    if recent >= INVOICES_PER_MINUTE {
        return Err(api_err(
            "RATE_LIMITED",
            "Too many invoices, try again in a minute",
        ));
    }
    let stars = effective_price(p.sku, p.stars);
    // A random part keeps two invoices of the same second apart (the payload is the invoice id)
    let mut nonce = [0u8; 6];
    rand::rng().fill_bytes(&mut nonce);
    let payload = format!("ww3:{}:{}:{}:{}", p.sku, uid, now(), hex::encode(nonce));
    let mut body = json!({
        "title": title,
        "description": description,
        "payload": payload,
        "currency": "XTR",
        "prices": [{"label": title, "amount": stars}]
    });
    // subscription
    if p.subscription {
        body["subscription_period"] = json!(2592000);
    }
    let resp = tg_call(state, "createInvoiceLink", &body).await?;
    let url = resp
        .get("result")
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_string();
    if url.is_empty() {
        return Err(anyhow!("failed to create invoice"));
    }
    sqlx::query("INSERT INTO invoices (id, user_id, sku, stars, created_at) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING")
        .bind(&payload).bind(uid).bind(p.sku).bind(stars as i32).bind(now()).execute(&state.db).await?;
    Ok(json!({"url": url}))
}

async fn ep_gamescore(state: &AppState, data: &Value) -> Result<Value> {
    let session = data.get("session").and_then(Value::as_str).unwrap_or("");
    let score = data
        .get("score")
        .and_then(Value::as_i64)
        .ok_or_else(|| api_err("INVALID_INPUT", "Invalid input"))?;
    if session.is_empty() {
        return Err(api_err("SESSION_UNKNOWN", "Unknown session"));
    }
    let row = sqlx::query("SELECT user_id, first_name, language, game, chat_id, message_id, created_at FROM game_sessions WHERE id=$1")
        .bind(session).fetch_optional(&state.db).await?;
    let Some(row) = row else {
        return Err(api_err("SESSION_UNKNOWN", "Unknown session"));
    };
    let created_at: i64 = row.try_get("created_at")?;
    if now() - created_at > 86400 {
        return Err(api_err("SESSION_EXPIRED", "Session expired"));
    }
    let user_id: i64 = row.try_get("user_id")?;
    let first_name: String = row
        .try_get::<Option<String>, _>("first_name")?
        .unwrap_or_else(|| "Player".into());
    let game: String = row.try_get("game")?;
    let chat_id: i64 = row.try_get("chat_id")?;
    let message_id: i64 = row.try_get("message_id")?;
    // best per user/game/chat
    let prev =
        sqlx::query("SELECT score FROM group_scores WHERE chat_id=$1 AND game=$2 AND user_id=$3")
            .bind(chat_id)
            .bind(&game)
            .bind(user_id)
            .fetch_optional(&state.db)
            .await?;
    let prev_score: i64 = prev
        .as_ref()
        .and_then(|r| r.try_get("score").ok())
        .unwrap_or(0);
    let new_best = score > prev_score;
    let best = if new_best {
        score
    } else {
        prev_score.max(score)
    };
    if new_best || prev.is_none() {
        sqlx::query("INSERT INTO group_scores (chat_id, game, user_id, first_name, score, updated_at) VALUES ($1,$2,$3,$4,$5,$6)
            ON CONFLICT (chat_id, game, user_id) DO UPDATE SET first_name=EXCLUDED.first_name, score=GREATEST(group_scores.score, EXCLUDED.score), updated_at=EXCLUDED.updated_at")
            .bind(chat_id).bind(&game).bind(user_id).bind(&first_name).bind(score).bind(now()).execute(&state.db).await?;
    }
    // rank
    let rank_row = sqlx::query("SELECT COUNT(*)::bigint + 1 AS rank FROM group_scores WHERE chat_id=$1 AND game=$2 AND score > $3")
        .bind(chat_id).bind(&game).bind(best).fetch_one(&state.db).await?;
    let rank: i64 = rank_row.try_get("rank")?;
    // the strongest player the new best just passed, for the dash-past animation in the app
    let overtaken = if new_best {
        let row = sqlx::query("SELECT first_name, score FROM group_scores WHERE chat_id=$1 AND game=$2 AND user_id<>$3 AND score>$4 AND score<=$5 ORDER BY score DESC LIMIT 1")
            .bind(chat_id).bind(&game).bind(user_id).bind(prev_score).bind(score)
            .fetch_optional(&state.db).await?;
        match row {
            Some(r) => {
                json!({"name": r.try_get::<String,_>("first_name")?, "score": r.try_get::<i64,_>("score")?})
            }
            None => Value::Null,
        }
    } else {
        Value::Null
    };
    let leaderboard = leaderboard(&state.db, chat_id, &game, user_id)
        .await
        .unwrap_or_default();
    // try to set Telegram game score (best-effort)
    let _ = tg_call(state, "setGameScore", &json!({"user_id":user_id, "score":best, "chat_id":chat_id, "message_id":message_id, "force":false})).await;
    Ok(
        json!({"new_best":new_best, "best":best, "rank":rank, "overtaken": overtaken, "leaderboard": leaderboard}),
    )
}

/// The daily contest's ranked list: the player's score is entered when one is sent, and the
/// answer is a window of the day's board around them (top three plus two above and two below).
async fn ep_contestboard(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let game = data.get("game").and_then(Value::as_str).unwrap_or("");
    if !valid_mode_name(game) {
        return Err(api_err("INVALID_INPUT", "Invalid input"));
    }
    let day = chrono_like_utc_day(now());
    let mut overtaken = Value::Null;
    if let Some(score) = data.get("score").and_then(Value::as_i64) {
        let first_name: String = user_of(init_data)
            .get("first_name")
            .and_then(Value::as_str)
            .unwrap_or("Player")
            .chars()
            .take(32)
            .collect();
        upsert_account(&state.db, user_of(init_data)).await?;
        let prev =
            sqlx::query("SELECT score FROM contest_scores WHERE day=$1 AND game=$2 AND user_id=$3")
                .bind(&day)
                .bind(game)
                .bind(uid)
                .fetch_optional(&state.db)
                .await?;
        let prev_score: i64 = prev
            .as_ref()
            .and_then(|r| r.try_get("score").ok())
            .unwrap_or(0);
        sqlx::query("INSERT INTO contest_scores (day, game, user_id, first_name, score, updated_at) VALUES ($1,$2,$3,$4,$5,$6)
            ON CONFLICT (day, game, user_id) DO UPDATE SET first_name=EXCLUDED.first_name, score=GREATEST(contest_scores.score, EXCLUDED.score), updated_at=EXCLUDED.updated_at")
            .bind(&day).bind(game).bind(uid).bind(&first_name).bind(score.max(0)).bind(now()).execute(&state.db).await?;
        if score > prev_score {
            let passed = sqlx::query("SELECT first_name, score FROM contest_scores WHERE day=$1 AND game=$2 AND user_id<>$3 AND score>$4 AND score<=$5 ORDER BY score DESC LIMIT 1")
                .bind(&day).bind(game).bind(uid).bind(prev_score).bind(score)
                .fetch_optional(&state.db).await?;
            if let Some(r) = passed {
                overtaken = json!({"name": r.try_get::<String,_>("first_name")?, "score": r.try_get::<i64,_>("score")?});
            }
        }
    }
    let rows = sqlx::query("SELECT user_id, first_name, score FROM contest_scores WHERE day=$1 AND game=$2 ORDER BY score DESC, updated_at ASC")
        .bind(&day).bind(game).fetch_all(&state.db).await?;
    let total = rows.len();
    let mine = rows
        .iter()
        .position(|r| r.try_get::<i64, _>("user_id").ok() == Some(uid));
    let mut window = std::collections::BTreeSet::new();
    for i in 0..total.min(3) {
        window.insert(i);
    }
    if let Some(i) = mine {
        for j in i.saturating_sub(2)..=(i + 2).min(total.saturating_sub(1)) {
            window.insert(j);
        }
    }
    let mut out = Vec::new();
    for i in window {
        if i >= total {
            continue;
        }
        let r = &rows[i];
        out.push(json!({"position": i+1, "name": r.try_get::<String,_>("first_name")?, "score": r.try_get::<i64,_>("score")?, "me": r.try_get::<i64,_>("user_id")? == uid}));
    }
    Ok(
        json!({"day": day, "game": game, "entries": total, "overtaken": overtaken, "leaderboard": out}),
    )
}

/// The rows the result sheet shows: the top three, plus two above and two below the player.
/// Positions are 1-based, and `me` marks the player's own row.
async fn leaderboard(db: &PgPool, chat_id: i64, game: &str, user_id: i64) -> Result<Vec<Value>> {
    let rows = sqlx::query("SELECT user_id, first_name, score FROM group_scores WHERE chat_id=$1 AND game=$2 ORDER BY score DESC, updated_at ASC")
        .bind(chat_id).bind(game).fetch_all(db).await?;
    let total = rows.len();
    let mine = rows
        .iter()
        .position(|r| r.try_get::<i64, _>("user_id").ok() == Some(user_id));
    let mut window = std::collections::BTreeSet::new();
    for i in 0..total.min(3) {
        window.insert(i);
    }
    if let Some(i) = mine {
        for j in i.saturating_sub(2)..=(i + 2).min(total.saturating_sub(1)) {
            window.insert(j);
        }
    }
    let mut out = Vec::new();
    for i in window {
        if i >= total {
            continue;
        }
        let r = &rows[i];
        out.push(json!({"position": i+1, "name": r.try_get::<String,_>("first_name")?, "score": r.try_get::<i64,_>("score")?, "me": r.try_get::<i64,_>("user_id")? == user_id}));
    }
    Ok(out)
}

async fn ep_ads(state: &AppState) -> Result<Value> {
    if state.cfg.litfass_feed_url.is_empty() {
        return Ok(json!({"version":1,"ads":[]}));
    }
    // The endpoint is open to anyone, so the feed is fetched at most once a minute, not per request
    let mut cache = state.ads_feed.lock().await;
    if let Some((at, feed)) = cache.as_ref()
        && at.elapsed() < ADS_FEED_TTL
    {
        return Ok(feed.clone());
    }
    let url = state.cfg.litfass_feed_url.trim_end_matches('/');
    let resp = state
        .http
        .get(format!("{}/feed", url))
        .timeout(ADS_TIMEOUT)
        .send()
        .await;
    let feed = match resp {
        Ok(r) if r.status().is_success() => r.json::<Value>().await.ok(),
        _ => None,
    };
    match feed {
        Some(v) => {
            *cache = Some((std::time::Instant::now(), v.clone()));
            Ok(v)
        }
        // Keep serving the last good feed while the advert server is down
        None => Ok(cache
            .as_ref()
            .map(|(_, v)| v.clone())
            .unwrap_or_else(|| json!({"version":1,"ads":[]}))),
    }
}

/// An advert event worth forwarding: a known kind for a plain, short advert id
fn valid_ad_event(ad: &str, event: &str) -> bool {
    matches!(event, "view" | "click" | "reward")
        && (1..=64).contains(&ad.len())
        && ad
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'-' | b'.' | b':'))
}

async fn ep_adevent(state: &AppState, data: &Value) -> Result<Value> {
    let events = data
        .get("events")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let mut counted = 0i64;
    if !state.cfg.litfass_feed_url.is_empty() {
        let base = state.cfg.litfass_feed_url.trim_end_matches('/');
        for ev in events.iter().take(20) {
            let ad = ev.get("ad").and_then(Value::as_str).unwrap_or("");
            let event = ev.get("event").and_then(Value::as_str).unwrap_or("");
            if !valid_ad_event(ad, event) {
                continue;
            }
            let _ = state
                .http
                .post(format!("{}/event", base))
                .timeout(ADS_TIMEOUT)
                .json(&json!({"ad":ad,"event":event}))
                .send()
                .await;
            counted += 1;
        }
    }
    Ok(json!({"counted": counted}))
}

async fn ep_friends(state: &AppState, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let rows = sqlx::query("SELECT f.friend_id, a.first_name, a.username, a.avatar FROM friendships f LEFT JOIN accounts a ON a.user_id=f.friend_id WHERE f.user_id=$1 ORDER BY f.created_at DESC LIMIT 50")
        .bind(uid).fetch_all(&state.db).await?;
    let t = now();
    let mut out = Vec::new();
    for r in rows {
        let id: i64 = r.try_get("friend_id")?;
        let (online, in_raid) = state.presence_of(id, t);
        let look: Option<Value> = r.try_get("avatar")?;
        out.push(friend_entry(
            id,
            r.try_get::<Option<String>, _>("first_name")?.as_deref(),
            r.try_get::<Option<String>, _>("username")?.as_deref(),
            look.as_ref(),
            online,
            in_raid,
        ));
    }
    Ok(json!({"friends": out}))
}

/// A friend as the client's `parseFriend` reads it: id as a string, a name that is never empty,
/// presence, the avatar look when the player shared one, and the Telegram profile picture when
/// the player has a username
fn friend_entry(
    id: i64,
    first_name: Option<&str>,
    username: Option<&str>,
    look: Option<&Value>,
    online: bool,
    in_raid: bool,
) -> Value {
    let mut entry = with_userpic(rivals::player_entry(id, first_name, username), username);
    if let Some(look) = look {
        entry["look"] = look.clone();
    }
    entry["online"] = json!(online);
    entry["in_raid"] = json!(in_raid);
    entry
}

/// Adds the player's public Telegram picture, the one the client shows next to their name.
/// `t.me/i/userpic` needs no bot token; an unknown name just 404s and the client keeps the initial.
fn with_userpic(mut entry: Value, username: Option<&str>) -> Value {
    let username = username.map(str::trim).filter(|name| !name.is_empty());
    if let Some(username) = username {
        entry["photo_url"] = json!(format!("https://t.me/i/userpic/320/{username}.jpg"));
    }
    entry
}

/// Stores the avatar look the player wears, so friends and squad mates draw it instead of a photo
async fn ep_avatar_set(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let look = data
        .get("look")
        .and_then(rivals::parse_look)
        .ok_or_else(|| api_err("BAD_LOOK", "Unknown look"))?;
    upsert_account(&state.db, user_of(init_data)).await?;
    sqlx::query("UPDATE accounts SET avatar=$1 WHERE user_id=$2")
        .bind(&look)
        .bind(user_id(init_data))
        .execute(&state.db)
        .await?;
    Ok(json!({}))
}

/// The heartbeat of an open Mini App: friends see the player online for a minute after it
async fn ep_presence(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let in_raid = data
        .get("in_raid")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    state.report_presence(user_id(init_data), in_raid, now());
    Ok(json!({}))
}

// ---------------------------------------------------------------------------------------------
// Sessions: a device that logged in once with Telegram stays signed in

/// A random opaque session token; the database only keeps its hash
fn session_token() -> String {
    let mut bytes = [0u8; 32];
    rand::rng().fill_bytes(&mut bytes);
    hex::encode(bytes)
}

fn token_hash(token: &str) -> String {
    hex::encode(Sha256::digest(token.as_bytes()))
}

/// The identity behind a session token, in the shape the endpoints read from initData; the
/// session is renewed on the way. None when the token is empty, unknown or expired.
async fn session_identity(state: &AppState, token: &str) -> Result<Option<Value>> {
    if token.is_empty() {
        return Ok(None);
    }
    let t = now();
    let row = sqlx::query(
        "UPDATE sessions SET last_seen=$1, expires_at=$2 WHERE token_hash=$3 AND expires_at>$1 RETURNING user_id",
    )
    .bind(t)
    .bind(t + SESSION_TTL)
    .bind(token_hash(token))
    .fetch_optional(&state.db)
    .await?;
    let Some(row) = row else {
        return Ok(None);
    };
    let id: i64 = row.try_get("user_id")?;
    let (first, username, _, language) = account_info(&state.db, id).await?;
    let mut user = json!({"id": id});
    if let Some(first) = first {
        user["first_name"] = json!(first);
    }
    if let Some(username) = username {
        user["username"] = json!(username);
    }
    if let Some(language) = language {
        user["language_code"] = json!(language);
    }
    Ok(Some(json!({ "user": user })))
}

/// The session of this device: the token it already has is renewed, or a new one is made, so the
/// app stays signed in when it opens outside the Mini App later.
async fn ep_session(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let t = now();
    let expires = t + SESSION_TTL;
    let existing = data
        .get("token")
        .and_then(Value::as_str)
        .filter(|token| !token.is_empty());
    if let Some(token) = existing {
        let renewed = sqlx::query(
            "UPDATE sessions SET last_seen=$1, expires_at=$2 WHERE token_hash=$3 AND user_id=$4",
        )
        .bind(t)
        .bind(expires)
        .bind(token_hash(token))
        .bind(uid)
        .execute(&state.db)
        .await?;
        if renewed.rows_affected() > 0 {
            return Ok(json!({"token": token, "expires_at": expires * 1000}));
        }
    }
    mint_session(&state.db, uid).await
}

/// A fresh session for a player, as `{token, expires_at}`; this player's dead ones are dropped first
async fn mint_session(db: &PgPool, uid: i64) -> Result<Value> {
    let t = now();
    let expires = t + SESSION_TTL;
    sqlx::query("DELETE FROM sessions WHERE user_id=$1 AND expires_at<=$2")
        .bind(uid)
        .bind(t)
        .execute(db)
        .await?;
    let token = session_token();
    sqlx::query(
        "INSERT INTO sessions (token_hash, user_id, created_at, last_seen, expires_at) VALUES ($1,$2,$3,$3,$4)",
    )
    .bind(token_hash(&token))
    .bind(uid)
    .bind(t)
    .bind(expires)
    .execute(db)
    .await?;
    Ok(json!({"token": token, "expires_at": expires * 1000}))
}

// ---------------------------------------------------------------------------------------------
// Web sign-in: a browser or installed app outside Telegram signs in through the bot. The app asks
// for a sign-in code and opens `t.me/<bot>?start=login_<code>`; the player confirms in the chat with
// the bot, and the app, polling with the secret only it knows, receives a session token.

/// How long a sign-in link stays good, in seconds
const LOGIN_TTL: i64 = 600;
/// Sign-in requests one address may start within the window below
const LOGINS_PER_WINDOW: i64 = 20;
const LOGIN_WINDOW: i64 = 600;
/// Sign-in requests waiting at once across all addresses; past it new ones are refused
const MAX_OPEN_LOGINS: i64 = 5_000;
/// The start parameter of a sign-in link
const LOGIN_PREFIX: &str = "login_";

/// `login_start`: a sign-in code with its Telegram link and the secret the app polls with
async fn ep_login_start(state: &AppState, address: &str) -> Result<Value> {
    let t = now();
    let key = progress::address_key(address);
    let mut tx = state.db.begin().await?;
    // One start at a time, so parallel requests cannot all pass the limits below
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext('login_requests'))")
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM login_requests WHERE expires_at <= $1")
        .bind(t - LOGIN_WINDOW)
        .execute(&mut *tx)
        .await?;
    let row = sqlx::query(
        "SELECT
           COUNT(*) FILTER (WHERE address_key = $1 AND created_at > $2)::bigint AS mine,
           COUNT(*) FILTER (WHERE expires_at > $3)::bigint AS open
         FROM login_requests",
    )
    .bind(&key)
    .bind(t - LOGIN_WINDOW)
    .bind(t)
    .fetch_one(&mut *tx)
    .await?;
    let mine: i64 = row.try_get("mine")?;
    let open: i64 = row.try_get("open")?;
    if mine >= LOGINS_PER_WINDOW || open >= MAX_OPEN_LOGINS {
        return Err(api_err(
            "RATE_LIMITED",
            "Too many sign-ins, try again later",
        ));
    }
    let code = squad_token("", 24);
    let secret = session_token();
    let expires = t + LOGIN_TTL;
    sqlx::query(
        "INSERT INTO login_requests (code, secret_hash, address_key, created_at, expires_at) VALUES ($1,$2,$3,$4,$5)",
    )
    .bind(&code)
    .bind(token_hash(&secret))
    .bind(&key)
    .bind(t)
    .bind(expires)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(json!({
        "code": code,
        "secret": secret,
        "link": format!("https://t.me/{}?start={}{}", state.cfg.bot_username, LOGIN_PREFIX, code),
        "expires_at": expires * 1000,
    }))
}

/// `login_poll`: `{pending: true}` while the player has not confirmed yet, then the session once
/// (the request is used up); LOGIN_EXPIRED for an unknown, expired or cancelled code
async fn ep_login_poll(state: &AppState, data: &Value) -> Result<Value> {
    let code = data.get("code").and_then(Value::as_str).unwrap_or("");
    let secret = data.get("secret").and_then(Value::as_str).unwrap_or("");
    let expired = || api_err("LOGIN_EXPIRED", "This sign-in has expired");
    if code.is_empty() || secret.is_empty() {
        return Err(expired());
    }
    let row = sqlx::query(
        "SELECT secret_hash, user_id FROM login_requests WHERE code=$1 AND expires_at>$2",
    )
    .bind(code)
    .bind(now())
    .fetch_optional(&state.db)
    .await?;
    let Some(row) = row else {
        return Err(expired());
    };
    let stored: String = row.try_get("secret_hash")?;
    if !constant_time_eq(stored.as_bytes(), token_hash(secret).as_bytes()) {
        return Err(expired());
    }
    let Some(uid) = row.try_get::<Option<i64>, _>("user_id")? else {
        return Ok(json!({"pending": true}));
    };
    // Used up exactly once, even when two polls race
    let taken = sqlx::query("DELETE FROM login_requests WHERE code=$1 AND user_id IS NOT NULL")
        .bind(code)
        .execute(&state.db)
        .await?;
    if taken.rows_affected() == 0 {
        return Err(expired());
    }
    mint_session(&state.db, uid).await
}

/// The sign-in request behind a code from a deep link, if it can still be confirmed
async fn open_login(db: &PgPool, code: &str) -> Result<bool> {
    Ok(sqlx::query(
        "SELECT 1 FROM login_requests WHERE code=$1 AND user_id IS NULL AND expires_at>$2",
    )
    .bind(code)
    .bind(now())
    .fetch_optional(db)
    .await?
    .is_some())
}

/// `/start login_<code>`: asks the player to confirm the sign-in, so a link someone else sent
/// cannot sign a stranger's device into this account with a single tap
async fn start_login(state: &AppState, chat_id: i64, code: &str) {
    if !open_login(&state.db, code).await.unwrap_or(false) {
        let _ = tg_send_message(
            state,
            chat_id,
            "This sign-in link has expired. Tap \"Sign in with Telegram\" in the app again.",
            None,
        )
        .await;
        return;
    }
    let markup = json!({"inline_keyboard": [[
        {"text": "✅ Sign in", "callback_data": format!("login:{code}")},
        {"text": "Cancel", "callback_data": format!("login_no:{code}")},
    ]]});
    let _ = tg_send_message(
        state,
        chat_id,
        "Sign in to World War 3 on your device?\n\nOnly confirm if you just tapped \"Sign in with Telegram\" in the app yourself. Never confirm a link someone sent you.",
        Some(markup),
    )
    .await;
}

/// Confirms (or cancels) a sign-in from the buttons of `start_login`. Returns the text for the
/// chat message, or None when the callback is not a sign-in one.
async fn answer_login(state: &AppState, data: &str, from: &Value) -> Option<&'static str> {
    if let Some(code) = data.strip_prefix("login_no:") {
        let _ = sqlx::query("DELETE FROM login_requests WHERE code=$1 AND user_id IS NULL")
            .bind(code)
            .execute(&state.db)
            .await;
        return Some("Sign-in cancelled.");
    }
    let code = data.strip_prefix("login:")?;
    let uid = from.get("id").and_then(Value::as_i64).unwrap_or(0);
    if uid <= 0 {
        return Some("This sign-in has expired.");
    }
    let _ = upsert_account(&state.db, from).await;
    let confirmed = sqlx::query(
        "UPDATE login_requests SET user_id=$1 WHERE code=$2 AND user_id IS NULL AND expires_at>$3",
    )
    .bind(uid)
    .bind(code)
    .bind(now())
    .execute(&state.db)
    .await
    .map(|r| r.rows_affected() > 0)
    .unwrap_or(false);
    Some(if confirmed {
        "✅ Signed in. Go back to the app, it continues on its own."
    } else {
        "This sign-in has expired. Tap \"Sign in with Telegram\" in the app again."
    })
}

// ---------------------------------------------------------------------------------------------
// Squads: up to three friends going into a raid together (docs/squad-api.md)

/// One row of `squads` as the endpoints read it
struct SquadRow {
    id: String,
    leader_id: i64,
}

/// A random id for a squad, invite or link; the alphabet survives being read out loud
fn squad_token(prefix: &str, len: usize) -> String {
    const ALPHABET: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let mut out = String::from(prefix);
    for _ in 0..len {
        out.push(ALPHABET[rand::random_range(0..ALPHABET.len())] as char);
    }
    out
}

/// A deadline on the wire: milliseconds since the epoch, as the client reads it
fn expires_in(ttl_ms: i64) -> i64 {
    now() * 1000 + ttl_ms
}

/// A player id from a call body, which sends ids as decimal strings
fn id_of(data: &Value, key: &str) -> Option<i64> {
    match data.get(key)? {
        Value::String(s) => s.parse().ok(),
        Value::Number(n) => n.as_i64(),
        _ => None,
    }
}

async fn are_friends(db: &PgPool, a: i64, b: i64) -> Result<bool> {
    Ok(
        sqlx::query("SELECT 1 FROM friendships WHERE user_id=$1 AND friend_id=$2 LIMIT 1")
            .bind(a)
            .bind(b)
            .fetch_optional(db)
            .await?
            .is_some(),
    )
}

/// The friendship rows are symmetric, so both directions are written
async fn make_friends(db: &PgPool, a: i64, b: i64) -> Result<()> {
    for (x, y) in [(a, b), (b, a)] {
        sqlx::query(
            "INSERT INTO friendships (user_id, friend_id, created_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
        )
        .bind(x)
        .bind(y)
        .bind(now())
        .execute(db)
        .await?;
    }
    Ok(())
}

/// An account's display fields: name, username and the avatar look it shared
async fn account_info(
    db: &PgPool,
    id: i64,
) -> Result<(
    Option<String>,
    Option<String>,
    Option<Value>,
    Option<String>,
)> {
    let row =
        sqlx::query("SELECT first_name, username, avatar, language FROM accounts WHERE user_id=$1")
            .bind(id)
            .fetch_optional(db)
            .await?;
    match row {
        Some(row) => Ok((
            row.try_get("first_name")?,
            row.try_get("username")?,
            row.try_get("avatar")?,
            row.try_get("language")?,
        )),
        None => Ok((None, None, None, None)),
    }
}

/// A player as the client's `Friend` reads them, presence included
async fn friend_json(state: &AppState, id: i64) -> Result<Value> {
    let (first, username, look, _) = account_info(&state.db, id).await?;
    let (online, in_raid) = state.presence_of(id, now());
    Ok(friend_entry(
        id,
        first.as_deref(),
        username.as_deref(),
        look.as_ref(),
        online,
        in_raid,
    ))
}

async fn squad_of(db: &PgPool, user_id: i64) -> Result<Option<SquadRow>> {
    let row = sqlx::query(
        "SELECT s.id, s.leader_id FROM squads s JOIN squad_members m ON m.squad_id=s.id WHERE m.user_id=$1 LIMIT 1",
    )
    .bind(user_id)
    .fetch_optional(db)
    .await?;
    Ok(row.map(|row| SquadRow {
        id: row.get("id"),
        leader_id: row.get("leader_id"),
    }))
}

/// The members of a squad in joining order, the leader included
async fn squad_members(db: &PgPool, squad_id: &str) -> Result<Vec<i64>> {
    let rows = sqlx::query(
        "SELECT user_id FROM squad_members WHERE squad_id=$1 ORDER BY joined_at, user_id",
    )
    .bind(squad_id)
    .fetch_all(db)
    .await?;
    rows.iter().map(|row| Ok(row.try_get("user_id")?)).collect()
}

async fn squad_json(state: &AppState, squad: &SquadRow) -> Result<Value> {
    let mut members = Vec::new();
    for id in squad_members(&state.db, &squad.id).await? {
        let (first, username, look, _) = account_info(&state.db, id).await?;
        let mut entry = rivals::player_entry(id, first.as_deref(), username.as_deref());
        entry = with_userpic(entry, username.as_deref());
        if let Some(look) = look {
            entry["look"] = look;
        }
        members.push(entry);
    }
    Ok(json!({
        "id": squad.id,
        "leader_id": squad.leader_id.to_string(),
        "members": members,
    }))
}

/// Invites a player sent that are still open, counted against the squad's size
async fn open_invites(db: &PgPool, from_id: i64) -> Result<i64> {
    let row = sqlx::query(
        "SELECT COUNT(*)::bigint AS c FROM squad_invites WHERE from_id=$1 AND expires_at>$2",
    )
    .bind(from_id)
    .bind(now() * 1000)
    .fetch_one(db)
    .await?;
    Ok(row.try_get("c")?)
}

/// Takes a player out of their squad: the next member leads, a squad of one dissolves.
/// Returns the squad they were in.
async fn squad_leave(db: &PgPool, user_id: i64) -> Result<Option<String>> {
    let Some(squad) = squad_of(db, user_id).await? else {
        return Ok(None);
    };
    sqlx::query("DELETE FROM squad_members WHERE squad_id=$1 AND user_id=$2")
        .bind(&squad.id)
        .bind(user_id)
        .execute(db)
        .await?;
    let left = squad_members(db, &squad.id).await?;
    if left.len() < 2 {
        sqlx::query("DELETE FROM squads WHERE id=$1")
            .bind(&squad.id)
            .execute(db)
            .await?;
    } else if squad.leader_id == user_id {
        sqlx::query("UPDATE squads SET leader_id=$1 WHERE id=$2")
            .bind(left[0])
            .bind(&squad.id)
            .execute(db)
            .await?;
    }
    Ok(Some(squad.id))
}

/// Creates the squad a link owner or invite sender would lead, unless it exists
async fn squad_ensure(db: &PgPool, leader_id: i64) -> Result<SquadRow> {
    if let Some(squad) = squad_of(db, leader_id).await? {
        return Ok(squad);
    }
    let id = squad_token("sq", 10);
    sqlx::query("INSERT INTO squads (id, leader_id, created_at) VALUES ($1,$2,$3)")
        .bind(&id)
        .bind(leader_id)
        .bind(now())
        .execute(db)
        .await?;
    sqlx::query("INSERT INTO squad_members (squad_id, user_id, joined_at) VALUES ($1,$2,$3)")
        .bind(&id)
        .bind(leader_id)
        .bind(now())
        .execute(db)
        .await?;
    Ok(SquadRow { id, leader_id })
}

/// Adds a player to a squad, leaving whatever squad they were in first
async fn squad_join_member(db: &PgPool, squad: &SquadRow, user_id: i64) -> Result<()> {
    sqlx::query("INSERT INTO squad_members (squad_id, user_id, joined_at) VALUES ($1,$2,$3)")
        .bind(&squad.id)
        .bind(user_id)
        .bind(now())
        .execute(db)
        .await?;
    Ok(())
}

async fn squad_state_json(state: &AppState, user_id: i64) -> Result<Value> {
    let db = &state.db;
    let t = now() * 1000;
    sqlx::query("DELETE FROM squad_invites WHERE expires_at <= $1")
        .bind(t)
        .execute(db)
        .await?;
    sqlx::query("DELETE FROM squad_links WHERE expires_at <= $1")
        .bind(t)
        .execute(db)
        .await?;
    let squad = match squad_of(db, user_id).await? {
        Some(squad) => Some(squad_json(state, &squad).await?),
        None => None,
    };
    let mut invites = Vec::new();
    for row in sqlx::query(
        "SELECT id, from_id, expires_at FROM squad_invites WHERE to_id=$1 AND expires_at>$2 ORDER BY expires_at",
    )
    .bind(user_id)
    .bind(t)
    .fetch_all(db)
    .await?
    {
        invites.push(json!({
            "id": row.try_get::<String, _>("id")?,
            "from": friend_json(state, row.try_get("from_id")?).await?,
            "expires_at": row.try_get::<i64, _>("expires_at")?,
        }));
    }
    let mut outgoing = Vec::new();
    for row in sqlx::query(
        "SELECT id, to_id, expires_at FROM squad_invites WHERE from_id=$1 AND expires_at>$2 ORDER BY expires_at",
    )
    .bind(user_id)
    .bind(t)
    .fetch_all(db)
    .await?
    {
        outgoing.push(json!({
            "id": row.try_get::<String, _>("id")?,
            "to_id": row.try_get::<i64, _>("to_id")?.to_string(),
            "expires_at": row.try_get::<i64, _>("expires_at")?,
        }));
    }
    Ok(json!({
        "you": user_id.to_string(),
        "squad": squad,
        "invites": invites,
        "outgoing": outgoing,
    }))
}

/// Pushes everyone's current squad to them; null for a player who just lost theirs
async fn push_squad(state: &AppState, user_ids: &[i64]) -> Result<()> {
    for &id in user_ids {
        let squad = match squad_of(&state.db, id).await? {
            Some(squad) => squad_json(state, &squad).await?,
            None => Value::Null,
        };
        state
            .squad_hub
            .send(id, &json!({"type": "squad", "squad": squad}));
    }
    Ok(())
}

fn push_invite_gone(state: &AppState, invite_id: &str, from: i64, to: i64, reason: &str) {
    let message = json!({"type": "invite_gone", "invite_id": invite_id, "reason": reason});
    state.squad_hub.send(from, &message);
    state.squad_hub.send(to, &message);
}

/// Tells a player's friends that they came online or went
async fn push_presence(state: &AppState, user_id: i64, online: bool) -> Result<()> {
    let rows = sqlx::query("SELECT friend_id FROM friendships WHERE user_id=$1")
        .bind(user_id)
        .fetch_all(&state.db)
        .await?;
    let (_, in_raid) = state.presence_of(user_id, now());
    let message = json!({
        "type": "presence",
        "friend_id": user_id.to_string(),
        "online": online,
        "in_raid": online && in_raid,
    });
    for row in rows {
        state.squad_hub.send(row.try_get("friend_id")?, &message);
    }
    Ok(())
}

async fn ep_squad_state(state: &AppState, init_data: &Value) -> Result<Value> {
    squad_state_json(state, user_id(init_data)).await
}

async fn ep_squad_invite(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let me = user_id(init_data);
    let friend_id =
        id_of(data, "friend_id").ok_or_else(|| api_err("NOT_FRIENDS", "Unknown friend"))?;
    if friend_id == me || !are_friends(&state.db, me, friend_id).await? {
        return Err(api_err("NOT_FRIENDS", "Not friends"));
    }
    if !state.presence_of(friend_id, now()).0 {
        return Err(api_err("NOT_ONLINE", "Friend is offline"));
    }
    let squad = squad_of(&state.db, me).await?;
    if let Some(squad) = &squad
        && squad.leader_id != me
    {
        return Err(api_err("NOT_LEADER", "Only the leader invites"));
    }
    if let Some(squad) = &squad
        && squad_members(&state.db, &squad.id)
            .await?
            .contains(&friend_id)
    {
        return Err(api_err("ALREADY_IN_SQUAD", "Already in the squad"));
    }
    let expires = expires_in(INVITE_TTL_MS);
    let existing = sqlx::query("SELECT id FROM squad_invites WHERE from_id=$1 AND to_id=$2")
        .bind(me)
        .bind(friend_id)
        .fetch_optional(&state.db)
        .await?;
    let id = match existing {
        Some(row) => {
            let id: String = row.get("id");
            sqlx::query("UPDATE squad_invites SET expires_at=$1 WHERE id=$2")
                .bind(expires)
                .bind(&id)
                .execute(&state.db)
                .await?;
            id
        }
        None => {
            let members = match &squad {
                Some(squad) => squad_members(&state.db, &squad.id).await?.len() as i64,
                None => 1,
            };
            if members + open_invites(&state.db, me).await? >= SQUAD_SIZE {
                return Err(api_err("SQUAD_FULL", "Squad is full"));
            }
            let id = squad_token("inv", 10);
            sqlx::query(
                "INSERT INTO squad_invites (id, from_id, to_id, expires_at) VALUES ($1,$2,$3,$4)",
            )
            .bind(&id)
            .bind(me)
            .bind(friend_id)
            .bind(expires)
            .execute(&state.db)
            .await?;
            id
        }
    };
    state.squad_hub.send(
        friend_id,
        &json!({
            "type": "invite",
            "invite": {"id": id, "from": friend_json(state, me).await?, "expires_at": expires},
        }),
    );
    Ok(json!({"id": id, "to_id": friend_id.to_string(), "expires_at": expires}))
}

async fn ep_squad_respond(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let me = user_id(init_data);
    let invite_id = data
        .get("invite_id")
        .and_then(Value::as_str)
        .unwrap_or_default();
    let accept = data.get("accept").and_then(Value::as_bool).unwrap_or(false);
    let row = sqlx::query("SELECT from_id FROM squad_invites WHERE id=$1 AND to_id=$2")
        .bind(invite_id)
        .bind(me)
        .fetch_optional(&state.db)
        .await?;
    let Some(row) = row else {
        return Err(api_err("INVITE_EXPIRED", "No such invite"));
    };
    let from: i64 = row.get("from_id");
    sqlx::query("DELETE FROM squad_invites WHERE id=$1")
        .bind(invite_id)
        .execute(&state.db)
        .await?;
    if !accept {
        push_invite_gone(state, invite_id, from, me, "declined");
        return Ok(json!({"squad": null}));
    }
    if !state.presence_of(from, now()).0 {
        push_invite_gone(state, invite_id, from, me, "expired");
        return Err(api_err("INVITE_EXPIRED", "Inviter is offline"));
    }
    let mut squad = squad_of(&state.db, from).await?;
    if let Some(leader) = &squad
        && leader.leader_id != from
    {
        push_invite_gone(state, invite_id, from, me, "expired");
        return Err(api_err("INVITE_EXPIRED", "Inviter is no longer the leader"));
    }
    if let Some(squad) = &squad
        && squad_members(&state.db, &squad.id).await?.contains(&me)
    {
        return Ok(json!({"squad": squad_json(state, squad).await?}));
    }
    let members = match &squad {
        Some(squad) => squad_members(&state.db, &squad.id).await?.len() as i64,
        None => 1,
    };
    if members + open_invites(&state.db, from).await? >= SQUAD_SIZE {
        return Err(api_err("SQUAD_FULL", "Squad is full"));
    }
    let old = squad_leave(&state.db, me).await?;
    let mut touched: Vec<i64> = vec![from, me];
    if let Some(squad_id) = old {
        touched.extend(squad_members(&state.db, &squad_id).await?);
    }
    squad = Some(match squad {
        Some(squad) => squad,
        None => squad_ensure(&state.db, from).await?,
    });
    let squad = squad.unwrap();
    squad_join_member(&state.db, &squad, me).await?;
    push_invite_gone(state, invite_id, from, me, "accepted");
    push_squad(state, &touched).await?;
    Ok(json!({"squad": squad_json(state, &squad).await?}))
}

async fn ep_squad_leave(state: &AppState, init_data: &Value) -> Result<Value> {
    let me = user_id(init_data);
    let Some(squad) = squad_of(&state.db, me).await? else {
        return Err(api_err("NOT_IN_SQUAD", "Not in a squad"));
    };
    let members = squad_members(&state.db, &squad.id).await?;
    squad_leave(&state.db, me).await?;
    push_squad(state, &members).await?;
    Ok(json!({}))
}

async fn ep_squad_kick(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let me = user_id(init_data);
    let member_id =
        id_of(data, "member_id").ok_or_else(|| api_err("NOT_IN_SQUAD", "Unknown member"))?;
    let Some(squad) = squad_of(&state.db, me).await? else {
        return Err(api_err("NOT_IN_SQUAD", "Not in a squad"));
    };
    if squad.leader_id != me {
        return Err(api_err("NOT_LEADER", "Only the leader kicks"));
    }
    let members = squad_members(&state.db, &squad.id).await?;
    if member_id == me || !members.contains(&member_id) {
        return Err(api_err("NOT_IN_SQUAD", "Not a member"));
    }
    squad_leave(&state.db, member_id).await?;
    push_squad(state, &members).await?;
    let squad = match squad_of(&state.db, me).await? {
        Some(squad) => squad_json(state, &squad).await?,
        None => Value::Null,
    };
    Ok(json!({"squad": squad}))
}

async fn ep_squad_link(state: &AppState, init_data: &Value) -> Result<Value> {
    let me = user_id(init_data);
    if let Some(squad) = squad_of(&state.db, me).await?
        && squad.leader_id != me
    {
        return Err(api_err("NOT_LEADER", "Only the leader shares a link"));
    }
    let t = now() * 1000;
    let expires = expires_in(SQUAD_LINK_TTL_MS);
    let code = match sqlx::query("SELECT code FROM squad_links WHERE user_id=$1 AND expires_at>$2")
        .bind(me)
        .bind(t)
        .fetch_optional(&state.db)
        .await?
    {
        Some(row) => {
            let code: String = row.get("code");
            sqlx::query("UPDATE squad_links SET expires_at=$1 WHERE user_id=$2")
                .bind(expires)
                .bind(me)
                .execute(&state.db)
                .await?;
            code
        }
        None => {
            let code = squad_token("", 8);
            sqlx::query(
                "INSERT INTO squad_links (user_id, code, expires_at) VALUES ($1,$2,$3) ON CONFLICT (user_id) DO UPDATE SET code=$2, expires_at=$3",
            )
            .bind(me)
            .bind(&code)
            .bind(expires)
            .execute(&state.db)
            .await?;
            code
        }
    };
    Ok(json!({"code": code, "expires_at": expires}))
}

async fn ep_squad_join(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let me = user_id(init_data);
    let code = data.get("code").and_then(Value::as_str).unwrap_or_default();
    let row = sqlx::query("SELECT user_id, expires_at FROM squad_links WHERE code=$1")
        .bind(code)
        .fetch_optional(&state.db)
        .await?;
    let Some(row) = row else {
        return Err(api_err("INVITE_EXPIRED", "Unknown link"));
    };
    let owner: i64 = row.get("user_id");
    if row.get::<i64, _>("expires_at") <= now() * 1000 {
        return Err(api_err("INVITE_EXPIRED", "Link expired"));
    }
    if owner == me {
        return Err(api_err("ALREADY_IN_SQUAD", "This is your own link"));
    }
    if !state.presence_of(owner, now()).0 {
        return Err(api_err("INVITE_EXPIRED", "The host is offline"));
    }
    let mut squad = squad_of(&state.db, owner).await?;
    if let Some(leader) = &squad
        && leader.leader_id != owner
    {
        return Err(api_err(
            "INVITE_EXPIRED",
            "The host no longer leads a squad",
        ));
    }
    if let Some(squad) = &squad
        && squad_members(&state.db, &squad.id).await?.contains(&me)
    {
        return Ok(json!({"squad": squad_json(state, squad).await?}));
    }
    if let Some(squad) = &squad {
        let members = squad_members(&state.db, &squad.id).await?.len() as i64;
        if members + open_invites(&state.db, owner).await? >= SQUAD_SIZE {
            return Err(api_err("SQUAD_FULL", "Squad is full"));
        }
    }
    let old = squad_leave(&state.db, me).await?;
    let mut touched: Vec<i64> = vec![owner, me];
    if let Some(squad_id) = old {
        touched.extend(squad_members(&state.db, &squad_id).await?);
    }
    squad = Some(match squad {
        Some(squad) => squad,
        None => squad_ensure(&state.db, owner).await?,
    });
    let squad = squad.unwrap();
    squad_join_member(&state.db, &squad, me).await?;
    // The two players are friends from now on, so they find each other in the list later
    make_friends(&state.db, me, owner).await?;
    push_squad(state, &touched).await?;
    Ok(json!({"squad": squad_json(state, &squad).await?}))
}

/// Joins a friend's squad from the friends list, creating one they lead when they have none:
/// the way into their lobby and game without an invite
async fn ep_squad_join_friend(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let me = user_id(init_data);
    let friend_id =
        id_of(data, "friend_id").ok_or_else(|| api_err("NOT_FRIENDS", "Unknown friend"))?;
    if friend_id == me || !are_friends(&state.db, me, friend_id).await? {
        return Err(api_err("NOT_FRIENDS", "Not friends"));
    }
    if !state.presence_of(friend_id, now()).0 {
        return Err(api_err("NOT_ONLINE", "Friend is offline"));
    }
    let mut squad = squad_of(&state.db, friend_id).await?;
    if let Some(squad) = &squad {
        if squad_members(&state.db, &squad.id).await?.contains(&me) {
            return Ok(json!({"squad": squad_json(state, squad).await?}));
        }
        let members = squad_members(&state.db, &squad.id).await?.len() as i64;
        if members + open_invites(&state.db, squad.leader_id).await? >= SQUAD_SIZE {
            return Err(api_err("SQUAD_FULL", "Squad is full"));
        }
    }
    let old = squad_leave(&state.db, me).await?;
    let mut touched: Vec<i64> = vec![friend_id, me];
    if let Some(squad_id) = old {
        touched.extend(squad_members(&state.db, &squad_id).await?);
    }
    squad = Some(match squad {
        Some(squad) => squad,
        None => squad_ensure(&state.db, friend_id).await?,
    });
    let squad = squad.unwrap();
    squad_join_member(&state.db, &squad, me).await?;
    push_squad(state, &touched).await?;
    Ok(json!({"squad": squad_json(state, &squad).await?}))
}

/// A room code is short and plain, so it can be read out over a call
fn valid_room(s: &str) -> bool {
    let b = s.as_bytes();
    (4..=12).contains(&b.len()) && b.iter().all(|c| c.is_ascii_alphanumeric())
}

fn room_of(data: &Value) -> Result<String> {
    let room = data
        .get("room")
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_ascii_uppercase();
    if !valid_room(&room) {
        return Err(api_err("INVALID_INPUT", "Invalid input"));
    }
    Ok(room)
}

/// Where a player stands and how they look, as a grove call sends it
fn grove_spot(data: &Value) -> (f64, f64, Value) {
    let x = data
        .get("x")
        .and_then(Value::as_f64)
        .unwrap_or(0.0)
        .clamp(0.0, 100000.0);
    let y = data
        .get("y")
        .and_then(Value::as_f64)
        .unwrap_or(0.0)
        .clamp(0.0, 100000.0);
    // Only the three colours the game draws are kept, each short enough for a colour code
    let raw_look = data.get("look");
    let colour = |key: &str| {
        raw_look
            .and_then(|l| l.get(key))
            .and_then(Value::as_str)
            .unwrap_or("")
            .chars()
            .take(9)
            .collect::<String>()
    };
    (
        x,
        y,
        json!({"shirt": colour("shirt"), "skin": colour("skin"), "hair": colour("hair")}),
    )
}

/// Joins a shared grove where the player stands: the presence row is what friends in the room see
async fn ep_grove_join(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    upsert_account(&state.db, user_of(init_data)).await?;
    let room = room_of(data)?;
    let (x, y, look) = grove_spot(data);
    sqlx::query("INSERT INTO grove_presence (room, user_id, x, y, look, updated_at) VALUES ($1,$2,$3,$4,$5,$6)
        ON CONFLICT (room, user_id) DO UPDATE SET x=EXCLUDED.x, y=EXCLUDED.y, look=EXCLUDED.look, updated_at=EXCLUDED.updated_at")
        .bind(&room).bind(uid).bind(x).bind(y).bind(look).bind(now()).execute(&state.db).await?;
    Ok(json!({"room": room}))
}

/// Publishes where the player is in the shared grove
async fn ep_grove_move(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let room = room_of(data)?;
    let (x, y, look) = grove_spot(data);
    // An upsert, so a player whose join was lost (or swept after an hour) shows up again
    sqlx::query(
        "INSERT INTO grove_presence (room, user_id, x, y, look, updated_at) VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (room, user_id) DO UPDATE SET x=EXCLUDED.x, y=EXCLUDED.y, look=EXCLUDED.look, updated_at=EXCLUDED.updated_at",
    )
    .bind(&room)
    .bind(uid)
    .bind(x)
    .bind(y)
    .bind(look)
    .bind(now())
    .execute(&state.db)
    .await?;
    Ok(json!({}))
}

/// Leaves a shared grove, so friends stop seeing the player at once
async fn ep_grove_leave(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let room = room_of(data)?;
    sqlx::query("DELETE FROM grove_presence WHERE room=$1 AND user_id=$2")
        .bind(&room)
        .bind(uid)
        .execute(&state.db)
        .await?;
    Ok(json!({}))
}

/// The other players seen in the room lately; the game sends a heartbeat every few seconds, so a
/// player gone quiet for 20 seconds has closed the game without leaving
async fn ep_grove_world(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let room = room_of(data)?;
    let t = now();
    let _ = sqlx::query("DELETE FROM grove_presence WHERE updated_at < $1")
        .bind(t - 3600)
        .execute(&state.db)
        .await;
    let rows = sqlx::query("SELECT p.user_id, p.x, p.y, p.look, p.updated_at, a.first_name, a.username FROM grove_presence p LEFT JOIN accounts a ON a.user_id=p.user_id WHERE p.room=$1 AND p.updated_at >= $2 AND p.user_id <> $3 AND p.look IS NOT NULL ORDER BY p.updated_at DESC LIMIT 12")
        .bind(&room).bind(t - 20).bind(uid).fetch_all(&state.db).await?;
    let mut players = Vec::new();
    for r in rows {
        players.push(json!({
            "id": r.try_get::<i64,_>("user_id")?,
            "first_name": r.try_get::<Option<String>,_>("first_name")?.unwrap_or_default(),
            "username": r.try_get::<Option<String>,_>("username")?,
            "x": r.try_get::<f64,_>("x")?,
            "y": r.try_get::<f64,_>("y")?,
            "look": r.try_get::<Option<Value>,_>("look")?,
            "updated_at": r.try_get::<i64,_>("updated_at")?
        }));
    }
    Ok(json!({"players": players}))
}

fn json_size(v: &Value) -> usize {
    serde_json::to_vec(v).map(|b| b.len()).unwrap_or(usize::MAX)
}

/// A dotted IPv4 address as the hacker game shows it (`10.0.0.1`), without leading zeros
fn valid_ipv4(s: &str) -> bool {
    let parts: Vec<&str> = s.split('.').collect();
    parts.len() == 4
        && parts.iter().all(|p| {
            !p.is_empty()
                && p.len() <= 3
                && p.bytes().all(|b| b.is_ascii_digit())
                && (p.len() == 1 || !p.starts_with('0'))
                && p.parse::<u16>().is_ok_and(|n| n <= 255)
        })
}

fn valid_mode_name(s: &str) -> bool {
    let b = s.as_bytes();
    !b.is_empty()
        && b.len() <= 40
        && b.iter()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || *c == b'_' || *c == b'-')
}

async fn ep_telemetry_report(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    upsert_account(&state.db, user_of(init_data)).await?;
    let Some(modes) = data.get("modes").and_then(Value::as_array) else {
        return Err(api_err("INVALID_INPUT", "Invalid input"));
    };
    let day = chrono_like_utc_day(now());
    let mut upserted = 0i64;
    for m in modes.iter().take(100) {
        let Some(mode) = m.get("mode").and_then(Value::as_str) else {
            continue;
        };
        if !valid_mode_name(mode) {
            continue;
        }
        let sessions = m
            .get("sessions")
            .and_then(Value::as_i64)
            .unwrap_or(0)
            .clamp(0, 1_000_000);
        let total_ms = m
            .get("total_ms")
            .and_then(Value::as_i64)
            .unwrap_or(0)
            .clamp(0, 31_536_000_000i64); // <= 365 days
        let last_at = m
            .get("last_at")
            .and_then(Value::as_i64)
            .unwrap_or(0)
            .clamp(0, now() + 86_400);
        if sessions == 0 && total_ms == 0 {
            continue;
        }

        // read old totals to compute delta for daily rollup
        let old = sqlx::query(
            "SELECT sessions, total_ms FROM mode_telemetry WHERE user_id=$1 AND mode=$2",
        )
        .bind(uid)
        .bind(mode)
        .fetch_optional(&state.db)
        .await?;
        let (old_sessions, old_total_ms) = if let Some(r) = old {
            (
                r.try_get::<i64, _>("sessions").unwrap_or(0),
                r.try_get::<i64, _>("total_ms").unwrap_or(0),
            )
        } else {
            (0, 0)
        };

        let new_sessions = sessions.max(old_sessions);
        let new_total_ms = total_ms.max(old_total_ms);
        let delta_sessions = (new_sessions - old_sessions).max(0);
        let delta_ms = (new_total_ms - old_total_ms).max(0);

        sqlx::query("INSERT INTO mode_telemetry (user_id, mode, sessions, total_ms, last_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6)
            ON CONFLICT (user_id, mode) DO UPDATE SET sessions=GREATEST(mode_telemetry.sessions, EXCLUDED.sessions), total_ms=GREATEST(mode_telemetry.total_ms, EXCLUDED.total_ms), last_at=GREATEST(mode_telemetry.last_at, EXCLUDED.last_at), updated_at=EXCLUDED.updated_at")
            .bind(uid).bind(mode).bind(new_sessions).bind(new_total_ms).bind(last_at).bind(now()).execute(&state.db).await?;

        if delta_sessions > 0 || delta_ms > 0 {
            let is_new_user_today = old_sessions == 0 && old_total_ms == 0;
            // For simplicity count user in daily row if they reported any delta and had no prior row; approximate.
            let user_inc = if is_new_user_today { 1i64 } else { 0i64 };
            sqlx::query("INSERT INTO mode_telemetry_daily (day, mode, sessions, total_ms, users) VALUES ($1::date,$2,$3,$4,$5)
                ON CONFLICT (day, mode) DO UPDATE SET sessions=mode_telemetry_daily.sessions+EXCLUDED.sessions, total_ms=mode_telemetry_daily.total_ms+EXCLUDED.total_ms, users=mode_telemetry_daily.users+EXCLUDED.users")
                .bind(&day).bind(mode).bind(delta_sessions).bind(delta_ms).bind(user_inc).execute(&state.db).await?;
        }
        upserted += 1;
    }
    Ok(json!({"ok": true, "upserted": upserted}))
}

fn chrono_like_utc_day(ts: i64) -> String {
    // format YYYY-MM-DD from unix seconds (UTC)
    let days = ts.div_euclid(86_400);
    // civil_from_days (algorithm from Howard Hinnant)
    let z = days + 719468;
    let era = if z >= 0 { z } else { z - 146096 } / 146097;
    let doe = (z - era * 146097) as u32;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as i64;
    let m = if mp < 10 {
        mp as i64 + 3
    } else {
        mp as i64 - 9
    };
    let year = y + if m <= 2 { 1 } else { 0 };
    format!("{:04}-{:02}-{:02}", year, m, d)
}

async fn ep_admin_stats(state: &AppState, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    if !state.cfg.admin_ids.contains(&uid) {
        return Err(api_err("FORBIDDEN", "Admins only"));
    }
    let totals = sqlx::query("SELECT (SELECT COUNT(*) FROM accounts) AS accounts, (SELECT COUNT(*) FROM purchases) AS purchases, (SELECT COALESCE(SUM(stars),0) FROM purchases) AS stars, (SELECT COUNT(*) FROM accounts WHERE pro_until > $1) AS pro,
        (SELECT COUNT(*) FROM accounts WHERE first_seen >= $2) AS accounts_7d, (SELECT COUNT(*) FROM accounts WHERE first_seen >= $3) AS accounts_30d,
        (SELECT COALESCE(SUM(stars),0) FROM purchases WHERE created_at >= $3) AS stars_30d,
        (SELECT COALESCE(SUM(revives),0) FROM spends WHERE created_at >= $2) AS revives_spent_7d, (SELECT COALESCE(SUM(revives),0) FROM spends WHERE created_at >= $3) AS revives_spent_30d,
        (SELECT COUNT(*) FROM referrals) AS referrals, (SELECT COUNT(*) FROM referrals WHERE created_at >= $3) AS referrals_30d,
        (SELECT COUNT(*) FROM streaks WHERE expires_at > $1 AND streak > 0) AS active_streaks,
        (SELECT COUNT(DISTINCT chat_id) FROM game_sessions) AS group_chats, (SELECT COUNT(DISTINCT chat_id) FROM game_sessions WHERE created_at >= $2) AS group_chats_7d,
        (SELECT COUNT(DISTINCT user_id) FROM game_sessions WHERE created_at >= $2) AS group_players_7d")
        .bind(now()).bind(now() - 7*86_400).bind(now() - 30*86_400).fetch_one(&state.db).await?;

    let mode_rows = sqlx::query("SELECT mode, COALESCE(SUM(sessions),0)::bigint AS sessions, COALESCE(SUM(total_ms),0)::bigint AS total_ms, COUNT(DISTINCT user_id)::bigint AS users, COALESCE(MAX(last_at),0)::bigint AS last_at FROM mode_telemetry GROUP BY mode ORDER BY SUM(total_ms) DESC LIMIT 100")
        .fetch_all(&state.db).await.unwrap_or_default();
    let mut mode_stats: Vec<Value> = Vec::new();
    let mut total_play_ms: i64 = 0;
    let mut total_sessions: i64 = 0;
    for r in &mode_rows {
        let ms = r.try_get::<i64, _>("total_ms").unwrap_or(0);
        let sess = r.try_get::<i64, _>("sessions").unwrap_or(0);
        total_play_ms += ms;
        total_sessions += sess;
        mode_stats.push(json!({
            "mode": r.try_get::<String,_>("mode").unwrap_or_default(),
            "sessions": sess,
            "total_ms": ms,
            "users": r.try_get::<i64,_>("users").unwrap_or(0),
            "last_at": r.try_get::<i64,_>("last_at").unwrap_or(0),
        }));
    }

    let day_rows = sqlx::query("SELECT to_char(day, 'YYYY-MM-DD') AS day, COALESCE(SUM(sessions),0)::bigint AS sessions, COALESCE(SUM(total_ms),0)::bigint AS total_ms, COALESCE(SUM(users),0)::bigint AS users FROM mode_telemetry_daily WHERE day >= (CURRENT_DATE - INTERVAL '29 days')::date GROUP BY day ORDER BY day ASC")
        .fetch_all(&state.db).await.unwrap_or_default();
    let mut daily: Vec<Value> = Vec::new();
    for r in &day_rows {
        daily.push(json!({
            "day": r.try_get::<String,_>("day").unwrap_or_default(),
            "sessions": r.try_get::<i64,_>("sessions").unwrap_or(0),
            "total_ms": r.try_get::<i64,_>("total_ms").unwrap_or(0),
            "users": r.try_get::<i64,_>("users").unwrap_or(0),
        }));
    }

    let active_players_7d = sqlx::query(
        "SELECT COUNT(DISTINCT user_id)::bigint AS n FROM mode_telemetry WHERE last_at >= $1",
    )
    .bind(now() - 7 * 86_400)
    .fetch_one(&state.db)
    .await
    .ok()
    .and_then(|r| r.try_get::<i64, _>("n").ok())
    .unwrap_or(0);

    let signup_rows = sqlx::query("SELECT to_char(to_timestamp(first_seen::double precision) AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, COUNT(*)::bigint AS n FROM accounts WHERE first_seen >= $1 GROUP BY 1 ORDER BY 1")
        .bind(now() - 30*86_400).fetch_all(&state.db).await.unwrap_or_default();
    let mut signups = serde_json::Map::new();
    for r in &signup_rows {
        signups.insert(
            r.try_get::<String, _>("day").unwrap_or_default(),
            json!(r.try_get::<i64, _>("n").unwrap_or(0)),
        );
    }

    let group_rows = sqlx::query("SELECT game, COUNT(DISTINCT chat_id)::bigint AS chats, COUNT(DISTINCT user_id)::bigint AS players FROM group_scores GROUP BY game ORDER BY players DESC")
        .fetch_all(&state.db).await.unwrap_or_default();
    let mut group_games: Vec<Value> = Vec::new();
    for r in &group_rows {
        group_games.push(json!({
            "game": r.try_get::<String,_>("game").unwrap_or_default(),
            "chats": r.try_get::<i64,_>("chats").unwrap_or(0),
            "players": r.try_get::<i64,_>("players").unwrap_or(0),
        }));
    }

    let gift_rows = sqlx::query("SELECT code, COUNT(*)::bigint AS redeemed, COALESCE(SUM(revives),0)::bigint AS revives FROM gifts GROUP BY code ORDER BY redeemed DESC, code LIMIT 20")
        .fetch_all(&state.db).await.unwrap_or_default();
    let mut gifts: Vec<Value> = Vec::new();
    for r in &gift_rows {
        gifts.push(json!({
            "code": r.try_get::<String,_>("code").unwrap_or_default(),
            "redeemed": r.try_get::<i64,_>("redeemed").unwrap_or(0),
            "revives": r.try_get::<i64,_>("revives").unwrap_or(0),
        }));
    }

    let ww3 = json!({
        "totals": {
            "accounts": totals.try_get::<i64,_>("accounts")?,
            "accounts_7d": totals.try_get::<i64,_>("accounts_7d")?,
            "accounts_30d": totals.try_get::<i64,_>("accounts_30d")?,
            "purchases": totals.try_get::<i64,_>("purchases")?,
            "stars": totals.try_get::<i64,_>("stars")?,
            "stars_30d": totals.try_get::<i64,_>("stars_30d")?,
            "pro": totals.try_get::<i64,_>("pro")?,
            "revives_spent_7d": totals.try_get::<i64,_>("revives_spent_7d")?,
            "revives_spent_30d": totals.try_get::<i64,_>("revives_spent_30d")?,
            "referrals": totals.try_get::<i64,_>("referrals")?,
            "referrals_30d": totals.try_get::<i64,_>("referrals_30d")?,
            "active_streaks": totals.try_get::<i64,_>("active_streaks")?,
            "group_chats": totals.try_get::<i64,_>("group_chats")?,
            "group_chats_7d": totals.try_get::<i64,_>("group_chats_7d")?,
            "group_players_7d": totals.try_get::<i64,_>("group_players_7d")?,
            "active_players_7d": active_players_7d,
            "play_sessions": total_sessions,
            "play_time_ms": total_play_ms,
        },
        "signups": signups,
        "group_games": group_games,
        "gifts": gifts,
        "mode_stats": mode_stats,
        "play_daily": daily,
    });
    let ads = if state.cfg.litfass_feed_url.is_empty() {
        json!({"configured": false})
    } else {
        let base = state.cfg.litfass_feed_url.trim_end_matches('/');
        let stats_url = format!("{}/stats?token={}", base, state.cfg.litfass_stats_token);
        match state.http.get(&stats_url).timeout(ADS_TIMEOUT).send().await {
            Ok(r) => r.json().await.unwrap_or(json!({"configured":true})),
            Err(_) => json!({"configured":true,"error":"unavailable"}),
        }
    };
    Ok(json!({"ww3": ww3, "ads": ads, "generated_at": now()}))
}

async fn ep_rival(state: &AppState, name: &str, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    upsert_account(&state.db, user_of(init_data)).await?;
    rivals::endpoint(&state.db, name, uid, data).await
}

const GIFT_LOOK_CODES: [(&str, &str, &str); 4] = [
    ("shirt", "flamingo", "FLAMINGO"),
    ("shirtColor", "#00a8ff", "SKY"),
    ("shirtColor", "#fa983a", "ORANGE"),
    ("shirtColor", "#78909c", "SLATE"),
];

fn gift_code_for_look(part: &str, value: &str) -> Option<&'static str> {
    GIFT_LOOK_CODES
        .iter()
        .find(|(p, v, _)| *p == part && *v == value)
        .map(|(_, _, code)| *code)
}

fn is_giftable_look(part: &str, value: &str) -> bool {
    gift_code_for_look(part, value).is_some()
}

const GIFT_CODE_PREFIX: &str = "gift_";

fn valid_gift_code(code: &str) -> bool {
    (4..=24).contains(&code.len()) && code.bytes().all(|b| b.is_ascii_alphanumeric())
}

fn gift_code_from_param(param: &str) -> Option<&str> {
    param
        .strip_prefix(GIFT_CODE_PREFIX)
        .filter(|code| valid_gift_code(code))
}

fn new_gift_code() -> String {
    const ALPHABET: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    (0..12)
        .map(|_| ALPHABET[rand::random_range(0..ALPHABET.len())] as char)
        .collect()
}

fn gift_link(bot_username: &str, code: &str) -> Option<String> {
    (!bot_username.is_empty()).then(|| format!("https://t.me/{bot_username}?start=gift_{code}"))
}

async fn create_look_gift(
    db: &PgPool,
    from_user: i64,
    to_user: Option<i64>,
    part: &str,
    value: &str,
) -> Result<String> {
    for _ in 0..5 {
        let code = new_gift_code();
        let inserted: Option<String> = sqlx::query_scalar(
            "INSERT INTO look_gifts (code, from_user, to_user, part, value, created_at) \
             VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (code) DO NOTHING RETURNING code",
        )
        .bind(&code)
        .bind(from_user)
        .bind(to_user)
        .bind(part)
        .bind(value)
        .bind(now())
        .fetch_optional(db)
        .await?;
        if inserted.is_some() {
            return Ok(code);
        }
    }
    Err(anyhow!("could not allocate a gift code"))
}

fn gift_recipient(data: &Value) -> Result<Option<i64>> {
    match data.get("to") {
        None | Some(Value::Null) => Ok(None),
        Some(value) => rivals::parse_user_id(value)
            .map(Some)
            .ok_or_else(|| api_err("INVALID_INPUT", "Invalid recipient")),
    }
}

async fn ep_gift_look(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let part = data.get("part").and_then(Value::as_str).unwrap_or("");
    let value = data.get("value").and_then(Value::as_str).unwrap_or("");
    if !is_giftable_look(part, value) {
        return Err(api_err("UNKNOWN_LOOK", "That look cannot be gifted"));
    }
    let to_user = gift_recipient(data)?;
    upsert_account(&state.db, user_of(init_data)).await?;
    let code = create_look_gift(&state.db, uid, to_user, part, value).await?;
    Ok(json!({
        "code": code,
        "link": gift_link(&state.cfg.bot_username, &code),
    }))
}

async fn ep_claim_gift(state: &AppState, data: &Value, init_data: &Value) -> Result<Value> {
    let uid = user_id(init_data);
    let code = data.get("code").and_then(Value::as_str).unwrap_or("");
    if !valid_gift_code(code) {
        return Err(api_err(
            "GIFT_UNAVAILABLE",
            "That gift is gone or not yours",
        ));
    }
    upsert_account(&state.db, user_of(init_data)).await?;
    let row = sqlx::query(
        "UPDATE look_gifts SET claimed_at=$2, claimed_by=$3 \
         WHERE code=$1 AND claimed_at IS NULL AND (to_user IS NULL OR to_user=$3) \
         RETURNING part, value, from_user",
    )
    .bind(code)
    .bind(now())
    .bind(uid)
    .fetch_optional(&state.db)
    .await?;
    let Some(row) = row else {
        return Err(api_err(
            "GIFT_UNAVAILABLE",
            "That gift is gone or not yours",
        ));
    };
    Ok(json!({
        "status": "ok",
        "part": row.try_get::<String, _>("part")?,
        "value": row.try_get::<String, _>("value")?,
        "from": row.try_get::<i64, _>("from_user")?,
    }))
}

fn legal_message(name: &str, state: &AppState) -> String {
    let text = legal_text(name);
    if text.trim().is_empty() {
        return format!("See {}/legal/{}", state.cfg.app_url, name);
    }
    text
}

async fn handle_update(state: &AppState, update: &Value) {
    if let Some(q) = update.get("pre_checkout_query") {
        let id = q.get("id").cloned().unwrap_or(Value::Null);
        let answer = match check_pre_checkout(&state.db, q).await {
            Ok(()) => json!({"pre_checkout_query_id": id, "ok": true}),
            Err(reason) => {
                tracing::warn!(reason, "pre-checkout refused");
                json!({"pre_checkout_query_id": id, "ok": false, "error_message": reason})
            }
        };
        let _ = tg_call(state, "answerPreCheckoutQuery", &answer).await;
        return;
    }
    if let Some(q) = update.get("inline_query") {
        handle_inline(state, q).await;
        return;
    }
    if let Some(cq) = update.get("callback_query") {
        handle_callback(state, cq).await;
        return;
    }
    let Some(msg) = update.get("message") else {
        return;
    };
    let chat_id = msg
        .get("chat")
        .and_then(|c| c.get("id"))
        .and_then(Value::as_i64)
        .unwrap_or(0);
    if chat_id == 0 {
        return;
    }
    let from = msg.get("from").cloned().unwrap_or(json!({}));
    let uid = from.get("id").and_then(Value::as_i64).unwrap_or(chat_id);

    if let Some(payment) = msg.get("successful_payment") {
        handle_successful_payment(state, uid, &from, payment, msg).await;
        return;
    }

    let text = msg.get("text").and_then(Value::as_str).unwrap_or("");
    let (cmd, _args) = text.split_once(' ').unwrap_or((text, ""));
    let cmd = cmd.split('@').next().unwrap_or(cmd);

    match cmd {
        "/start" => {
            let arg = text.split_whitespace().nth(1).unwrap_or("");
            if let Some(code) = arg.strip_prefix(LOGIN_PREFIX) {
                start_login(state, chat_id, code).await;
                return;
            }
            if let Some(code) = gift_code_from_param(arg) {
                let _ = tg_send_message(
                    state,
                    chat_id,
                    "Open the gift in the game:",
                    Some(webapp_button(
                        "🎁 Open gift",
                        &format!("{}?startapp=gift_{}", state.cfg.app_url, code),
                    )),
                )
                .await;
                return;
            }
            if arg.starts_with("ref_") {
                // record referral/friendship
                let referrer: i64 = arg
                    .strip_prefix("ref_")
                    .and_then(|s| s.parse().ok())
                    .unwrap_or(0);
                if referrer > 0 && referrer != uid {
                    let _ = record_referral(state, referrer, uid).await;
                }
            }
            let _ = upsert_account(&state.db, &from).await;
            let welcome = "World War 3\n\nOpen the game to play. Use /login to sign in on the web.";
            let _ = tg_send_message(
                state,
                chat_id,
                welcome,
                Some(webapp_button("Play World War 3", &state.cfg.app_url)),
            )
            .await;
        }
        "/login" | "/webapp" => {
            let text = format!(
                "Open World War 3 here, or sign in on the web: open {}/login and tap \"Sign in with Telegram\".",
                state.cfg.app_url
            );
            let _ = tg_send_message(
                state,
                chat_id,
                &text,
                Some(webapp_button("Open World War 3", &state.cfg.app_url)),
            )
            .await;
        }
        "/impressum" | "/imprint" => {
            let _ = tg_send_message(state, chat_id, &legal_message("impressum", state), None).await;
        }
        "/datenschutz" | "/privacy" => {
            let _ =
                tg_send_message(state, chat_id, &legal_message("datenschutz", state), None).await;
        }
        "/agb" | "/terms" => {
            let _ = tg_send_message(state, chat_id, &legal_message("agb", state), None).await;
        }
        "/widerruf" | "/withdrawal" => {
            let _ = tg_send_message(state, chat_id, &legal_message("widerruf", state), None).await;
        }
        "/paysupport" => {
            let mut msg = "Support: see the legal pages on the website.".to_string();
            if !state.cfg.app_url.is_empty() {
                msg = format!("Support: {}/legal/imprint", state.cfg.app_url);
            }
            let _ = tg_send_message(state, chat_id, &msg, None).await;
        }
        "/invite" => {
            let link = format!("https://t.me/{}?start=ref_{}", state.cfg.bot_username, uid);
            let _ = tg_send_message(
                state,
                chat_id,
                &format!("Invite friends and earn revival tokens:\n{}", link),
                None,
            )
            .await;
        }
        "/reminders" => {
            let row = sqlx::query("SELECT muted FROM streaks WHERE user_id=$1")
                .bind(uid)
                .fetch_optional(&state.db)
                .await
                .ok()
                .flatten();
            let muted = row
                .and_then(|r| r.try_get::<bool, _>("muted").ok())
                .unwrap_or(false);
            let new_muted = !muted;
            let _ = sqlx::query("UPDATE streaks SET muted=$2, updated_at=$3 WHERE user_id=$1")
                .bind(uid)
                .bind(new_muted)
                .bind(now())
                .execute(&state.db)
                .await;
            let text = if new_muted {
                "Streak reminders muted."
            } else {
                "Streak reminders enabled."
            };
            let _ = tg_send_message(state, chat_id, text, None).await;
        }
        "/set_cmd" => {
            if state.cfg.admin_ids.contains(&uid) {
                apply_profile(state, Some(chat_id)).await;
                let _ = tg_send_message(state, chat_id, "Bot profile updated.", None).await;
            }
        }
        "/games" => {
            let _ = tg_send_message(
                state,
                chat_id,
                "Open a game from the menu in the app.",
                Some(webapp_button("Open World War 3", &state.cfg.app_url)),
            )
            .await;
        }
        "/top" => {
            let _ = tg_send_message(
                state,
                chat_id,
                "Group leaderboards are available in group chats.",
                None,
            )
            .await;
        }
        "/stats" if state.cfg.admin_ids.contains(&uid) => {
            let (revives, pro, _) = wallet(&state.db, uid).await.unwrap_or((0, false, None));
            let _ = tg_send_message(
                state,
                chat_id,
                &format!("Admin: wallet revives={} pro={}", revives, pro),
                None,
            )
            .await;
        }
        _ => {}
    }
}

/// Why a checkout must not go through, from what the bot knows about the invoice. `invoice` is the
/// stored (sku, stars) for the payload, `owned` whether the payer already has a one-time item.
fn pre_checkout_verdict(
    invoice: Option<(&str, i64)>,
    currency: &str,
    total: i64,
    owned: bool,
) -> std::result::Result<(), &'static str> {
    let Some((sku, stars)) = invoice else {
        return Err("This invoice is no longer valid. Please open the shop again.");
    };
    let Some(p) = product(sku) else {
        return Err("This item is no longer sold.");
    };
    if currency != "XTR" || total != stars {
        return Err("The price of this invoice does not match. Please open the shop again.");
    }
    if owned && (p.one_time || is_cosmetic(&p)) {
        return Err("You already own this item.");
    }
    Ok(())
}

/// Checks a pre-checkout query before Telegram takes the Stars: the invoice must be one the bot
/// issued, for the amount it asked, and a one-time item must not be bought twice (two invoice
/// links opened before paying either would otherwise both go through)
async fn check_pre_checkout(db: &PgPool, q: &Value) -> std::result::Result<(), &'static str> {
    const TRY_AGAIN: &str = "The shop is busy. Please try again in a moment.";
    let payload = q
        .get("invoice_payload")
        .and_then(Value::as_str)
        .unwrap_or("");
    let currency = q.get("currency").and_then(Value::as_str).unwrap_or("");
    let total = q.get("total_amount").and_then(Value::as_i64).unwrap_or(-1);
    let payer = q
        .get("from")
        .and_then(|f| f.get("id"))
        .and_then(Value::as_i64)
        .unwrap_or(0);
    let row = sqlx::query("SELECT sku, stars FROM invoices WHERE id=$1")
        .bind(payload)
        .fetch_optional(db)
        .await
        .map_err(|_| TRY_AGAIN)?;
    let invoice = match &row {
        Some(r) => Some((
            r.try_get::<String, _>("sku").map_err(|_| TRY_AGAIN)?,
            r.try_get::<i32, _>("stars").map_err(|_| TRY_AGAIN)? as i64,
        )),
        None => None,
    };
    let owned = match &invoice {
        Some((sku, _)) => {
            sqlx::query("SELECT 1 FROM purchases WHERE user_id=$1 AND sku=$2 LIMIT 1")
                .bind(payer)
                .bind(sku)
                .fetch_optional(db)
                .await
                .map_err(|_| TRY_AGAIN)?
                .is_some()
        }
        None => false,
    };
    pre_checkout_verdict(
        invoice.as_ref().map(|(sku, stars)| (sku.as_str(), *stars)),
        currency,
        total,
        owned,
    )
}

async fn record_referral(state: &AppState, referrer: i64, invitee: i64) -> Result<()> {
    // friendship both ways
    sqlx::query("INSERT INTO friendships (user_id, friend_id, created_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING").bind(referrer).bind(invitee).bind(now()).execute(&state.db).await?;
    sqlx::query("INSERT INTO friendships (user_id, friend_id, created_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING").bind(invitee).bind(referrer).bind(now()).execute(&state.db).await?;
    // referral reward only once per invitee
    let inserted = sqlx::query("INSERT INTO referrals (invitee_id, referrer_id, revives, created_at) VALUES ($1,$2,1,$3) ON CONFLICT DO NOTHING")
        .bind(invitee).bind(referrer).bind(now()).execute(&state.db).await?;
    if inserted.rows_affected() > 0 {
        // cap at 10
        let count: i64 =
            sqlx::query("SELECT COUNT(*)::bigint AS c FROM referrals WHERE referrer_id=$1")
                .bind(referrer)
                .fetch_one(&state.db)
                .await?
                .try_get("c")?;
        if count > 10 {
            sqlx::query("DELETE FROM referrals WHERE invitee_id=$1 AND referrer_id=$2")
                .bind(invitee)
                .bind(referrer)
                .execute(&state.db)
                .await?;
        }
    }
    Ok(())
}

async fn handle_successful_payment(
    state: &AppState,
    uid: i64,
    from: &Value,
    payment: &Value,
    msg: &Value,
) {
    let _ = upsert_account(&state.db, from).await;
    let charge_id = payment
        .get("telegram_payment_charge_id")
        .and_then(Value::as_str)
        .unwrap_or("");
    if charge_id.is_empty() {
        return;
    }
    let payload = payment
        .get("invoice_payload")
        .and_then(Value::as_str)
        .unwrap_or("");
    let total = payment
        .get("total_amount")
        .and_then(Value::as_i64)
        .unwrap_or(0);
    let provider = payment
        .get("provider_payment_charge_id")
        .and_then(Value::as_str);
    let is_recurring = payment
        .get("is_recurring")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    // find invoice
    let inv = sqlx::query("SELECT sku, user_id FROM invoices WHERE id=$1")
        .bind(payload)
        .fetch_optional(&state.db)
        .await
        .ok()
        .flatten();
    let sku = inv
        .as_ref()
        .and_then(|r| r.try_get::<String, _>("sku").ok())
        .unwrap_or_else(|| {
            // fallback: parse payload ww3:sku:uid:ts
            payload.split(':').nth(1).unwrap_or("").to_string()
        });
    let Some(p) = product(&sku) else {
        tracing::warn!(payload, "unknown sku in payment");
        return;
    };
    let booked = sqlx::query("INSERT INTO purchases (charge_id, provider_charge_id, user_id, sku, stars, invoice_id, revives, recurring, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (charge_id) DO NOTHING")
        .bind(charge_id).bind(provider).bind(uid).bind(p.sku).bind(total as i32).bind(payload).bind(p.revives as i32).bind(is_recurring).bind(now()).execute(&state.db).await;
    let Ok(res) = booked else {
        return;
    };
    if res.rows_affected() == 0 {
        return;
    }
    // grant pro
    if p.subscription {
        let exp = payment
            .get("subscription_expiration_date")
            .and_then(Value::as_i64)
            .unwrap_or(now() + 30 * 86400);
        let _ = sqlx::query(
            "UPDATE accounts SET pro_until = GREATEST(COALESCE(pro_until,0), $2) WHERE user_id=$1",
        )
        .bind(uid)
        .bind(exp)
        .execute(&state.db)
        .await;
    } else if p.pro_days > 0 {
        let until = now() + p.pro_days * 86400;
        let _ = sqlx::query(
            "UPDATE accounts SET pro_until = GREATEST(COALESCE(pro_until,0), $2) WHERE user_id=$1",
        )
        .bind(uid)
        .bind(until)
        .execute(&state.db)
        .await;
    }
    let _ = msg;
    let _ = tg_send_message(
        state,
        uid,
        &format!(
            "Payment received: {}. Thank you!",
            if lang_of(from) == "de" {
                p.de_title
            } else {
                p.title
            }
        ),
        None,
    )
    .await;
}

async fn handle_inline(state: &AppState, q: &Value) {
    let id = q.get("id").and_then(Value::as_str).unwrap_or("");
    let query = q
        .get("query")
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_lowercase();
    // minimal: offer webapp link
    let name = "World War 3";
    let results = json!([{
        "type":"article",
        "id":"play-ww3",
        "title": name,
        "description":"Open World War 3",
        "input_message_content": {"message_text": format!("Play World War 3: {}", state.cfg.app_url)},
        "reply_markup": {"inline_keyboard":[[{"text":"Play","url": state.cfg.app_url}]]}
    }]);
    let _ = query;
    let _ = tg_call(
        state,
        "answerInlineQuery",
        &json!({"inline_query_id": id, "results": results, "cache_time": 5}),
    )
    .await;
}

async fn handle_callback(state: &AppState, cq: &Value) {
    let id = cq.get("id").and_then(Value::as_str).unwrap_or("");
    // For group games, callback contains game_short_name
    if let Some(game) = cq.get("game_short_name").and_then(Value::as_str) {
        let from = cq.get("from").cloned().unwrap_or(json!({}));
        let uid = from.get("id").and_then(Value::as_i64).unwrap_or(0);
        let msg = cq.get("message").cloned().unwrap_or(json!({}));
        let chat_id = msg
            .get("chat")
            .and_then(|c| c.get("id"))
            .and_then(Value::as_i64)
            .unwrap_or(0);
        let message_id = msg.get("message_id").and_then(Value::as_i64).unwrap_or(0);
        // create session
        let mut bytes = [0u8; 16];
        rand::rng().fill_bytes(&mut bytes);
        let session = hex::encode(bytes);
        let first_name = from
            .get("first_name")
            .and_then(Value::as_str)
            .unwrap_or("Player");
        let lang = lang_of(&from);
        let _ = sqlx::query("INSERT INTO game_sessions (id,user_id,first_name,language,game,chat_id,message_id,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)")
            .bind(&session).bind(uid).bind(first_name).bind(&lang).bind(game).bind(chat_id).bind(message_id).bind(now()).execute(&state.db).await;
        let url = format!(
            "{}/play/{}?game_session={}",
            state.cfg.app_url, game, session
        );
        let _ = tg_call(
            state,
            "answerCallbackQuery",
            &json!({"callback_query_id": id, "url": url}),
        )
        .await;
        return;
    }
    let data = cq.get("data").and_then(Value::as_str).unwrap_or("");
    let from = cq.get("from").cloned().unwrap_or(json!({}));
    if let Some(text) = answer_login(state, data, &from).await {
        let _ = tg_call(
            state,
            "answerCallbackQuery",
            &json!({"callback_query_id": id, "text": text}),
        )
        .await;
        // The buttons go away, so the request cannot be confirmed twice from one message
        let msg = cq.get("message").cloned().unwrap_or(json!({}));
        let chat_id = msg.get("chat").and_then(|c| c.get("id")).cloned();
        let message_id = msg.get("message_id").cloned();
        if let (Some(chat_id), Some(message_id)) = (chat_id, message_id) {
            let _ = tg_call(
                state,
                "editMessageText",
                &json!({"chat_id": chat_id, "message_id": message_id, "text": text}),
            )
            .await;
        }
        return;
    }
    let _ = tg_call(
        state,
        "answerCallbackQuery",
        &json!({"callback_query_id": id}),
    )
    .await;
}

async fn apply_profile(state: &AppState, chat: Option<i64>) {
    let public = vec![
        json!({"command":"start","description":"Open World War 3"}),
        json!({"command":"login","description":"Sign in on the web"}),
        json!({"command":"invite","description":"Invite friends"}),
        json!({"command":"reminders","description":"Toggle streak reminders"}),
        json!({"command":"paysupport","description":"Support and legal"}),
    ];
    let _ = tg_call(state, "setMyCommands", &json!({"commands": public})).await;
    let _ = chat;
}

async fn poll_loop(state: AppState) {
    let mut offset: i64 = 0;
    let mut backoff = 1u64;
    tracing::info!("polling");
    loop {
        let url = format!(
            "https://api.telegram.org/bot{}/getUpdates?offset={offset}&timeout=25&allowed_updates=%5B%22message%22%2C%22pre_checkout_query%22%2C%22callback_query%22%2C%22inline_query%22%5D",
            state.cfg.token
        );
        match state.http.get(&url).send().await.map_err(redact) {
            Ok(resp) => match resp.json::<Value>().await.map_err(redact) {
                Ok(body) => {
                    backoff = 1;
                    if let Some(items) = body.get("result").and_then(Value::as_array) {
                        for upd in items {
                            if let Some(id) = upd.get("update_id").and_then(Value::as_i64) {
                                offset = offset.max(id + 1);
                            }
                            handle_update(&state, upd).await;
                        }
                    }
                }
                Err(e) => {
                    tracing::warn!(error=%e, "getUpdates json");
                    tokio::time::sleep(std::time::Duration::from_secs(backoff)).await;
                    backoff = (backoff * 2).min(60);
                }
            },
            Err(e) => {
                tracing::warn!(error=%e, "getUpdates");
                tokio::time::sleep(std::time::Duration::from_secs(backoff)).await;
                backoff = (backoff * 2).min(60);
            }
        }
    }
}

// ---------------------------------------------------------------------------------------------
// The squad socket: presence, relay and pushed squad events (docs/squad-api.md)

/// The close code the client treats as final: its hello was refused
const WS_UNAUTHORIZED: u16 = 4001;

fn ws_text(value: &Value) -> WsMessage {
    WsMessage::Text(value.to_string().into())
}

/// Forwards one relay frame to the sender's squad mates, or only to `to`
async fn relay_frame(state: &AppState, from: i64, value: &Value) {
    let Ok(Some(squad)) = squad_of(&state.db, from).await else {
        return;
    };
    let Ok(members) = squad_members(&state.db, &squad.id).await else {
        return;
    };
    let to = value
        .get("to")
        .and_then(Value::as_str)
        .and_then(|to| to.parse::<i64>().ok());
    let frame = json!({
        "type": "relay",
        "from": from.to_string(),
        "payload": value.get("payload").cloned().unwrap_or(Value::Null),
    });
    for member in members {
        if member == from || to.is_some_and(|to| to != member) {
            continue;
        }
        state.squad_hub.send(member, &frame);
    }
}

async fn ws_squad(ws: WebSocketUpgrade, State(state): State<AppState>) -> Response {
    ws.on_upgrade(move |socket| squad_socket(socket, state))
}

async fn squad_socket(mut socket: WebSocket, state: AppState) {
    // The first frame must be the hello with the Mini App's initData
    let mut you = None;
    while let Some(incoming) = socket.recv().await {
        let Ok(WsMessage::Text(text)) = incoming else {
            continue;
        };
        let Ok(value) = serde_json::from_str::<Value>(&text) else {
            continue;
        };
        if value.get("type").and_then(Value::as_str) != Some("hello") {
            continue;
        }
        // A Mini App launch signs the hello; a browser that logged in before sends its session
        let init_data = value.get("initData").and_then(Value::as_str).unwrap_or("");
        let session = value.get("session").and_then(Value::as_str).unwrap_or("");
        you = match verify_init_data(Some(init_data), &state.cfg.token) {
            Some(identity) => Some(user_id(&identity)),
            None => session_identity(&state, session)
                .await
                .ok()
                .flatten()
                .map(|identity| user_id(&identity)),
        };
        break;
    }
    let Some(you) = you else {
        let _ = socket
            .send(WsMessage::Close(Some(CloseFrame {
                code: WS_UNAUTHORIZED,
                reason: "unauthorized".into(),
            })))
            .await;
        return;
    };

    let (tx, mut rx) = tokio::sync::mpsc::unbounded_channel::<Value>();
    state.squad_hub.connect(you, tx.clone());
    let (_, in_raid) = state.presence_of(you, now());
    state.report_presence(you, in_raid, now());
    let _ = socket
        .send(ws_text(&json!({"type": "welcome", "you": you.to_string()})))
        .await;
    if let Err(error) = push_presence(&state, you, true).await {
        tracing::warn!(%error, "squad presence push failed");
    }

    // Relay frames are capped per second; excess frames are dropped, not the line
    let mut frame_second = now();
    let mut frames = 0u32;
    loop {
        tokio::select! {
            incoming = socket.recv() => {
                let Some(Ok(message)) = incoming else { break };
                let WsMessage::Text(text) = message else { continue };
                let Ok(value) = serde_json::from_str::<Value>(&text) else { continue };
                match value.get("type").and_then(Value::as_str) {
                    Some("ping") => {
                        let (_, in_raid) = state.presence_of(you, now());
                        state.report_presence(you, in_raid, now());
                        let _ = socket.send(ws_text(&json!({"type": "pong"}))).await;
                    }
                    Some("relay") => {
                        let second = now();
                        if second != frame_second {
                            frame_second = second;
                            frames = 0;
                        }
                        frames += 1;
                        if frames <= RELAY_PER_SECOND && text.len() <= RELAY_MAX_BYTES {
                            relay_frame(&state, you, &value).await;
                        }
                    }
                    _ => {}
                }
            }
            outgoing = rx.recv() => {
                let Some(message) = outgoing else { break };
                if socket.send(ws_text(&message)).await.is_err() { break; }
            }
        }
    }

    state.squad_hub.disconnect(you, &tx);
    let _ = push_presence(&state, you, false).await;
}

fn app(state: AppState) -> Router {
    Router::new()
        .route("/api/{name}", options(preflight).post(endpoint_handler))
        .route("/ws/squad", get(ws_squad))
        // No endpoint takes more than a cloud-save snapshot; refuse bigger bodies before reading them
        .layer(axum::extract::DefaultBodyLimit::max(MAX_BODY_BYTES))
        .with_state(state)
}

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::from_default_env()
                .add_directive("ww3_bot=info".parse().unwrap()),
        )
        .init();
    let cfg = Config::load()?;
    let db = PgPoolOptions::new()
        .max_connections(5)
        .connect(&cfg.database_url)
        .await
        .context("db connect")?;
    init_db(&db).await.context("init db")?;
    let http = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(40))
        .connect_timeout(std::time::Duration::from_secs(10))
        .build()?;
    let state = AppState::new(cfg.clone(), db, http);
    apply_profile(&state, None).await;

    let app = app(state.clone());

    let addr: SocketAddr = format!("0.0.0.0:{}", cfg.api_port).parse()?;
    let listener = TcpListener::bind(addr).await?;
    tracing::info!(%addr, "http listening");

    let server = axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    );
    tokio::select! {
        _ = server => { tracing::warn!("http server exited"); }
        _ = poll_loop(state) => { }
        _ = tokio::signal::ctrl_c() => { tracing::info!("shutdown"); }
    }
    Ok(())
}

#[cfg(test)]
mod tests;
