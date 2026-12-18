//! The cloud save (see docs/cloud-save-api.md): inside Telegram the game mirrors its whole progress
//! here, and a normal browser can hand its progress to a Telegram account with a one-time transfer
//! code. A snapshot is an object of raw storage values by key; the server checks its form and size
//! and otherwise stores it opaquely, as JSON text (jsonb would refuse a `\u0000` in a value).

use anyhow::Result;
use rand::RngCore;
use serde_json::{Map, Value, json};
use sha2::{Digest, Sha256};
use sqlx::{PgPool, Row};

use crate::{api_err, hex, now};

/// The biggest snapshot stored, as compact JSON
pub const MAX_SNAPSHOT_BYTES: usize = 512 * 1024;
/// The longest key the client keeps
pub const MAX_KEY_CHARS: usize = 200;
/// How long a transfer code can be claimed, in seconds
pub const TRANSFER_TTL: i64 = 30 * 60;
/// Transfers one address may start within TRANSFER_WINDOW
pub const TRANSFERS_PER_WINDOW: i64 = 5;
pub const TRANSFER_WINDOW: i64 = 10 * 60;
/// Open transfers at most, so a flood from many addresses cannot fill the disk
pub const MAX_OPEN_TRANSFERS: i64 = 200;
/// Transfer rows (claimed or not) are kept this long for the rate limit, then deleted
pub const TRANSFER_KEEP: i64 = 24 * 3600;

pub fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as i64
}

/// A snapshot as the client's `parseSnapshot` accepts it: string values under keys of 1 to 200
/// characters, at most 512 KiB as JSON. Malformed input is INVALID_INPUT, a big one TOO_LARGE.
pub fn parse_snapshot(value: Option<&Value>) -> Result<Map<String, Value>> {
    let map = value
        .and_then(Value::as_object)
        .ok_or_else(|| api_err("INVALID_INPUT", "The snapshot must be an object"))?;
    let well_formed = map.iter().all(|(key, entry)| {
        entry.is_string() && !key.is_empty() && key.chars().count() <= MAX_KEY_CHARS
    });
    if !well_formed {
        return Err(api_err("INVALID_INPUT", "Snapshot values must be strings"));
    }
    if serde_json::to_vec(map).map_or(usize::MAX, |b| b.len()) > MAX_SNAPSHOT_BYTES {
        return Err(api_err("TOO_LARGE", "The snapshot is too large"));
    }
    Ok(map.clone())
}

/// A transfer code as the client accepts it: `[A-Za-z0-9_-]{6,40}`
pub fn valid_code(code: &str) -> bool {
    (6..=40).contains(&code.len())
        && code
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

pub fn new_code() -> String {
    let mut bytes = [0u8; 12];
    rand::rng().fill_bytes(&mut bytes);
    hex::encode(bytes)
}

/// The rate limit keys on a hash of the address, so no address is stored
pub fn address_key(address: &str) -> String {
    hex::encode(Sha256::digest(address.as_bytes()))[..32].to_string()
}

/// `progress_load`: the account's copy, or `{data: null, updated_at: 0}`
pub async fn load(db: &PgPool, uid: i64) -> Result<Value> {
    let row = sqlx::query("SELECT data, updated_at FROM progress_saves WHERE user_id = $1")
        .bind(uid)
        .fetch_optional(db)
        .await?;
    let Some(row) = row else {
        return Ok(json!({"data": null, "updated_at": 0}));
    };
    let data: Value = serde_json::from_str(&row.try_get::<String, _>("data")?)?;
    Ok(json!({"data": data, "updated_at": row.try_get::<i64, _>("updated_at")?}))
}

/// `progress_save`: replaces the account's copy; answers the server's time for it in ms
pub async fn save(db: &PgPool, uid: i64, input: &Value) -> Result<Value> {
    let data = parse_snapshot(input.get("data"))?;
    let at = now_ms();
    sqlx::query(
        "INSERT INTO progress_saves (user_id, data, updated_at) VALUES ($1, $2, $3)
         ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = EXCLUDED.updated_at",
    )
    .bind(uid)
    .bind(serde_json::to_string(&data)?)
    .bind(at)
    .execute(db)
    .await?;
    Ok(json!({"updated_at": at}))
}

/// `progress_transfer` (no account): parks a browser's snapshot under a one-time code for 30 minutes
pub async fn transfer(db: &PgPool, address: &str, input: &Value) -> Result<Value> {
    let data = parse_snapshot(input.get("data"))?;
    let t = now();
    let key = address_key(address);
    let mut tx = db.begin().await?;
    // One transfer at a time, so parallel requests cannot all pass the limits below
    sqlx::query("SELECT pg_advisory_xact_lock(hashtext('progress_transfers'))")
        .execute(&mut *tx)
        .await?;
    sqlx::query("DELETE FROM progress_transfers WHERE created_at < $1")
        .bind(t - TRANSFER_KEEP)
        .execute(&mut *tx)
        .await?;
    let row = sqlx::query(
        "SELECT
           COUNT(*) FILTER (WHERE address_key = $1 AND created_at > $2)::bigint AS mine,
           COUNT(*) FILTER (WHERE data IS NOT NULL AND created_at > $3)::bigint AS open
         FROM progress_transfers",
    )
    .bind(&key)
    .bind(t - TRANSFER_WINDOW)
    .bind(t - TRANSFER_TTL)
    .fetch_one(&mut *tx)
    .await?;
    let mine: i64 = row.try_get("mine")?;
    let open: i64 = row.try_get("open")?;
    if mine >= TRANSFERS_PER_WINDOW || open >= MAX_OPEN_TRANSFERS {
        return Err(api_err(
            "RATE_LIMITED",
            "Too many transfers, try again later",
        ));
    }
    let code = new_code();
    sqlx::query(
        "INSERT INTO progress_transfers (code, data, address_key, created_at) VALUES ($1, $2, $3, $4)",
    )
    .bind(&code)
    .bind(serde_json::to_string(&data)?)
    .bind(&key)
    .bind(t)
    .execute(&mut *tx)
    .await?;
    tx.commit().await?;
    Ok(json!({"code": code, "expires_at": (t + TRANSFER_TTL) * 1000}))
}

/// `progress_import`: hands a parked snapshot to the account that claims it, once. It is not
/// stored as the account's save; the client asks the player and then calls `progress_save`.
pub async fn import(db: &PgPool, uid: i64, input: &Value) -> Result<Value> {
    let expired = || api_err("INVITE_EXPIRED", "This transfer code is unknown or expired");
    let code = input
        .get("code")
        .and_then(Value::as_str)
        .filter(|c| valid_code(c))
        .ok_or_else(expired)?;
    let t = now();
    // The claim and the read are one statement, so a code can only ever be claimed once
    let row = sqlx::query(
        "UPDATE progress_transfers p SET data = NULL, claimed_at = $1, claimed_by = $2
         FROM (SELECT code, data FROM progress_transfers
               WHERE code = $3 AND data IS NOT NULL AND created_at > $4 FOR UPDATE) old
         WHERE p.code = old.code RETURNING old.data",
    )
    .bind(t)
    .bind(uid)
    .bind(code)
    .bind(t - TRANSFER_TTL)
    .fetch_optional(db)
    .await?
    .ok_or_else(expired)?;
    let data: Value = serde_json::from_str(&row.try_get::<String, _>("data")?)?;
    Ok(json!({"data": data}))
}
