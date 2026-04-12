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
COPY src/engine/Cargo.toml ./src/engine/Cargo.toml

# Create dummy main to cache dependencies
RUN mkdir -p src/engine/src && echo "fn main() {}" > src/engine/src/main.rs
RUN cargo build --release -p auth-gates-analyzer

# Copy actual source
COPY src/engine ./src/engine
COPY src/configs ./configs

# Build for release
RUN touch src/engine/src/main.rs && cargo build --release -p auth-gates-analyzer

# Runtime Stage
FROM debian:bookworm-slim

WORKDIR /usr/local/bin

# Install runtime dependencies
RUN apt-get update && apt-get install -y \
    libssl3 \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy binary and configs from builder
COPY --from=builder /usr/src/app/target/release/auth-gates-analyzer ./auth-gates-analyzer
COPY --from=builder /usr/src/app/configs ./configs

# Expose port
EXPOSE 3001

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s \
  CMD curl -f http://localhost:3001/health || exit 1

# Run the analyzer in server mode
ENTRYPOINT ["./auth-gates-analyzer", "--server"]
