//! Player versus player (see docs/rivals-api.md): Beachhead raids on published bases and Hermit
//! Hackers hacks on published rigs. The game keeps its saves; the server keeps each player's latest
//! published snapshot, settles attacks against it, and keeps the logs the victims' clients apply.
//!
//! The pure helpers (input checks, shares, caps, wire shapes) come first and need no database; the
//! queries follow. An attack or hack is one row: opened by `*_attack`/`*_hack`, settled once by
//! `*_result`, which claims the open row with a single conditional UPDATE so a repeated result can
//! never pay twice.
//!
//! Wire rules the client (`src/lib/services/rivals.ts`) relies on: ids are strings, a player has a
//! non-empty `name`, times are milliseconds. Ids sent in are accepted as strings or numbers.

use anyhow::Result;
use rand::RngCore;
use serde_json::{Map, Value, json};
use sqlx::postgres::PgRow;
use sqlx::{PgConnection, PgPool, Row};

use crate::{api_err, hex, json_size, now, valid_ipv4};

/// How long an opened attack or hack may be settled, in seconds
pub const OPEN_FOR: i64 = 10 * 60;
/// The same attacker may not hit the same target again before this
pub const COOLDOWN: i64 = 3600;
/// A target nobody may hit after a successful raid or hack
pub const SHIELD: i64 = 4 * 3600;
/// Who hit the caller within this is listed first, and hitting back takes more
pub const REVENGE_WINDOW: i64 = 24 * 3600;
/// Settled lines older than this are deleted now and then
pub const KEEP_FOR: i64 = 30 * 86400;

/// Shares in percent
pub const RAID_SHARE: i64 = 20;
pub const RAID_REVENGE_SHARE: i64 = 30;
pub const HACK_SHARE: i64 = 10;
pub const HACK_REVENGE_SHARE: i64 = 15;
pub const HACK_CAP: i64 = 5000;

pub const MAX_RIVALS: i64 = 6;
pub const MAX_TARGETS: i64 = 8;
pub const MAX_LOG: i64 = 50;

/// Base layout limits, as the client checks them
pub const COLUMNS: i64 = 12;
pub const ROWS: i64 = 8;
pub const MAX_BUILDINGS: usize = 120;
/// A published base is a list of at most a few hundred buildings; anything far bigger is abuse
pub const MAX_BASE_BYTES: usize = 64 * 1024;
/// An avatar look is a handful of short fields
pub const MAX_LOOK_BYTES: usize = 4 * 1024;
pub const MAX_RESOURCE: i64 = 10_000_000;
pub const MAX_LEVEL: i64 = 99;
pub const MAX_BANK: i64 = 1_000_000_000;
pub const MAX_HACKS: i64 = 1_000_000;

pub const RESOURCES: [&str; 4] = ["wood", "stone", "iron", "gold"];

/// Wood, stone, iron and gold, in the order of RESOURCES
pub type Resources = [i64; 4];

fn invalid(message: &str) -> anyhow::Error {
    api_err("INVALID_INPUT", message)
}

// ---------------------------------------------------------------------------------------------
// Pure helpers

/// A JSON number (never a bool or a string)
fn number(value: &Value) -> Option<f64> {
    value.as_f64().filter(|n| n.is_finite())
}

/// A whole number in [low, high] (fractions are floored); with `clamp`, out of range is pulled in
pub fn whole(value: &Value, low: i64, high: i64, clamp: bool) -> Option<i64> {
    let n = number(value)?.floor();
    if clamp {
        return Some(n.clamp(low as f64, high as f64) as i64);
    }
    (n >= low as f64 && n <= high as f64).then_some(n as i64)
}

pub fn parse_ip(value: &Value) -> Option<String> {
    value.as_str().filter(|s| valid_ipv4(s)).map(str::to_string)
}

/// Whole amounts >= 0 for the four resources; missing ones are 0, huge ones are capped
pub fn parse_resources(value: &Value) -> Option<Resources> {
    let map = value.as_object()?;
    let mut out = [0; 4];
    for (slot, kind) in out.iter_mut().zip(RESOURCES) {
        let amount = match map.get(kind) {
            None | Some(Value::Null) => 0.0,
            Some(v) => number(v)?,
        };
        if amount < 0.0 {
            return None;
        }
        *slot = (amount.floor() as i64).min(MAX_RESOURCE);
    }
    Some(out)
}

pub fn resources_json(r: &Resources) -> Value {
    json!({"wood": r[0], "stone": r[1], "iron": r[2], "gold": r[3]})
}

/// Resources as stored in a jsonb column; anything unreadable counts as 0
fn resources_of(value: &Value) -> Resources {
    let mut out = [0; 4];
    for (slot, kind) in out.iter_mut().zip(RESOURCES) {
        *slot = value.get(kind).and_then(Value::as_i64).unwrap_or(0).max(0);
    }
    out
}

fn scale(value: &Value) -> Option<f64> {
    number(value).filter(|n| *n > 0.0 && *n <= 20.0)
}

