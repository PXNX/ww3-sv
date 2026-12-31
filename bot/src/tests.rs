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
    let future = signed_init_data(TEST_TOKEN, &user, now() + MAX_AGE);
    assert!(verify_init_data(Some(&future), TEST_TOKEN).is_none());
    let extreme = signed_fields(
        TEST_TOKEN,
        &[
            ("auth_date", i64::MIN.to_string()),
            ("query_id", "x".to_string()),
            ("user", user.to_string()),
        ],
    );
    assert!(verify_init_data(Some(&extreme), TEST_TOKEN).is_none());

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
fn only_the_giftable_looks_can_be_wrapped() {
    assert!(is_giftable_look("shirt", "flamingo"));
    for color in ["#00a8ff", "#fa983a", "#78909c"] {
        assert!(is_giftable_look("shirtColor", color));
    }
    assert!(!is_giftable_look("shirt", "gold"));
    assert!(!is_giftable_look("shirtColor", "#d4a017"));
    assert!(!is_giftable_look("hat", "cowboy"));
    assert!(!is_giftable_look("shirt", ""));
    assert!(!is_giftable_look("", "flamingo"));
}

#[test]
fn gift_codes_are_twelve_alphanumeric_characters() {
    for _ in 0..100 {
        let code = new_gift_code();
        assert_eq!(code.len(), 12);
        assert!(code.bytes().all(|b| b.is_ascii_alphanumeric()), "{code}");
        assert!(valid_gift_code(&code));
    }
    assert!(valid_gift_code("Ab12Cd34"));
    assert!(!valid_gift_code("abc"));
    assert!(!valid_gift_code(&"a".repeat(25)));
    assert!(!valid_gift_code("ab cd"));
    assert!(!valid_gift_code(""));
}

#[test]
fn gift_start_params_and_links_match_the_client() {
    assert_eq!(gift_code_from_param("gift_Ab12Cd34"), Some("Ab12Cd34"));
    assert_eq!(gift_code_from_param("gift_a"), None);
    assert_eq!(gift_code_from_param("MN5"), None);
    assert_eq!(
        gift_link("ww3_test_bot", "Ab12Cd34").as_deref(),
        Some("https://t.me/ww3_test_bot?start=gift_Ab12Cd34")
    );
    assert_eq!(gift_link("", "Ab12Cd34"), None);
}

#[tokio::test]
async fn gift_look_refuses_non_giftable_looks() {
    let state = test_state();
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    for body in [
        json!({"part": "shirt", "value": "gold"}),
        json!({"part": "hat", "value": "cowboy"}),
        json!({"part": "shirtColor", "value": "#d4a017"}),
        json!({"part": "shirt"}),
        json!({}),
    ] {
        let (status, _, body) = call(
            &state,
            "POST",
            "/api/gift_look",
            Some(body.clone()),
            Some(&init),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");
        assert_eq!(body["parameters"]["code"], json!("UNKNOWN_LOOK"), "{body}");
    }
}

#[tokio::test]
async fn gift_look_rejects_malformed_recipients() {
    let state = test_state();
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    for to in [
        json!(0),
        json!(-5),
        json!(""),
        json!("0"),
        json!("abc"),
        json!("-12"),
        json!(1.5),
        json!(true),
        json!({"id": 5}),
    ] {
        let (status, _, body) = call(
            &state,
            "POST",
            "/api/gift_look",
            Some(json!({"to": to, "part": "shirt", "value": "flamingo"})),
            Some(&init),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");
        assert_eq!(body["parameters"]["code"], json!("INVALID_INPUT"), "{body}");
    }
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
async fn presence_records_a_heartbeat() {
    let state = test_state();
    let init = signed_init_data(TEST_TOKEN, &json!({"id": 1}), now());
    assert_eq!(state.presence_of(1, now()), (false, false));
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/presence",
        Some(json!({"in_raid": true})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({"ok": true, "result": {}}));
    assert_eq!(state.presence_of(1, now()), (true, true));
    // A minute without a heartbeat is offline, and in a raid only counts while online
    assert_eq!(
        state.presence_of(1, now() + ONLINE_WINDOW + 1),
        (false, false)
    );
}

#[test]
fn friends_have_string_ids_and_a_name() {
    let friend = friend_entry(42, Some(" "), Some("mo"), None, true, false);
    assert_eq!(
        friend,
        json!({"id": "42", "name": "mo", "online": true, "in_raid": false,
            "photo_url": "https://t.me/i/userpic/320/mo.jpg"})
    );
    assert_eq!(
        friend_entry(42, None, None, None, false, false)["name"],
        json!("Player")
    );
    // A shared avatar look rides along; without one the field is left out
    let dressed = json!({"version": 1, "hat": "cowboy"});
    assert_eq!(
        friend_entry(42, None, None, Some(&dressed), false, false)["look"],
        dressed
    );
    assert!(
        friend_entry(42, None, None, None, false, false)
            .get("look")
            .is_none()
    );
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

    // A friend comes in the client's shape, online once they sent a heartbeat
    let friend = unique_user();
    let (uid, fid) = (user["id"].as_i64().unwrap(), friend["id"].as_i64().unwrap());
    upsert_account(&state.db, &friend).await.unwrap();
    sqlx::query("INSERT INTO friendships (user_id, friend_id, created_at) VALUES ($1,$2,$3)")
        .bind(uid)
        .bind(fid)
        .bind(now())
        .execute(&state.db)
        .await
        .unwrap();
    state.report_presence(fid, false, now());
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/friends",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(
        body["result"]["friends"],
        json!([{"id": fid.to_string(), "name": "Tester", "online": true, "in_raid": false,
            "photo_url": "https://t.me/i/userpic/320/tester.jpg"}])
    );
}

#[tokio::test]
async fn a_shared_avatar_shows_on_friends_and_squad_members() {
    let Some(state) = db_state().await else {
        return;
    };
    let (_, ia, _, _, ib, idb) = squad_pair(&state).await;
    let look = json!({"version": 1, "shirt": "tee", "hat": "cowboy"});

    // The second player shares their avatar
    let (status, _, _) = call(
        &state,
        "POST",
        "/api/avatar_set",
        Some(json!({"look": look})),
        Some(&ib),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    // The friend list of the first carries it
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/friends",
        Some(json!({})),
        Some(&ia),
        None,
    )
    .await;
    assert_eq!(body["result"]["friends"][0]["look"], look);

    // A malformed look is refused and keeps the stored one
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/avatar_set",
        Some(json!({"look": "x"})),
        Some(&ib),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("BAD_LOOK"));

    // And a squad member carries it too
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_invite",
        Some(json!({"friend_id": idb.to_string()})),
        Some(&ia),
        None,
    )
    .await;
    let invite_id = body["result"]["id"].as_str().unwrap().to_string();
    call(
        &state,
        "POST",
        "/api/squad_respond",
        Some(json!({"invite_id": invite_id, "accept": true})),
        Some(&ib),
        None,
    )
    .await;
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_state",
        Some(json!({})),
        Some(&ia),
        None,
    )
    .await;
    let members = body["result"]["squad"]["members"].as_array().unwrap();
    let mate = members
        .iter()
        .find(|member| member["id"] == json!(idb.to_string()))
        .unwrap();
    assert_eq!(mate["look"], look);
}

#[tokio::test]
async fn a_friend_squad_is_joined_from_the_list() {
    let Some(state) = db_state().await else {
        return;
    };
    let (_, ia, ida, _, ib, idb) = squad_pair(&state).await;

    // The second player joins the first: no squad exists yet, so one led by them is created
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/squad_join_friend",
        Some(json!({"friend_id": ida.to_string()})),
        Some(&ib),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["squad"]["leader_id"], json!(ida.to_string()));
    let squad_id = body["result"]["squad"]["id"].clone();
    assert_eq!(
        body["result"]["squad"]["members"].as_array().unwrap().len(),
        2
    );

    // The friend sees the joiner in their squad
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_state",
        Some(json!({})),
        Some(&ia),
        None,
    )
    .await;
    assert_eq!(body["result"]["squad"]["id"], squad_id);
    assert!(
        body["result"]["squad"]["members"]
            .as_array()
            .unwrap()
            .iter()
            .any(|member| member["id"] == json!(idb.to_string()))
    );

    // Joining again changes nothing
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_join_friend",
        Some(json!({"friend_id": ida.to_string()})),
        Some(&ib),
        None,
    )
    .await;
    assert_eq!(body["result"]["squad"]["id"], squad_id);

    // Someone who is not a friend is refused
    let stranger = unique_user();
    upsert_account(&state.db, &stranger).await.unwrap();
    let stranger_init = signed_init_data(TEST_TOKEN, &stranger, now());
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/squad_join_friend",
        Some(json!({"friend_id": ida.to_string()})),
        Some(&stranger_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("NOT_FRIENDS"));
}

