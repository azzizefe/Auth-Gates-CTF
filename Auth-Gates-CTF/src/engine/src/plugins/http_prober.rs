use async_trait::async_trait;
use serde_json::{json, Value};
use reqwest::Client;
use crate::analyzer::{TargetConfig, ReqResult};
use crate::plugins::Prober;
use crate::payloads::{EvasionProfile, http::{PayloadMutator, EvasionTechnique}};
use http::header::{HeaderName, HeaderValue};
use std::time::Instant;

pub struct HttpProber;

impl HttpProber {
    pub fn new() -> Self {
        Self
    }
}

const USER_AGENTS: &[&str] = &[
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Firefox/123.0",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_3_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1",
    "Auth-Gates-Analyzer/1.1 (Premium; Security-Audit)",
];

#[async_trait]
impl Prober for HttpProber {
    fn name(&self) -> &str {
        "http"
    }

    fn description(&self) -> &str {
        "Standard HTTP(S) analyzer for REST and static assets"
    }

    fn default_config(&self) -> Value {
        json!({
            "follow_redirects": true,
            "max_redirects": 5
        })
    }

    async fn probe(&self, config: &TargetConfig, client: &Client) -> anyhow::Result<ReqResult> {
        let t0 = Instant::now();
        let id = rand::random::<u64>();

        // Apply default headers (Randomized User-Agent)
        let ua = USER_AGENTS[id as usize % USER_AGENTS.len()];
        
        let mut current_url = config.url.clone();
        let mut current_body = config.body.clone();
        let mut current_headers = config.custom_headers.clone();
        current_headers.insert("User-Agent".to_string(), ua.to_string());

        // Apply Evasion if enabled
        if config.evasion_profile != EvasionProfile::None {
            let techniques = match config.evasion_profile {
                EvasionProfile::FastMutation => vec![
                    EvasionTechnique::HeaderCaseVariation,
                    EvasionTechnique::PathFuzzing,
                ],
                EvasionProfile::AdvancedStealth => vec![
                    EvasionTechnique::HeaderCaseVariation,
                    EvasionTechnique::UnicodeEncoding,
                    EvasionTechnique::NullByteInjection,
                    EvasionTechnique::PathFuzzing,
                ],
                _ => vec![],
            };
            
            if !techniques.is_empty() {
                use rand::seq::SliceRandom;
                let mut rng = rand::thread_rng();
                let tech = techniques.choose(&mut rng).unwrap();
                
                let (u, b) = PayloadMutator::apply_evasion(&current_url, current_body, tech);
                current_url = u;
                current_body = b;
                
                if let EvasionTechnique::HeaderCaseVariation = tech {
                    current_headers = PayloadMutator::mutate_headers(&current_headers);
                }
            }
        }

        let mut headers = http::HeaderMap::new();
        for (k, v) in &current_headers {
            if let Ok(hk) = HeaderName::from_bytes(k.as_bytes()) {
                if let Ok(hv) = HeaderValue::from_str(v) {
                    headers.insert(hk, hv);
                }
            }
        }

        // Apply auth
        for (k, v) in config.auth.headers() {
            if let Ok(hk) = HeaderName::from_bytes(k.as_bytes()) {
                if let Ok(hv) = HeaderValue::from_str(&v) {
                    headers.insert(hk, hv);
                }
            }
        }

        let mut req = client
            .request(config.method.clone(), &current_url)
            .headers(headers);

        if let Some(body) = &current_body {
            req = req.body(body.clone());
        }

        let resp = req.send().await?;
        let status = resp.status().as_u16();
        let elapsed = t0.elapsed().as_secs_f64() * 1000.0;
        let all_headers: Vec<(String, String)> = resp
            .headers()
            .iter()
            .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("?").to_string()))
            .collect();

        let rl_headers: Vec<(String, String)> = all_headers
            .iter()
            .filter(|(k, _)| {
                let kl = k.to_lowercase();
                kl.contains("ratelimit") || kl.contains("retry-after")
            })
            .cloned()
            .collect();

        let body = resp.text().await.unwrap_or_default();

        // Extract HTML title for normal websites
        let mut title = String::new();
        if let Some(start) = body.find("<title>") {
            if let Some(end) = body[start..].find("</title>") {
                title = body[start + 7..start + end].trim().to_string();
            }
        }

        let mut preview = body
            .chars()
            .take(120)
            .collect::<String>()
            .replace('\n', " ");
        if !title.is_empty() {
            preview = format!("[TITLE: {}] {}", title, preview);
        }

        // 1.4 WAF Detection
        let mut waf_detected = false;
        if status == 403 || status == 429 {
            let body_lc = body.to_lowercase();
            if body_lc.contains("waf") || body_lc.contains("blocked") || body_lc.contains("imperva") || body_lc.contains("cloudflare") {
                waf_detected = true;
            }
        }

        Ok(ReqResult {
            id,
            status,
            elapsed_ms: elapsed,
            rl_headers,
            all_headers,
            body: body.clone(),
            body_preview: preview,
            waf_detected,
            is_anomaly: false,
            anomaly_detail: None,
        })
    }
}
