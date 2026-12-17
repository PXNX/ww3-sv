use axum::Json;
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct InviteCodeReq {
    pub user_id: i64,
}
#[derive(Serialize)]
pub struct InviteCodeResp {
    pub code: String,
}
#[derive(Deserialize)]
pub struct InviteLinkReq {
    pub bot_username: String,
    pub user_id: i64,
}
#[derive(Serialize)]
pub struct InviteLinkResp {
    pub link: String,
}
#[derive(Deserialize)]
pub struct ParseStartPayloadReq {
    pub payload: String,
}
#[derive(Serialize)]
pub struct ParseStartPayloadResp {
    pub inviter_id: Option<i64>,
}

pub fn invite_code(user_id: i64) -> String {
    if user_id == 0 {
        return "0".to_string();
    }
    let mut n = if user_id < 0 {
        (-(user_id as i128)) as u64
    } else {
        user_id as u64
    };
    let alphabet: Vec<char> = "0123456789abcdefghijklmnopqrstuvwxyz".chars().collect();
    let mut out: Vec<char> = Vec::new();
    while n > 0 {
        out.push(alphabet[(n % 36) as usize]);
        n /= 36;
    }
    out.reverse();
    out.into_iter().collect()
}

pub fn invite_link(bot_username: &str, user_id: i64) -> String {
    format!(
        "https://t.me/{}?start=r_{}",
        bot_username,
        invite_code(user_id)
    )
}

pub fn parse_start_payload(payload: &str) -> Option<i64> {
    let raw = payload.trim();
    let rest = raw
        .strip_prefix("r_")
        .or_else(|| raw.strip_prefix("ref_"))?;
    let rest = rest.trim();
    if rest.is_empty() {
        return None;
    }
    if rest.chars().all(|c| c.is_ascii_digit()) {
        let n: i64 = rest.parse().ok()?;
        return if n > 0 { Some(n) } else { None };
    }
    let n = i64::from_str_radix(rest, 36).ok()?;
    if n > 0 { Some(n) } else { None }
}

pub async fn invite_code_endpoint(Json(req): Json<InviteCodeReq>) -> Json<InviteCodeResp> {
    Json(InviteCodeResp {
        code: invite_code(req.user_id),
    })
}
pub async fn invite_link_endpoint(Json(req): Json<InviteLinkReq>) -> Json<InviteLinkResp> {
    Json(InviteLinkResp {
        link: invite_link(&req.bot_username, req.user_id),
    })
}
pub async fn parse_start_payload_endpoint(
    Json(req): Json<ParseStartPayloadReq>,
) -> Json<ParseStartPayloadResp> {
    Json(ParseStartPayloadResp {
        inviter_id: parse_start_payload(&req.payload),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn code_round_trip() {
        // IDs whose base36 code contains a letter round-trip unambiguously.
        // All-digit codes are interpreted as legacy decimal (matches Python).
        for id in [1i64, 35, 123456789, 999999999] {
            let code = invite_code(id);
            if code.chars().all(|c| c.is_ascii_digit()) {
                // legacy decimal path
                assert_eq!(
                    parse_start_payload(&format!("r_{}", code)),
                    Some(code.parse::<i64>().unwrap())
                );
            } else {
                assert_eq!(parse_start_payload(&format!("r_{}", code)), Some(id));
            }
        }
        assert_eq!(parse_start_payload("r_9ix"), Some(12345)); // 12345 base36
    }
    #[test]
    fn link_format() {
        assert_eq!(
            invite_link("ww3_bot", 12345),
            "https://t.me/ww3_bot?start=r_9ix"
        );
    }
    #[test]
    fn rejects_bad() {
        assert_eq!(parse_start_payload(""), None);
        assert_eq!(parse_start_payload("hello"), None);
        assert_eq!(parse_start_payload("r_0"), None);
    }
}
