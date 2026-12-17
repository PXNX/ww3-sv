// Unit tests for the pure helpers and end-to-end tests of the Mini App HTTP surface.
//
// The API tests run against the real axum router. Tests that need a database use the pool from
// TEST_DATABASE_URL and are skipped without it (the CI bot job provides a throwaway Postgres).
use super::*;
use axum::body::Body;
use axum::http::{HeaderMap, Request, StatusCode};
use http_body_util::BodyExt;
use serde_json::{Value, json};
use tower::ServiceExt;

const TEST_TOKEN: &str = "123456:test-token";

fn test_config() -> Config {
    Config {
        token: TEST_TOKEN.to_string(),
        database_url: String::new(),
        api_port: 0,
        api_origins: vec!["https://game.example".to_string()],
        app_url: "https://game.example".to_string(),
        admin_ids: vec![42],
        litfass_feed_url: String::new(),
        litfass_stats_token: String::new(),
        bot_username: "ww3_test_bot".to_string(),
    }
}

fn test_state() -> AppState {
    AppState::new(
        test_config(),
        // Lazy pool: nothing connects unless a query runs
        PgPoolOptions::new()
            .connect_lazy("postgres://postgres:postgres@127.0.0.1:1/ww3_test")
            .unwrap(),
        reqwest::Client::new(),
    )
}

fn test_db_url() -> Option<String> {
    std::env::var("TEST_DATABASE_URL")
        .ok()
        .filter(|url| !url.trim().is_empty())
}

/// A state on a real database, or None when no test database is configured.
async fn db_state() -> Option<AppState> {
    let url = test_db_url()?;
    let pool = PgPoolOptions::new()
        .max_connections(2)
        .connect(&url)
        .await
        .expect("connect TEST_DATABASE_URL");
    static SCHEMA: tokio::sync::OnceCell<()> = tokio::sync::OnceCell::const_new();
    SCHEMA
        .get_or_init(|| async {
            init_db(&pool).await.expect("create the schema");
        })
        .await;
    Some(AppState::new(test_config(), pool, reqwest::Client::new()))
}

/// A user id nobody else uses, so parallel tests and repeated runs do not share rows
fn unique_user() -> Value {
    use std::sync::atomic::{AtomicI64, Ordering};
    static NEXT: AtomicI64 = AtomicI64::new(0);
    // Nanoseconds since the epoch differ between runs, the counter between tests of one run
    let start = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap()
        .as_nanos() as i64;
    let id = start.wrapping_add(NEXT.fetch_add(1, Ordering::Relaxed));
    json!({"id": id, "first_name": "Tester", "username": "tester"})
}

/// Telegram's init data signature: HMAC(secret, sorted key=value lines), where
/// secret = HMAC(key "WebAppData", message token).
fn signed_fields(token: &str, fields: &[(&str, String)]) -> String {
    let mut sorted: Vec<(String, String)> = fields
        .iter()
        .map(|(k, v)| (k.to_string(), v.clone()))
        .collect();
    sorted.sort_by(|a, b| a.0.cmp(&b.0));
    let check = sorted
        .iter()
        .map(|(k, v)| format!("{k}={v}"))
        .collect::<Vec<_>>()
        .join("\n");
    let mut secret_mac = HmacSha256::new_from_slice(b"WebAppData").unwrap();
    secret_mac.update(token.as_bytes());
    let secret = secret_mac.finalize().into_bytes();
    let mut mac = HmacSha256::new_from_slice(&secret).unwrap();
    mac.update(check.as_bytes());
    let hash = hex::encode(mac.finalize().into_bytes());
    let mut pairs: Vec<String> = fields.iter().map(|(k, v)| format!("{k}={v}")).collect();
    pairs.push(format!("hash={hash}"));
    pairs.join("&")
}

fn signed_init_data(token: &str, user: &Value, auth_date: i64) -> String {
    signed_fields(
        token,
        &[
            ("auth_date", auth_date.to_string()),
            ("query_id", "AAHtest".to_string()),
            ("user", user.to_string()),
        ],
    )
}

