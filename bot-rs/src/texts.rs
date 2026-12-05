pub fn start_text(app_name: &str) -> String {
    format!("Welcome to {app_name}. Ready for deployment.")
}

pub fn invite_text(link: &str) -> String {
    format!("Invite a friend and earn rewards:\n{link}")
}

pub fn unknown_command() -> &'static str {
    "Unknown command. Try /start."
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn start_mentions_app() {
        assert!(start_text("WW3").contains("WW3"));
    }
}