/// Building and crystal kinds change with the game, so only their form is checked: `[a-z][a-z0-9-]{0,31}`
pub fn valid_kind(s: &str) -> bool {
    let b = s.as_bytes();
    (1..=32).contains(&b.len())
        && b[0].is_ascii_lowercase()
        && b.iter()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || *c == b'-')
}

/// How a building looks in its owner's base:
/// `hq|training|dojo|radar|bunker|warehouse-(wood|stone|iron|gold)-<digit>|house-<digit>`
pub fn valid_look_key(s: &str) -> bool {
    let one_digit = |rest: &str| rest.len() == 1 && rest.as_bytes()[0].is_ascii_digit();
    if matches!(s, "hq" | "training" | "dojo" | "radar" | "bunker") {
        return true;
    }
    if let Some(rest) = s.strip_prefix("house-") {
        return one_digit(rest);
    }
    if let Some(rest) = s.strip_prefix("warehouse-") {
        return RESOURCES.iter().any(|kind| {
            rest.strip_prefix(kind)
                .and_then(|r| r.strip_prefix('-'))
                .is_some_and(one_digit)
        });
    }
    false
}

/// One building with only the keys the contract knows, or None when anything is off
pub fn parse_building(value: &Value) -> Option<Value> {
    let map = value.as_object()?;
    let kind = map.get("kind")?.as_str().filter(|k| valid_kind(k))?;
    let x = map
        .get("x")?
        .as_i64()
        .filter(|x| (0..COLUMNS).contains(x))?;
    let y = map.get("y")?.as_i64().filter(|y| (0..ROWS).contains(y))?;
    let mut out = Map::new();
    out.insert("kind".into(), json!(kind));
    out.insert("x".into(), json!(x));
    out.insert("y".into(), json!(y));
    for key in ["hp_scale", "damage_scale"] {
        if let Some(v) = map.get(key) {
            out.insert(key.into(), json!(scale(v)?));
        }
    }
    if let Some(crystal) = map.get("crystal") {
        let crystal = crystal.as_object()?;
        let typ = crystal.get("type")?.as_str().filter(|t| valid_kind(t))?;
        let level = crystal
            .get("level")?
            .as_i64()
            .filter(|l| (1..=20).contains(l))?;
        out.insert("crystal".into(), json!({"type": typ, "level": level}));
    }
    // Optional, so a wrong one is left out instead of refusing the building
    if let Some(look) = map.get("look").and_then(Value::as_object)
        && let Some(key) = look
            .get("key")
            .and_then(Value::as_str)
            .filter(|k| valid_look_key(k))
        && let Some(level) = look
            .get("level")
            .and_then(Value::as_i64)
            .filter(|l| (1..=50).contains(l))
    {
        out.insert("look".into(), json!({"key": key, "level": level}));
    }
    Some(Value::Object(out))
}

/// A base reduced to the contract's keys: <= 120 valid buildings, exactly one "hq", small enough to store
pub fn parse_base(value: &Value) -> Option<Value> {
    let raw = value.get("buildings")?.as_array()?;
    if raw.is_empty() || raw.len() > MAX_BUILDINGS {
        return None;
    }
    let buildings = raw.iter().map(parse_building).collect::<Option<Vec<_>>>()?;
    let hqs = buildings.iter().filter(|b| b["kind"] == "hq").count();
    if hqs != 1 {
        return None;
    }
    let defense = match value.get("defense_scale") {
        None | Some(Value::Null) => 1.0,
        Some(v) => scale(v)?,
    };
    let base = json!({"buildings": buildings, "defense_scale": defense});
    (json_size(&base) <= MAX_BASE_BYTES).then_some(base)
}

/// The avatar as an opaque small object; the clients parse it themselves
pub fn parse_look(value: &Value) -> Option<Value> {
    (value.is_object() && json_size(value) <= MAX_LOOK_BYTES).then(|| value.clone())
}

#[derive(Debug, PartialEq)]
pub struct Rig {
    pub ip: String,
    pub bank: i64,
    pub firewall: i32,
    pub hacks: i32,
    pub look: Option<Value>,
}

/// `hackers_publish` input; refuses malformed input with INVALID_INPUT
pub fn parse_rig(data: &Value) -> Result<Rig> {
    let field = |key: &str, default: i64| data.get(key).cloned().unwrap_or(json!(default));
    let ip = parse_ip(data.get("ip").unwrap_or(&Value::Null));
    // A bank beyond the cap is pulled in, so a rich player can still publish
    let bank = whole(data.get("bank").unwrap_or(&Value::Null), 0, i64::MAX, false)
        .map(|b| b.min(MAX_BANK));
    let firewall = whole(&field("firewall", 1), 1, 10, false);
    let hacks = whole(&field("hacks", 0), 0, i64::MAX, false).map(|h| h.min(MAX_HACKS));
    let look = match data.get("look") {
        None | Some(Value::Null) => None,
        Some(v) => Some(parse_look(v).ok_or_else(|| invalid("Invalid look"))?),
    };
    match (ip, bank, firewall, hacks) {
        (Some(ip), Some(bank), Some(firewall), Some(hacks)) => Ok(Rig {
            ip,
            bank,
            firewall: firewall as i32,
            hacks: hacks as i32,
            look,
        }),
        _ => Err(invalid("Invalid rig")),
    }
}

