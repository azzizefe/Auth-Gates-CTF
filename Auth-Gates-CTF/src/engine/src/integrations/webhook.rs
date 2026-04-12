use serde::{Deserialize, Serialize};
use crate::report::FinalReport;
use hmac::{Hmac, Mac, KeyInit};
use sha2::Sha256;
use std::time::Duration;
use tracing::{info, error, warn};
use reqwest::Client;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum WebhookEvent {
    ScanComplete,
    AnomalyDetected,
    CriticalFinding,
    RateLimitHit,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WebhookConfig {
    pub id: String,
    pub url: String,
    pub secret: String,
    pub events: Vec<WebhookEvent>,
    pub enabled: bool,
}

#[derive(Debug, Serialize)]
pub struct WebhookPayload {
    pub event: WebhookEvent,
    pub timestamp: String,
    pub data: serde_json::Value,
}

pub struct WebhookManager {
    client: Client,
}

impl WebhookManager {
    pub fn new() -> Self {
        Self {
            client: Client::builder()
                .timeout(Duration::from_secs(10))
                .build()
                .unwrap_or_default(),
        }
    }

    pub async fn notify_scan_complete(&self, config: &WebhookConfig, report: &FinalReport) {
        if !config.enabled || !config.events.iter().any(|e| matches!(e, WebhookEvent::ScanComplete)) {
            return;
        }

        let payload = WebhookPayload {
            event: WebhookEvent::ScanComplete,
            timestamp: chrono::Utc::now().to_rfc3339(),
            data: serde_json::to_value(report).unwrap_or_default(),
        };

        self.send_with_retry(config, payload).await;
    }

    async fn send_with_retry(&self, config: &WebhookConfig, payload: WebhookPayload) {
        let body = serde_json::to_string(&payload).unwrap_or_default();
        let signature = self.sign_payload(&config.secret, &body);

        let mut retries = 0;
        let max_retries = 3;
        let mut delay = Duration::from_secs(1);

        while retries < max_retries {
            let res = self.client.post(&config.url)
                .header("Content-Type", "application/json")
                .header("X-Auth-Gates-Signature", signature.clone())
                .body(body.clone())
                .send()
                .await;

            match res {
                Ok(resp) if resp.status().is_success() => {
                    info!("Webhook sent successfully to {} (Event: {:?})", config.url, payload.event);
                    return;
                }
                Ok(resp) => {
                    warn!("Webhook delivery failed for {} with status {}. Retry {}/{}", config.url, resp.status(), retries + 1, max_retries);
                }
                Err(e) => {
                    error!("Webhook transport error for {}: {}. Retry {}/{}", config.url, e, retries + 1, max_retries);
                }
            }

            retries += 1;
            tokio::time::sleep(delay).await;
            delay *= 2; // Exponential backoff
        }

        error!("Max retries reached for webhook {}", config.url);
    }

    fn sign_payload(&self, secret: &str, body: &str) -> String {
        type HmacSha256 = Hmac<Sha256>;
        let mut mac = HmacSha256::new_from_slice(secret.as_bytes())
            .expect("HMAC can take key of any size");
        mac.update(body.as_bytes());
        let result = mac.finalize();
        hex::encode(result.into_bytes())
    }
}
