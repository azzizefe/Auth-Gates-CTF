# 🏗️ System Architecture

This document describes the high-level architecture of the Auth-Gates-CTF security analyzer.

## High-Level Overview

The system is composed of three primary layers:

1.  **🚀 Engine Layer (Rust)**: The core multi-threaded engine responsible for high-speed probing and rate-limit detection.
2.  **📡 Telemetry Layer (WebSocket)**: A real-time bridge that streams probing results from the engine to the dashboard.
3.  **🖥️ UI Layer (React)**: An immersive "Cyberdeck" dashboard that visualizes telemetry and provides management controls.

## Component Breakdown

### 🦀 Rust Engine (The Core)
The engine is a multi-threaded, asynchronous powerhouse designed for one thing: high-precision security probing.
- **Asynchronous Runtime**: Built on `Tokio`, it can manage thousands of concurrent I/O operations without blocking.
- **Probe Dispatcher**: Uses `reqwest` for HTTP/1.1 and HTTP/2 support. It features a custom connection pool to minimize handshake latency.
- **Semaphore-based Concurrency**: Every test phase defines a `concurrency` limit. The engine uses `tokio::sync::Semaphore` to ensure exactly `N` requests are in-flight at any given moment, preventing OS socket exhaustion.
- **Recursive Configuration**: Support for `pre_test_login` allows the engine to handle complex multi-step auth before starting the main audit.

### 📡 Telemetry Bridge (The Nervous System)
Real-time feedback is critical for security audits. The bridge uses:
- **Axum WebSocket**: A dedicated `/ws` route handles bidirectional streaming.
- **Broadcast Channels**: The engine uses `tokio::sync::broadcast` to push updates from the probing tasks to the WebSocket handlers.
- **Multiplexing**: Multiple dashboards can connect to a single engine instance and receive the same live feed.

### 🧠 ML & Intelligence (The Brain)
The analyzer features a dedicated statistical anomaly detection layer:
- **AnomalyDetector**: Implements sliding-window based Z-Score and EWMA (Exponentially Weighted Moving Average) calculations to detect outliers in latency, response size, and status code distributions.
- **Real-time Scoring**: Every request is analyzed as it comes in, with high-scoring events broadcasted via WebSocket as `Anomaly` events.

### 🔁 Modular Probing (The Fingers)
- **Plugin System**: A trait-based (`Prober`) architecture allowing new protocol support (GraphQL, gRPC, etc.) to be added without modifying the core engine.
- **Replay Attacks**: A specialized module that captures tokens and automates replay testing to detect token reuse or lack of IP-binding.

### 🎓 CTF & Education
- **Guided Scenarios**: Pre-configured JSON-based capture-the-flag scenarios.
- **Mock Target Server**: An internal Axum-based server that simulates vulnerable behaviors for training purposes.

### 📄 Reporting Engine
- **Multi-format Export**: Generates comprehensive audit reports in Markdown, Styled HTML, JSON, and SARIF (Static Analysis Results Interchange Format) for CI/CD integration.

### 🖥️ UI Layer (The Cyberdeck)
- **Vite/React**: Optimized for fast refreshes and high-performance DOM updates.
- **Telemetry State**: Uses a specialized React hook to buffer high-frequency WebSocket messages and update the UI at a controlled interval to prevent layout thrashing.
- **Visuals**: `Recharts` is used for line charts, and `Framer Motion` provides the low-latency retro animations.


## Data Flow

## Detailed Data Flow

The following diagram illustrates the lifecycle of a security scan, including the authentication handshake and real-time telemetry loop.

```mermaid
sequenceDiagram
    participant User
    participant Dashboard
    participant Engine
    participant ML_Brain
    participant Target
    participant WsChannel

    User->>Dashboard: Configure Scan & Click Run
    Dashboard->>Engine: POST /api/run {config}
    
    rect rgb(30, 30, 40)
    Note over Engine,Target: Phase 0: Authentication (Optional)
    Engine->>Target: POST /login
    Target-->>Engine: 200 OK {token: "abc"}
    Engine->>Engine: Inject "abc" into headers
    end

    rect rgb(40, 40, 50)
    Note over Engine,Target: Main Probing Loop (Phases 1-N)
    loop for each Phase
        Engine->>Engine: Acquire Semaphore Permit
        spawn->>Engine: fire_one(id, config)
        Engine->>Target: HTTP Request (with Auth)
        Target-->>Engine: Response (Latency, Status, WAF)
        Engine->>Engine: Release Permit
        
        Engine->>ML_Brain: Analyze (telemetry)
        ML_Brain-->>Engine: AnomalyResult
        
        Engine->>WsChannel: Broadcast EngineMessage::Update / Anomaly
        WsChannel-->>Dashboard: WebSocket: LiveUpdate
        Dashboard->>Dashboard: Update Graphs
    end
    end

    Engine->>WsChannel: Broadcast EngineMessage::Final
    WsChannel-->>Dashboard: Final Report Summary
    Dashboard->>User: Display Finished Audit
```


## Security Design

- **User-Agent Randomization**: The engine can simulate various browsers to bypass simple UA-based filtering.
- **WAF Detection Heuristics**: The analyzer identifies signatures from Cloudflare, Akamai, and Sucuri in real-time.
- **Plugin Isolation**: Each prober runs in its own task within the asynchronous runtime.

---
*Created with ⚡ by Antigravity*
