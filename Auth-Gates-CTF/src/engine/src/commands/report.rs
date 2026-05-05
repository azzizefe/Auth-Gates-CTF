use async_trait::async_trait;
use anyhow::Result;
use crate::report::{FinalReport, ReportBuilder};
use crate::storage::repositories::Repositories;
use crate::storage::Repository;
use super::{Command, CommandResult};
use std::sync::Arc;

pub struct GenerateReportCommand {
    pub data: FinalReport,
    pub title: Option<String>,
    pub summary: Option<String>,
    pub repos: Arc<Repositories>,
}

#[async_trait]
impl Command for GenerateReportCommand {
    fn name(&self) -> &str {
        "GenerateReport"
    }

    async fn execute(&self) -> Result<CommandResult> {
        let mut builder = ReportBuilder::from_final(self.data.clone());
        
        if let Some(t) = &self.title {
            builder = builder.with_title(t.clone());
        }
        if let Some(s) = &self.summary {
            builder = builder.with_summary(s.clone());
        }
        
        let report = builder.build();
        let id = report.id.clone();
        
        self.repos.reports.save(report).await?;
        
        Ok(CommandResult::Success(id))
    }
}
