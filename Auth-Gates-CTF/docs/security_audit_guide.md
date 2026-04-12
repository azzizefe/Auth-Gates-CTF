# 🛡️ Professional Security Audit Guide

This guide outlines the methodology for conducting rate-limit and security-layer audits using **Auth-Gates CTF**. It is intended for security researchers and penetration testers.

---

## 1. Pre-Audit Methodology

Before starting a high-concurrency probe, it is essential to understand the target's baseline behavior.

### Baseline Probing
Run a single-phase scan with `count: 1` and `concurrency: 1`. 
- **Observe Headers**: Look for `Server`, `X-Powered-By`, and `X-Cache`.
- **Identify WAFs**: If the baseline probe returns a 403 or has specific WAF headers (e.g., `CF-Ray`), your audit will need to bypass initial filtering.

### Strategy Selection
| Strategy | Goal | Configuration |
| :--- | :--- | :--- |
| **Stealthy** | Identify limits without triggering blocks. | Concurrency: 1-2, Jittered delays. |
| **Burst** | Test the "Token Bucket" capacity. | High concurrency (10+), Count: 100-500. |
| **Soak** | Test long-term stability and Leaky Bucket. | Moderate concurrency, High count, extended duration. |

---

## 2. Advanced Auditing Techniques

### 🔑 Login-then-Test (Session Persistence)
Many modern APIs protect their endpoints behind authentication. A simple probe will result in a `401 Unauthorized` or `403 Forbidden`.
1. Configure `pre_test_login` with the login endpoint.
2. The engine will automatically extract the token.
3. Ensure the `auth` type in the main config matches the expected header (e.g., `bearer`).

### 🕵️ WAF Evasion & Identification
Auth-Gates can help you identify exactly which WAF is blocking you.
- **Header Analysis**: Check if `X-RateLimit-Reset` is present. This tells you when the window clears.
- **User-Agent Rotation**: Auth-Gates automatically rotates between 5+ professional browser User-Agents to prevent simple "Script-Kiddie" filtering.

### 🔌 WebSocket Rate Limiting
WebSocket limits are often different from HTTP limits on the same host.
- **Connection Rate**: How many handshakes per second are allowed?
- **Message Rate**: Once connected, how many messages can you send before the server terminates the socket?
- Auth-Gates handles both via specialized phases.

---

## 3. Interpreting Results

### Fail-Open vs. Fail-Closed
- **Fail-Closed**: The server returns `429 Too Many Requests` or `403 Forbidden`. This is the secure approach.
- **Fail-Open**: The server starts returning `500 Internal Server Error` or the latency spikes to >5000ms but still returns `200 OK`. This indicates the rate-limiter is failing to protect the application.

### The "Latency Wall"
Observe the **Dashboard Latency Graph**. If you see a sudden, sharp increase in latency before the status codes change, you have likely hit a **Leaky Bucket** or **Traffic Shaper**.

---

## ⚖️ Ethical Reminder
This tool is designed for authorized security testing and educational purposes. **Never** use Auth-Gates on systems you do not have explicit permission to test. Unauthorized auditing can be illegal and may cause service disruptions.

---
*Created with ⚡ by Antigravity*
