# 🏁 Building a Cyberdeck: The Design Philosophy of Auth-Gates-CTF

When we started building **Auth-Gates-CTF**, we didn't want to create another boring, white-and-blue enterprise dashboard. We wanted to build something that felt like it belonged in the hands of a security operator—dynamic, immersive, and high-fidelity.

## The Aesthetic: "Digital Black-Op"
Inspired by the "Cyberdeck" aesthetics of sci-fi and retro terminal interfaces, we chose a high-contrast dark theme with vibrant neon highlights (Indigo, Rose, and Emerald).
-   **Typography**: Using clean, geometric fonts (like Inter and Roboto) to ensure readability amidst the technical data.
-   **Micro-animations**: Powered by **Framer Motion**, every button click, tab switch, and anomaly alert feels tactile and responsive.

## The Platform: Teaching through Interaction
Auth-Gates isn't just a tool; it's a Capture the Flag (CTF) platform. We integrated a "Mock Target" engine that allows students to test their skills against realistic, vulnerable endpoints.

### 1. Scenario-Based Learning
In Auth-Gates, every CTF level is a "Scenario" defined in a structured JSON schema. This describes the target, the expected vulnerabilities (like a specific rate-limit), and the hints available to the player.

```json
{
  "id": "rate-limit-bypass-01",
  "title": "The IP Spoofing Challenge",
  "description": "The target API is protected by a strict IP-based rate limiter. Can you bypass it using header manipulation?",
  "target_path": "/api/secure-data",
  "vulnerability_type": "RateLimitBypass",
  "hints": [
    "Check for common proxy headers like X-Forwarded-For.",
    "The WAF might trust internal IP ranges (10.0.0.0/8)."
  ],
  "difficulty": "Medium"
}
```

By providing a **Mock Target** server (built with Axum), Auth-Gates allows players to verify their theories in a safe, locally-hosted environment before testing them against external systems.

### 2. The `Prober` Plugin Architecture
We designed Auth-Gates to be extensible. The engine doesn't "know" how to test a specific protocol; instead, it provides a `Prober` trait. To add support for a new protocol (like gRPC or a custom WebSocket RPC), a developer only needs to implement this trait.

```rust
#[async_trait]
pub trait Prober: Send + Sync {
    /// The unique name of the prober
    fn name(&self) -> &'static str;
    
    /// Execute a single probe attempt
    async fn probe(&self, target: &TargetConfig) -> Result<ProbeResult, EngineError>;
    
    /// Logic to determine if a response indicates a rate-limit
    fn is_limited(&self, response: &ProbeResult) -> bool;
}
```

This modularity allows the platform to grow with the security landscape. Researchers can contribute their own probers for obscure or emerging protocols, making Auth-Gates a community-driven audit tool.

## The Dashboard: Command & Control in your Browser
The **Cyberdeck Dashboard** is more than just a visualization tool; it’s a full management suite.

### Real-time Hot-Reloading
Thanks to the `ArcSwap` crate, the engine's configuration can be updated at runtime. Want to increase the scanning concurrency from 10 to 100? Or decrease the ML sensitivity? You can do it with a single click in the UI, and the engine adapts instantly without needing a restart.

### Immersive Telemetry
We use **WebSockets** to stream telemetry from the Rust engine directly to Recharts-powered graphs in the browser. This provides a "heartbeat" view of the target's health, making it instantly obvious when a defense mechanism has been triggered.

## Conclusion
Auth-Gates-CTF is a celebration of technical depth and visual excellence. By combining a powerhouse Rust engine with an immersive "Cyberdeck" interface, we’ve created a platform that makes security research not just effective, but engaging. Whether you're a student learning the ropes or a professional auditor hunting for edge-case vulnerabilities, Auth-Gates provides the precision and the visibility you need to succeed.

---
*Ready to dive in? Check out our [Quick Start guide](https://github.com/efe/Auth-Gates-CTF#quick-start) and start your first audit today!*

---
*Ready to dive in? Check out our [Quick Start guide](https://github.com/efe/Auth-Gates-CTF#quick-start) and start your first audit!*
