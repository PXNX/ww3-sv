use serde::{Deserialize, Serialize};

pub const SESSION_TTL: i64 = 24 * 3600;
pub const MAX_SCORE: i64 = i32::MAX as i64;
pub const TOP_LIMIT: i64 = 10;
pub const BOARD_ALL: i64 = 10;
pub const SEARCH_PREFIXES: &[&str] = &["games", "game", "spiel", "spiele"];

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GameDef {
    pub id: &'static str,
    pub en: &'static str,
    pub de: &'static str,
}

pub fn games() -> Vec<GameDef> {
    vec![
        GameDef {
            id: "blocks",
            en: "Block Puzzle",
            de: "Block-Puzzle",
        },
        GameDef {
            id: "convoy",
            en: "Convoy Runner",
            de: "Konvoi-Runner",
        },
        GameDef {
            id: "merge",
            en: "Merge Tankers",
            de: "Tanker-Fusion",
        },
        GameDef {
            id: "shootdown",
            en: "Shahed Shootdown",
            de: "Shahed-Abwehr",
        },
        GameDef {
            id: "flamingo",
            en: "Flamingo Flight",
            de: "Flamingo-Flug",
        },
        GameDef {
            id: "slice",
            en: "Radar Slice",
            de: "Radar-Slice",
        },
        GameDef {
            id: "whack",
            en: "Whack-a-Spokesperson",
            de: "Hau den Sprecher",
        },
        GameDef {
            id: "runcomrade",
            en: "Run Comrade",
            de: "Lauf, Genosse",
        },
        GameDef {
            id: "dome",
            en: "Iron Dome Juggler",
            de: "Iron Dome Juggler",
        },
        GameDef {
            id: "leakpatrol",
            en: "Leak Patrol",
            de: "Leck-Patrouille",
        },
        GameDef {
            id: "killswitch",
            en: "Starlink Kill Switch",
            de: "Starlink-Notaus",
        },
        GameDef {
            id: "veto",
            en: "Security Council Veto",
            de: "Sicherheitsrat-Veto",
        },
        GameDef {
            id: "shuffle",
            en: "Shadow Fleet Shuffle",
            de: "Schattenflotten-Hütchenspiel",
        },
        GameDef {
            id: "centrifuge",
            en: "Centrifuge Spin",
            de: "Zentrifugen-Spin",
        },
        GameDef {
            id: "rareearth",
            en: "Rare Earth Squeeze",
            de: "Seltene-Erden-Engpass",
        },
        GameDef {
            id: "balloon",
            en: "Wandering Balloon",
            de: "Wanderballon",
        },
        GameDef {
            id: "grain",
            en: "Grain Corridor",
            de: "Getreidekorridor",
        },
    ]
}

pub fn find_game(game_id: &str) -> Option<GameDef> {
    games().into_iter().find(|g| g.id == game_id)
}

pub fn game_name(game_id: &str, lang: &str) -> String {
    match find_game(game_id) {
        Some(g) => {
            if lang == "de" {
                g.de.to_string()
            } else {
                g.en.to_string()
            }
        }
        None => game_id.to_string(),
    }
}

pub fn search_games(query: Option<&str>, limit: usize) -> Vec<GameDef> {
    let mut text = query
        .unwrap_or("")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase();
    if let Some((head, rest)) = text.split_once(' ') {
        if SEARCH_PREFIXES.contains(&head) {
            text = rest.trim().to_string();
        }
    } else if SEARCH_PREFIXES.contains(&text.as_str()) {
        text.clear();
    }
    let all = games();
    if text.is_empty() {
        return all.into_iter().take(limit).collect();
    }
    let words: Vec<&str> = text.split_whitespace().collect();
    let mut ranked: Vec<(usize, i32, GameDef)> = all
        .into_iter()
        .enumerate()
        .filter_map(|(idx, g)| {
            let names = [g.id.to_string(), g.en.to_lowercase(), g.de.to_lowercase()];
            let mut best = 0i32;
            for name in names {
                if name == text {
                    best = best.max(3);
                } else if name.starts_with(&text) {
                    best = best.max(2);
                } else if name.contains(&text) || words.iter().all(|w| name.contains(w)) {
                    best = best.max(1);
                }
            }
            if best > 0 { Some((idx, best, g)) } else { None }
        })
        .collect();
    ranked.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    ranked.into_iter().take(limit).map(|(_, _, g)| g).collect()
}

pub fn valid_score(score: i64) -> bool {
    (0..=MAX_SCORE).contains(&score)
}

#[derive(Deserialize)]
pub struct SearchReq {
    pub query: Option<String>,
    pub limit: Option<usize>,
}
#[derive(Serialize)]
pub struct SearchResp {
    pub games: Vec<GameDef>,
}

pub async fn search_endpoint(axum::Json(req): axum::Json<SearchReq>) -> axum::Json<SearchResp> {
    let limit = req.limit.unwrap_or(50);
    axum::Json(SearchResp {
        games: search_games(req.query.as_deref(), limit),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn find_and_name() {
        assert_eq!(find_game("blocks").unwrap().en, "Block Puzzle");
        assert_eq!(game_name("blocks", "de"), "Block-Puzzle");
        assert_eq!(game_name("nope", "en"), "nope");
    }
    #[test]
    fn search_empty_lists_all() {
        assert!(search_games(None, 50).len() >= 10);
    }
    #[test]
    fn search_matches_name() {
        let res = search_games(Some("flamingo"), 10);
        assert_eq!(res[0].id, "flamingo");
    }
    #[test]
    fn search_strips_prefix() {
        let res = search_games(Some("games merge"), 10);
        assert_eq!(res[0].id, "merge");
    }
    #[test]
    fn score_bounds() {
        assert!(valid_score(0));
        assert!(valid_score(100));
        assert!(!valid_score(-1));
    }
}