/// One HTTP request through the real router; returns status, headers and the JSON body.
async fn call(
    state: &AppState,
    method: &str,
    path: &str,
    body: Option<Value>,
    init: Option<&str>,
    origin: Option<&str>,
) -> (StatusCode, HeaderMap, Value) {
    let mut builder = Request::builder().method(method).uri(path);
    if body.is_some() {
        builder = builder.header("content-type", "application/json");
    }
    if let Some(init) = init {
        builder = builder.header("x-telegram-init-data", init);
    }
    if let Some(origin) = origin {
        builder = builder.header("origin", origin);
    }
    let request = builder
        .body(Body::from(body.map(|b| b.to_string()).unwrap_or_default()))
        .unwrap();
    let response = app(state.clone()).oneshot(request).await.unwrap();
    let status = response.status();
    let headers = response.headers().clone();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    let value = serde_json::from_slice(&bytes).unwrap_or(Value::Null);
    (status, headers, value)
}

// ---------------------------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------------------------

#[test]
fn urlencoded_pairs_decode_values() {
    let pairs = urlencoded_pairs("user=%7B%22id%22%3A1%7D&auth_date=42&blank=&plus=a+b");
    assert_eq!(
        pairs,
        vec![
            ("user".to_string(), "{\"id\":1}".to_string()),
            ("auth_date".to_string(), "42".to_string()),
            ("blank".to_string(), "".to_string()),
            ("plus".to_string(), "a b".to_string()),
        ]
    );
}

#[test]
fn urlencoded_pairs_ignore_empty_segments() {
    assert_eq!(
        urlencoded_pairs("&&a=1&"),
        vec![("a".to_string(), "1".to_string())]
    );
    assert!(urlencoded_pairs("").is_empty());
    // A truncated escape is kept as written instead of dropping the value
    assert_eq!(
        urlencoded_pairs("a=%2"),
        vec![("a".to_string(), "%2".to_string())]
    );
}

#[test]
fn constant_time_eq_compares_contents_and_lengths() {
    assert!(constant_time_eq(b"abc", b"abc"));
    assert!(!constant_time_eq(b"abc", b"abd"));
    assert!(!constant_time_eq(b"abc", b"ab"));
    assert!(constant_time_eq(b"", b""));
}

#[test]
fn hex_encode_writes_lowercase_pairs() {
    assert_eq!(hex::encode([0u8, 1, 15, 16, 255]), "00010f10ff");
    assert_eq!(hex::encode([] as [u8; 0]), "");
}

#[test]
fn verify_init_data_accepts_a_signed_payload() {
    let user = json!({"id": 1001, "first_name": "Ada"});
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let verified = verify_init_data(Some(&init), TEST_TOKEN).expect("valid init data");
    assert_eq!(verified["user"]["id"], json!(1001));
    assert_eq!(verified["auth_date"], json!(now().to_string()));
}

#[test]
fn verify_init_data_rejects_a_tampered_payload() {
    let user = json!({"id": 1001});
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let tampered = init.replace("auth_date=", "auth_date=1");
    assert!(verify_init_data(Some(&tampered), TEST_TOKEN).is_none());
    // A different bot token does not verify either
    assert!(verify_init_data(Some(&init), "999:other-token").is_none());
}

#[test]
fn verify_init_data_rejects_old_and_malformed_payloads() {
    let user = json!({"id": 1001});
    let old = signed_init_data(TEST_TOKEN, &user, now() - MAX_AGE - 5);
    assert!(verify_init_data(Some(&old), TEST_TOKEN).is_none());

    // Hash must be 64 hex characters
    let mut data = signed_init_data(TEST_TOKEN, &user, now());
    data = data.replace("hash=", "hash=zz");
    assert!(verify_init_data(Some(&data), TEST_TOKEN).is_none());

    assert!(verify_init_data(None, TEST_TOKEN).is_none());
    assert!(verify_init_data(Some(""), TEST_TOKEN).is_none());
}

