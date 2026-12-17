FROM rust:1.88-slim AS builder
RUN apt-get update \
 && apt-get install -y --no-install-recommends pkg-config libssl-dev ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
# Compile the dependencies once against a stub entry point. The layer stays cached while
# Cargo.toml/Cargo.lock do not change, so a change under src/ only rebuilds the bot itself.
RUN mkdir src \
 && echo 'fn main() {}' > src/main.rs \
 && cargo build --release --locked \
 && rm -rf src
COPY src ./src
# The stub binary is newer than the copied sources, so touch the entry point to force a rebuild
RUN touch src/main.rs && cargo build --release --locked

FROM debian:trixie-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/*
COPY --from=builder /app/target/release/ww3-bot /usr/local/bin/ww3-bot
WORKDIR /app
ENTRYPOINT ["/usr/local/bin/ww3-bot"]