/// Two signed-in players who are friends and online, as the squad endpoints need them
async fn squad_pair(state: &AppState) -> (Value, String, i64, Value, String, i64) {
    let (a, b) = (unique_user(), unique_user());
    let (ia, ib) = (
        signed_init_data(TEST_TOKEN, &a, now()),
        signed_init_data(TEST_TOKEN, &b, now()),
    );
    let (ida, idb) = (a["id"].as_i64().unwrap(), b["id"].as_i64().unwrap());
    for user in [&a, &b] {
        upsert_account(&state.db, user).await.unwrap();
    }
    for id in [ida, idb] {
        state.report_presence(id, false, now());
    }
    for (x, y) in [(ida, idb), (idb, ida)] {
        sqlx::query(
            "INSERT INTO friendships (user_id, friend_id, created_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING",
        )
        .bind(x)
        .bind(y)
        .bind(now())
        .execute(&state.db)
        .await
        .unwrap();
    }
    (a, ia, ida, b, ib, idb)
}

#[tokio::test]
async fn a_squad_invite_is_accepted_into_a_squad() {
    let Some(state) = db_state().await else {
        return;
    };
    let (_, ia, ida, _, ib, idb) = squad_pair(&state).await;

    let (status, _, body) = call(
        &state,
        "POST",
        "/api/squad_invite",
        Some(json!({"friend_id": idb.to_string()})),
        Some(&ia),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let invite_id = body["result"]["id"].as_str().unwrap().to_string();
    assert_eq!(body["result"]["to_id"], json!(idb.to_string()));

    // The invitee sees it in their state, from a friend who is online
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_state",
        Some(json!({})),
        Some(&ib),
        None,
    )
    .await;
    assert_eq!(body["result"]["you"], json!(idb.to_string()));
    assert_eq!(body["result"]["invites"][0]["id"], json!(invite_id));
    assert_eq!(body["result"]["invites"][0]["from"]["online"], json!(true));

    // Accepting puts both in one squad, the inviter leading
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/squad_respond",
        Some(json!({"invite_id": invite_id, "accept": true})),
        Some(&ib),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["squad"]["leader_id"], json!(ida.to_string()));
    assert_eq!(
        body["result"]["squad"]["members"].as_array().unwrap().len(),
        2
    );

    // The leader sees the same squad, and the invite is gone
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_state",
        Some(json!({})),
        Some(&ia),
        None,
    )
    .await;
    assert_eq!(
        body["result"]["squad"]["members"].as_array().unwrap().len(),
        2
    );
    assert_eq!(body["result"]["outgoing"], json!([]));
}

#[tokio::test]
async fn squad_invites_need_friends_who_are_online() {
    let Some(state) = db_state().await else {
        return;
    };
    let (_, ia, ida, _, _, _) = squad_pair(&state).await;

    // A stranger cannot be invited
    let stranger = unique_user();
    upsert_account(&state.db, &stranger).await.unwrap();
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/squad_invite",
        Some(json!({"friend_id": stranger["id"].as_i64().unwrap().to_string()})),
        Some(&ia),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("NOT_FRIENDS"));

    // A friend who never reported presence counts as offline
    let offline = unique_user();
    let ido = offline["id"].as_i64().unwrap();
    upsert_account(&state.db, &offline).await.unwrap();
    sqlx::query("INSERT INTO friendships (user_id, friend_id, created_at) VALUES ($1,$2,$3)")
        .bind(ida)
        .bind(ido)
        .bind(now())
        .execute(&state.db)
        .await
        .unwrap();
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/squad_invite",
        Some(json!({"friend_id": ido.to_string()})),
        Some(&ia),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("NOT_ONLINE"));
}

#[tokio::test]
async fn a_squad_link_joins_anyone_and_makes_friends() {
    let Some(state) = db_state().await else {
        return;
    };
    let (_, ia, ida, _, _, _) = squad_pair(&state).await;
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_link",
        Some(json!({})),
        Some(&ia),
        None,
    )
    .await;
    let code = body["result"]["code"].as_str().unwrap().to_string();
    assert!(body["result"]["expires_at"].as_i64().unwrap() > now() * 1000);

    // Anyone with the link joins, friend or not
    let c = unique_user();
    let ic = signed_init_data(TEST_TOKEN, &c, now());
    let idc = c["id"].as_i64().unwrap();
    upsert_account(&state.db, &c).await.unwrap();
    state.report_presence(idc, false, now());
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/squad_join",
        Some(json!({"code": code})),
        Some(&ic),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["squad"]["leader_id"], json!(ida.to_string()));
    assert!(are_friends(&state.db, ida, idc).await.unwrap());
    assert!(are_friends(&state.db, idc, ida).await.unwrap());

    // The squad is full at three, counting the leader
    let d = unique_user();
    let id_d = signed_init_data(TEST_TOKEN, &d, now());
    upsert_account(&state.db, &d).await.unwrap();
    state.report_presence(d["id"].as_i64().unwrap(), false, now());
    let (status, _, _) = call(
        &state,
        "POST",
        "/api/squad_join",
        Some(json!({"code": code})),
        Some(&id_d),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    // A fourth player no longer fits
    let e = unique_user();
    let id_e = signed_init_data(TEST_TOKEN, &e, now());
    upsert_account(&state.db, &e).await.unwrap();
    state.report_presence(e["id"].as_i64().unwrap(), false, now());
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/squad_join",
        Some(json!({"code": code})),
        Some(&id_e),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("SQUAD_FULL"));
}

#[tokio::test]
async fn leaving_hands_the_squad_to_the_next_member() {
    let Some(state) = db_state().await else {
        return;
    };
    let (_, ia, _, _, ib, idb) = squad_pair(&state).await;
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_invite",
        Some(json!({"friend_id": idb.to_string()})),
        Some(&ia),
        None,
    )
    .await;
    let invite_id = body["result"]["id"].as_str().unwrap().to_string();
    call(
        &state,
        "POST",
        "/api/squad_respond",
        Some(json!({"invite_id": invite_id, "accept": true})),
        Some(&ib),
        None,
    )
    .await;
    // A third member through the shared link, so the squad survives a leave
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_link",
        Some(json!({})),
        Some(&ia),
        None,
    )
    .await;
    let code = body["result"]["code"].as_str().unwrap().to_string();
    let c = unique_user();
    let ic = signed_init_data(TEST_TOKEN, &c, now());
    upsert_account(&state.db, &c).await.unwrap();
    state.report_presence(c["id"].as_i64().unwrap(), false, now());
    call(
        &state,
        "POST",
        "/api/squad_join",
        Some(json!({"code": code})),
        Some(&ic),
        None,
    )
    .await;

    // The leader leaves: the member who joined first takes over
    let (status, _, _) = call(
        &state,
        "POST",
        "/api/squad_leave",
        Some(json!({})),
        Some(&ia),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_state",
        Some(json!({})),
        Some(&ib),
        None,
    )
    .await;
    assert_eq!(body["result"]["squad"]["leader_id"], json!(idb.to_string()));
    assert_eq!(
        body["result"]["squad"]["members"].as_array().unwrap().len(),
        2
    );

    // The last member leaving dissolves what is left
    call(
        &state,
        "POST",
        "/api/squad_leave",
        Some(json!({})),
        Some(&ib),
        None,
    )
    .await;
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_state",
        Some(json!({})),
        Some(&ic),
        None,
    )
    .await;
    assert_eq!(body["result"]["squad"], json!(null));
}

#[tokio::test]
async fn relay_frames_reach_the_squad_but_not_the_sender() {
    let Some(state) = db_state().await else {
        return;
    };
    let (_, ia, ida, _, ib, idb) = squad_pair(&state).await;
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_link",
        Some(json!({})),
        Some(&ia),
        None,
    )
    .await;
    let code = body["result"]["code"].as_str().unwrap().to_string();
    call(
        &state,
        "POST",
        "/api/squad_join",
        Some(json!({"code": code})),
        Some(&ib),
        None,
    )
    .await;

    let (tx_a, mut rx_a) = tokio::sync::mpsc::unbounded_channel();
    let (tx_b, mut rx_b) = tokio::sync::mpsc::unbounded_channel();
    state.squad_hub.connect(ida, tx_a);
    state.squad_hub.connect(idb, tx_b);

    relay_frame(&state, ida, &json!({"payload": {"kind": "test"}})).await;
    assert!(rx_a.try_recv().is_err(), "the sender does not hear itself");
    let frame = rx_b.try_recv().unwrap();
    assert_eq!(frame["type"], json!("relay"));
    assert_eq!(frame["from"], json!(ida.to_string()));
    assert_eq!(frame["payload"], json!({"kind": "test"}));

    // A targeted frame only reaches the named member
    relay_frame(&state, ida, &json!({"payload": 1, "to": idb.to_string()})).await;
    assert!(rx_b.try_recv().is_ok());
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
    // A hack needs the attacker's own rig, whose address goes into the trace
    let attacker_ip = test_ip(attacker["id"].as_i64().unwrap());
    let (status, _, _) = call(
        &state,
        "POST",
        "/api/hackers_publish",
        Some(publish(attacker_ip, 0)),
        Some(&attacker_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);

    // A numeric id is accepted as well as the string the server hands out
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
    // Exactly one result settles the hack; the others find it over
    let mut stolen = 0;
    let mut expired = 0;
    while let Some(body) = tasks.join_next().await {
        let body = body.unwrap();
        if body["ok"] == json!(true) {
            stolen += body["result"]["stolen"].as_i64().unwrap();
        } else {
            assert_eq!(body["parameters"]["code"], json!("EXPIRED"));
            expired += 1;
        }
    }
    assert_eq!((stolen, expired), (100, 5));
    let bank: i64 = sqlx::query("SELECT bank FROM hacker_rigs WHERE user_id=$1")
        .bind(target["id"].as_i64().unwrap())
        .fetch_one(&state.db)
        .await
        .unwrap()
        .try_get("bank")
        .unwrap();
    assert_eq!(bank, 900);
}

