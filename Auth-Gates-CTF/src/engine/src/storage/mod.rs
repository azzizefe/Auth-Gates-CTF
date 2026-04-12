use async_trait::async_trait;
use serde::{de::DeserializeOwned, Serialize};
use anyhow::Result;

pub mod scan_history;
pub mod targets;
pub mod json_repo;
pub mod repositories;

#[async_trait]
pub trait Repository<T>: Send + Sync 
where T: Serialize + DeserializeOwned + Clone + Send + Sync
{
    async fn save(&self, item: T) -> Result<String>;
    async fn get(&self, id: &str) -> Result<Option<T>>;
    async fn list(&self) -> Result<Vec<T>>;
    async fn delete(&self, id: &str) -> Result<()>;
}
