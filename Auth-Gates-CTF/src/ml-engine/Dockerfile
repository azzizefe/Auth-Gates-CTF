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
COPY src/ml-engine/Cargo.toml ./src/ml-engine/Cargo.toml

# Create dummy main to cache dependencies
RUN mkdir -p src/ml-engine/src && echo "fn main() {}" > src/ml-engine/src/main.rs
RUN cargo build --release -p ml-engine

# Copy actual source
COPY src/ml-engine ./src/ml-engine

# Build for release
RUN touch src/ml-engine/src/main.rs && cargo build --release -p ml-engine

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
COPY --from=builder /usr/src/app/target/release/ml-engine ./ml-engine

# Expose port
EXPOSE 3003

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s \
  CMD curl -f http://localhost:3003/health || exit 1

ENTRYPOINT ["./ml-engine"]