#[test]
fn verify_init_data_needs_a_positive_user_id() {
    let missing = signed_fields(
        TEST_TOKEN,
        &[
            ("auth_date", now().to_string()),
            ("query_id", "x".to_string()),
        ],
    );
    assert!(verify_init_data(Some(&missing), TEST_TOKEN).is_none());

    let negative = signed_init_data(TEST_TOKEN, &json!({"id": -7}), now());
    assert!(verify_init_data(Some(&negative), TEST_TOKEN).is_none());
}

#[test]
fn iso_week_matches_chrono() {
    use chrono::Datelike;
    for ts in (0..2_100_000_000).step_by(86_400 * 13) {
        let dt = chrono::DateTime::from_timestamp(ts, 0).unwrap();
        assert_eq!(
            iso_week_at(ts),
            (dt.iso_week().year() as i64, dt.iso_week().week() as i64),
            "timestamp {ts}"
        );
    }
}

#[test]
fn utc_day_matches_chrono() {
    for ts in [
        0i64,
        86_399,
        86_400,
        1_000_000_000,
        1_797_000_000,
        2_000_000_000,
    ] {
        let dt = chrono::DateTime::from_timestamp(ts, 0).unwrap();
        assert_eq!(chrono_like_utc_day(ts), dt.format("%Y-%m-%d").to_string());
    }
}

#[test]
fn every_week_has_a_weekly_look() {
    for year in 2000..2100 {
        for week in 1..=53 {
            let sku = weekly_sku_for(year, week);
            assert!(LOOK_SKUS.contains(&sku), "{year}-W{week}");
            assert_eq!(sku, weekly_sku_for(year, week));
        }
    }
}

#[test]
fn effective_price_only_discounts_the_weekly_sku() {
    let weekly = weekly_sku();
    assert_eq!(effective_price(weekly, 100), 70);
    assert_eq!(effective_price(weekly, 1), 1);
    let other = LOOK_SKUS
        .iter()
        .copied()
        .find(|sku| *sku != weekly)
        .unwrap();
    assert_eq!(effective_price(other, 100), 100);
}

#[test]
fn the_catalogue_is_consistent() {
    let products = products();
    let mut skus: Vec<&str> = products.iter().map(|p| p.sku).collect();
    skus.sort();
    let count = skus.len();
    skus.dedup();
    assert_eq!(skus.len(), count, "duplicate sku");

    for p in &products {
        assert!(p.stars > 0, "{} has no price", p.sku);
        assert!(!p.title.is_empty() && !p.de_title.is_empty(), "{}", p.sku);
        assert!(
            !p.description.is_empty() && !p.de_description.is_empty(),
            "{}",
            p.sku
        );
    }
    // The look SKUs of the products and the weekly rotation are the same set
    let mut look_skus: Vec<&str> = products
        .iter()
        .filter(|p| p.look.is_some())
        .map(|p| p.sku)
        .collect();
    look_skus.sort();
    let mut weekly: Vec<&str> = LOOK_SKUS.to_vec();
    weekly.sort();
    assert_eq!(look_skus, weekly);
}

#[test]
fn products_are_found_by_sku() {
    assert!(product("revive_1").is_some());
    assert!(product("does_not_exist").is_none());
    let p = product("starter_pack").unwrap();
    assert!(p.one_time);
    assert!(is_cosmetic(&product("look_gold").unwrap()));
    assert!(!is_cosmetic(&p));
}

#[test]
fn languages_follow_telegram() {
    assert_eq!(lang_of(&json!({"language_code": "de"})), "de");
    assert_eq!(lang_of(&json!({"language_code": "de-AT"})), "de");
    assert_eq!(lang_of(&json!({"language_code": "en-GB"})), "en");
    assert_eq!(lang_of(&json!({})), "en");
}

