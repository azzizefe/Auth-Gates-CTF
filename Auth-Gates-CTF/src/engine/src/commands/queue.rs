use std::sync::Arc;
use tokio::sync::Mutex;
use crate::commands::{Command, CommandResult};
use anyhow::Result;
use tracing::{info, error};

pub struct CommandExecutor {
    // We can add a queue here if we want sequential execution
}

impl CommandExecutor {
    pub fn new() -> Self {
        Self {}
    }

    pub async fn execute(&self, command: Box<dyn Command>) -> Result<CommandResult> {
        let name = command.name().to_string();
        info!("Executing command: {}", name);
        
        match command.execute().await {
            Ok(res) => {
                info!("Command {} finished successfully", name);
                Ok(res)
            }
            Err(e) => {
                error!("Command {} failed: {}", name, e);
                Err(e)
            }
        }
    }
}

impl Default for CommandExecutor {
    fn default() -> Self {
        Self::new()
    }
}
