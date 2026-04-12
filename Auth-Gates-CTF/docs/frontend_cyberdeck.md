# 👾 Cyberdeck Dashboard: Technical Overview

The **Auth-Gates CTF** dashboard (located in `/panel`) is more than just a typical UI. It is an immersive, high-performance "Cyberdeck" designed to handle real-time telemetry from the Rust engine with extreme focus on responsiveness and visual flair.

---

## 🎨 Design System: Magnificent Glass

The UI uses a custom **Magnificent Light/Dark Glass** design language:
-   **Glassmorphism**: Backdrop filters (`backdrop-blur`) are used extensively for a premium layered feel.
-   **Retro-Futurism**: Cyberpunk-inspired neon highlights for status codes (Green for 200, Magenta for 101, Red for 429).
-   **Micro-Animations**: Staggered entry animations for components using `Framer Motion`.

---

## 📡 Telemetry Handling: The High-Frequency Challenge

At peak concurrency, the Rust engine can send **100+ WebSocket messages per second**. Direct state updates in React for every message would lead to catastrophic performance degradation.

### 🧩 The `useTelemetry` Hook
A specialized React hook manages the incoming data stream:
1.  **Buffering**: It collects incoming `LiveUpdate` objects into a local buffer.
2.  **Throttling**: The buffer is merged into the main React state at a fixed interval (e.g., every 50ms) to ensure the UI remains smooth without hitting the CPU limit.
3.  **Maximum Samples**: To avoid memory bloat, only the most recent **100-200** latency samples are kept in memory for the live chart.

---

## 📉 Component Stack

| Component | Responsibility | Library |
| :--- | :--- | :--- |
| **`LiveLatencyChart`** | Real-time response time tracking. | Recharts |
| **`StatusDistribution`** | Successful vs Blocked pie chart. | Recharts |
| **`EngineLogs`** | Scrollable stream of phase updates and WAF hits. | Custom `FixedWindow` |
| **`TargetConfigurator`** | Multi-phase scan builder. | React Hook Form |

---

## 🚀 Performance Optimizations

### 1. Canvas vs SVG
While Recharts uses SVG, complex visualizations are kept simple with low-poly data points to ensure the browser's render thread isn't overwhelmed during high-speed scans.

### 2. Component Memoization
Key display components (e.g., `LogItem`) are wrapped in `React.memo` to prevent unnecessary re-renders when only a single item in the log list changes.

### 3. Build Architecture
-   **Vite**: Extremely fast HMR (Hot Module Replacement) and optimized production bundles.
-   **TailwindCSS**: Just-in-Time compilation for minimal CSS overhead.

---

## 🛠️ Development & Extensibility

The dashboard is designed to be extensible. To add a new visualization:
1.  Add the message variant to the Rust `EngineMessage` enum.
2.  Update the `LiveUpdate` type in the frontend's `types.ts`.
3.  Implement a new component that reads from the `telemetryState`.

*Created with ⚡ by Antigravity*

---
*Created with ⚡ by Antigravity*
