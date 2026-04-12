# 🔌 API & WebSocket Documentation

This document describes the interaction between the React Dashboard (Panel) and the Rust Engine for scan initiation and telemetry streaming.

## REST API (Command & Control)

The backend exposes a single REST endpoint to start scan jobs:

### `POST /api/run`

Initiates a new security scan. This endpoint is the primary way to trigger the Rust engine from external tools or the dashboard.

**Request Body (JSON) - `TargetConfig` Schema**:

| Field | Type | Description |
| :--- | :--- | :--- |
| `name` | `string` | Human-readable label for the scan. |
| `protocol` | `string` | `"Http"` or `"WebSocket"`. |
| `url` | `string` | The target endpoint URL. |
| `method` | `string` | HTTP verb (GET, POST, etc.). Ignored for WS. |
| `auth` | `object` | Authentication configuration. |
| `custom_headers` | `map<string, string>` | Additional headers to inject into every probe. |
| `body` | `string?` | Optional request body for POST/PUT. |
| `phases` | `array<PhaseConfig>` | List of execution stages. |
| `pre_test_login` | `TargetConfig?` | **Recursive.** An optional scan to run for token extraction. |

**`PhaseConfig` Schema**:
| Field | Type | Description |
| :--- | :--- | :--- |
| `label` | `string` | Name of the phase (e.g., "Warmup"). |
| `count` | `number` | Total number of requests in this phase. |
| `concurrency` | `number` | Max simultaneous requests (Semaphore limit). |

**Sample Config with Login-then-Test**:
```json
{
  "config": {
    "name": "Secure API Audit",
    "url": "https://api.site.com/data",
    "method": "GET",
    "auth": { "type": "bearer", "token": "initial" },
    "pre_test_login": {
        "name": "Auth Handshake",
        "url": "https://api.site.com/login",
        "method": "POST",
        "body": "{\"user\":\"admin\",\"pass\":\"123\"}"
    },
    "phases": [
      { "label": "Burst", "count": 100, "concurrency": 10 }
    ]
  }
}
```

**Response (JSON)**:
```json
{ "message": "Scan started" }
```

---

## 🧠 ML & Anomaly Detection API

### `GET /api/ml/status`
Returns the current state of the ML engine.

### `POST /api/ml/train`
Triggers model training using the current telemetry buffer.

### `GET /api/ml/anomalies`
Returns a list of the 100 most recent detected anomalies.

---

## 🔁 Replay Attack API

### `GET /api/replay/tokens`
Lists all unique session tokens captured during probing.

### `POST /api/replay/start-attack`
Starts a replay mission using a captured token.
**Body**: `{ "token_id": "...", "target_url": "..." }`

### `GET /api/replay/attack-results/:id`
Fetches results for a specific replay attack task.

---

## 📄 Reporting API

### `GET /api/reports`
Lists all available audit reports.

### `POST /api/reports/generate`
Generates a new persistent report from the last scan.

### `GET /api/reports/:id/[markdown|html|json|sarif]`
Downloads the report in the specified format. 
- **SARIF**: Export results in Static Analysis Results Interchange Format for GitHub.

---

## 🔌 Plugin & CTF API

### `GET /api/plugins`
Lists all registered prober plugins (HTTP, GraphQL, gRPC, etc.).

### `GET /api/ctf/scenarios`
Lists available education scenarios.

### `POST /api/ctf/start/:id`
Resets progress and begins the specified CTF scenario.

---

## WebSocket Telemetry (Live Updates)

The backend streams real-time updates via a WebSocket connection at `/ws`.

### `GET /ws`

The engine will broadcast the following message types (encoded as JSON):

#### 1. Real-time Telemetry (`Update`)
Broadcasted for every single request initiated by the engine.

```json
{
  "Update": {
    "id": 12,
    "status": 200,
    "elapsed_ms": 14.5,
    "waf_detected": false
  }
}
```

#### 2. Anomaly Alert (`Anomaly`)
Sent when the ML engine detects a statistical outlier.

```json
{
  "Anomaly": {
    "timestamp": 1712850000,
    "metric": "latency",
    "value": 450.2,
    "score": 4.5,
    "severity": "Critical"
  }
}
```

#### 3. Log Messages (`Log`)
Informational logs about phase changes or WAF alerts.

```json
{
  "Log": {
    "msg": "── Starting Phase: Burst ──",
    "level": "info"
  }
}
```

#### 4. Final Report (`Final`)
Sent when the entire scan configuration has been processed. Contains the aggregated telemetry.

```json
{
  "Final": {
    "target_name": "Target API",
    "target_url": "https://api.site.com",
    "total_requests": 551,
    "status_breakdown": {
      "200": 450,
      "429": 101
    },
    "rate_limited": true,
    "first_429_at": 142,
    "latency_samples": [12.4, 15.6, 110.2],
    "security_headers": [
        ["X-RateLimit-Limit", "1000"],
        ["CF-Ray", "86f7..."]
    ]
  }
}
```

---

## Error Handling
If a request fails (e.g., DNS error, TLS handshake fail), the engine returns a `status: 0` in the `Update` message, and the `body_preview` field contains the error string from the Rust `reqwest` client.


---
*Created with ⚡ by Antigravity*
