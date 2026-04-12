use crate::report::EngineMessage;
use futures_util::SinkExt;
use serde::{Deserialize, Serialize};
use std::time::{Duration, Instant};
use tokio::sync::broadcast;
use tokio_tungstenite::connect_async;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::protocol::Message;
use tracing::{info, warn};
use url::Url;
use crate::events::{AppEvent, EventBus};
use crate::report::LiveUpdate;

/// Configuration for deep WebSocket probing.
#[derive(Debug, Clone, Deserialize)]
pub struct WsProbeConfig {
    pub url: String,
    pub max_connections: Option<u32>,
    pub message_count: Option<u32>,
    pub max_message_size_kb: Option<u32>,
}

/// Result of a deep WebSocket probe.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WsProbeResult {
    pub max_connections: u32,
    pub msg_rate_limit: Option<u32>,
    pub max_msg_size_bytes: u32,
    pub avg_ping_ms: f64,
    pub p95_ping_ms: f64,
    pub p99_ping_ms: f64,
    pub stability_score: f64,
    pub binary_supported: bool,
    pub reconnect_throttled: bool,
    pub details: Vec<String>,
}

pub struct WsDeepProber;

impl WsDeepProber {
    /// Run all WebSocket deep probe tests.
    pub async fn run(
        config: &WsProbeConfig,
        event_bus: Option<&EventBus>,
    ) -> WsProbeResult {
        let log = |msg: String| {
            if let Some(bus) = event_bus {
                bus.emit(AppEvent::LiveUpdate(LiveUpdate {
                    id: 0,
                    status: 101, // WS upgrade
                    elapsed_ms: 0.0,
                    waf_detected: false,
                }));
            }
        };

        log(format!("🔌 WebSocket Deep Probe: Starting against {}", config.url));
        let mut details = Vec::new();

        // Test 1: Connection Stability (message burst)
        let msg_count = config.message_count.unwrap_or(100);
        log(format!("  📨 Test 1: Message stability ({} messages)...", msg_count));
        let (sent, failed, stability) = Self::test_message_stability(&config.url, msg_count).await;
        details.push(format!("Stability: {}/{} sent, {:.1}% success", sent, msg_count, stability * 100.0));
        info!(sent, failed, "WS stability test complete");

        // Test 2: Ping/Pong Latency
        log("  🏓 Test 2: Ping/Pong latency measurement...".to_string());
        let (avg, p95, p99) = Self::test_ping_latency(&config.url, 50).await;
        details.push(format!("Latency: avg={:.1}ms, p95={:.1}ms, p99={:.1}ms", avg, p95, p99));

        // Test 3: Max message size
        let max_size_kb = config.max_message_size_kb.unwrap_or(128);
        log(format!("  📏 Test 3: Message size limit (up to {} KB)...", max_size_kb));
        let max_bytes = Self::test_message_size_limit(&config.url, max_size_kb).await;
        details.push(format!("Max message size: {} bytes ({:.1} KB)", max_bytes, max_bytes as f64 / 1024.0));

        // Test 4: Parallel connection limit
        let max_conn = config.max_connections.unwrap_or(50);
        log(format!("  🔗 Test 4: Connection limit (up to {})...", max_conn));
        let actual_max = Self::test_connection_limit(&config.url, max_conn).await;
        details.push(format!("Max parallel connections: {}", actual_max));

        // Test 5: Binary vs Text
        log("  🔤 Test 5: Binary message support...".to_string());
        let binary_ok = Self::test_binary_support(&config.url).await;
        details.push(format!("Binary messages: {}", if binary_ok { "Supported" } else { "Rejected/Unsupported" }));

        // Test 6: Reconnect flood
        log("  🔄 Test 6: Reconnect flood detection...".to_string());
        let reconnect_throttled = Self::test_reconnect_flood(&config.url).await;
        details.push(format!("Reconnect throttling: {}", if reconnect_throttled { "DETECTED" } else { "None" }));

        log("✅ WebSocket Deep Probe Complete".to_string());

        WsProbeResult {
            max_connections: actual_max,
            msg_rate_limit: if failed > msg_count / 10 { Some(sent) } else { None },
            max_msg_size_bytes: max_bytes,
            avg_ping_ms: avg,
            p95_ping_ms: p95,
            p99_ping_ms: p99,
            stability_score: stability,
            binary_supported: binary_ok,
            reconnect_throttled,
            details,
        }
    }

    /// Send N messages and track success rate.
    async fn test_message_stability(url: &str, count: u32) -> (u32, u32, f64) {
        let url_parsed = match Url::parse(url) {
            Ok(u) => u,
            Err(_) => return (0, count, 0.0),
        };
        let request = match url_parsed.into_client_request() {
            Ok(r) => r,
            Err(_) => return (0, count, 0.0),
        };

        match connect_async(request).await {
            Ok((mut ws, _)) => {
                let mut sent = 0u32;
                let mut failed = 0u32;
                for i in 0..count {
                    let msg = format!("probe-stability-{}", i);
                    match ws.send(Message::Text(msg)).await {
                        Ok(_) => sent += 1,
                        Err(_) => { failed += 1; break; }
                    }
                }
                let _ = ws.close(None).await;
                let stability = sent as f64 / count as f64;
                (sent, failed, stability)
            }
            Err(_) => (0, count, 0.0),
        }
    }