// ---------------------------------------------------------------------------------------------
// Rivals: the wire shapes the client (src/lib/services/rivals.ts) accepts
// ---------------------------------------------------------------------------------------------

use crate::rivals;

/// The client's `isId`: a non-empty string of at most 64 characters
fn client_id(value: &Value) -> bool {
    value
        .as_str()
        .is_some_and(|s| !s.is_empty() && s.len() <= 64)
}

/// The client's `isTime`: a positive number (milliseconds)
fn client_time(value: &Value) -> bool {
    value.as_f64().is_some_and(|t| t > 0.0)
}

/// The client's `toAmount`: a non-negative number
fn client_amount(value: &Value) -> bool {
    value.as_f64().is_some_and(|n| n >= 0.0)
}

/// The client's `parsePlayer`: string id, non-empty name, an https photo if any
fn client_player(value: &Value) -> bool {
    client_id(&value["id"])
        && value["name"].as_str().is_some_and(|n| !n.trim().is_empty())
        && (value.get("photo_url").is_none()
            || value["photo_url"]
                .as_str()
                .is_some_and(|p| p.starts_with("https://")))
}

/// The client's `parseResources`: an object whose four amounts are missing or non-negative
fn client_resources(value: &Value) -> bool {
    value.is_object()
        && rivals::RESOURCES
            .iter()
            .all(|k| value.get(k).is_none_or(client_amount))
}

/// The client's `parseBase`, as far as the server can know it (kinds are checked by form here)
fn client_base(value: &Value) -> bool {
    let Some(buildings) = value["buildings"].as_array() else {
        return false;
    };
    buildings.len() <= rivals::MAX_BUILDINGS
        && buildings.iter().any(|b| b["kind"] == "hq")
        && buildings.iter().all(|b| {
            b["kind"].is_string()
                && b["x"].as_i64().is_some_and(|x| (0..12).contains(&x))
                && b["y"].as_i64().is_some_and(|y| (0..8).contains(&y))
        })
}

fn client_rival(value: &Value) -> bool {
    client_player(value)
        && client_base(&value["base"])
        && client_resources(&value["loot"])
        && value.get("level").is_none_or(client_amount)
}

fn client_raid(value: &Value) -> bool {
    client_id(&value["id"])
        && ["raided", "defended", "plundered"].contains(&value["kind"].as_str().unwrap_or(""))
        && client_player(&value["player"])
        && client_resources(value.get("loot").unwrap_or(&json!({})))
        && client_time(&value["at"])
}

fn client_hacker(value: &Value) -> bool {
    client_player(value)
        && value["ip"].as_str().is_some_and(valid_ipv4)
        && client_amount(&value["bank"])
        && value.get("firewall").is_none_or(client_amount)
        && value.get("hacks").is_none_or(client_amount)
}

fn client_firewall_entry(value: &Value) -> bool {
    client_id(&value["id"])
        && client_player(&value["player"])
        && value.get("stolen").is_none_or(client_amount)
        && client_time(&value["at"])
        && value["ip"].as_str().is_some_and(valid_ipv4)
}

fn hq_base() -> Value {
    json!({"buildings": [{"kind": "hq", "x": 9, "y": 3}, {"kind": "mg", "x": 5, "y": 2, "damage_scale": 1.2}]})
}

#[test]
fn rival_ids_are_read_from_strings_or_numbers() {
    assert_eq!(rivals::parse_user_id(&json!("123")), Some(123));
    assert_eq!(rivals::parse_user_id(&json!(123)), Some(123));
    assert_eq!(
        rivals::parse_user_id(&json!("9223372036854775807")),
        Some(i64::MAX)
    );
    for bad in [
        json!("0123"),
        json!("12a"),
        json!(""),
        json!("-5"),
        json!(-5),
        json!(0),
        json!(1.5),
        json!("99999999999999999999"),
        json!(null),
        json!(true),
    ] {
        assert_eq!(rivals::parse_user_id(&bad), None, "{bad}");
    }
    assert_eq!(rivals::parse_id(&json!("abc")), Some("abc".into()));
    assert_eq!(rivals::parse_id(&json!(42)), Some("42".into()));
    assert_eq!(rivals::parse_id(&json!("")), None);
    assert_eq!(rivals::parse_id(&json!("x".repeat(65))), None);
    assert_eq!(rivals::parse_id(&json!({})), None);
}

#[test]
fn bases_keep_only_the_contract_keys() {
    let mut raw = hq_base();
    raw["buildings"][0]["secret"] = json!("dropped");
    raw["buildings"][0]["look"] = json!({"key": "hq", "level": 3});
    raw["buildings"][1]["look"] = json!({"key": "castle", "level": 3});
    raw["buildings"][1]["crystal"] = json!({"type": "bulwark", "level": 2});
    let base = rivals::parse_base(&raw).unwrap();
    assert_eq!(
        base,
        json!({"buildings": [
            {"kind": "hq", "x": 9, "y": 3, "look": {"key": "hq", "level": 3}},
            {"kind": "mg", "x": 5, "y": 2, "damage_scale": 1.2, "crystal": {"type": "bulwark", "level": 2}}
        ], "defense_scale": 1.0})
    );
    assert!(client_base(&base));

    let two_hqs =
        json!({"buildings": [{"kind": "hq", "x": 1, "y": 1}, {"kind": "hq", "x": 2, "y": 1}]});
    let no_hq = json!({"buildings": [{"kind": "mg", "x": 1, "y": 1}]});
    let off_grid = json!({"buildings": [{"kind": "hq", "x": 12, "y": 1}]});
    let bad_kind = json!({"buildings": [{"kind": "HQ!", "x": 1, "y": 1}]});
    let bad_scale = json!({"buildings": [{"kind": "hq", "x": 1, "y": 1, "hp_scale": 0}]});
    let bad_defense = json!({"buildings": [{"kind": "hq", "x": 1, "y": 1}], "defense_scale": 900});
    let fractional = json!({"buildings": [{"kind": "hq", "x": 1.5, "y": 1}]});
    let too_many = json!({"buildings": vec![json!({"kind": "hq", "x": 1, "y": 1}); 121]});
    for bad in [
        two_hqs,
        no_hq,
        off_grid,
        bad_kind,
        bad_scale,
        bad_defense,
        fractional,
        too_many,
        json!({"buildings": []}),
        json!([]),
    ] {
        assert_eq!(rivals::parse_base(&bad), None, "{bad}");
    }
}

#[test]
fn building_look_keys_follow_the_client_pattern() {
    for good in [
        "hq",
        "training",
        "dojo",
        "radar",
        "bunker",
        "house-3",
        "warehouse-gold-1",
    ] {
        assert!(rivals::valid_look_key(good), "{good}");
    }
    for bad in [
        "",
        "house-",
        "house-12",
        "warehouse-gold",
        "warehouse-silver-1",
        "warehouse-gold-1x",
        "HQ",
    ] {
        assert!(!rivals::valid_look_key(bad), "{bad}");
    }
}

#[test]
fn publish_input_is_capped_and_checked() {
    let published = rivals::parse_publish(&json!({
        "base": hq_base(),
        "exposed": {"wood": 10.9, "gold": 1e12},
        "level": 500
    }))
    .unwrap();
    assert_eq!(published.exposed, [10, 0, 0, rivals::MAX_RESOURCE]);
    assert_eq!(published.level, 99);
    assert!(rivals::parse_publish(&json!({"base": hq_base(), "exposed": {"wood": -1}})).is_err());
    assert!(rivals::parse_publish(&json!({"base": hq_base()})).is_err());

    let rig =
        rivals::parse_rig(&json!({"ip": "10.0.0.1", "bank": 5e12, "firewall": 3, "hacks": 2}))
            .unwrap();
    assert_eq!(rig.bank, rivals::MAX_BANK);
    assert_eq!((rig.firewall, rig.hacks, rig.look), (3, 2, None));
    for bad in [
        json!({"ip": "10.0.0.01", "bank": 1}),
        json!({"ip": "10.0.0.1"}),
        json!({"ip": "10.0.0.1", "bank": -1}),
        json!({"ip": "10.0.0.1", "bank": 1, "firewall": 11}),
        json!({"ip": "10.0.0.1", "bank": 1, "look": "x"}),
        json!({"ip": "10.0.0.1", "bank": 1, "look": {"pad": "x".repeat(5000)}}),
    ] {
        assert!(rivals::parse_rig(&bad).is_err(), "{bad}");
    }
}

