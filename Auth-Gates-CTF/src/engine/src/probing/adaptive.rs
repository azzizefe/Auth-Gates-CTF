use crate::analyzer::TargetConfig;
use crate::report::EngineMessage;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::time::{Duration, Instant};
use tokio::sync::broadcast;
use tracing::{info, warn};
use crate::events::{AppEvent, EventBus};
use crate::report::LiveUpdate;
use std::sync::Arc;

/// The algorithm type the target is using for rate limiting.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum WindowAlgorithm {
    FixedWindow,
    SlidingWindow,
    TokenBucket,
    LeakyBucket,
    Unknown,
}

/// The result of an adaptive probing session.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ThresholdResult {
    pub requests_per_second: Option<u32>,
    pub requests_per_minute: Option<u32>,
    pub confidence: f64,
    pub window_algorithm: WindowAlgorithm,
    pub iterations_used: u32,
    pub final_status: String,
}

/// Configuration for the adaptive prober.
#[derive(Debug, Clone, Deserialize)]
pub struct AdaptiveProbeConfig {
    pub target: TargetConfig,
    pub min_rps: Option<u32>,
    pub max_rps: Option<u32>,
    pub max_iterations: Option<u32>,
}

/// Performs binary-search style rate-limit threshold discovery.
pub struct AdaptiveProber {
    client: Client,
    min_rps: u32,
    max_rps: u32,
    max_iterations: u32,
}

impl AdaptiveProber {
    pub fn new(min_rps: u32, max_rps: u32, max_iterations: u32) -> Self {
        Self {
            client: Client::builder()
                .timeout(Duration::from_secs(10))
                .danger_accept_invalid_certs(true)
                .build()
                .unwrap(),
            min_rps,
            max_rps,
            max_iterations,
        }
    }

    /// Send `count` requests as fast as possible and return (success_count, rejected_count, avg_latency_ms).
    async fn burst(&self, config: &TargetConfig, count: u32) -> (u32, u32, f64) {
        let mut successes = 0u32;
        let mut rejections = 0u32;
        let mut total_ms = 0.0f64;

        for _ in 0..count {
            let t0 = Instant::now();
            let result = self.client
                .request(config.method.clone(), &config.url)
                .send()
                .await;
            let elapsed = t0.elapsed().as_secs_f64() * 1000.0;
            total_ms += elapsed;

            match result {
                Ok(resp) => {
                    let status = resp.status().as_u16();
                    if status == 429 || status == 403 {
                        rejections += 1;
                    } else {
                        successes += 1;
                    }
                }
                Err(_) => {
                    rejections += 1;
                }
            }
        }

        let avg = if count > 0 { total_ms / count as f64 } else { 0.0 };
        (successes, rejections, avg)
    }

    /// Run the adaptive binary search to find the exact rate-limit threshold.
    pub async fn run(
        &self,
        config: &TargetConfig,
        event_bus: Option<&EventBus>,
    ) -> ThresholdResult {
        let mut low = self.min_rps;
        let mut high = self.max_rps;
        let mut last_safe_rps: Option<u32> = None;
        let mut iterations = 0u32;

        let log = |msg: String| {
            if let Some(bus) = event_bus {
                bus.emit(AppEvent::LiveUpdate(LiveUpdate {
                    id: 0,
                    status: 0,
                    elapsed_ms: 0.0,
                    waf_detected: false,
                }));
            }
        };

        log(format!(
            "🔍 Adaptive Probe: Starting binary search [{} - {} RPS], max {} iterations",
            low, high, self.max_iterations
        ));

        while low <= high && iterations < self.max_iterations {
            iterations += 1;
            let mid = low + (high - low) / 2;
            if mid == 0 { break; }

            log(format!(
                "  ⚡ Iteration {}: Testing {} RPS (range: {}-{})",
                iterations, mid, low, high
            ));

            // Send `mid` requests in ~1 second
            let (successes, rejections, avg_ms) = self.burst(config, mid).await;

            let rejection_rate = if mid > 0 { rejections as f64 / mid as f64 } else { 0.0 };

            log(format!(
                "    📊 Result: {}/{} accepted, {}/{} rejected (rejection rate: {:.1}%, avg latency: {:.1}ms)",
                successes, mid, rejections, mid, rejection_rate * 100.0, avg_ms
            ));

            if rejection_rate > 0.3 {
                // Too many rejections — threshold is lower
                high = mid.saturating_sub(1);
                info!(iteration = iterations, rps = mid, "Rate limit hit — searching lower");
            } else {
                // Safe — threshold is higher
                last_safe_rps = Some(mid);
                low = mid + 1;
                info!(iteration = iterations, rps = mid, "No limit — searching higher");
            }

            // Brief pause between iterations to avoid polluting results
            tokio::time::sleep(Duration::from_millis(500)).await;
        }

        // Determine window algorithm via burst test
        let window = self.detect_window_algorithm(config, last_safe_rps.unwrap_or(10)).await;

        let confidence = if iterations >= self.max_iterations {
            0.3 // Low confidence — never converged
        } else if last_safe_rps.is_some() {
            0.7 + (0.3 * (1.0 - (high.saturating_sub(low)) as f64 / self.max_rps as f64))
        } else {
            0.1
        };

        let rps = last_safe_rps;
        let rpm = rps.map(|r| r * 60);

        let status = if rps.is_some() {
            format!("Threshold found at ~{} RPS after {} iterations", rps.unwrap(), iterations)
        } else {
            format!("Undetermined after {} iterations", iterations)
        };

        log(format!("✅ Adaptive Probe Complete: {}", status));

        ThresholdResult {
            requests_per_second: rps,
            requests_per_minute: rpm,
            confidence,
            window_algorithm: window,
            iterations_used: iterations,
            final_status: status,
        }
    }

    /// Burst test to differentiate window algorithms.
    /// Fixed window: burst at boundary resets allowance.
    /// Sliding window: burst after wait still counts old requests.
    /// Token bucket: gradual replenishment.
    async fn detect_window_algorithm(&self, config: &TargetConfig, safe_rps: u32) -> WindowAlgorithm {
        let test_count = safe_rps.min(20);

        // Phase 1: Quick burst
        let (_, rej1, _) = self.burst(config, test_count * 2).await;

        // Phase 2: Wait 2 seconds, then burst again
        tokio::time::sleep(Duration::from_secs(2)).await;
        let (_, rej2, _) = self.burst(config, test_count).await;

        // Phase 3: Wait 5 seconds, then burst again
        tokio::time::sleep(Duration::from_secs(5)).await;
        let (_, rej3, _) = self.burst(config, test_count).await;

        if rej1 > 0 && rej2 == 0 && rej3 == 0 {
            // Burst triggered limit, but clean after short wait: likely Token Bucket
            warn!("Window detection: Token Bucket pattern (fast replenishment)");
            WindowAlgorithm::TokenBucket
        } else if rej1 > 0 && rej2 > 0 && rej3 == 0 {
            // Still limited after 2s but fine after 5s: Sliding Window
            warn!("Window detection: Sliding Window pattern");
            WindowAlgorithm::SlidingWindow
        } else if rej1 > 0 && rej2 == 0 {
            // Clean reset after short wait: Fixed Window
            warn!("Window detection: Fixed Window pattern");
            WindowAlgorithm::FixedWindow
        } else if rej1 > 0 && rej2 > 0 && rej3 > 0 {
            // Constant drip: Leaky Bucket
            warn!("Window detection: Leaky Bucket pattern");
            WindowAlgorithm::LeakyBucket
        } else {
            WindowAlgorithm::Unknown
        }
    }
}
