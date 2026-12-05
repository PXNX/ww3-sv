mod catalogue;
mod config;
mod games;
mod ledger;
mod referrals;
mod texts;

use axum::{routing::{get, post}, Json, Router};
use serde::{Deserialize, Serialize};
use std::net::SocketAddr;

#[derive(Serialize)]
struct Health { ok: bool, service: &'static str }

async fn health() -> Json<Health> {
    Json(Health { ok: true, service: "ww3bot-rs" })
}

#[derive(Deserialize)]
struct BalanceReq { revives_purchased: i64, revives_referred: i64, revives_gifted: i64, revives_spent: i64 }
#[derive(Serialize)]
struct BalanceResp { revives: i64 }

async fn balance_endpoint(Json(req): Json<BalanceReq>) -> Json<BalanceResp> {
    Json(BalanceResp { revives: ledger::balance(req.revives_purchased, req.revives_referred, req.revives_gifted, req.revives_spent) })
}

#[derive(Serialize)]
struct InvoiceIdResp { id: String }
async fn invoice_id_endpoint() -> Json<InvoiceIdResp> {
    Json(InvoiceIdResp { id: ledger::invoice_id() })
}

#[tokio::main]
async fn main() {
    let port: u16 = std::env::var("PORT").ok().and_then(|v| v.parse().ok()).unwrap_or(8081);
    let app = Router::new()
        .route("/health", get(health))
        .route("/v1/referrals/invite-code", post(referrals::invite_code_endpoint))
        .route("/v1/referrals/invite-link", post(referrals::invite_link_endpoint))
        .route("/v1/referrals/parse-start-payload", post(referrals::parse_start_payload_endpoint))
        .route("/v1/catalogue/weekly-sku", post(catalogue::weekly_sku_endpoint))
        .route("/v1/catalogue/effective-price", post(catalogue::effective_price_endpoint))
        .route("/v1/games/search", post(games::search_endpoint))
        .route("/v1/ledger/balance", post(balance_endpoint))
        .route("/v1/ledger/invoice-id", post(invoice_id_endpoint));

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    eprintln!("ww3bot-rs listening on {addr}");
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