#[test]
fn legal_pages_map_to_the_website() {
    assert_eq!(
        page_url("https://x.example", "agb"),
        "https://x.example/legal/terms"
    );
    assert_eq!(
        page_url("https://x.example", "widerruf"),
        "https://x.example/legal/withdrawal"
    );
    assert_eq!(
        page_url("https://x.example", "datenschutz"),
        "https://x.example/legal/privacy"
    );
    assert_eq!(
        page_url("https://x.example", "impressum"),
        "https://x.example/legal/imprint"
    );
    assert_eq!(
        page_url("https://x.example", "other"),
        "https://x.example/legal/other"
    );
    assert_eq!(page_url("", "agb"), "");
}

#[test]
fn local_config_parsing_is_defensive() {
    let (url, admins, username) = parse_local_config(
        r#"{"appUrl":"https://x.example/","adminIds":[1,"2"],"botUsername":"my_bot"}"#,
    );
    assert_eq!(url, "https://x.example");
    assert_eq!(admins, vec![1, 2]);
    assert_eq!(username, "my_bot");

    let (url, admins, username) = parse_local_config("not json");
    assert!(url.is_empty());
    assert!(admins.is_empty());
    assert_eq!(username, "game_ww3_bot");
}

#[test]
fn rooms_are_short_and_plain() {
    assert!(valid_room("ABCD"));
    assert!(valid_room("a1b2c3"));
    assert!(!valid_room("abc"));
    assert!(!valid_room("a".repeat(13).as_str()));
    assert!(!valid_room("AB CD"));
    assert!(!valid_room(""));

    assert_eq!(room_of(&json!({"room": "abcd"})).unwrap(), "ABCD");
    assert!(room_of(&json!({"room": "nope!"})).is_err());
    assert!(room_of(&json!({})).is_err());
}

#[test]
fn grove_spots_are_clamped_and_trimmed() {
    let (x, y, look) = grove_spot(&json!({
        "x": -5,
        "y": 200_000,
        "look": {"shirt": "#abcdef123456", "skin": "brown", "hair": "red", "hat": "clown"}
    }));
    assert_eq!(x, 0.0);
    assert_eq!(y, 100_000.0);
    assert_eq!(
        look,
        json!({"shirt": "#abcdef12", "skin": "brown", "hair": "red"})
    );

    let (x, y, look) = grove_spot(&json!({}));
    assert_eq!((x, y), (0.0, 0.0));
    assert_eq!(look, json!({"shirt": "", "skin": "", "hair": ""}));
}

#[test]
fn mode_names_are_lowercase_slugs() {
    assert!(valid_mode_name("merge"));
    assert!(valid_mode_name("a_b-1"));
    assert!(!valid_mode_name(""));
    assert!(!valid_mode_name("Merge"));
    assert!(!valid_mode_name("a b"));
    assert!(!valid_mode_name(&"a".repeat(41)));
}

#[test]
fn cors_headers_only_allow_listed_origins() {
    let origins = vec!["https://game.example".to_string()];
    let mut allowed = HeaderMap::new();
    allowed.insert("origin", "https://game.example".parse().unwrap());
    let out = cors_headers(&allowed, &origins);
    assert_eq!(
        out.get("access-control-allow-origin").unwrap(),
        "https://game.example"
    );
    assert!(out.get("access-control-allow-methods").is_some());

    let mut blocked = HeaderMap::new();
    blocked.insert("origin", "https://evil.example".parse().unwrap());
    assert!(cors_headers(&blocked, &origins).is_empty());
    assert!(cors_headers(&HeaderMap::new(), &origins).is_empty());
}

#[test]
fn the_webapp_button_opens_a_mini_app() {
    assert_eq!(
        webapp_button("Play", "https://x.example"),
        json!({"inline_keyboard": [[{"text": "Play", "web_app": {"url": "https://x.example"}}]]})
    );
}

