use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use std::collections::HashMap;
use std::time::Duration;
use crate::replay::token::CapturedToken;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReplayConfig {
    pub target_url: String,
    pub token_id: String,
    pub delay_ms: u64,
    pub repeat_count: usize,
    pub spoof_ip: bool,
    pub custom_headers: HashMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Verdict {
    Accepted,
    Rejected,
    Expired,
    RateLimited,
    Error,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ReplayResult {
    pub attempt: usize,
    pub status_code: u16,
    pub latency_ms: f64,
    pub timestamp: DateTime<Utc>,
    pub verdict: Verdict,
    pub body_preview: String,
}

pub struct ReplayAttacker {
    config: ReplayConfig,
    token: CapturedToken,
}

impl ReplayAttacker {
    pub fn new(config: ReplayConfig, token: CapturedToken) -> Self {
        Self { config, token }
    }

    pub async fn run(&self) -> Vec<ReplayResult> {
        let mut results = Vec::new();
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(10))
            .danger_accept_invalid_certs(true)
            .build()
            .unwrap_or_default();

        for i in 1..=self.config.repeat_count {
            let t0 = std::time::Instant::now();
            let mut req = client.get(&self.config.target_url);

            // Apply Token
            match self.token.token_type {
                crate::replay::token::TokenType::Bearer | crate::replay::token::TokenType::JWT => {
                    req = req.header("Authorization", format!("Bearer {}", self.token.raw));
                }
                crate::replay::token::TokenType::Cookie => {
                    req = req.header("Cookie", &self.token.raw);
                }
                crate::replay::token::TokenType::ApiKey => {
                    // Try to use original header name if captured, else default to X-API-Key
                    let header_name = self.token.headers.keys()
                        .find(|k| k.to_lowercase().contains("api"))
                        .map(|s| s.as_str())
                        .unwrap_or("X-API-Key");
                    req = req.header(header_name, &self.token.raw);
                }
                _ => {
                    req = req.header("X-Auth-Token", &self.token.raw);
                }
            }

            // Spoof IP
            if self.config.spoof_ip {
                let fake_ip = format!("{}.{}.{}.{}", 
                    rand::random::<u8>(), rand::random::<u8>(), 
                    rand::random::<u8>(), rand::random::<u8>());
                req = req.header("X-Forwarded-For", fake_ip);
            }

            // Custom Headers
            for (k, v) in &self.config.custom_headers {
                req = req.header(k, v);
            }

            let resp = req.send().await;
            let elapsed = t0.elapsed().as_secs_f64() * 1000.0;
            let now = Utc::now();

            let result = match resp {
                Ok(r) => {
                    let status = r.status().as_u16();
                    let body = r.text().await.unwrap_or_default();
                    let preview = if body.len() > 100 { format!("{}...", &body[..100]) } else { body };
                    
                    let verdict = match status {
                        200..=299 => Verdict::Accepted,
                        401 => Verdict::Expired,
                        403 => Verdict::Rejected,
                        429 => Verdict::RateLimited,
                        _ => Verdict::Error,
                    };

                    ReplayResult {
                        attempt: i,
                        status_code: status,
                        latency_ms: elapsed,
                        timestamp: now,
                        verdict,
                        body_preview: preview,
                    }
                }
                Err(e) => {
                    ReplayResult {
                        attempt: i,
                        status_code: 0,
                        latency_ms: elapsed,
                        timestamp: now,
                        verdict: Verdict::Error,
                        body_preview: e.to_string(),
                    }
                }
            };

            results.push(result);

            if i < self.config.repeat_count && self.config.delay_ms > 0 {
                tokio::time::sleep(Duration::from_millis(self.config.delay_ms)).await;
            }
        }

        results
    }
}
