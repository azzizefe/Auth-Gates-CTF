pub mod webhook;
pub mod slack;

use serde::{Deserialize, Serialize};
use crate::report::FinalReport;
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct IntegrationConfig {
    pub webhooks: Vec<webhook::WebhookConfig>,
    pub slack: Option<slack::SlackConfig>,
}

impl IntegrationConfig {
    pub fn load() -> Self {
        let path = PathBuf::from("src/configs/integrations.json");
        if let Ok(content) = fs::read_to_string(path) {
            serde_json::from_str(&content).unwrap_or_default()
        } else {
            Self::default()
        }
    }

    pub fn save(&self) -> anyhow::Result<()> {
        let path = PathBuf::from("src/configs/integrations.json");
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)?;
        }
        let json = serde_json::to_string_pretty(self)?;
        fs::write(path, json)?;
        Ok(())
    }
}

pub struct IntegrationManager {
    webhook: webhook::WebhookManager,
    slack: slack::SlackNotifier,
}

impl IntegrationManager {
    pub fn new() -> Self {
        Self {
            webhook: webhook::WebhookManager::new(),
            slack: slack::SlackNotifier::new(),
        }
    }

    pub async fn trigger_all(&self, report: &FinalReport) {
        let config = IntegrationConfig::load();

        // Trigger Webhooks
        for wh in &config.webhooks {
            self.webhook.notify_scan_complete(wh, report).await;
        }

        // Trigger Slack
        if let Some(ref sc) = config.slack {
            self.slack.notify_scan_complete(sc, report).await;
        }
    }
}
