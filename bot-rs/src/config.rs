use std::env;

#[derive(Clone, Debug)]
pub struct Config {
    pub bot_token: String,
    pub bot_username: String,
    pub database_url: String,
    pub port: u16,
    pub app_name: String,
    pub botutil_url: Option<String>,
}

impl Config {
    pub fn from_env() -> Self {
        Self {
            bot_token: env::var("BOT_TOKEN").unwrap_or_default(),
            bot_username: env::var("BOT_USERNAME").unwrap_or_else(|_| "ww3_bot".into()),
            database_url: env::var("DATABASE_URL").unwrap_or_default(),
            port: env::var("PORT").ok().and_then(|v| v.parse().ok()).unwrap_or(8080),
            app_name: env::var("APP_NAME").unwrap_or_else(|_| "WW3".into()),
            botutil_url: env::var("BOTUTIL_URL").ok().filter(|v| !v.is_empty()),
        }
    }
}

pub const PRO_PRICE: i64 = 149;
pub const REFERRAL_REWARD: i64 = 50;

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn defaults() {
        // just ensure constants exist / sane
        assert!(PRO_PRICE > 0);
        assert!(REFERRAL_REWARD > 0);
    }
}
