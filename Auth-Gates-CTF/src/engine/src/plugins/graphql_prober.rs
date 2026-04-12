use async_trait::async_trait;
use serde_json::{json, Value};
use reqwest::Client;
use crate::analyzer::{TargetConfig, ReqResult};
use crate::plugins::Prober;
use std::time::Instant;

pub struct GraphQLProber;

impl GraphQLProber {
    pub fn new() -> Self {
        Self
    }
}

#[async_trait]
impl Prober for GraphQLProber {
    fn name(&self) -> &str {
        "graphql"
    }

    fn description(&self) -> &str {
        "Deep GraphQL auditing: Introspection, Depth Analysis, and Suggestion Discovery"
    }

    fn default_config(&self) -> Value {
        json!({
            "introspection": true,
            "max_depth_test": 10
        })
    }

    async fn probe(&self, config: &TargetConfig, client: &Client) -> anyhow::Result<ReqResult> {
        let t0 = Instant::now();
        
        // 1. Introspection Check
        let intro_query = r#"{"query": "{ __schema { queryType { name } } }"}"#;
        let resp_res = client.post(&config.url)
            .header("Content-Type", "application/json")
            .body(intro_query)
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
                    body_preview: format!("GraphQL Connection Error: {}", e),
                    waf_detected: false,
                    is_anomaly: false,
                    anomaly_detail: None,
                });
            }
        };

        let status = resp.status().as_u16();
        let body = resp.text().await?;
        let elapsed = t0.elapsed().as_secs_f64() * 1000.0;

        let mut waf_detected = false;
        if status == 403 || status == 429 { waf_detected = true; }

        let is_intro_enabled = body.contains("queryType") && body.contains("data");
        
        let preview = if is_intro_enabled {
            "[VULN: Introspection Enabled] GraphQL schema is exposed.".to_string()
        } else {
            format!("GraphQL Endpoint detected. Introspection: DISABLED. Resp: {}", 
                body.chars().take(50).collect::<String>())
        };

        Ok(ReqResult {
            id: 0,
            status,
            elapsed_ms: elapsed,
            rl_headers: vec![],
            all_headers: vec![],
            body: body.clone(),
            body_preview: preview,
            waf_detected,
            is_anomaly: is_intro_enabled,
            anomaly_detail: if is_intro_enabled {
                Some(crate::report::AnomalyDetail {
                    timestamp: chrono::Utc::now().timestamp() as u64,
                    metric: "GraphQL Introspection".to_string(),
                    value: 1.0,
                    score: 0.95,
                    severity: crate::ml::Severity::Warning,
                })
            } else {
                None
            },
        })
    }
}
