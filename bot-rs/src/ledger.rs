use rand::{Rng, distributions::Alphanumeric};
use std::time::{SystemTime, UNIX_EPOCH};

pub const INVOICES_PER_MINUTE: i64 = 5;

pub fn now_ts() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

pub fn base36(mut number: u64) -> String {
    const DIGITS: &[u8] = b"0123456789abcdefghijklmnopqrstuvwxyz";
    if number == 0 {
        return "0".into();
    }
    let mut out = Vec::new();
    while number > 0 {
        out.push(DIGITS[(number % 36) as usize] as char);
        number /= 36;
    }
    out.reverse();
    out.into_iter().collect()
}

pub fn invoice_id() -> String {
    let ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64;
    let suffix: String = rand::thread_rng()
        .sample_iter(&Alphanumeric)
        .take(8)
        .map(char::from)
        .map(|c| c.to_ascii_lowercase())
        .collect();
    format!("{}{}", base36(ms), suffix)
}

pub fn balance(
    revives_purchased: i64,
    revives_referred: i64,
    revives_gifted: i64,
    revives_spent: i64,
) -> i64 {
    // The inputs come from a request body: saturate instead of overflowing (a panic in debug)
    revives_purchased
        .saturating_add(revives_referred)
        .saturating_add(revives_gifted)
        .saturating_sub(revives_spent)
}

pub fn is_pro(pro_until: Option<i64>, now: i64) -> bool {
    pro_until.map(|t| t > now).unwrap_or(false)
}

pub fn pro_until_after_payment(
    current: Option<i64>,
    expiration: Option<i64>,
    pro_days: Option<i64>,
    now: i64,
    subscription_period_secs: i64,
) -> Option<i64> {
    let candidate = if let Some(exp) = expiration {
        Some(exp)
    } else {
        pro_days.map(|days| now + days * 24 * 3600)
    };
    match (current, candidate) {
        (Some(cur), Some(cand)) => Some(cur.max(cand)),
        (None, Some(cand)) => Some(cand),
        (cur, None) => cur,
    }
    .or_else(|| {
        // subscription with no explicit expiration: move forward by period
        expiration
            .is_none()
            .then_some(now + subscription_period_secs)
    })
}

pub fn rate_limited(recent_count: i64) -> bool {
    recent_count >= INVOICES_PER_MINUTE
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn base36_known() {
        assert_eq!(base36(0), "0");
        assert_eq!(base36(35), "z");
        assert_eq!(base36(36), "10");
    }
    #[test]
    fn invoice_id_has_prefix() {
        let id = invoice_id();
        assert!(id.len() >= 8);
    }
    #[test]
    fn balance_math() {
        assert_eq!(balance(10, 5, 2, 4), 13);
        assert_eq!(balance(i64::MAX, 1, 1, 0), i64::MAX);
        assert_eq!(balance(0, 0, 0, i64::MIN), i64::MAX);
    }
    #[test]
    fn pro_status() {
        assert!(is_pro(Some(200), 100));
        assert!(!is_pro(Some(100), 100));
        assert!(!is_pro(None, 100));
    }
    #[test]
    fn rate_limit() {
        assert!(!rate_limited(4));
        assert!(rate_limited(5));
    }
}
