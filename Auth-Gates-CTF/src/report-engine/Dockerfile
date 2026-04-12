# Build Stage
FROM node:20-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Runtime Stage
FROM node:20-slim

WORKDIR /app

COPY --from=builder /app ./

EXPOSE 3004

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s \
  CMD curl -f http://localhost:3004/health || exit 1

CMD ["npm", "start"]