#[test]
fn shares_and_caps_follow_the_contract() {
    assert_eq!(
        rivals::raid_loot(&[1000, 999, 0, 5], false),
        [200, 199, 0, 1]
    );
    assert_eq!(rivals::raid_loot(&[1000, 0, 0, 0], true), [300, 0, 0, 0]);
    assert_eq!(
        rivals::capped_loot(&[200, 50, 10, 0], &[100, 60, -5, 9]),
        [100, 50, 0, 0]
    );
    assert_eq!(rivals::steal_amount(1000, false), 100);
    assert_eq!(rivals::steal_amount(1000, true), 150);
    assert_eq!(rivals::steal_amount(999, false), 99);
    assert_eq!(rivals::steal_amount(10_000_000, false), rivals::HACK_CAP);
    assert_eq!(rivals::steal_amount(-5, false), 0);
}

#[test]
fn rival_wire_shapes_match_the_client() {
    let player = rivals::player_entry(7, Some("  "), Some("nadja"));
    assert_eq!(player, json!({"id": "7", "name": "nadja"}));
    assert!(client_player(&player));
    assert_eq!(rivals::player_entry(7, None, None)["name"], json!("Player"));
    let long = "é".repeat(80);
    assert_eq!(
        rivals::player_entry(7, Some(&long), None)["name"]
            .as_str()
            .unwrap()
            .chars()
            .count(),
        64
    );

    let base = rivals::parse_base(&hq_base()).unwrap();
    let rival = rivals::rival_entry(7, Some("Nadja"), None, 3, base, &[100, 0, 0, 0], true);
    assert!(client_rival(&rival), "{rival}");
    assert_eq!(rival["loot"]["wood"], json!(30));
    assert_eq!(rival["revenge"], json!(true));

    let hacker = rivals::hacker_entry(
        8,
        Some("Zero"),
        None,
        "10.4.4.1",
        120,
        2,
        5,
        Some(json!({"hair": "x"})),
        false,
    );
    assert!(client_hacker(&hacker), "{hacker}");
    assert_eq!(hacker["look"], json!({"hair": "x"}));
    let bare = rivals::hacker_entry(8, None, None, "10.4.4.1", 0, 1, 0, None, false);
    assert!(client_hacker(&bare) && bare.get("look").is_none());

    let loot = json!({"wood": 5, "stone": 1, "iron": 0, "gold": 0});
    let raided = rivals::raid_line(
        1,
        "a1",
        2,
        1,
        "won",
        &loot,
        1_700_000_000,
        (Some("V"), None),
    );
    assert!(client_raid(&raided), "{raided}");
    assert_eq!(raided["kind"], json!("raided"));
    assert_eq!(raided["player"]["id"], json!("2"));
    assert_eq!(raided["at"], json!(1_700_000_000_000i64));
    let defended = rivals::raid_line(1, "a2", 2, 1, "lost", &loot, 1, (None, None));
    assert_eq!(
        (defended["kind"].clone(), defended["loot"]["wood"].clone()),
        (json!("defended"), json!(0))
    );
    let plundered = rivals::raid_line(2, "a1", 2, 1, "won", &loot, 1, (None, None));
    assert_eq!(plundered["kind"], json!("plundered"));
    assert_eq!(plundered["player"]["id"], json!("1"));

    let entry = rivals::firewall_line("h1", 3, "172.16.0.9", 0, 1_700_000_000, (Some("Mo"), None));
    assert!(client_firewall_entry(&entry), "{entry}");
    assert_eq!(entry["blocked"], json!(true));
}

/// Calls a rival endpoint as a player; answers the whole JSON body
async fn rival_call(state: &AppState, init: &str, name: &str, input: Value) -> Value {
    call(
        state,
        "POST",
        &format!("/api/{name}"),
        Some(input),
        Some(init),
        None,
    )
    .await
    .2
}

fn refusal(body: &Value) -> &str {
    body["parameters"]["code"].as_str().unwrap_or("")
}

async fn forget_rivals(state: &AppState, users: &[i64]) {
    for table in ["beachhead_bases", "hacker_rigs"] {
        sqlx::query(&format!("DELETE FROM {table} WHERE user_id = ANY($1)"))
            .bind(users)
            .execute(&state.db)
            .await
            .unwrap();
    }
    for table in ["beachhead_attacks", "hacker_hacks"] {
        sqlx::query(&format!(
            "DELETE FROM {table} WHERE attacker_id = ANY($1) OR target_id = ANY($1)"
        ))
        .bind(users)
        .execute(&state.db)
        .await
        .unwrap();
    }
}

#[tokio::test]
async fn a_raid_follows_the_rivals_contract() {
    let Some(state) = db_state().await else {
        return;
    };
    let (target, attacker, third) = (unique_user(), unique_user(), unique_user());
    let ids: Vec<i64> = [&target, &attacker, &third]
        .iter()
        .map(|u| u["id"].as_i64().unwrap())
        .collect();
    let [target_init, attacker_init, third_init] =
        [&target, &attacker, &third].map(|u| signed_init_data(TEST_TOKEN, u, now()));
    let target_id = ids[0].to_string();
    let attacker_id = ids[1].to_string();

    for init in [&target_init, &attacker_init, &third_init] {
        let body = rival_call(
            &state,
            init,
            "beachhead_publish",
            json!({"base": hq_base(), "exposed": {"wood": 1000, "stone": 10, "iron": 0, "gold": 5}, "level": 7}),
        )
        .await;
        assert_eq!(body["result"], json!({}), "{body}");
    }
    let body = rival_call(
        &state,
        &target_init,
        "beachhead_publish",
        json!({"base": {"buildings": []}}),
    )
    .await;
    assert_eq!(refusal(&body), "INVALID_INPUT");

    // Every listed rival is one the client can read, and never the caller
    let body = rival_call(&state, &attacker_init, "beachhead_rivals", json!({})).await;
    let rivals_list = body["result"]["rivals"].as_array().unwrap();
    assert!(rivals_list.len() <= 6);
    assert!(rivals_list.iter().all(client_rival), "{body}");
    assert!(rivals_list.iter().all(|r| r["id"] != json!(attacker_id)));

    let body = rival_call(
        &state,
        &attacker_init,
        "beachhead_attack",
        json!({"rival_id": attacker_id}),
    )
    .await;
    assert_eq!(refusal(&body), "SELF");
    let body = rival_call(
        &state,
        &attacker_init,
        "beachhead_attack",
        json!({"rival_id": "1"}),
    )
    .await;
    assert_eq!(refusal(&body), "NOT_FOUND");

    // The id comes as the string the server handed out; the attack quotes 20 % of what is exposed
    let body = rival_call(
        &state,
        &attacker_init,
        "beachhead_attack",
        json!({"rival_id": target_id}),
    )
    .await;
    let first = body["result"]["attack_id"].clone();
    assert!(client_id(&first), "{body}");
    let rival = &body["result"]["rival"];
    assert!(client_rival(rival), "{rival}");
    assert_eq!(rival["id"], json!(target_id));
    assert_eq!(rival["name"], json!("Tester"));
    assert_eq!(
        rival["loot"],
        json!({"wood": 200, "stone": 2, "iron": 0, "gold": 1})
    );
    assert_eq!(rival["revenge"], json!(false));

    // Opening another attack gives the first one up
    let body = rival_call(
        &state,
        &attacker_init,
        "beachhead_attack",
        json!({"rival_id": ids[0]}),
    )
    .await;
    let second = body["result"]["attack_id"].clone();
    assert!(client_id(&second), "{body}");
    let body = rival_call(
        &state,
        &attacker_init,
        "beachhead_result",
        json!({"attack_id": first, "won": true}),
    )
    .await;
    assert_eq!(refusal(&body), "EXPIRED");
    // Nobody else can settle it
    let body = rival_call(
        &state,
        &third_init,
        "beachhead_result",
        json!({"attack_id": second, "won": true}),
    )
    .await;
    assert_eq!(refusal(&body), "EXPIRED");

    let body = rival_call(
        &state,
        &attacker_init,
        "beachhead_result",
        json!({"attack_id": second, "won": true}),
    )
    .await;
    assert_eq!(
        body["result"]["loot"],
        json!({"wood": 200, "stone": 2, "iron": 0, "gold": 1}),
        "{body}"
    );
    let body = rival_call(
        &state,
        &attacker_init,
        "beachhead_result",
        json!({"attack_id": second, "won": true}),
    )
    .await;
    assert_eq!(refusal(&body), "EXPIRED");
    let wood: i64 = sqlx::query("SELECT wood FROM beachhead_bases WHERE user_id=$1")
        .bind(ids[0])
        .fetch_one(&state.db)
        .await
        .unwrap()
        .try_get("wood")
        .unwrap();
    assert_eq!(wood, 800);

    // The same attacker waits for the cooldown, everybody else for the shield
    let body = rival_call(
        &state,
        &attacker_init,
        "beachhead_attack",
        json!({"rival_id": target_id}),
    )
    .await;
    assert_eq!(refusal(&body), "COOLDOWN");
    let body = rival_call(
        &state,
        &third_init,
        "beachhead_attack",
        json!({"rival_id": target_id}),
    )
    .await;
    assert_eq!(refusal(&body), "SHIELDED");
    let body = rival_call(&state, &third_init, "beachhead_rivals", json!({})).await;
    assert!(
        body["result"]["rivals"]
            .as_array()
            .unwrap()
            .iter()
            .all(|r| r["id"] != json!(target_id)),
        "a shielded base is not listed"
    );

    // Both sides see the raid in their log, in the client's shape
    let body = rival_call(&state, &target_init, "beachhead_log", json!({})).await;
    let events = body["result"]["events"].as_array().unwrap();
    assert!(events.iter().all(client_raid), "{body}");
    assert_eq!(events.len(), 1);
    assert_eq!(events[0]["kind"], json!("raided"));
    assert_eq!(events[0]["id"], second);
    assert_eq!(
        events[0]["player"],
        json!({"id": attacker_id, "name": "Tester"})
    );
    assert_eq!(events[0]["loot"]["wood"], json!(200));
    assert!(events[0]["at"].as_i64().unwrap() >= now() * 1000 - 60_000);
    let body = rival_call(&state, &attacker_init, "beachhead_log", json!({})).await;
    let events = body["result"]["events"].as_array().unwrap();
    assert_eq!(events.len(), 1);
    assert_eq!(events[0]["kind"], json!("plundered"));
    assert_eq!(events[0]["player"]["id"], json!(target_id));

    // The victim gets revenge: the raider is listed first and a win would take 30 %
    let body = rival_call(&state, &target_init, "beachhead_rivals", json!({})).await;
    let first_rival = &body["result"]["rivals"][0];
    assert_eq!(first_rival["id"], json!(attacker_id), "{body}");
    assert_eq!(first_rival["revenge"], json!(true));
    assert_eq!(first_rival["loot"]["wood"], json!(300));

    // A failed raid is a defended line for the target only
    let body = rival_call(
        &state,
        &target_init,
        "beachhead_attack",
        json!({"rival_id": attacker_id}),
    )
    .await;
    let attack = body["result"]["attack_id"].clone();
    assert_eq!(body["result"]["rival"]["revenge"], json!(true));
    let body = rival_call(
        &state,
        &target_init,
        "beachhead_result",
        json!({"attack_id": attack, "won": false}),
    )
    .await;
    assert_eq!(
        body["result"]["loot"],
        json!({"wood": 0, "stone": 0, "iron": 0, "gold": 0})
    );
    let body = rival_call(&state, &attacker_init, "beachhead_log", json!({})).await;
    let events = body["result"]["events"].as_array().unwrap();
    assert!(events.iter().all(client_raid));
    // Both lines may share a second, so the defended one is found by its id
    let defended = events.iter().find(|e| e["id"] == attack).unwrap();
    assert_eq!(defended["kind"], json!("defended"));
    assert_eq!(defended["loot"]["wood"], json!(0));
    let body = rival_call(&state, &target_init, "beachhead_log", json!({})).await;
    assert_eq!(body["result"]["events"].as_array().unwrap().len(), 1);

    forget_rivals(&state, &ids).await;
}

