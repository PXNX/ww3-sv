// End-to-end tests of the helper API: real router, real JSON in and out.
use axum::body::Body;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
use serde_json::{Value, json};
use tower::ServiceExt;
use ww3bot_rs::app;

async fn call(method: &str, path: &str, body: Option<Value>) -> (StatusCode, Value) {
    let mut builder = Request::builder().method(method).uri(path);
    if body.is_some() {
        builder = builder.header("content-type", "application/json");
    }
    let request = builder
        .body(Body::from(body.map(|b| b.to_string()).unwrap_or_default()))
        .unwrap();
    let response = app().oneshot(request).await.unwrap();
    let status = response.status();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    (
        status,
        serde_json::from_slice(&bytes).unwrap_or(Value::Null),
    )
}

#[tokio::test]
async fn health_reports_the_service() {
    let (status, body) = call("GET", "/health", None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({"ok": true, "service": "ww3bot-rs"}));
}

#[tokio::test]
async fn balance_sums_the_wallet() {
    let (status, body) = call(
        "POST",
        "/v1/ledger/balance",
        Some(json!({
            "revives_purchased": 10,
            "revives_referred": 5,
            "revives_gifted": 2,
            "revives_spent": 4
        })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({"revives": 13}));
}

#[tokio::test]
async fn invoice_ids_are_unique() {
    let (status, first) = call("POST", "/v1/ledger/invoice-id", Some(json!({}))).await;
    assert_eq!(status, StatusCode::OK);
    let (_, second) = call("POST", "/v1/ledger/invoice-id", Some(json!({}))).await;
    assert!(first["id"].as_str().unwrap().len() >= 8);
    assert_ne!(first["id"], second["id"]);
}

#[tokio::test]
async fn invite_codes_round_trip_through_the_api() {
    let (status, body) = call(
        "POST",
        "/v1/referrals/invite-code",
        Some(json!({"user_id": 12345})),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    let code = body["code"].as_str().unwrap();

    let (status, body) = call(
        "POST",
        "/v1/referrals/parse-start-payload",
        Some(json!({"payload": format!("r_{code}")})),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({"inviter_id": 12345}));
}

#[tokio::test]
async fn invite_links_point_at_the_bot() {
    let (status, body) = call(
        "POST",
        "/v1/referrals/invite-link",
        Some(json!({"bot_username": "ww3_bot", "user_id": 12345})),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({"link": "https://t.me/ww3_bot?start=r_9ix"}));
}

#[tokio::test]
async fn games_can_be_searched() {
    let (status, body) = call("POST", "/v1/games/search", Some(json!({"query": "merge"}))).await;
    assert_eq!(status, StatusCode::OK);
    let games = body["games"].as_array().unwrap();
    assert_eq!(games[0]["id"], json!("merge"));
}

#[tokio::test]
async fn the_weekly_sku_endpoint_picks_the_bogo_item() {
    let (status, body) = call(
        "POST",
        "/v1/catalogue/weekly-sku",
        Some(json!({
            "is_bogo": true,
            "is_half": false,
            "pro_price": 149,
            "shop": {"boost": {"price": 10, "consumable": true}}
        })),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({"sku": "boost_bogo"}));
}

#[tokio::test]
async fn the_effective_price_endpoint_halves_pro() {
    let (status, body) = call(
        "POST",
        "/v1/catalogue/effective-price",
        Some(json!({"sku": "pro_week", "base_price": 149, "is_bogo": false, "is_half": true})),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body, json!({"price": 74}));
}

#[tokio::test]
async fn unknown_routes_and_methods_are_refused() {
    let (status, _) = call("GET", "/v1/nope", None).await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    let (status, _) = call("GET", "/v1/ledger/balance", None).await;
    assert_eq!(status, StatusCode::METHOD_NOT_ALLOWED);
}
