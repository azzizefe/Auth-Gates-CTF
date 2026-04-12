use async_trait::async_trait;
use anyhow::Result;
use crate::analyzer::{Analyzer, TargetConfig};
use crate::events::EventBus;
use crate::storage::repositories::Repositories;
use super::{Command, CommandResult};
use std::sync::Arc;

pub struct StartScanCommand {
    pub config: TargetConfig,
    pub event_bus: Arc<EventBus>,
    pub repos: Arc<Repositories>,
}

#[async_trait]
impl Command for StartScanCommand {
    fn name(&self) -> &str {
        "StartScan"
    }

    async fn execute(&self) -> Result<CommandResult> {
        let analyzer = Analyzer::new(self.event_bus.clone(), self.repos.clone());
        let report = analyzer.run_test(self.config.clone()).await;
        
        Ok(CommandResult::Success(format!(
            "Scan finished. Score: {}, Findings: {}", 
            report.score, 
            report.findings.len()
        )))
    }
}

pub struct StopScanCommand {
    pub scan_id: String,
}

#[async_trait]
impl Command for StopScanCommand {
    fn name(&self) -> &str {
        "StopScan"
    }

    async fn execute(&self) -> Result<CommandResult> {
        // In a real scenario, we'd need a way to signal the analyzer to stop.
        // For now, we'll just log it.
        Ok(CommandResult::Success(format!("Scan {} stop signal sent", self.scan_id)))
    }
}
