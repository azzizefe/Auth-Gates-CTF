use async_trait::async_trait;
use anyhow::Result;
use serde::Serialize;

pub mod scan;
pub mod report;
pub mod queue;

#[derive(Debug, Clone, Serialize)]
pub enum CommandResult {
    Success(String),
    Failure(String),
}

#[async_trait]
pub trait Command: Send + Sync {
    async fn execute(&self) -> Result<CommandResult>;
    fn name(&self) -> &str;
}