#[tokio::test]
async fn a_hack_follows_the_rivals_contract() {
    let Some(state) = db_state().await else {
        return;
    };
    let (target, attacker) = (unique_user(), unique_user());
    let ids = [
        target["id"].as_i64().unwrap(),
        attacker["id"].as_i64().unwrap(),
    ];
    let [target_init, attacker_init] =
        [&target, &attacker].map(|u| signed_init_data(TEST_TOKEN, u, now()));
    let (target_ip, attacker_ip) = (test_ip(ids[0]), test_ip(ids[1]));
    let (target_id, attacker_id) = (ids[0].to_string(), ids[1].to_string());

    let body = rival_call(
        &state,
        &target_init,
        "hackers_publish",
        json!({"ip": target_ip, "bank": 1000, "firewall": 4, "hacks": 2, "look": {"hair": "x"}}),
    )
    .await;
    assert_eq!(body["result"], json!({}), "{body}");

    // Without a rig of one's own there is no address for the trace
    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_hack",
        json!({"target_id": target_id}),
    )
    .await;
    assert_eq!(refusal(&body), "NOT_FOUND");
    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_publish",
        json!({"ip": attacker_ip, "bank": 50, "firewall": 1, "hacks": 0}),
    )
    .await;
    assert_eq!(body["result"], json!({}), "{body}");

    let body = rival_call(&state, &attacker_init, "hackers_targets", json!({})).await;
    let targets = body["result"]["targets"].as_array().unwrap();
    assert!(targets.len() <= 8);
    assert!(targets.iter().all(client_hacker), "{body}");
    assert!(targets.iter().all(|t| t["id"] != json!(attacker_id)));

    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_lookup",
        json!({"ip": target_ip}),
    )
    .await;
    let card = &body["result"]["target"];
    assert!(client_hacker(card), "{body}");
    assert_eq!(card["id"], json!(target_id));
    assert_eq!(card["look"], json!({"hair": "x"}));
    assert_eq!(
        (card["firewall"].clone(), card["hacks"].clone()),
        (json!(4), json!(2))
    );
    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_lookup",
        json!({"ip": attacker_ip}),
    )
    .await;
    assert_eq!(refusal(&body), "SELF");
    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_lookup",
        json!({"ip": "999.1.1.1"}),
    )
    .await;
    assert_eq!(refusal(&body), "NOT_FOUND");
    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_hack",
        json!({"target_id": attacker_id}),
    )
    .await;
    assert_eq!(refusal(&body), "SELF");

    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_hack",
        json!({"target_id": target_id}),
    )
    .await;
    let hack_id = body["result"]["hack_id"].clone();
    assert!(client_id(&hack_id), "{body}");
    assert!(client_hacker(&body["result"]["target"]));
    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_result",
        json!({"hack_id": hack_id, "won": true}),
    )
    .await;
    assert_eq!(body["result"]["stolen"], json!(100), "{body}");
    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_result",
        json!({"hack_id": hack_id, "won": true}),
    )
    .await;
    assert_eq!(refusal(&body), "EXPIRED");
    let body = rival_call(
        &state,
        &attacker_init,
        "hackers_hack",
        json!({"target_id": target_id}),
    )
    .await;
    assert_eq!(refusal(&body), "COOLDOWN");

    // The victim's firewall shows the attacker's address, and hacking back is revenge
    let body = rival_call(&state, &target_init, "hackers_firewall", json!({})).await;
    let entries = body["result"]["entries"].as_array().unwrap();
    assert!(entries.iter().all(client_firewall_entry), "{body}");
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0]["id"], hack_id);
    assert_eq!(entries[0]["ip"], json!(attacker_ip));
    assert_eq!(
        entries[0]["player"],
        json!({"id": attacker_id, "name": "Tester"})
    );
    assert_eq!(
        (entries[0]["stolen"].clone(), entries[0]["blocked"].clone()),
        (json!(100), json!(false))
    );

    let body = rival_call(
        &state,
        &target_init,
        "hackers_lookup",
        json!({"ip": attacker_ip}),
    )
    .await;
    assert_eq!(body["result"]["target"]["revenge"], json!(true), "{body}");
    let body = rival_call(&state, &target_init, "hackers_targets", json!({})).await;
    assert_eq!(
        body["result"]["targets"][0]["id"],
        json!(attacker_id),
        "{body}"
    );
    assert_eq!(body["result"]["targets"][0]["revenge"], json!(true));

    // A failed hack still leaves a trace, blocked and with nothing stolen
    let body = rival_call(
        &state,
        &target_init,
        "hackers_hack",
        json!({"target_id": attacker_id}),
    )
    .await;
    let back = body["result"]["hack_id"].clone();
    let body = rival_call(
        &state,
        &target_init,
        "hackers_result",
        json!({"hack_id": back, "won": false}),
    )
    .await;
    assert_eq!(body["result"]["stolen"], json!(0));
    let body = rival_call(&state, &attacker_init, "hackers_firewall", json!({})).await;
    let entries = body["result"]["entries"].as_array().unwrap();
    assert!(entries.iter().all(client_firewall_entry));
    assert_eq!(entries[0]["blocked"], json!(true));
    assert_eq!(entries[0]["ip"], json!(target_ip));

    forget_rivals(&state, &ids).await;
}

// ---------------------------------------------------------------------------------------------
// Cloud save (docs/cloud-save-api.md, client src/lib/services/cloudSave.ts)
// ---------------------------------------------------------------------------------------------

