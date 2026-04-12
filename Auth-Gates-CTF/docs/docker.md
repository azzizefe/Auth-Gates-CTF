# 🐳 Docker Setup & Usage Guide

This guide describes how to run and configure the Auth-Gates-CTF suite using Docker.

## Quick Start (Docker Compose)

The easiest way to get the entire system running is using Docker Compose:

```powershell
docker-compose up --build
```

### Services Included:
- **Engine**: `http://localhost:3001` (Backend)
- **Panel**: `http://localhost:3000` (Cyberdeck Dashboard)
- **Playground**: `http://localhost:3002` (Educational Visualizer)

---

## Configuration & Environment Variables

### 🖥️ Frontend (Vite)
The React applications use build-time environment variables. You can customize them in `docker-compose.yml` or by creating a `.env` file in the `panel/` directory.

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_URL` | The URL where the engine is accessible. | `http://localhost:3001` |
| `VITE_WS_URL` | The WebSocket URL for real-time telemetry. | `ws://localhost:3001/ws` |

---

## Persistent Storage & Volumes

### 📁 Configs
The `configs/` directory is mounted into the engine container. You can add new `.json` targets locally, and the engine will pick them up immediately (if in server mode).

```yaml
volumes:
  - ./configs:/usr/local/bin/configs
```

---

## Troubleshooting

### 1. Connection Refused from Panel to Engine
- **Cause**: The Panel runs in your *host machine's browser*, so it must be able to reach `localhost:3001`.
- **Fix**: Ensure the `engine` container is running and port `3001` is correctly mapped in `docker-compose.yml`.

### 2. Live Graphs Not Loading
- **Cause**: This usually means the WebSocket connection is blocked.
- **Fix**: Check `VITE_WS_URL` in your `.env` or `docker-compose.yml` and ensure it uses the `ws://` protocol.

### 3. Permission Denied on `configs/`
- **Fix**: Ensure the user running Docker has read/write permissions for the local `configs/` directory.

---
*Created with ⚡ by Antigravity*