#[tokio::test]
async fn api_responses_carry_the_telegram_envelope() {
    let ok = api_ok(json!({"a": 1}));
    assert_eq!(ok.status(), StatusCode::OK);
    let bytes = ok.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(
        serde_json::from_slice::<Value>(&bytes).unwrap(),
        json!({"ok": true, "result": {"a": 1}})
    );

    let err = api_error(StatusCode::BAD_REQUEST, "TYPE", "desc", Some("CODE"));
    assert_eq!(err.status(), StatusCode::BAD_REQUEST);
    let bytes = err.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(
        serde_json::from_slice::<Value>(&bytes).unwrap(),
        json!({"ok": false, "type": "TYPE", "description": "desc", "parameters": {"code": "CODE"}})
    );
}

// ---------------------------------------------------------------------------------------------
// HTTP end to end
// ---------------------------------------------------------------------------------------------

#[tokio::test]
async fn preflight_answers_with_cors_for_allowed_origins() {
    let state = test_state();
    let (status, headers, _) = call(
        &state,
        "OPTIONS",
        "/api/me",
        None,
        None,
        Some("https://game.example"),
    )
    .await;
    assert_eq!(status, StatusCode::NO_CONTENT);
    assert_eq!(
        headers.get("access-control-allow-origin").unwrap(),
        "https://game.example"
    );

    let (status, headers, _) = call(
        &state,
        "OPTIONS",
        "/api/me",
        None,
        None,
        Some("https://evil.example"),
    )
    .await;
    assert_eq!(status, StatusCode::NO_CONTENT);
    assert!(headers.get("access-control-allow-origin").is_none());
}

#[tokio::test]
async fn api_needs_valid_init_data() {
    let state = test_state();
    let (status, _, body) = call(&state, "POST", "/api/me", Some(json!({})), None, None).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
    assert_eq!(body["ok"], json!(false));

    let (status, _, _) = call(
        &state,
        "POST",
        "/api/me",
        Some(json!({})),
        Some("bogus=1&hash=00"),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn unknown_endpoints_are_not_found_once_signed_in() {
    let state = test_state();
    let init = signed_init_data(TEST_TOKEN, &json!({"id": 1}), now());
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/nope",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    assert_eq!(body["type"], json!("NOT_FOUND"));
}

#[tokio::test]
async fn only_post_and_options_reach_an_endpoint() {
    let state = test_state();
    let (status, _, _) = call(&state, "GET", "/api/ads", None, None, None).await;
    assert_eq!(status, StatusCode::METHOD_NOT_ALLOWED);
}

#[tokio::test]
async fn ads_are_empty_without_a_feed() {
    let state = test_state();
    let (status, _, body) = call(&state, "POST", "/api/ads", Some(json!({})), None, None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(
        body,
        json!({"ok": true, "result": {"version": 1, "ads": []}})
    );
}

#[tokio::test]
async fn ad_events_count_nothing_without_a_feed() {
    let state = test_state();
    let body = json!({"events": [{"ad": "a", "event": "impression"}]});
    let (status, _, body) = call(&state, "POST", "/api/adevent", Some(body), None, None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["counted"], json!(0));
}

#[tokio::test]
async fn presence_is_a_no_op() {
    let state = test_state();
    let init = signed_init_data(TEST_TOKEN, &json!({"id": 1}), now());
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/presence",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({"ok": true, "result": {}}));
}

#[tokio::test]
async fn me_returns_the_catalogue_and_an_empty_wallet() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/me",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let result = &body["result"];
    assert_eq!(result["user"]["id"], user["id"]);
    assert_eq!(result["wallet"]["revives"], json!(0));
    assert_eq!(result["pro"], json!(false));
    assert_eq!(result["consented"], json!(false));
    assert!(result["catalogue"].as_array().unwrap().len() >= 10);
    assert!(
        result["invite"]["link"]
            .as_str()
            .unwrap()
            .contains("ww3_test_bot")
    );
}

#[tokio::test]
async fn redeem_spend_and_me_share_one_wallet() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());

    let (status, _, body) = call(
        &state,
        "POST",
        "/api/redeem",
        Some(json!({"code": "MN5"})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["status"], json!("ok"));
    assert_eq!(body["result"]["wallet"]["revives"], json!(5));

    // The same code cannot be redeemed twice
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/redeem",
        Some(json!({"code": "mn5"})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["result"]["status"], json!("used"));

    let (status, _, body) = call(
        &state,
        "POST",
        "/api/spend",
        Some(json!({"mode": "merge"})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["wallet"]["revives"], json!(4));

    let (_, _, body) = call(
        &state,
        "POST",
        "/api/me",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["result"]["wallet"]["revives"], json!(4));
}

#[tokio::test]
async fn spend_without_revives_is_a_coded_error() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/spend",
        Some(json!({"mode": "merge"})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("NO_REVIVES"));
}

#[tokio::test]
async fn invoice_checks_the_sku_and_the_consent() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());

    let (status, _, body) = call(
        &state,
        "POST",
        "/api/invoice",
        Some(json!({"sku": "nope"})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("UNKNOWN_SKU"));

    // A real SKU is refused until the player consents to immediate delivery
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/invoice",
        Some(json!({"sku": "revive_1"})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("CONSENT_REQUIRED"));
}

