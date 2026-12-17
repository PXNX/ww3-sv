use axum::{Json, Router, extract::Query, http::StatusCode, routing::get};
use serde::{Deserialize, Serialize};

const PREFIX: char = 'r';
const MAX_ID: i64 = 9_007_199_254_740_991; // 2^53 - 1
const BOT_USERNAME: &str = "game_ww3_bot";
const LOOK_SKUS: [&str; 7] = [
    "look_tinfoil",
    "look_laser",
    "look_gold",
    "look_neon",
    "look_cowboy",
    "look_beard",
    "look_clown",
];
const WEEKLY_DISCOUNT: f64 = 0.3;

fn base36(mut n: u64) -> String {
    const DIGITS: &[u8] = b"0123456789abcdefghijklmnopqrstuvwxyz";
    if n == 0 {
        return "0".to_string();
    }
    let mut out = Vec::new();
    while n > 0 {
        out.push(DIGITS[(n % 36) as usize]);
        n /= 36;
    }
    out.reverse();
    String::from_utf8(out).unwrap()
}

fn invite_code(user_id: i64) -> Option<String> {
    if user_id <= 0 || user_id > MAX_ID {
        return None;
    }
    Some(format!("{PREFIX}{}", base36(user_id as u64)))
}

fn invite_link(user_id: i64) -> Option<String> {
    invite_code(user_id).map(|code| format!("https://t.me/{BOT_USERNAME}?start={code}"))
}

fn parse_invite(param: &str) -> Option<i64> {
    let re_ok = param.len() >= 2
        && param.len() <= 14
        && param.starts_with(PREFIX)
        && param[1..]
            .chars()
            .all(|c| c.is_ascii_digit() || c.is_ascii_lowercase());
    if !re_ok {
        return None;
    }
    let user_id = i64::from_str_radix(&param[1..], 36).ok()?;
    if user_id > 0 && user_id <= MAX_ID {
        Some(user_id)
    } else {
        None
    }
}

fn weekly_sku(iso_year: i32, iso_week: u32) -> &'static str {
    let idx =
        ((iso_year as i64 * 53 + iso_week as i64).rem_euclid(LOOK_SKUS.len() as i64)) as usize;
    LOOK_SKUS[idx]
}

fn effective_price(sku: &str, stars: i64, iso_year: i32, iso_week: u32) -> i64 {
    if sku == weekly_sku(iso_year, iso_week) {
        let discounted = ((stars as f64) * (1.0 - WEEKLY_DISCOUNT)).round() as i64;
        return discounted.max(1);
    }
    stars
}

#[derive(Serialize)]
struct Health {
    ok: bool,
}

async fn health() -> Json<Health> {
    Json(Health { ok: true })
}

#[derive(Deserialize)]
struct Base36Query {
    n: u64,
}

#[derive(Serialize)]
struct Base36Response {
    value: String,
}

async fn base36_handler(Query(q): Query<Base36Query>) -> Json<Base36Response> {
    Json(Base36Response { value: base36(q.n) })
}

#[derive(Deserialize)]
struct UserQuery {
    user_id: i64,
}

#[derive(Serialize)]
struct InviteCodeResponse {
    code: String,
    link: String,
}

async fn invite_code_handler(
    Query(q): Query<UserQuery>,
) -> Result<Json<InviteCodeResponse>, (StatusCode, Json<serde_json::Value>)> {
    let code = invite_code(q.user_id).ok_or_else(|| {
        (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({"error":"invalid_user_id"})),
        )
    })?;
    let link = invite_link(q.user_id).unwrap();
    Ok(Json(InviteCodeResponse { code, link }))
}

#[derive(Deserialize)]
struct ParseQuery {
    param: String,
}

#[derive(Serialize)]
struct ParseResponse {
    user_id: Option<i64>,
}

async fn parse_invite_handler(Query(q): Query<ParseQuery>) -> Json<ParseResponse> {
    Json(ParseResponse {
        user_id: parse_invite(&q.param),
    })
}

#[derive(Deserialize)]
struct WeeklySkuQuery {
    iso_year: i32,
    iso_week: u32,
}

#[derive(Serialize)]
struct WeeklySkuResponse {
    sku: String,
}

async fn weekly_sku_handler(Query(q): Query<WeeklySkuQuery>) -> Json<WeeklySkuResponse> {
    Json(WeeklySkuResponse {
        sku: weekly_sku(q.iso_year, q.iso_week).to_string(),
    })
}

#[derive(Deserialize)]
struct EffectivePriceQuery {
    sku: String,
    stars: i64,
    iso_year: i32,
    iso_week: u32,
}

#[derive(Serialize)]
struct EffectivePriceResponse {
    price: i64,
}

async fn effective_price_handler(
    Query(q): Query<EffectivePriceQuery>,
) -> Json<EffectivePriceResponse> {
    Json(EffectivePriceResponse {
        price: effective_price(&q.sku, q.stars, q.iso_year, q.iso_week),
    })
}