#[derive(Debug, PartialEq)]
pub struct Published {
    pub base: Value,
    pub exposed: Resources,
    pub level: i32,
}

/// `beachhead_publish` input; refuses malformed input with INVALID_INPUT
pub fn parse_publish(data: &Value) -> Result<Published> {
    let base = data.get("base").and_then(parse_base);
    let exposed = data.get("exposed").and_then(parse_resources);
    let level = whole(data.get("level").unwrap_or(&json!(1)), 1, MAX_LEVEL, true);
    match (base, exposed, level) {
        (Some(base), Some(exposed), Some(level)) => Ok(Published {
            base,
            exposed,
            level: level as i32,
        }),
        _ => Err(invalid("Invalid base")),
    }
}

/// An attack or hack id as the client sends it back: a short string (a number is taken as its digits)
pub fn parse_id(value: &Value) -> Option<String> {
    let id = match value {
        Value::String(s) => s.clone(),
        Value::Number(n) => n.to_string(),
        _ => return None,
    };
    (!id.is_empty() && id.len() <= 64).then_some(id)
}

/// A player id as the client sends it back: the decimal string the server gave out, or a number
pub fn parse_user_id(value: &Value) -> Option<i64> {
    match value {
        Value::String(s) => {
            let b = s.as_bytes();
            let plain =
                (1..=19).contains(&b.len()) && b[0] != b'0' && b.iter().all(|c| c.is_ascii_digit());
            if plain { s.parse::<i64>().ok() } else { None }
        }
        Value::Number(n) => n.as_i64().filter(|n| *n > 0),
        _ => None,
    }
}

pub fn raid_loot(exposed: &Resources, revenge: bool) -> Resources {
    let share = if revenge {
        RAID_REVENGE_SHARE
    } else {
        RAID_SHARE
    };
    exposed.map(|amount| amount.max(0) * share / 100)
}

/// What a won raid takes: the quoted loot, but never more than the target still has exposed
pub fn capped_loot(quoted: &Resources, exposed: &Resources) -> Resources {
    std::array::from_fn(|i| quoted[i].min(exposed[i]).max(0))
}

pub fn steal_amount(bank: i64, revenge: bool) -> i64 {
    let share = if revenge {
        HACK_REVENGE_SHARE
    } else {
        HACK_SHARE
    };
    (bank.max(0) / 100 * share + bank.max(0) % 100 * share / 100).min(HACK_CAP)
}

pub fn new_id() -> String {
    let mut bytes = [0u8; 12];
    rand::rng().fill_bytes(&mut bytes);
    hex::encode(bytes)
}

/// A player as the logs and lists name them: id as a string, a name that is never empty
pub fn player_entry(user_id: i64, first_name: Option<&str>, username: Option<&str>) -> Value {
    let pick = |s: Option<&str>| {
        s.map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string)
    };
    let name = pick(first_name)
        .or_else(|| pick(username))
        .unwrap_or_else(|| "Player".to_string());
    json!({"id": user_id.to_string(), "name": name.chars().take(64).collect::<String>()})
}

/// Fields of a player object merged with more fields
fn with_player(player: Value, more: Value) -> Value {
    let mut out = player;
    if let (Some(out), Value::Object(more)) = (out.as_object_mut(), more) {
        out.extend(more);
    }
    out
}

pub fn rival_entry(
    user_id: i64,
    first_name: Option<&str>,
    username: Option<&str>,
    level: i32,
    base: Value,
    exposed: &Resources,
    revenge: bool,
) -> Value {
    with_player(
        player_entry(user_id, first_name, username),
        json!({
            "level": level,
            "base": base,
            "loot": resources_json(&raid_loot(exposed, revenge)),
            "revenge": revenge,
        }),
    )
}

#[allow(clippy::too_many_arguments)]
pub fn hacker_entry(
    user_id: i64,
    first_name: Option<&str>,
    username: Option<&str>,
    ip: &str,
    bank: i64,
    firewall: i32,
    hacks: i32,
    look: Option<Value>,
    revenge: bool,
) -> Value {
    let mut entry = with_player(
        player_entry(user_id, first_name, username),
        json!({"ip": ip, "bank": bank, "firewall": firewall, "hacks": hacks, "revenge": revenge}),
    );
    if let Some(look) = look.filter(|l| !l.is_null()) {
        entry["look"] = look;
    }
    entry
}

// ---------------------------------------------------------------------------------------------
// Shared queries

/// Players who hit `me` successfully in the revenge window and were not hit back by `me` since
fn revenge_sql(table: &str, me: &str, since: &str) -> String {
    format!(
        "SELECT r.attacker_id FROM {table} r
         WHERE r.target_id = {me} AND r.outcome = 'won' AND r.settled_at > {since}
           AND NOT EXISTS (
             SELECT 1 FROM {table} back
             WHERE back.attacker_id = {me} AND back.target_id = r.attacker_id AND back.outcome = 'won'
               AND back.settled_at > r.settled_at)"
    )
}