#[tokio::test]
async fn gamescore_rejects_unknown_sessions() {
    let Some(state) = db_state().await else {
        return;
    };
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/gamescore",
        Some(json!({"session": "nope", "score": 1})),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("SESSION_UNKNOWN"));

    // A missing score is invalid input
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/gamescore",
        Some(json!({"session": "nope"})),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("INVALID_INPUT"));
}

#[tokio::test]
async fn friends_start_empty() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/friends",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["friends"], json!([]));
}

#[tokio::test]
async fn streak_returns_a_reminder_before_it_expires() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let expires = now() + 86_400;
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/streak",
        Some(json!({"streak": 3, "expires_at": expires})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["reminder"], json!(expires - 2 * 3600));

    // Out of range streaks are refused
    let (status, _, _) = call(
        &state,
        "POST",
        "/api/streak",
        Some(json!({"streak": -1})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn admin_stats_is_for_admins_only() {
    let state = test_state();
    let user = json!({"id": 7});
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/admin_stats",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("FORBIDDEN"));
}

#[tokio::test]
async fn http_errors_do_not_carry_the_bot_token() {
    // Nothing listens on port 1, so the request fails with an error that would name the URL
    let err = reqwest::Client::new()
        .get("http://127.0.0.1:1/bot123456:secret-token/getMe")
        .send()
        .await
        .unwrap_err();
    assert!(format!("{err:?}").contains("secret-token"));
    let redacted = redact(err);
    assert!(!format!("{redacted}").contains("secret-token"));
    assert!(!format!("{redacted:?}").contains("secret-token"));
}

// ---------------------------------------------------------------------------------------------
// Abuse resistance
// ---------------------------------------------------------------------------------------------

#[test]
fn pre_checkout_needs_a_known_invoice_at_its_price() {
    assert!(pre_checkout_verdict(Some(("revive_1", 25)), "XTR", 25, false).is_ok());
    // Consumables may be bought again and again
    assert!(pre_checkout_verdict(Some(("revive_1", 25)), "XTR", 25, true).is_ok());
    assert!(pre_checkout_verdict(None, "XTR", 25, false).is_err());
    assert!(pre_checkout_verdict(Some(("nope", 25)), "XTR", 25, false).is_err());
    assert!(pre_checkout_verdict(Some(("revive_1", 25)), "XTR", 1, false).is_err());
    assert!(pre_checkout_verdict(Some(("revive_1", 25)), "USD", 25, false).is_err());
    // One-time items and cosmetics are refused once owned
    assert!(pre_checkout_verdict(Some(("starter_pack", 60)), "XTR", 60, true).is_err());
    assert!(pre_checkout_verdict(Some(("look_laser", 50)), "XTR", 50, true).is_err());
    assert!(pre_checkout_verdict(Some(("look_laser", 50)), "XTR", 50, false).is_ok());
}

#[test]
fn hacker_addresses_are_dotted_ipv4() {
    for ok in ["10.0.0.1", "255.255.255.255", "0.0.0.0", "192.168.1.20"] {
        assert!(valid_ipv4(ok), "{ok}");
    }
    for bad in [
        "",
        "1.2.3",
        "1.2.3.4.5",
        "256.1.1.1",
        "01.2.3.4",
        "1.2.3.x",
        "1..3.4",
        " 1.2.3.4",
        "1.2.3.4444",
    ] {
        assert!(!valid_ipv4(bad), "{bad}");
    }
}

#[test]
fn ad_events_are_known_kinds_for_plain_ids() {
    assert!(valid_ad_event("ww3-channel", "view"));
    assert!(valid_ad_event("a.b:c_d", "click"));
    assert!(valid_ad_event("x", "reward"));
    assert!(!valid_ad_event("", "view"));
    assert!(!valid_ad_event("x", "purchase"));
    assert!(!valid_ad_event("x/../admin", "view"));
    assert!(!valid_ad_event(&"a".repeat(65), "view"));
}

#[tokio::test]
async fn oversized_bodies_are_refused_before_parsing() {
    let state = test_state();
    let user = json!({"id": 7});
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let big = json!({"pad": "x".repeat(MAX_BODY_BYTES + 1)});
    let (status, _, _) = call(
        &state,
        "POST",
        "/api/presence",
        Some(big),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::PAYLOAD_TOO_LARGE);
}

/// The same state on a pool with enough connections for parallel requests to really overlap
async fn wide(state: AppState) -> AppState {
    let pool = PgPoolOptions::new()
        .max_connections(12)
        .connect(&test_db_url().unwrap())
        .await
        .unwrap();
    AppState::new(state.cfg.clone(), pool, state.http.clone())
}

#[tokio::test]
async fn parallel_spends_never_overdraw_the_wallet() {
    let Some(state) = db_state().await else {
        return;
    };
    let state = wide(state).await;
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let (status, _, _) = call(
        &state,
        "POST",
        "/api/redeem",
        Some(json!({"code": "MN5"})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    let mut tasks = tokio::task::JoinSet::new();
    for _ in 0..12 {
        let state = state.clone();
        let init = init.clone();
        tasks.spawn(async move {
            call(
                &state,
                "POST",
                "/api/spend",
                Some(json!({"mode": "merge"})),
                Some(&init),
                None,
            )
            .await
            .0
        });
    }
    let mut ok = 0;
    while let Some(status) = tasks.join_next().await {
        if status.unwrap() == StatusCode::OK {
            ok += 1;
        }
    }
    assert_eq!(ok, 5);
    let uid = user["id"].as_i64().unwrap();
    let spent: i64 =
        sqlx::query("SELECT COALESCE(SUM(revives),0)::bigint AS s FROM spends WHERE user_id=$1")
            .bind(uid)
            .fetch_one(&state.db)
            .await
            .unwrap()
            .try_get("s")
            .unwrap();
    assert_eq!(spent, 5);
}

#[tokio::test]
async fn pre_checkout_checks_the_stored_invoice_and_ownership() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let uid = user["id"].as_i64().unwrap();
    let payload = format!("ww3:starter_pack:{uid}:1:test");
    sqlx::query("INSERT INTO invoices (id, user_id, sku, stars, created_at) VALUES ($1,$2,'starter_pack',60,$3)")
        .bind(&payload)
        .bind(uid)
        .bind(now())
        .execute(&state.db)
        .await
        .unwrap();
    let query = |payload: &str, total: i64| json!({"id": "q", "from": {"id": uid}, "currency": "XTR", "total_amount": total, "invoice_payload": payload});
    assert!(
        check_pre_checkout(&state.db, &query(&payload, 60))
            .await
            .is_ok()
    );
    assert!(
        check_pre_checkout(&state.db, &query(&payload, 1))
            .await
            .is_err()
    );
    assert!(
        check_pre_checkout(&state.db, &query("ww3:forged", 60))
            .await
            .is_err()
    );

    // Once the starter pack is booked, a second invoice for it is refused at checkout
    sqlx::query("INSERT INTO purchases (charge_id, user_id, sku, stars, invoice_id, revives, created_at) VALUES ($1,$2,'starter_pack',60,$3,5,$4)")
        .bind(format!("charge-{uid}"))
        .bind(uid)
        .bind(&payload)
        .bind(now())
        .execute(&state.db)
        .await
        .unwrap();
    assert!(
        check_pre_checkout(&state.db, &query(&payload, 60))
            .await
            .is_err()
    );
}

#[tokio::test]
async fn invoices_are_rate_limited_per_player() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let uid = user["id"].as_i64().unwrap();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    for i in 0..INVOICES_PER_MINUTE {
        sqlx::query("INSERT INTO invoices (id, user_id, sku, stars, created_at) VALUES ($1,$2,'revive_1',25,$3)")
            .bind(format!("ww3:revive_1:{uid}:{i}"))
            .bind(uid)
            .bind(now())
            .execute(&state.db)
            .await
            .unwrap();
    }
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/invoice",
        Some(json!({"sku": "revive_1", "consent": true})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("RATE_LIMITED"));
}

/// A free dotted address for a test rig, derived from the user id
fn test_ip(uid: i64) -> String {
    let n = uid.unsigned_abs();
    format!(
        "{}.{}.{}.{}",
        n % 256,
        (n >> 8) % 256,
        (n >> 16) % 256,
        (n >> 24) % 256
    )
}

#[tokio::test]
async fn a_hack_settles_once_and_addresses_stay_unique() {
    let Some(state) = db_state().await else {
        return;
    };
    let state = wide(state).await;
    let target = unique_user();
    let attacker = unique_user();
    let target_init = signed_init_data(TEST_TOKEN, &target, now());
    let attacker_init = signed_init_data(TEST_TOKEN, &attacker, now());
    let target_ip = test_ip(target["id"].as_i64().unwrap());

    let publish =
        |ip: String, bank: i64| json!({"ip": ip, "bank": bank, "firewall": 1, "hacks": 0});
    let (status, _, _) = call(
        &state,
        "POST",
        "/api/hackers_publish",
        Some(publish(target_ip.clone(), 1000)),
        Some(&target_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    // The attacker cannot take the target's address, nor publish a malformed one
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/hackers_publish",
        Some(publish(target_ip.clone(), 0)),
        Some(&attacker_init),
        None,
    )
    .await;
    assert_eq!(body["parameters"]["code"], json!("IP_TAKEN"));
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/hackers_publish",
        Some(publish("x".repeat(5000), 0)),
        Some(&attacker_init),
        None,
    )
    .await;
    assert_eq!(body["parameters"]["code"], json!("INVALID_INPUT"));

    let (_, _, body) = call(
        &state,
        "POST",
        "/api/hackers_hack",
        Some(json!({"target_id": target["id"]})),
        Some(&attacker_init),
        None,
    )
    .await;
    let hack_id = body["result"]["hack_id"].as_str().unwrap().to_string();

    let mut tasks = tokio::task::JoinSet::new();
    for _ in 0..6 {
        let state = state.clone();
        let init = attacker_init.clone();
        let hack_id = hack_id.clone();
        tasks.spawn(async move {
            call(
                &state,
                "POST",
                "/api/hackers_result",
                Some(json!({"hack_id": hack_id, "won": true})),
                Some(&init),
                None,
            )
            .await
            .2
        });
    }
    let mut stolen = 0;
    while let Some(body) = tasks.join_next().await {
        stolen += body.unwrap()["result"]["stolen"].as_i64().unwrap();
    }
    assert_eq!(stolen, 100);
    let bank: i64 = sqlx::query("SELECT bank FROM hacker_rigs WHERE user_id=$1")
        .bind(target["id"].as_i64().unwrap())
        .fetch_one(&state.db)
        .await
        .unwrap()
        .try_get("bank")
        .unwrap();
    assert_eq!(bank, 900);
}
