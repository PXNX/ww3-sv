use axum::Json;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Deserialize)]
pub struct WeeklySkuReq {
    pub is_bogo: bool,
    pub is_half: bool,
    pub pro_price: i64,
    pub shop: BTreeMap<String, serde_json::Value>,
}
#[derive(Serialize)]
pub struct WeeklySkuResp {
    pub sku: Option<String>,
}

#[derive(Deserialize)]
pub struct EffectivePriceReq {
    pub sku: String,
    pub base_price: i64,
    pub is_bogo: bool,
    pub is_half: bool,
}
#[derive(Serialize)]
pub struct EffectivePriceResp {
    pub price: i64,
}

pub fn weekly_sku(
    is_bogo: bool,
    is_half: bool,
    pro_price: i64,
    shop: &BTreeMap<String, serde_json::Value>,
) -> Option<String> {
    if is_bogo {
        return shop
            .iter()
            .filter(|(sku, item)| {
                item.get("consumable").and_then(|v| v.as_bool()) == Some(true)
                    && !sku.ends_with("_half")
                    && !sku.ends_with("_bogo")
            })
            .min_by_key(|(sku, item)| {
                (
                    item.get("price")
                        .and_then(|v| v.as_i64())
                        .unwrap_or(i64::MAX),
                    (*sku).clone(),
                )
            })
            .map(|(sku, _)| format!("{sku}_bogo"));
    }
    if is_half {
        let half = format!("pro_week_half_{pro_price}");
        if shop.contains_key(&half) {
            return Some(half);
        }
        let mut candidates: Vec<(String, i64)> = shop
            .iter()
            .filter(|(sku, _)| sku.starts_with("pro_week_half_"))
            .filter_map(|(sku, item)| {
                item.get("price")
                    .and_then(|v| v.as_i64())
                    .map(|p| (sku.clone(), p))
            })
            .collect();
        candidates.sort_by(|a, b| a.1.cmp(&b.1).then(a.0.cmp(&b.0)));
        return candidates.into_iter().next().map(|(sku, _)| sku);
    }
    None
}

pub fn effective_price(sku: &str, base_price: i64, is_bogo: bool, is_half: bool) -> i64 {
    if sku == "pro_week" && is_half {
        return (base_price / 2).max(1);
    }
    if sku.ends_with("_bogo") && is_bogo {
        let base = sku.strip_suffix("_bogo").unwrap_or(sku);
        if !base.ends_with("_half") {
            return (base_price / 2).max(1);
        }
    }
    base_price
}

pub async fn weekly_sku_endpoint(Json(req): Json<WeeklySkuReq>) -> Json<WeeklySkuResp> {
    Json(WeeklySkuResp {
        sku: weekly_sku(req.is_bogo, req.is_half, req.pro_price, &req.shop),
    })
}
pub async fn effective_price_endpoint(
    Json(req): Json<EffectivePriceReq>,
) -> Json<EffectivePriceResp> {
    Json(EffectivePriceResp {
        price: effective_price(&req.sku, req.base_price, req.is_bogo, req.is_half),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    fn shop() -> BTreeMap<String, serde_json::Value> {
        BTreeMap::from([
            (
                "boost".to_string(),
                serde_json::json!({"price": 10, "consumable": true}),
            ),
            (
                "shield".to_string(),
                serde_json::json!({"price": 20, "consumable": true}),
            ),
            (
                "pro_week_half_149".to_string(),
                serde_json::json!({"price": 75, "consumable": false}),
            ),
        ])
    }
    #[test]
    fn bogo_picks_cheapest_consumable() {
        assert_eq!(
            weekly_sku(true, false, 149, &shop()).as_deref(),
            Some("boost_bogo")
        );
    }
    #[test]
    fn half_picks_matching_pro() {
        assert_eq!(
            weekly_sku(false, true, 149, &shop()).as_deref(),
            Some("pro_week_half_149")
        );
    }
    #[test]
    fn effective_price_rules() {
        assert_eq!(effective_price("pro_week", 149, false, true), 74);
        assert_eq!(effective_price("boost_bogo", 10, true, false), 5);
        assert_eq!(effective_price("boost", 10, false, false), 10);
    }
}