/// Targets the caller may hit now: not themselves, not shielded, not hit by them within the cooldown
fn open_to_me_sql(alias: &str, table: &str) -> String {
    format!(
        "{alias}.user_id <> $1 AND {alias}.shielded_until <= $2
         AND NOT EXISTS (
           SELECT 1 FROM {table} c
           WHERE c.attacker_id = $1 AND c.target_id = {alias}.user_id
             AND c.outcome IN ('won', 'lost') AND c.settled_at > $3)"
    )
}

async fn is_revenge(
    conn: &mut PgConnection,
    table: &str,
    me: i64,
    target: i64,
    now: i64,
) -> Result<bool> {
    let sql = format!(
        "SELECT EXISTS ({} AND r.attacker_id = $3) AS revenge",
        revenge_sql(table, "$1", "$2")
    );
    Ok(sqlx::query(&sql)
        .bind(me)
        .bind(now - REVENGE_WINDOW)
        .bind(target)
        .fetch_one(conn)
        .await?
        .try_get("revenge")?)
}

async fn check_cooldown(
    conn: &mut PgConnection,
    table: &str,
    attacker: i64,
    target: i64,
    now: i64,
) -> Result<()> {
    let sql = format!(
        "SELECT 1 FROM {table} WHERE attacker_id = $1 AND target_id = $2
         AND outcome IN ('won', 'lost') AND settled_at > $3 LIMIT 1"
    );
    let recent = sqlx::query(&sql)
        .bind(attacker)
        .bind(target)
        .bind(now - COOLDOWN)
        .fetch_optional(conn)
        .await?;
    if recent.is_some() {
        return Err(api_err("COOLDOWN", "Attacked too recently"));
    }
    Ok(())
}

/// Gives up the caller's open attack or hack: a player has one open per mode
async fn abandon_open(conn: &mut PgConnection, table: &str, attacker: i64, now: i64) -> Result<()> {
    let sql = format!(
        "UPDATE {table} SET outcome = 'abandoned', settled_at = $1 WHERE attacker_id = $2 AND outcome IS NULL"
    );
    sqlx::query(&sql)
        .bind(now)
        .bind(attacker)
        .execute(conn)
        .await?;
    Ok(())
}

async fn prune(conn: &mut PgConnection, table: &str, now: i64) -> Result<()> {
    let sql = format!("DELETE FROM {table} WHERE created_at < $1");
    sqlx::query(&sql).bind(now - KEEP_FOR).execute(conn).await?;
    Ok(())
}

fn ids_of(rows: &[PgRow]) -> Result<Vec<i64>> {
    Ok(rows
        .iter()
        .map(|r| r.try_get::<i64, _>("user_id"))
        .collect::<std::result::Result<_, _>>()?)
}

// ---------------------------------------------------------------------------------------------
// Beachhead

const BASE_COLUMNS: &str =
    "b.user_id, b.base, b.level, b.wood, b.stone, b.iron, b.gold, a.first_name, a.username";

fn rival_from_row(row: &PgRow, revenge: bool) -> Result<Value> {
    let exposed = [
        row.try_get("wood")?,
        row.try_get("stone")?,
        row.try_get("iron")?,
        row.try_get("gold")?,
    ];
    Ok(rival_entry(
        row.try_get("user_id")?,
        row.try_get::<Option<String>, _>("first_name")?.as_deref(),
        row.try_get::<Option<String>, _>("username")?.as_deref(),
        row.try_get("level")?,
        row.try_get("base")?,
        &exposed,
        revenge,
    ))
}

pub async fn publish_base(db: &PgPool, uid: i64, data: &Value) -> Result<Value> {
    let entry = parse_publish(data)?;
    let [wood, stone, iron, gold] = entry.exposed;
    sqlx::query(
        "INSERT INTO beachhead_bases (user_id, base, level, wood, stone, iron, gold, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (user_id) DO UPDATE SET base=EXCLUDED.base, level=EXCLUDED.level,
           wood=EXCLUDED.wood, stone=EXCLUDED.stone, iron=EXCLUDED.iron, gold=EXCLUDED.gold,
           updated_at=EXCLUDED.updated_at",
    )
    .bind(uid)
    .bind(&entry.base)
    .bind(entry.level)
    .bind(wood)
    .bind(stone)
    .bind(iron)
    .bind(gold)
    .bind(now())
    .execute(db)
    .await?;
    Ok(json!({}))
}

