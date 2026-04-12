# Build Stage
FROM rust:1.75-slim-bookworm AS builder

WORKDIR /usr/src/app

# Install build dependencies
RUN apt-get update && apt-get install -y \
    pkg-config \
    libssl-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy workspace configuration
COPY Cargo.toml Cargo.lock ./
COPY src/replay-engine/Cargo.toml ./src/replay-engine/Cargo.toml

# Create dummy main to cache dependencies
RUN mkdir -p src/replay-engine/src && echo "fn main() {}" > src/replay-engine/src/main.rs
RUN cargo build --release -p replay-engine

# Copy actual source
COPY src/replay-engine ./src/replay-engine

# Build for release
RUN touch src/replay-engine/src/main.rs && cargo build --release -p replay-engine

# Runtime Stage
FROM debian:bookworm-slim

WORKDIR /usr/local/bin

# Install runtime dependencies
RUN apt-get update && apt-get install -y \
    libssl3 \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy binary from builder
COPY --from=builder /usr/src/app/target/release/replay-engine ./replay-engine

# Expose port
EXPOSE 3005

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s \
  CMD curl -f http://localhost:3005/health || exit 1

ENTRYPOINT ["./replay-engine"]