fn app() -> Router {
    Router::new()
        .route("/health", get(health))
        .route("/base36", get(base36_handler))
        .route("/invite/code", get(invite_code_handler))
        .route("/invite/parse", get(parse_invite_handler))
        .route("/catalogue/weekly_sku", get(weekly_sku_handler))
        .route("/catalogue/effective_price", get(effective_price_handler))
}

#[tokio::main]
async fn main() {
    let port = std::env::var("PORT").unwrap_or_else(|_| "8081".to_string());
    let addr = format!("0.0.0.0:{port}");
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    println!("botutil-rs listening on {addr}");
    axum::serve(listener, app()).await.unwrap();
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{body::Body, http::Request};
    use http_body_util::BodyExt;
    use tower::ServiceExt;

    #[test]
    fn base36_matches_python_logic() {
        assert_eq!(base36(0), "0");
        assert_eq!(base36(35), "z");
        assert_eq!(base36(36), "10");
        assert_eq!(base36(123456789), "21i3v9");
    }

    #[test]
    fn invite_round_trip() {
        let code = invite_code(123456789).unwrap();
        assert_eq!(code, "r21i3v9");
        assert_eq!(parse_invite(&code), Some(123456789));
        assert_eq!(
            invite_link(5).unwrap(),
            "https://t.me/game_ww3_bot?start=r5"
        );
    }

    #[test]
    fn parse_invite_rejects_bad_input() {
        for p in ["", "shop", "r", "R5", "r-5", "r0", "rzzzzzzzzzzzzzz"] {
            assert_eq!(parse_invite(p), None, "{p}");
        }
        assert_eq!(parse_invite("r-1"), None);
    }

    #[test]
    fn weekly_sku_and_effective_price_match_python() {
        // 2026-W01 from python isocalendar logic is easy to verify by formula: (year*53+week)%7
        let sku = weekly_sku(2026, 1);
        assert_eq!(sku, LOOK_SKUS[((2026i64 * 53 + 1).rem_euclid(7)) as usize]);
        let p = effective_price(sku, 50, 2026, 1);
        assert_eq!(p, 35); // 50 * 0.7 = 35
        let p2 = effective_price("revive_1", 25, 2026, 1);
        assert_eq!(p2, 25);
    }

    #[tokio::test]
    async fn health_endpoint_works() {
        let res = app()
            .oneshot(
                Request::builder()
                    .uri("/health")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let body = res.into_body().collect().await.unwrap().to_bytes();
        let v: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(v["ok"], true);
    }

    #[tokio::test]
    async fn invite_code_endpoint_works() {
        let res = app()
            .oneshot(
                Request::builder()
                    .uri("/invite/code?user_id=123456789")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let body = res.into_body().collect().await.unwrap().to_bytes();
        let v: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(v["code"], "r21i3v9");
    }

    #[tokio::test]
    async fn parse_endpoint_works() {
        let res = app()
            .oneshot(
                Request::builder()
                    .uri("/invite/parse?param=r21i3v9")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        let body = res.into_body().collect().await.unwrap().to_bytes();
        let v: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(v["user_id"], 123456789);
    }

    #[tokio::test]
    async fn catalogue_endpoints_work() {
        let res = app()
            .oneshot(
                Request::builder()
                    .uri("/catalogue/weekly_sku?iso_year=2026&iso_week=1")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let body = res.into_body().collect().await.unwrap().to_bytes();
        let v: serde_json::Value = serde_json::from_slice(&body).unwrap();
        let sku = v["sku"].as_str().unwrap().to_string();
        assert!(LOOK_SKUS.contains(&sku.as_str()));

        let res = app()
            .oneshot(
                Request::builder()
                    .uri(format!(
                        "/catalogue/effective_price?sku={}&stars=50&iso_year=2026&iso_week=1",
                        sku
                    ))
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        let body = res.into_body().collect().await.unwrap().to_bytes();
        let v: serde_json::Value = serde_json::from_slice(&body).unwrap();
        assert_eq!(v["price"], 35);
    }

    #[test]
    fn weekly_sku_is_stable_and_in_range() {
        for year in [2024, 2025, 2026, 2027] {
            for week in 1..=53 {
                let sku = weekly_sku(year, week);
                assert!(LOOK_SKUS.contains(&sku));
                assert_eq!(sku, weekly_sku(year, week));
            }
        }
    }

    #[test]
    fn effective_price_never_below_one() {
        let sku = weekly_sku(2026, 1);
        assert_eq!(effective_price(sku, 0, 2026, 1), 1);
        assert_eq!(effective_price(sku, 1, 2026, 1), 1);
    }

    #[test]
    fn invite_code_rejects_invalid_ids() {
        assert_eq!(invite_code(0), None);
        assert_eq!(invite_code(-1), None);
        assert_eq!(invite_code(MAX_ID + 1), None);
    }

    #[tokio::test]
    async fn invite_code_endpoint_rejects_invalid_id() {
        let res = app()
            .oneshot(
                Request::builder()
                    .uri("/invite/code?user_id=0")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::BAD_REQUEST);
    }
}
