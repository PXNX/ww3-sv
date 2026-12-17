pub mod catalogue;
pub mod config;
pub mod games;
pub mod ledger;
pub mod referrals;
pub mod texts;

use axum::{
    Json, Router,
    routing::{get, post},
};
use serde::{Deserialize, Serialize};

#[derive(Serialize)]
pub struct Health {
    pub ok: bool,
    pub service: &'static str,
}

async fn health() -> Json<Health> {
    Json(Health {
        ok: true,
        service: "ww3bot-rs",
    })
}

#[derive(Deserialize)]
pub struct BalanceReq {
    pub revives_purchased: i64,
    pub revives_referred: i64,
    pub revives_gifted: i64,
    pub revives_spent: i64,
}

#[derive(Serialize)]
pub struct BalanceResp {
    pub revives: i64,
}

async fn balance_endpoint(Json(req): Json<BalanceReq>) -> Json<BalanceResp> {
    Json(BalanceResp {
        revives: ledger::balance(
            req.revives_purchased,
            req.revives_referred,
            req.revives_gifted,
            req.revives_spent,
        ),
    })
}

#[derive(Serialize)]
pub struct InvoiceIdResp {
    pub id: String,
}

async fn invoice_id_endpoint() -> Json<InvoiceIdResp> {
    Json(InvoiceIdResp {
        id: ledger::invoice_id(),
    })
}

/// The HTTP surface of the helper API, shared by the binary and the tests.
pub fn app() -> Router {
    Router::new()
        .route("/health", get(health))
        .route(
            "/v1/referrals/invite-code",
            post(referrals::invite_code_endpoint),
        )
        .route(
            "/v1/referrals/invite-link",
            post(referrals::invite_link_endpoint),
        )
        .route(
            "/v1/referrals/parse-start-payload",
            post(referrals::parse_start_payload_endpoint),
        )
        .route(
            "/v1/catalogue/weekly-sku",
            post(catalogue::weekly_sku_endpoint),
        )
        .route(
            "/v1/catalogue/effective-price",
            post(catalogue::effective_price_endpoint),
        )
        .route("/v1/games/search", post(games::search_endpoint))
        .route("/v1/ledger/balance", post(balance_endpoint))
        .route("/v1/ledger/invoice-id", post(invoice_id_endpoint))
}