    /// Measure ping latency and calculate percentiles.
    async fn test_ping_latency(url: &str, count: u32) -> (f64, f64, f64) {
        let url_parsed = match Url::parse(url) {
            Ok(u) => u,
            Err(_) => return (0.0, 0.0, 0.0),
        };
        let request = match url_parsed.into_client_request() {
            Ok(r) => r,
            Err(_) => return (0.0, 0.0, 0.0),
        };

        match connect_async(request).await {
            Ok((mut ws, _)) => {
                let mut latencies = Vec::new();
                for _ in 0..count {
                    let t0 = Instant::now();
                    if ws.send(Message::Ping(vec![1, 2, 3])).await.is_ok() {
                        latencies.push(t0.elapsed().as_secs_f64() * 1000.0);
                    }
                    tokio::time::sleep(Duration::from_millis(20)).await;
                }
                let _ = ws.close(None).await;

                if latencies.is_empty() {
                    return (0.0, 0.0, 0.0);
                }

                latencies.sort_by(|a, b| a.partial_cmp(b).unwrap());
                let avg = latencies.iter().sum::<f64>() / latencies.len() as f64;
                let p95 = latencies[((latencies.len() as f64 * 0.95) as usize).min(latencies.len() - 1)];
                let p99 = latencies[((latencies.len() as f64 * 0.99) as usize).min(latencies.len() - 1)];
                (avg, p95, p99)
            }
            Err(_) => (0.0, 0.0, 0.0),
        }
    }

    /// Send increasing-size messages to find the max allowed size.
    async fn test_message_size_limit(url: &str, max_kb: u32) -> u32 {
        let url_parsed = match Url::parse(url) {
            Ok(u) => u,
            Err(_) => return 0,
        };
        let request = match url_parsed.into_client_request() {
            Ok(r) => r,
            Err(_) => return 0,
        };

        match connect_async(request).await {
            Ok((mut ws, _)) => {
                let mut last_ok_size = 0u32;
                let mut size_bytes = 1024u32; // Start at 1KB

                while size_bytes <= max_kb * 1024 {
                    let payload = "X".repeat(size_bytes as usize);
                    match ws.send(Message::Text(payload)).await {
                        Ok(_) => {
                            last_ok_size = size_bytes;
                            size_bytes *= 2; // Double each time
                        }
                        Err(_) => break,
                    }
                    tokio::time::sleep(Duration::from_millis(50)).await;
                }
                let _ = ws.close(None).await;
                last_ok_size
            }
            Err(_) => 0,
        }
    }

    /// Open parallel connections until rejected.
    async fn test_connection_limit(url: &str, max_attempt: u32) -> u32 {
        let mut connections = Vec::new();

        for i in 0..max_attempt {
            let url_parsed = match Url::parse(url) {
                Ok(u) => u,
                Err(_) => break,
            };
            let request = match url_parsed.into_client_request() {
                Ok(r) => r,
                Err(_) => break,
            };

            match connect_async(request).await {
                Ok((ws, _)) => {
                    connections.push(ws);
                }
                Err(_) => {
                    warn!(connection_count = i, "Connection limit reached");
                    return i;
                }
            }
            tokio::time::sleep(Duration::from_millis(10)).await;
        }

        // Clean up
        for mut ws in connections {
            let _ = ws.close(None).await;
        }

        max_attempt
    }

    /// Test if binary messages are supported.
    async fn test_binary_support(url: &str) -> bool {
        let url_parsed = match Url::parse(url) {
            Ok(u) => u,
            Err(_) => return false,
        };
        let request = match url_parsed.into_client_request() {
            Ok(r) => r,
            Err(_) => return false,
        };

        match connect_async(request).await {
            Ok((mut ws, _)) => {
                let result = ws.send(Message::Binary(vec![0x00, 0x01, 0x02, 0xFF])).await.is_ok();
                let _ = ws.close(None).await;
                result
            }
            Err(_) => false,
        }
    }

    /// Rapidly connect/disconnect to detect reconnect throttling.
    async fn test_reconnect_flood(url: &str) -> bool {
        let mut failures = 0u32;
        let attempts = 10u32;

        for _ in 0..attempts {
            let url_parsed = match Url::parse(url) {
                Ok(u) => u,
                Err(_) => continue,
            };
            let request = match url_parsed.into_client_request() {
                Ok(r) => r,
                Err(_) => continue,
            };

            match connect_async(request).await {
                Ok((mut ws, _)) => {
                    let _ = ws.close(None).await;
                }
                Err(_) => {
                    failures += 1;
                }
            }
            // No delay — this is intentional flood
        }

        // If more than 30% of rapid reconnects fail, throttling is likely
        failures > attempts / 3
    }
}