/// Up to six bases: who raided the caller lately first, then players of a similar level
pub async fn list_rivals(db: &PgPool, uid: i64) -> Result<Value> {
    let t = now();
    let open = open_to_me_sql("b", "beachhead_attacks");
    let revenge_rows = sqlx::query(&format!(
        "SELECT {BASE_COLUMNS} FROM beachhead_bases b LEFT JOIN accounts a ON a.user_id = b.user_id
         WHERE {open} AND b.user_id IN ({}) ORDER BY b.updated_at DESC LIMIT $5",
        revenge_sql("beachhead_attacks", "$1", "$4")
    ))
    .bind(uid)
    .bind(t)
    .bind(t - COOLDOWN)
    .bind(t - REVENGE_WINDOW)
    .bind(MAX_RIVALS)
    .fetch_all(db)
    .await?;
    let mut rivals = revenge_rows
        .iter()
        .map(|r| rival_from_row(r, true))
        .collect::<Result<Vec<_>>>()?;
    let rest = MAX_RIVALS - rivals.len() as i64;
    if rest > 0 {
        let level: i32 = sqlx::query("SELECT level FROM beachhead_bases WHERE user_id = $1")
            .bind(uid)
            .fetch_optional(db)
            .await?
            .map(|r| r.try_get("level"))
            .transpose()?
            .unwrap_or(1);
        let others = sqlx::query(&format!(
            "SELECT {BASE_COLUMNS} FROM beachhead_bases b LEFT JOIN accounts a ON a.user_id = b.user_id
             WHERE {open} AND b.user_id <> ALL($4::bigint[])
             ORDER BY abs(b.level - $5), random() LIMIT $6"
        ))
        .bind(uid)
        .bind(t)
        .bind(t - COOLDOWN)
        .bind(ids_of(&revenge_rows)?)
        .bind(level)
        .bind(rest)
        .fetch_all(db)
        .await?;
        for row in &others {
            rivals.push(rival_from_row(row, false)?);
        }
    }
    Ok(json!({"rivals": rivals}))
}

/// Locks a rival's base for one attack; the caller's other open attack is given up
pub async fn open_attack(db: &PgPool, uid: i64, data: &Value) -> Result<Value> {
    let target = data
        .get("rival_id")
        .and_then(parse_user_id)
        .ok_or_else(|| api_err("NOT_FOUND", "No such base"))?;
    if target == uid {
        return Err(api_err("SELF", "That is your own base"));
    }
    let t = now();
    let mut tx = db.begin().await?;
    sqlx::query("SELECT pg_advisory_xact_lock($1)")
        .bind(uid)
        .execute(&mut *tx)
        .await?;
    let row = sqlx::query(&format!(
        "SELECT {BASE_COLUMNS}, b.shielded_until FROM beachhead_bases b
         LEFT JOIN accounts a ON a.user_id = b.user_id WHERE b.user_id = $1"
    ))
    .bind(target)
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(|| api_err("NOT_FOUND", "No such base"))?;
    abandon_open(&mut tx, "beachhead_attacks", uid, t).await?;
    check_cooldown(&mut tx, "beachhead_attacks", uid, target, t).await?;
    if row.try_get::<i64, _>("shielded_until")? > t {
        return Err(api_err("SHIELDED", "This base is shielded"));
    }
    let revenge = is_revenge(&mut tx, "beachhead_attacks", uid, target, t).await?;
    let rival = rival_from_row(&row, revenge)?;
    let attack_id = new_id();
    sqlx::query(
        "INSERT INTO beachhead_attacks (id, attacker_id, target_id, base, loot, revenge, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)",
    )
    .bind(&attack_id)
    .bind(uid)
    .bind(target)
    .bind(&rival["base"])
    .bind(&rival["loot"])
    .bind(revenge)
    .bind(t)
    .execute(&mut *tx)
    .await?;
    prune(&mut tx, "beachhead_attacks", t).await?;
    tx.commit().await?;
    Ok(json!({"attack_id": attack_id, "rival": rival}))
}

