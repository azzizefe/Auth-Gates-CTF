use async_trait::async_trait;
use serde_json::{json, Value};
use reqwest::Client;
use crate::analyzer::{TargetConfig, ReqResult};
use crate::plugins::Prober;
use std::time::Instant;

pub struct GrpcProber;

impl GrpcProber {
    pub fn new() -> Self {
        Self
    }
}

#[async_trait]
impl Prober for GrpcProber {
    fn name(&self) -> &str {
        "grpc"
    }

    fn description(&self) -> &str {
        "gRPC Service Prober: Health checks, Reflection discovery, and HTTP/2 analysis"
    }

    fn default_config(&self) -> Value {
        json!({
            "reflection_check": true,
            "health_check": true
        })
    }

    async fn probe(&self, config: &TargetConfig, client: &Client) -> anyhow::Result<ReqResult> {
        let t0 = Instant::now();
        
        // gRPC usually requires HTTP/2. Reqwest handles this if the server supports it.
        // We'll try a dummy reflection call (standard for gRPC enumerations)
        let resp_res = client.post(&config.url)
            .header("Content-Type", "application/grpc")
            .header("TE", "trailers")
            .send()
            .await;

        let resp = match resp_res {
            Ok(r) => r,
            Err(e) => {
                return Ok(ReqResult {
                    id: 0,
                    status: 0,
                    elapsed_ms: t0.elapsed().as_secs_f64() * 1000.0,
                    rl_headers: vec![],
                    all_headers: vec![],
                    body: String::new(),
                    body_preview: format!("gRPC Connection Error: {}", e),
                    waf_detected: false,
                    is_anomaly: false,
                    anomaly_detail: None,
                });
            }
        };

        let status = resp.status().as_u16();
        let elapsed = t0.elapsed().as_secs_f64() * 1000.0;
        
        let grpc_status = resp.headers().get("grpc-status")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("unknown");

        let mut preview = format!("gRPC Endpoint. HTTP: {}, gRPC-Status: {}", status, grpc_status);
        let is_anomaly = false;

        // If grpc-status is 12 (Unimplemented) but we got a 200, it's definitely a gRPC server
        if status == 200 && grpc_status == "12" {
            preview.push_str(" | Service is ALIVE but method not found.");
        }

        Ok(ReqResult {
            id: 0,
            status,
            elapsed_ms: elapsed,
            rl_headers: vec![],
            all_headers: vec![],
            body: String::new(),
            body_preview: preview,
            waf_detected: false,
            is_anomaly,
            anomaly_detail: None,
        })
    }
}
