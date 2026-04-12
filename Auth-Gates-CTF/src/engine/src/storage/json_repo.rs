use async_trait::async_trait;
use serde::{de::DeserializeOwned, Serialize};
use anyhow::{Result, Context};
use std::path::{Path, PathBuf};
use std::fs;
use super::Repository;

pub trait Identifiable {
    fn id(&self) -> String;
}

pub struct JsonFileRepository<T> {
    base_path: PathBuf,
    _phantom: std::marker::PhantomData<T>,
}

impl<T> JsonFileRepository<T> {
    pub fn new<P: AsRef<Path>>(path: P) -> Self {
        let base_path = path.as_ref().to_path_buf();
        if !base_path.exists() {
            fs::create_dir_all(&base_path).unwrap_or_default();
        }
        Self {
            base_path,
            _phantom: std::marker::PhantomData,
        }
    }
}

#[async_trait]
impl<T> Repository<T> for JsonFileRepository<T>
where
    T: Serialize + DeserializeOwned + Clone + Identifiable + Send + Sync,
{
    async fn save(&self, item: T) -> Result<String> {
        let id = item.id();
        let file_path = self.base_path.join(format!("{}.json", id));
        let json = serde_json::to_string_pretty(&item)?;
        fs::write(file_path, json).context("Failed to write to disk")?;
        Ok(id)
    }

    async fn get(&self, id: &str) -> Result<Option<T>> {
        let file_path = self.base_path.join(format!("{}.json", id));
        if !file_path.exists() {
            return Ok(None);
        }
        let content = fs::read_to_string(file_path)?;
        let item = serde_json::from_str::<T>(&content)?;
        Ok(Some(item))
    }

    async fn list(&self) -> Result<Vec<T>> {
        let mut items = Vec::new();
        if let Ok(entries) = fs::read_dir(&self.base_path) {
            for entry in entries.flatten() {
                if entry.path().extension().and_then(|s| s.to_str()) == Some("json") {
                    if let Ok(content) = fs::read_to_string(entry.path()) {
                        if let Ok(item) = serde_json::from_str::<T>(&content) {
                            items.push(item);
                        }
                    }
                }
            }
        }
        Ok(items)
    }

    async fn delete(&self, id: &str) -> Result<()> {
        let file_path = self.base_path.join(format!("{}.json", id));
        if file_path.exists() {
            fs::remove_file(file_path)?;
        }
        Ok(())
    }
}