/// Ends an open attack once; a win takes the quoted loot, capped by what the target still has exposed
pub async fn settle_attack(db: &PgPool, uid: i64, data: &Value) -> Result<Value> {
    let attack_id = data
        .get("attack_id")
        .and_then(parse_id)
        .ok_or_else(|| api_err("EXPIRED", "No such attack"))?;
    let won = data.get("won").and_then(Value::as_bool).unwrap_or(false);
    let t = now();
    let mut tx = db.begin().await?;
    // The claim: only one result ever finds the row still open
    let attack = sqlx::query(
        "UPDATE beachhead_attacks SET outcome = $1, settled_at = $2
         WHERE id = $3 AND attacker_id = $4 AND outcome IS NULL AND created_at > $5
         RETURNING target_id, loot",
    )
    .bind(if won { "won" } else { "lost" })
    .bind(t)
    .bind(&attack_id)
    .bind(uid)
    .bind(t - OPEN_FOR)
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(|| api_err("EXPIRED", "This attack is over"))?;
    if !won {
        tx.commit().await?;
        return Ok(json!({"loot": resources_json(&[0; 4])}));
    }
    let target_id: i64 = attack.try_get("target_id")?;
    let quoted = resources_of(&attack.try_get::<Value, _>("loot")?);
    let exposed = sqlx::query(
        "SELECT wood, stone, iron, gold FROM beachhead_bases WHERE user_id = $1 FOR UPDATE",
    )
    .bind(target_id)
    .fetch_optional(&mut *tx)
    .await?
    .map(|r| -> Result<Resources> {
        Ok([
            r.try_get("wood")?,
            r.try_get("stone")?,
            r.try_get("iron")?,
            r.try_get("gold")?,
        ])
    })
    .transpose()?
    .unwrap_or([0; 4]);
    let loot = capped_loot(&quoted, &exposed);
    sqlx::query(
        "UPDATE beachhead_bases SET wood = wood - $1, stone = stone - $2, iron = iron - $3,
           gold = gold - $4, shielded_until = $5 WHERE user_id = $6",
    )
    .bind(loot[0])
    .bind(loot[1])
    .bind(loot[2])
    .bind(loot[3])
    .bind(t + SHIELD)
    .bind(target_id)
    .execute(&mut *tx)
    .await?;
    sqlx::query("UPDATE beachhead_attacks SET loot = $1 WHERE id = $2")
        .bind(resources_json(&loot))
        .bind(&attack_id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(json!({"loot": resources_json(&loot)}))
}

/// One line of the raid history as the caller sees it
#[allow(clippy::too_many_arguments)]
pub fn raid_line(
    me: i64,
    id: &str,
    attacker: i64,
    target: i64,
    outcome: &str,
    loot: &Value,
    settled_at: i64,
    other: (Option<&str>, Option<&str>),
) -> Value {
    let mine = attacker == me;
    let kind = match (mine, outcome) {
        (true, _) => "plundered",
        (false, "won") => "raided",
        (false, _) => "defended",
    };
    let loot = if kind == "defended" {
        [0; 4]
    } else {
        resources_of(loot)
    };
    json!({
        "id": id,
        "kind": kind,
        "player": player_entry(if mine { target } else { attacker }, other.0, other.1),
        "loot": resources_json(&loot),
        "at": settled_at * 1000,
    })
}

/// The caller's raid history, newest first: plundered (they won), raided and defended (they were hit)
pub async fn raid_log(db: &PgPool, uid: i64) -> Result<Value> {
    let rows = sqlx::query(
        "SELECT r.id, r.attacker_id, r.target_id, r.outcome, r.loot, r.settled_at, a.first_name, a.username
         FROM beachhead_attacks r
         LEFT JOIN accounts a ON a.user_id = CASE WHEN r.attacker_id = $1 THEN r.target_id ELSE r.attacker_id END
         WHERE ((r.attacker_id = $1 AND r.outcome = 'won') OR (r.target_id = $1 AND r.outcome IN ('won', 'lost')))
           AND r.settled_at IS NOT NULL
         ORDER BY r.settled_at DESC, r.id LIMIT $2",
    )
    .bind(uid)
    .bind(MAX_LOG)
    .fetch_all(db)
    .await?;
    let mut events = Vec::new();
    for r in &rows {
        events.push(raid_line(
            uid,
            &r.try_get::<String, _>("id")?,
            r.try_get("attacker_id")?,
            r.try_get("target_id")?,
            &r.try_get::<String, _>("outcome")?,
            &r.try_get::<Value, _>("loot")?,
            r.try_get("settled_at")?,
            (
                r.try_get::<Option<String>, _>("first_name")?.as_deref(),
                r.try_get::<Option<String>, _>("username")?.as_deref(),
            ),
        ));
    }
    Ok(json!({"events": events}))
}

// ---------------------------------------------------------------------------------------------
// Hermit Hackers

const RIG_COLUMNS: &str =
    "g.user_id, g.ip, g.bank, g.firewall, g.hacks, g.look, a.first_name, a.username";

fn hacker_from_row(row: &PgRow, revenge: bool) -> Result<Value> {
    Ok(hacker_entry(
        row.try_get("user_id")?,
        row.try_get::<Option<String>, _>("first_name")?.as_deref(),
        row.try_get::<Option<String>, _>("username")?.as_deref(),
        &row.try_get::<String, _>("ip")?,
        row.try_get("bank")?,
        row.try_get("firewall")?,
        row.try_get("hacks")?,
        row.try_get("look")?,
        revenge,
    ))
}

pub async fn publish_rig(db: &PgPool, uid: i64, data: &Value) -> Result<Value> {
    let rig = parse_rig(data)?;
    let stored = sqlx::query(
        "INSERT INTO hacker_rigs (user_id, ip, bank, firewall, hacks, look, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (user_id) DO UPDATE SET ip=EXCLUDED.ip, bank=EXCLUDED.bank,
           firewall=EXCLUDED.firewall, hacks=EXCLUDED.hacks, look=EXCLUDED.look,
           updated_at=EXCLUDED.updated_at",
    )
    .bind(uid)
    .bind(&rig.ip)
    .bind(rig.bank)
    .bind(rig.firewall)
    .bind(rig.hacks)
    .bind(&rig.look)
    .bind(now())
    .execute(db)
    .await;
    match stored {
        Ok(_) => Ok(json!({})),
        // Another player's rig already has this address
        Err(sqlx::Error::Database(e)) if e.is_unique_violation() => Err(api_err(
            "IP_TAKEN",
            "This address belongs to another player",
        )),
        Err(e) => Err(e.into()),
    }
}

/// Up to eight rigs: who hacked the caller lately first, then a random few of the recently active
pub async fn list_targets(db: &PgPool, uid: i64) -> Result<Value> {
    let t = now();
    let open = open_to_me_sql("g", "hacker_hacks");
    let revenge_rows = sqlx::query(&format!(
        "SELECT {RIG_COLUMNS} FROM hacker_rigs g LEFT JOIN accounts a ON a.user_id = g.user_id
         WHERE {open} AND g.user_id IN ({}) ORDER BY g.updated_at DESC LIMIT $5",
        revenge_sql("hacker_hacks", "$1", "$4")
    ))
    .bind(uid)
    .bind(t)
    .bind(t - COOLDOWN)
    .bind(t - REVENGE_WINDOW)
    .bind(MAX_TARGETS)
    .fetch_all(db)
    .await?;
    let mut targets = revenge_rows
        .iter()
        .map(|r| hacker_from_row(r, true))
        .collect::<Result<Vec<_>>>()?;
    let rest = MAX_TARGETS - targets.len() as i64;
    if rest > 0 {
        let others = sqlx::query(&format!(
            "SELECT * FROM (
               SELECT {RIG_COLUMNS} FROM hacker_rigs g LEFT JOIN accounts a ON a.user_id = g.user_id
               WHERE {open} AND g.user_id <> ALL($4::bigint[])
               ORDER BY g.updated_at DESC LIMIT 50
             ) recent ORDER BY random() LIMIT $5"
        ))
        .bind(uid)
        .bind(t)
        .bind(t - COOLDOWN)
        .bind(ids_of(&revenge_rows)?)
        .bind(rest)
        .fetch_all(db)
        .await?;
        for row in &others {
            targets.push(hacker_from_row(row, false)?);
        }
    }
    Ok(json!({"targets": targets}))
}