#[test]
fn snapshots_are_string_maps_of_bounded_size() {
    let ok = json!({"campaign": "{\"level\":3}", "settings:sound": "on"});
    assert_eq!(
        progress::parse_snapshot(Some(&ok)).unwrap(),
        *ok.as_object().unwrap()
    );
    let code = |v: Value| {
        progress::parse_snapshot(Some(&v))
            .unwrap_err()
            .downcast::<ApiErr>()
            .unwrap()
            .code
    };
    assert_eq!(code(json!({"a": 1})), "INVALID_INPUT");
    assert_eq!(code(json!({"": "x"})), "INVALID_INPUT");
    assert_eq!(code(json!({"k".repeat(201): "x"})), "INVALID_INPUT");
    assert_eq!(code(json!(["x"])), "INVALID_INPUT");
    assert_eq!(
        code(json!({"big": "x".repeat(progress::MAX_SNAPSHOT_BYTES)})),
        "TOO_LARGE"
    );
    assert!(progress::parse_snapshot(None).is_err());
}

#[test]
fn transfer_codes_match_the_client_pattern() {
    let code = progress::new_code();
    assert!(progress::valid_code(&code), "{code}");
    assert!(progress::valid_code("ab_-12"));
    for bad in ["", "abc12", "ab cd12", "äbcdef", &"a".repeat(41)] {
        assert!(!progress::valid_code(bad), "{bad}");
    }
    assert_eq!(
        progress::address_key("1.2.3.4"),
        progress::address_key("1.2.3.4")
    );
    assert_ne!(
        progress::address_key("1.2.3.4"),
        progress::address_key("1.2.3.5")
    );
}

#[test]
fn the_body_limit_fits_the_biggest_snapshot() {
    let biggest = json!({"data": {"k": "x".repeat(progress::MAX_SNAPSHOT_BYTES - 16)}});
    assert!(json_size(&biggest) < MAX_BODY_BYTES);
}

#[tokio::test]
async fn progress_saves_load_and_transfer_once() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());

    let (_, _, body) = call(
        &state,
        "POST",
        "/api/progress_load",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["result"], json!({"data": null, "updated_at": 0}));

    let snapshot = json!({"campaign": "{\"level\":3}", "nul": "a\u{0}b"});
    let before = progress::now_ms();
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/progress_save",
        Some(json!({"data": snapshot})),
        Some(&init),
        None,
    )
    .await;
    let updated_at = body["result"]["updated_at"].as_i64().unwrap();
    assert!(updated_at >= before, "{body}");
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/progress_load",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(
        body["result"],
        json!({"data": snapshot, "updated_at": updated_at})
    );
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/progress_save",
        Some(json!({"data": {"a": 1}})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["parameters"]["code"], json!("INVALID_INPUT"));

    // A transfer needs no init data; the code is claimed once and leaves the account's save alone
    let address = format!("198.51.100.{}", user["id"].as_i64().unwrap() % 250);
    let request = |body: Value| {
        Request::builder()
            .method("POST")
            .uri("/api/progress_transfer")
            .header("content-type", "application/json")
            .header("x-forwarded-for", format!("{address}, 10.0.0.1"))
            .body(Body::from(body.to_string()))
            .unwrap()
    };
    let parked = json!({"campaign": "{\"level\":9}"});
    let response = app(state.clone())
        .oneshot(request(json!({"data": parked})))
        .await
        .unwrap();
    assert_eq!(response.status(), StatusCode::OK);
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    let body: Value = serde_json::from_slice(&bytes).unwrap();
    let code = body["result"]["code"].as_str().unwrap().to_string();
    assert!(progress::valid_code(&code));
    let expires_at = body["result"]["expires_at"].as_i64().unwrap();
    assert!((expires_at - (now() + progress::TRANSFER_TTL) * 1000).abs() <= 5000);

    let (_, _, body) = call(
        &state,
        "POST",
        "/api/progress_import",
        Some(json!({"code": code})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["result"], json!({"data": parked}));
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/progress_import",
        Some(json!({"code": code})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["parameters"]["code"], json!("INVITE_EXPIRED"));
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/progress_import",
        Some(json!({"code": "nope!"})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["parameters"]["code"], json!("INVITE_EXPIRED"));
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/progress_load",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["result"]["data"], snapshot);

    // One address may start only a few transfers in a while
    let mut codes = vec![];
    for _ in 1..=progress::TRANSFERS_PER_WINDOW {
        let response = app(state.clone())
            .oneshot(request(json!({"data": {}})))
            .await
            .unwrap();
        let bytes = response.into_body().collect().await.unwrap().to_bytes();
        let body: Value = serde_json::from_slice(&bytes).unwrap();
        codes.push(body);
    }
    let last = codes.pop().unwrap();
    assert!(codes.iter().all(|b| b["ok"] == json!(true)));
    assert_eq!(last["parameters"]["code"], json!("RATE_LIMITED"));
    sqlx::query("DELETE FROM progress_transfers WHERE address_key = $1")
        .bind(progress::address_key(&address))
        .execute(&state.db)
        .await
        .unwrap();
}

#[tokio::test]
async fn redeem_sends_pro_until_as_an_iso_time() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/me",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["ok"], json!(true), "{body}");
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/redeem",
        Some(json!({"code": "PRO6M"})),
        Some(&init),
        None,
    )
    .await;
    let result = &body["result"];
    assert_eq!(result["status"], json!("ok"), "{body}");
    let iso = result["pro_until"].as_str().unwrap();
    assert!(chrono::DateTime::parse_from_rfc3339(iso).is_ok(), "{iso}");
    assert_eq!(result["wallet"]["pro_until"], json!(iso));
    assert_eq!(result["wallet"]["pro"], json!(true));
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/me",
        Some(json!({})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(body["result"]["pro_until"], json!(iso));
}

#[test]
fn iso_times_are_utc_with_milliseconds() {
    assert_eq!(iso_time(0), "1970-01-01T00:00:00.000Z");
    assert_eq!(iso_time(1_700_000_000), "2023-11-14T22:13:20.000Z");
}

#[tokio::test]
async fn a_grove_move_without_a_join_still_shows_the_player() {
    let Some(state) = db_state().await else {
        return;
    };
    let (walker, watcher) = (unique_user(), unique_user());
    let [walker_init, watcher_init] =
        [&walker, &watcher].map(|u| signed_init_data(TEST_TOKEN, u, now()));
    let room = format!("R{}", walker["id"].as_i64().unwrap() % 1_000_000_000);
    let look = json!({"shirt": "#123456", "skin": "#abc", "hair": "#000"});
    // Known from an earlier call, such as `me`
    upsert_account(&state.db, &walker).await.unwrap();
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/grove_move",
        Some(json!({"room": room, "x": 12.5, "y": 3, "look": look})),
        Some(&walker_init),
        None,
    )
    .await;
    assert_eq!(body["result"], json!({}), "{body}");
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/grove_world",
        Some(json!({"room": room})),
        Some(&watcher_init),
        None,
    )
    .await;
    // The shape src/lib/services/groveWorld.ts reads: an id, finite x/y >= 0, a name source, the look
    let players = body["result"]["players"].as_array().unwrap();
    assert_eq!(players.len(), 1, "{body}");
    let player = &players[0];
    assert_eq!(player["id"], walker["id"]);
    assert_eq!(
        (player["x"].as_f64(), player["y"].as_f64()),
        (Some(12.5), Some(3.0))
    );
    assert_eq!(player["first_name"], json!("Tester"));
    assert_eq!(player["look"], look);
}

