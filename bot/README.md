# World War 3 bot (Rust)

Telegram bot and Mini App API for World War 3 (@game_ww3_bot), written in Rust (tokio + axum + sqlx/PostgreSQL).

It provides:
- Telegram login / Mini App open (`/start`, `/login`)
- Stars payments (revivals, Pro, cosmetics) with `successful_payment` booking
- Mini App HTTP endpoints (`/api/me`, `/api/session`, `/api/invoice`, `/api/spend`, `/api/redeem`, `/api/streak`, `/api/gamescore`, `/api/ads`, `/api/adevent`, friends/presence/squads/rivals) and the `/ws/squad` relay socket
- Legal command replies (`/impressum`, `/datenschutz`, `/agb`, `/widerruf`, `/paysupport`)
- Invite/referral tracking and streak reminder settings

## Run

```sh
cp example.env .env   # set TELEGRAM and DATABASE_URL
cargo run --release
```

The HTTP API listens on `API_PORT` (default 3790). The game points to it via `VITE_TELEGRAM_API_URL`.

## Config

- `.env`: `TELEGRAM`, `DATABASE_URL`, `API_PORT`, `API_ORIGINS`, `LITFASS_FEED_URL`, `LITFASS_STATS_TOKEN`
- `config.local.json` (copy from `config.example.json`): `appUrl`, `adminIds`, `botUsername`, operator data

## Tests

`cargo test` covers the pure helpers and drives the Mini App API end to end through the axum
router. Tests that need a database read `TEST_DATABASE_URL` and are skipped without it:

```sh
TEST_DATABASE_URL=postgres://postgres@localhost:5432/ww3_test cargo test
```

`cargo fmt --check` and `cargo clippy --all-targets -- -D warnings` must stay clean.

## Docker / CI

`bot/Dockerfile` builds the `ww3-bot` binary. It compiles the dependencies against a stub entry
point first, so a change under `src/` only rebuilds the bot itself instead of every dependency.
`.github/workflows/bot-image.yml` builds and pushes `ghcr.io/<owner>/ww3-sv/ww3-bot:latest` on
pushes to `main`.

`.github/workflows/rust.yml` runs `cargo test --locked` and clippy for `bot/`, `bot-rs/` and
`services/botutil-rs/` on pushes and pull requests that touch Rust code, with the cargo and
target caches restored through `Swatinem/rust-cache`. The bot job gets a throwaway Postgres as
`TEST_DATABASE_URL`.