/// Finds the player behind an address, such as one from the firewall log
pub async fn lookup_rig(db: &PgPool, uid: i64, data: &Value) -> Result<Value> {
    let not_found = || api_err("NOT_FOUND", "No rig answers on that address");
    let ip = data.get("ip").and_then(parse_ip).ok_or_else(not_found)?;
    let row = sqlx::query(&format!(
        "SELECT {RIG_COLUMNS} FROM hacker_rigs g LEFT JOIN accounts a ON a.user_id = g.user_id WHERE g.ip = $1"
    ))
    .bind(&ip)
    .fetch_optional(db)
    .await?
    .ok_or_else(not_found)?;
    let target: i64 = row.try_get("user_id")?;
    if target == uid {
        return Err(api_err("SELF", "That is your own rig"));
    }
    let mut conn = db.acquire().await?;
    let revenge = is_revenge(&mut conn, "hacker_hacks", uid, target, now()).await?;
    Ok(json!({"target": hacker_from_row(&row, revenge)?}))
}

/// Opens a hack on a rig; the caller needs a published rig, whose address the trace will show
pub async fn open_hack(db: &PgPool, uid: i64, data: &Value) -> Result<Value> {
    let target = data
        .get("target_id")
        .and_then(parse_user_id)
        .ok_or_else(|| api_err("NOT_FOUND", "No such rig"))?;
    if target == uid {
        return Err(api_err("SELF", "That is your own rig"));
    }
    let t = now();
    let mut tx = db.begin().await?;
    sqlx::query("SELECT pg_advisory_xact_lock($1)")
        .bind(uid)
        .execute(&mut *tx)
        .await?;
    let own_ip: String = sqlx::query("SELECT ip FROM hacker_rigs WHERE user_id = $1")
        .bind(uid)
        .fetch_optional(&mut *tx)
        .await?
        .ok_or_else(|| api_err("NOT_FOUND", "Publish your own rig first"))?
        .try_get("ip")?;
    let row = sqlx::query(&format!(
        "SELECT {RIG_COLUMNS}, g.shielded_until FROM hacker_rigs g
         LEFT JOIN accounts a ON a.user_id = g.user_id WHERE g.user_id = $1"
    ))
    .bind(target)
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(|| api_err("NOT_FOUND", "No such rig"))?;
    abandon_open(&mut tx, "hacker_hacks", uid, t).await?;
    check_cooldown(&mut tx, "hacker_hacks", uid, target, t).await?;
    if row.try_get::<i64, _>("shielded_until")? > t {
        return Err(api_err("SHIELDED", "This rig is shielded"));
    }
    let revenge = is_revenge(&mut tx, "hacker_hacks", uid, target, t).await?;
    let hack_id = new_id();
    sqlx::query(
        "INSERT INTO hacker_hacks (id, attacker_id, target_id, attacker_ip, revenge, created_at)
         VALUES ($1,$2,$3,$4,$5,$6)",
    )
    .bind(&hack_id)
    .bind(uid)
    .bind(target)
    .bind(&own_ip)
    .bind(revenge)
    .bind(t)
    .execute(&mut *tx)
    .await?;
    prune(&mut tx, "hacker_hacks", t).await?;
    tx.commit().await?;
    Ok(json!({"hack_id": hack_id, "target": hacker_from_row(&row, revenge)?}))
}