#[tokio::test]
async fn the_squad_socket_welcomes_and_relays() {
    use futures_util::{SinkExt, StreamExt};
    use tokio_tungstenite::tungstenite::Message as SocketMessage;

    type Socket = tokio_tungstenite::WebSocketStream<
        tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>,
    >;

    /// The next JSON frame, or a panic when none arrives in time
    async fn next_json(socket: &mut Socket) -> Value {
        let frame = tokio::time::timeout(std::time::Duration::from_secs(5), socket.next())
            .await
            .expect("a frame in time")
            .expect("an open frame")
            .expect("a frame");
        serde_json::from_str(frame.to_text().unwrap()).unwrap()
    }

    async fn hello(socket: &mut Socket, init: &str) {
        socket
            .send(SocketMessage::Text(
                json!({"type": "hello", "initData": init})
                    .to_string()
                    .into(),
            ))
            .await
            .unwrap();
        let welcome = next_json(socket).await;
        assert_eq!(welcome["type"], json!("welcome"));
    }

    let Some(state) = db_state().await else {
        return;
    };
    let (_, ia, ida, _, ib, _) = squad_pair(&state).await;
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/squad_link",
        Some(json!({})),
        Some(&ia),
        None,
    )
    .await;
    let code = body["result"]["code"].as_str().unwrap().to_string();
    call(
        &state,
        "POST",
        "/api/squad_join",
        Some(json!({"code": code})),
        Some(&ib),
        None,
    )
    .await;

    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let server = app(state.clone());
    tokio::spawn(async move {
        axum::serve(
            listener,
            server.into_make_service_with_connect_info::<SocketAddr>(),
        )
        .await
        .unwrap();
    });

    let url = format!("ws://{addr}/ws/squad");
    let (mut a, _) = tokio_tungstenite::connect_async(&url).await.unwrap();
    let (mut b, _) = tokio_tungstenite::connect_async(&url).await.unwrap();
    hello(&mut a, &ia).await;
    hello(&mut b, &ib).await;

    // A relay frame reaches the squad mate with the sender stamped by the server
    a.send(SocketMessage::Text(
        json!({"type": "relay", "payload": {"kind": "ping-me"}})
            .to_string()
            .into(),
    ))
    .await
    .unwrap();
    let relayed = loop {
        let frame = next_json(&mut b).await;
        if frame["type"] == json!("relay") {
            break frame;
        }
    };
    assert_eq!(relayed["payload"], json!({"kind": "ping-me"}));

    // A browser kept signed in by a session welcomes on the session alone
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/session",
        Some(json!({"token": ""})),
        Some(&ia),
        None,
    )
    .await;
    let session = body["result"]["token"].as_str().unwrap().to_string();
    let (mut c, _) = tokio_tungstenite::connect_async(&url).await.unwrap();
    c.send(SocketMessage::Text(
        json!({"type": "hello", "initData": "", "session": session})
            .to_string()
            .into(),
    ))
    .await
    .unwrap();
    let welcome = next_json(&mut c).await;
    assert_eq!(welcome["type"], json!("welcome"));
    assert_eq!(welcome["you"], json!(ida.to_string()));

    // A ping is answered
    a.send(SocketMessage::Text(
        json!({"type": "ping"}).to_string().into(),
    ))
    .await
    .unwrap();
    loop {
        let frame = next_json(&mut a).await;
        if frame["type"] == json!("pong") {
            break;
        }
    }
}

/// A request with only a session token, the way a browser that logged in before calls.
async fn call_with_session(
    state: &AppState,
    path: &str,
    body: Value,
    token: &str,
) -> (StatusCode, Value) {
    let request = Request::builder()
        .method("POST")
        .uri(path)
        .header("content-type", "application/json")
        .header("x-session-token", token)
        .body(Body::from(body.to_string()))
        .unwrap();
    let response = app(state.clone()).oneshot(request).await.unwrap();
    let status = response.status();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

#[tokio::test]
async fn a_session_keeps_a_player_signed_in() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    let uid = user["id"].as_i64().unwrap();
    upsert_account(&state.db, &user).await.unwrap();

    // A Telegram launch mints the device's session
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/session",
        Some(json!({"token": ""})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let token = body["result"]["token"].as_str().unwrap().to_string();
    assert!(token.len() >= 32);
    assert!(body["result"]["expires_at"].as_i64().unwrap() > now() * 1000);

    // Asking again with the token renews it instead of making a second one
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/session",
        Some(json!({"token": token})),
        Some(&init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["token"], json!(token));
    let rows: i64 = sqlx::query("SELECT COUNT(*)::bigint AS c FROM sessions WHERE user_id=$1")
        .bind(uid)
        .fetch_one(&state.db)
        .await
        .unwrap()
        .try_get("c")
        .unwrap();
    assert_eq!(rows, 1);

    // Without initData, the token alone is the player
    let (status, body) = call_with_session(&state, "/api/me", json!({}), &token).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["user"]["id"].as_i64(), Some(uid));

    // An unknown token is refused
    let (status, _) =
        call_with_session(&state, "/api/me", json!({}), "0".repeat(64).as_str()).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);

    // An expired one too
    sqlx::query("UPDATE sessions SET expires_at=0 WHERE user_id=$1")
        .bind(uid)
        .execute(&state.db)
        .await
        .unwrap();
    let (status, _) = call_with_session(&state, "/api/me", json!({}), &token).await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn a_session_lookup_failure_is_not_auth_failure() {
    let pool = PgPoolOptions::new()
        .acquire_timeout(std::time::Duration::from_millis(100))
        .connect_lazy("postgres://postgres:postgres@127.0.0.1:1/ww3_test")
        .unwrap();
    let state = AppState::new(test_config(), pool, reqwest::Client::new());
    // The lazy test pool cannot connect, so the session lookup hits a database error
    let (status, body) = call_with_session(&state, "/api/me", json!({}), "not-a-session").await;
    assert_eq!(status, StatusCode::INTERNAL_SERVER_ERROR, "{body}");
    assert_eq!(body["type"], json!("UNKNOWN"), "{body}");
    // An empty token is still rejected without touching the database
    let (status, _) = call_with_session(&state, "/api/me", json!({}), "").await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}

#[tokio::test]
async fn a_session_keeps_the_account_language() {
    let Some(state) = db_state().await else {
        return;
    };
    let mut user = unique_user();
    user["language_code"] = json!("de");
    let uid = user["id"].as_i64().unwrap();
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
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(
        body["result"]["catalogue"][0]["title"],
        json!("Revival-Token")
    );

    let (_, _, body) = call(
        &state,
        "POST",
        "/api/session",
        Some(json!({"token": ""})),
        Some(&init),
        None,
    )
    .await;
    let token = body["result"]["token"].as_str().unwrap().to_string();
    let (status, body) = call_with_session(&state, "/api/me", json!({}), &token).await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(
        body["result"]["catalogue"][0]["title"],
        json!("Revival-Token"),
        "a session call keeps the account's German catalogue"
    );
    let row = sqlx::query("SELECT language FROM accounts WHERE user_id=$1")
        .bind(uid)
        .fetch_one(&state.db)
        .await
        .unwrap();
    assert_eq!(
        row.try_get::<Option<String>, _>("language").unwrap(),
        Some("de".to_string())
    );
}

#[tokio::test]
async fn a_web_sign_in_is_confirmed_in_telegram() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let uid = user["id"].as_i64().unwrap();

    // The app starts a sign-in without any identity and gets a deep link with the code in it
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/login_start",
        Some(json!({})),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let code = body["result"]["code"].as_str().unwrap().to_string();
    let secret = body["result"]["secret"].as_str().unwrap().to_string();
    assert!(
        body["result"]["link"]
            .as_str()
            .unwrap()
            .ends_with(&format!("?start=login_{code}"))
    );

    // Waiting while nobody confirmed; a wrong secret learns nothing
    let poll = |secret: String| {
        let state = state.clone();
        let code = code.clone();
        async move {
            call(
                &state,
                "POST",
                "/api/login_poll",
                Some(json!({"code": code, "secret": secret})),
                None,
                None,
            )
            .await
        }
    };
    let (status, _, body) = poll(secret.clone()).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["pending"], json!(true));
    let (status, _, body) = poll("wrong".into()).await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("LOGIN_EXPIRED"));

    // The player confirms in the chat with the bot
    assert!(open_login(&state.db, &code).await.unwrap());
    let text = answer_login(&state, &format!("login:{code}"), &user).await;
    assert!(text.unwrap().starts_with("✅"));
    assert!(!open_login(&state.db, &code).await.unwrap());

    // The next poll hands out a session that signs the device in, and only once
    let (status, _, body) = poll(secret.clone()).await;
    assert_eq!(status, StatusCode::OK);
    let token = body["result"]["token"].as_str().unwrap().to_string();
    let (status, body) = call_with_session(&state, "/api/me", json!({}), &token).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["result"]["user"]["id"], json!(uid));
    let (status, _, _) = poll(secret).await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
}

#[tokio::test]
async fn a_cancelled_web_sign_in_cannot_be_confirmed() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/login_start",
        Some(json!({})),
        None,
        None,
    )
    .await;
    let code = body["result"]["code"].as_str().unwrap().to_string();
    let secret = body["result"]["secret"].as_str().unwrap().to_string();
    answer_login(&state, &format!("login_no:{code}"), &user).await;
    let text = answer_login(&state, &format!("login:{code}"), &user).await;
    assert!(!text.unwrap().starts_with("✅"));
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/login_poll",
        Some(json!({"code": code, "secret": secret})),
        None,
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("LOGIN_EXPIRED"));
    // Anything that is not a sign-in button is left to the other handlers
    assert!(answer_login(&state, "other", &user).await.is_none());
}

#[tokio::test]
async fn me_owned_lists_purchased_cosmetic_skus_as_strings() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let uid = user["id"].as_i64().unwrap();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    for (i, sku) in ["look_tinfoil", "look_tinfoil", "starter_pack"]
        .into_iter()
        .enumerate()
    {
        sqlx::query(
            "INSERT INTO purchases (charge_id, user_id, sku, stars, invoice_id, revives, created_at) \
             VALUES ($1,$2,$3,25,$4,0,$5)",
        )
        .bind(format!("owned-{uid}-{i}"))
        .bind(uid)
        .bind(sku)
        .bind(format!("inv-owned-{uid}-{i}"))
        .bind(now())
        .execute(&state.db)
        .await
        .unwrap();
    }
    // A claimed look gift stays separate from the purchased cosmetic SKUs
    sqlx::query(
        "INSERT INTO look_gifts (code, from_user, to_user, part, value, created_at, claimed_at, claimed_by) \
         VALUES ($1,$2,$3,'shirt','flamingo',$4,$4,$3)",
    )
    .bind(new_gift_code())
    .bind(uid + 1)
    .bind(uid)
    .bind(now())
    .execute(&state.db)
    .await
    .unwrap();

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
    assert_eq!(body["result"]["owned"], json!(["look_tinfoil"]));
    assert_eq!(body["result"]["giftedLooks"], json!([]));
    assert_eq!(body["result"]["giftCodes"], json!(["FLAMINGO"]));
}

