use serde::{Deserialize, Serialize};
use crate::report::FinalReport;
use tracing::{info, error};
use std::time::Duration;
use reqwest::Client;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SlackConfig {
    pub webhook_url: String,
    pub enabled: bool,
    pub notify_on_critical: bool,
    pub notify_on_complete: bool,
}

pub struct SlackNotifier {
    client: Client,
}

impl SlackNotifier {
    pub fn new() -> Self {
        Self {
            client: Client::builder()
                .timeout(Duration::from_secs(10))
                .build()
                .unwrap_or_default(),
        }
    }

    pub async fn notify_scan_complete(&self, config: &SlackConfig, report: &FinalReport) {
        if !config.enabled || !config.notify_on_complete {
            return;
        }

        let mut blocks = Vec::new();

        // Header
        blocks.push(serde_json::json!({
            "type": "header",
            "text": {
                "type": "plain_text",
                "text": format!("🛡️ Scan Complete: {}", report.target_name),
                "emoji": true
            }
        }));

        // Section with details
        let score_color = if report.score > 80 { "🟢" } else if report.score > 50 { "🟡" } else { "🔴" };
        blocks.push(serde_json::json!({
            "type": "section",
            "fields": [
                { "type": "mrkdwn", "text": format!("*Score:* {} {}/100", score_color, report.score) },
                { "type": "mrkdwn", "text": format!("*Target:* <{}|{}>", report.target_url, report.target_url) },
                { "type": "mrkdwn", "text": format!("*Requests:* {}", report.total_requests) },
                { "type": "mrkdwn", "text": format!("*Findings:* {}", report.findings.len()) }
            ]
        }));

        // Summary of findings
        if !report.findings.is_empty() {
            let mut top_findings = String::new();
            for (i, finding) in report.findings.iter().take(3).enumerate() {
                top_findings.push_str(&format!("{}. *{}* ({:?})\n", i+1, finding.title, finding.severity));
            }
            blocks.push(serde_json::json!({
                "type": "section",
                "text": {
                    "type": "mrkdwn",
                    "text": format!("*Top Findings:*\n{}", top_findings)
                }
            }));
        }

        // Action button
        blocks.push(serde_json::json!({
            "type": "actions",
            "elements": [
                {
                    "type": "button",
                    "text": { "type": "plain_text", "text": "View Full Report", "emoji": true },
                    "value": "view_report",
                    "url": "http://localhost:3000/reports", // Placeholder app URL
                    "action_id": "button-action"
                }
            ]
        }));

        let payload = serde_json::json!({ "blocks": blocks });
        self.send_payload(&config.webhook_url, payload).await;
    }

    async fn send_payload(&self, url: &str, payload: serde_json::Value) {
        let res = self.client.post(url)
            .json(&payload)
            .send()
            .await;

        match res {
            Ok(resp) if resp.status().is_success() => {
                info!("Slack notification sent successfully");
            }
            Ok(resp) => {
                error!("Slack notification failed with status: {}", resp.status());
            }
            Err(e) => {
                error!("Slack notification transport error: {}", e);
            }
        }
    }
}