/// Ends an open hack once; a win steals a share of the target's stored bank and shields them
pub async fn settle_hack(db: &PgPool, uid: i64, data: &Value) -> Result<Value> {
    let hack_id = data
        .get("hack_id")
        .and_then(parse_id)
        .ok_or_else(|| api_err("EXPIRED", "No such hack"))?;
    let won = data.get("won").and_then(Value::as_bool).unwrap_or(false);
    let t = now();
    let mut tx = db.begin().await?;
    let hack = sqlx::query(
        "UPDATE hacker_hacks SET outcome = $1, settled_at = $2
         WHERE id = $3 AND attacker_id = $4 AND outcome IS NULL AND created_at > $5
         RETURNING target_id, revenge",
    )
    .bind(if won { "won" } else { "lost" })
    .bind(t)
    .bind(&hack_id)
    .bind(uid)
    .bind(t - OPEN_FOR)
    .fetch_optional(&mut *tx)
    .await?
    .ok_or_else(|| api_err("EXPIRED", "This hack is over"))?;
    if !won {
        tx.commit().await?;
        return Ok(json!({"stolen": 0}));
    }
    let target_id: i64 = hack.try_get("target_id")?;
    let revenge: bool = hack.try_get("revenge")?;
    let bank: Option<i64> =
        sqlx::query("SELECT bank FROM hacker_rigs WHERE user_id = $1 FOR UPDATE")
            .bind(target_id)
            .fetch_optional(&mut *tx)
            .await?
            .map(|r| r.try_get("bank"))
            .transpose()?;
    let stolen = bank.map(|b| steal_amount(b, revenge)).unwrap_or(0);
    sqlx::query("UPDATE hacker_rigs SET bank = bank - $1, shielded_until = $2 WHERE user_id = $3")
        .bind(stolen)
        .bind(t + SHIELD)
        .bind(target_id)
        .execute(&mut *tx)
        .await?;
    sqlx::query("UPDATE hacker_hacks SET stolen = $1 WHERE id = $2")
        .bind(stolen)
        .bind(&hack_id)
        .execute(&mut *tx)
        .await?;
    tx.commit().await?;
    Ok(json!({"stolen": stolen}))
}

/// One line of the firewall log
pub fn firewall_line(
    id: &str,
    attacker: i64,
    ip: &str,
    stolen: i64,
    settled_at: i64,
    name: (Option<&str>, Option<&str>),
) -> Value {
    json!({
        "id": id,
        "ip": ip,
        "player": player_entry(attacker, name.0, name.1),
        "stolen": stolen,
        "blocked": stolen == 0,
        "at": settled_at * 1000,
    })
}

/// Every settled attempt on the caller's rig, newest first, with the address it came from
pub async fn firewall_log(db: &PgPool, uid: i64) -> Result<Value> {
    let rows = sqlx::query(
        "SELECT h.id, h.attacker_id, h.attacker_ip, h.stolen, h.settled_at, a.first_name, a.username
         FROM hacker_hacks h LEFT JOIN accounts a ON a.user_id = h.attacker_id
         WHERE h.target_id = $1 AND h.outcome IN ('won', 'lost') AND h.settled_at IS NOT NULL
         ORDER BY h.settled_at DESC, h.id LIMIT $2",
    )
    .bind(uid)
    .bind(MAX_LOG)
    .fetch_all(db)
    .await?;
    let mut entries = Vec::new();
    for r in &rows {
        entries.push(firewall_line(
            &r.try_get::<String, _>("id")?,
            r.try_get("attacker_id")?,
            &r.try_get::<String, _>("attacker_ip")?,
            r.try_get("stolen")?,
            r.try_get("settled_at")?,
            (
                r.try_get::<Option<String>, _>("first_name")?.as_deref(),
                r.try_get::<Option<String>, _>("username")?.as_deref(),
            ),
        ));
    }
    Ok(json!({"entries": entries}))
}

/// The rival endpoints by name
pub async fn endpoint(db: &PgPool, name: &str, uid: i64, data: &Value) -> Result<Value> {
    match name {
        "beachhead_publish" => publish_base(db, uid, data).await,
        "beachhead_rivals" => list_rivals(db, uid).await,
        "beachhead_attack" => open_attack(db, uid, data).await,
        "beachhead_result" => settle_attack(db, uid, data).await,
        "beachhead_log" => raid_log(db, uid).await,
        "hackers_publish" => publish_rig(db, uid, data).await,
        "hackers_targets" => list_targets(db, uid).await,
        "hackers_lookup" => lookup_rig(db, uid, data).await,
        "hackers_hack" => open_hack(db, uid, data).await,
        "hackers_result" => settle_hack(db, uid, data).await,
        "hackers_firewall" => firewall_log(db, uid).await,
        _ => Err(api_err("NOT_FOUND", "Not found")),
    }
}
