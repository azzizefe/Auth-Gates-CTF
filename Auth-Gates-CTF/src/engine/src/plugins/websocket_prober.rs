use async_trait::async_trait;
use serde_json::Value;
use reqwest::Client;
use url::Url;
use std::time::Instant;
use tokio_tungstenite::connect_async;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use http::header::{HeaderName, HeaderValue};

use crate::analyzer::{TargetConfig, ReqResult};
use crate::plugins::Prober;

pub struct WebSocketProber;

impl WebSocketProber {
    pub fn new() -> Self {
        Self
    }
}

#[async_trait]
impl Prober for WebSocketProber {
    fn name(&self) -> &str {
        "websocket"
    }

    fn description(&self) -> &str {
        "WebSocket connection state and message rate limit prober"
    }

    fn default_config(&self) -> Value {
        serde_json::json!({
            "message": "ping",
            "check_handshake_only": false
        })
    }

    async fn probe(&self, config: &TargetConfig, _client: &Client) -> anyhow::Result<ReqResult> {
        let t0 = Instant::now();
        let url_res = Url::parse(&config.url);

        if url_res.is_err() {
            return Ok(ReqResult {
                id: 0,
                status: 400,
                elapsed_ms: t0.elapsed().as_secs_f64() * 1000.0,
                rl_headers: vec![],
                all_headers: vec![],
                body: String::new(),
                body_preview: "Invalid WebSocket URL".to_string(),
                waf_detected: false,
                is_anomaly: false,
                anomaly_detail: None,
            });
        }
        let url = url_res.unwrap();

        let mut request = match url.into_client_request() {
            Ok(req) => req,
            Err(e) => return Err(anyhow::anyhow!("Request construction failed: {}", e)),
        };

        // Standard Headers
        request.headers_mut().insert("User-Agent", "Auth-Gates-Analyzer/1.1".parse().unwrap());

        // Custom Headers
        for (k, v) in &config.custom_headers {
            if let Ok(hk) = HeaderName::from_bytes(k.as_bytes()) {
                if let Ok(hv) = HeaderValue::from_str(v) {
                    request.headers_mut().insert(hk, hv);
                }
            }
        }

        // Auth Headers
        for (k, v) in config.auth.headers() {
            if let Ok(hk) = HeaderName::from_bytes(k.as_bytes()) {
                if let Ok(hv) = HeaderValue::from_str(&v) {
                    request.headers_mut().insert(hk, hv);
                }
            }
        }

        match connect_async(request).await {
            Ok((mut ws_stream, resp)) => {
                let elapsed = t0.elapsed().as_secs_f64() * 1000.0;
                let status = resp.status().as_u16();
                
                // Collect headers for analysis
                let mut all_headers = Vec::new();
                for (k, v) in resp.headers() {
                    all_headers.push((k.to_string(), v.to_str().unwrap_or("").to_string()));
                }

                let _ = ws_stream.close(None).await;
                Ok(ReqResult {
                    id: 0,
                    status: if status == 0 { 101 } else { status },
                    elapsed_ms: elapsed,
                    rl_headers: vec![], // Handshake usually doesn't have RL headers
                    all_headers,
                    body: String::new(),
                    body_preview: "Handshake Successful (101 Switching Protocols)".to_string(),
                    waf_detected: false,
                    is_anomaly: false,
                    anomaly_detail: None,
                })
            }
            Err(e) => {
                let elapsed = t0.elapsed().as_secs_f64() * 1000.0;
                let status = match e {
                    tokio_tungstenite::tungstenite::Error::Http(ref resp) => resp.status().as_u16(),
                    tokio_tungstenite::tungstenite::Error::Io(_) => 503,
                    _ => 500,
                };
                
                Ok(ReqResult {
                    id: 0,
                    status,
                    elapsed_ms: elapsed,
                    rl_headers: vec![],
                    all_headers: vec![],
                    body: String::new(),
                    body_preview: format!("Handshake Failed: {}", e),
                    waf_detected: status == 403 || status == 406, // Heuristic for WAF block on handshake
                    is_anomaly: false,
                    anomaly_detail: None,
                })
            }
        }
    }
}
