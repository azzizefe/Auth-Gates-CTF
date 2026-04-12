# Build Stage
FROM node:20-slim as builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Set build-time env vars (Vite will bake these in)
# These can be overridden at build time via --build-arg
ARG VITE_API_URL=http://localhost:3001
ARG VITE_WS_URL=ws://localhost:3001/ws
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_WS_URL=$VITE_WS_URL

RUN npm run build

# Runtime Stage
FROM nginx:alpine

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Custom nginx config to handle React Router and proxying
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]