#[tokio::test]
async fn gift_look_wraps_and_claims_once_for_recipient() {
    let Some(state) = db_state().await else {
        return;
    };
    let sender = unique_user();
    let recipient = unique_user();
    let stranger = unique_user();
    let sender_id = sender["id"].as_i64().unwrap();
    let recipient_id = recipient["id"].as_i64().unwrap();
    let sender_init = signed_init_data(TEST_TOKEN, &sender, now());
    let recipient_init = signed_init_data(TEST_TOKEN, &recipient, now());
    let stranger_init = signed_init_data(TEST_TOKEN, &stranger, now());

    let (status, _, body) = call(
        &state,
        "POST",
        "/api/gift_look",
        Some(json!({"to": recipient_id, "part": "shirt", "value": "flamingo"})),
        Some(&sender_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let code = body["result"]["code"].as_str().unwrap().to_string();
    assert_eq!(code.len(), 12);
    assert!(code.bytes().all(|b| b.is_ascii_alphanumeric()));
    assert_eq!(
        body["result"]["link"],
        json!(format!("https://t.me/ww3_test_bot?start=gift_{code}"))
    );

    // Only the recipient sees the pending gift
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/me",
        Some(json!({})),
        Some(&recipient_init),
        None,
    )
    .await;
    assert_eq!(
        body["result"]["giftedLooks"],
        json!([{"code": code, "part": "shirt", "value": "flamingo", "from": sender_id}])
    );
    assert_eq!(body["result"]["giftCodes"], json!([]));
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/me",
        Some(json!({})),
        Some(&stranger_init),
        None,
    )
    .await;
    assert_eq!(body["result"]["giftedLooks"], json!([]));
    assert_eq!(body["result"]["giftCodes"], json!([]));

    // Someone else cannot take a gift addressed to the recipient
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/claim_gift",
        Some(json!({"code": code})),
        Some(&stranger_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("GIFT_UNAVAILABLE"));

    let (status, _, body) = call(
        &state,
        "POST",
        "/api/claim_gift",
        Some(json!({"code": code})),
        Some(&recipient_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    assert_eq!(
        body["result"],
        json!({"status": "ok", "part": "shirt", "value": "flamingo", "from": sender_id})
    );

    // A claimed gift is gone for everyone, and is not listed as a purchased SKU
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/claim_gift",
        Some(json!({"code": code})),
        Some(&recipient_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["parameters"]["code"], json!("GIFT_UNAVAILABLE"));
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/me",
        Some(json!({})),
        Some(&recipient_init),
        None,
    )
    .await;
    assert_eq!(body["result"]["giftedLooks"], json!([]));
    assert_eq!(body["result"]["owned"], json!([]));
    assert_eq!(
        body["result"]["giftCodes"],
        json!(["FLAMINGO"]),
        "a claimed gift is returned by /api/me on every device"
    );
    let second_device_init = signed_init_data(TEST_TOKEN, &recipient, now());
    let (_, _, body) = call(
        &state,
        "POST",
        "/api/me",
        Some(json!({})),
        Some(&second_device_init),
        None,
    )
    .await;
    assert_eq!(body["result"]["giftCodes"], json!(["FLAMINGO"]));
}

#[tokio::test]
async fn gift_look_to_anyone_can_be_claimed_by_anyone() {
    let Some(state) = db_state().await else {
        return;
    };
    let sender = unique_user();
    let first = unique_user();
    let second = unique_user();
    let sender_id = sender["id"].as_i64().unwrap();
    let sender_init = signed_init_data(TEST_TOKEN, &sender, now());
    let first_init = signed_init_data(TEST_TOKEN, &first, now());
    let second_init = signed_init_data(TEST_TOKEN, &second, now());

    for (body, claimer_init) in [
        (
            json!({"to": null, "part": "shirtColor", "value": "#00a8ff"}),
            &first_init,
        ),
        (
            json!({"part": "shirtColor", "value": "#78909c"}),
            &second_init,
        ),
    ] {
        let (status, _, response) = call(
            &state,
            "POST",
            "/api/gift_look",
            Some(body.clone()),
            Some(&sender_init),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{response}");
        let code = response["result"]["code"].as_str().unwrap().to_string();

        let (_, _, me) = call(
            &state,
            "POST",
            "/api/me",
            Some(json!({})),
            Some(claimer_init),
            None,
        )
        .await;
        // An anyone-gift is claimed via its link, not broadcast in every pending list
        assert_eq!(me["result"]["giftedLooks"], json!([]));

        let (status, _, response) = call(
            &state,
            "POST",
            "/api/claim_gift",
            Some(json!({"code": code})),
            Some(claimer_init),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{response}");
        assert_eq!(
            response["result"],
            json!({
                "status": "ok",
                "part": body["part"],
                "value": body["value"],
                "from": sender_id
            })
        );
        let (_, _, me) = call(
            &state,
            "POST",
            "/api/me",
            Some(json!({})),
            Some(claimer_init),
            None,
        )
        .await;
        assert_eq!(me["result"]["giftCodes"].as_array().unwrap().len(), 1);
    }
}

#[tokio::test]
async fn claim_gift_rejects_unknown_or_malformed_codes() {
    let Some(state) = db_state().await else {
        return;
    };
    let user = unique_user();
    let init = signed_init_data(TEST_TOKEN, &user, now());
    // Unknown but well-formed code reaches the database and is unavailable
    sqlx::query("DELETE FROM look_gifts WHERE code=$1")
        .bind("zzzzzzzzzzzz")
        .execute(&state.db)
        .await
        .unwrap();
    for code in ["zzzzzzzzzzzz", "", "abc", "not a code!"] {
        let (status, _, body) = call(
            &state,
            "POST",
            "/api/claim_gift",
            Some(json!({"code": code})),
            Some(&init),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::BAD_REQUEST, "{body}");
        assert_eq!(body["parameters"]["code"], json!("GIFT_UNAVAILABLE"));
    }
}

#[tokio::test]
async fn gift_and_avatar_endpoints_record_new_accounts() {
    let Some(state) = db_state().await else {
        return;
    };
    let sender = unique_user();
    let recipient = unique_user();
    let avatar_user = unique_user();
    let sender_id = sender["id"].as_i64().unwrap();
    let recipient_id = recipient["id"].as_i64().unwrap();
    let avatar_id = avatar_user["id"].as_i64().unwrap();
    let sender_init = signed_init_data(TEST_TOKEN, &sender, now());
    let recipient_init = signed_init_data(TEST_TOKEN, &recipient, now());
    let avatar_init = signed_init_data(TEST_TOKEN, &avatar_user, now());

    // A recipient id as a decimal string is accepted, like the other player-id calls
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/gift_look",
        Some(json!({"to": recipient_id.to_string(), "part": "shirt", "value": "flamingo"})),
        Some(&sender_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let code = body["result"]["code"].as_str().unwrap().to_string();
    let sender_row = sqlx::query("SELECT 1 FROM accounts WHERE user_id=$1")
        .bind(sender_id)
        .fetch_optional(&state.db)
        .await
        .unwrap();
    assert!(sender_row.is_some(), "gift_look records the sender account");

    // A brand-new recipient can claim directly, without visiting /api/me first
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/claim_gift",
        Some(json!({"code": code})),
        Some(&recipient_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let recipient_row = sqlx::query("SELECT 1 FROM accounts WHERE user_id=$1")
        .bind(recipient_id)
        .fetch_optional(&state.db)
        .await
        .unwrap();
    assert!(
        recipient_row.is_some(),
        "claim_gift records the claiming account"
    );

    // An avatar set as the first call stores instead of updating zero rows
    let look = json!({"version": 1, "shirt": "tee"});
    let (status, _, body) = call(
        &state,
        "POST",
        "/api/avatar_set",
        Some(json!({"look": look})),
        Some(&avatar_init),
        None,
    )
    .await;
    assert_eq!(status, StatusCode::OK, "{body}");
    let avatar_row = sqlx::query("SELECT avatar FROM accounts WHERE user_id=$1")
        .bind(avatar_id)
        .fetch_optional(&state.db)
        .await
        .unwrap();
    let avatar_row = avatar_row.expect("avatar_set records the account");
    assert_eq!(
        avatar_row.try_get::<Option<Value>, _>("avatar").unwrap(),
        Some(look)
    );
}
