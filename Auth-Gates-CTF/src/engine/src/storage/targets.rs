use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use crate::storage::json_repo::Identifiable;


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Target {
    pub id: String,
    pub name: String,
    pub url: String,
    pub method: String,
    pub protocol: String,
    pub headers: String, // JSON string
    pub body: Option<String>,
    pub auth: serde_json::Value,
    pub phases: Vec<serde_json::Value>,
    pub evasion_profile: String,
}

impl Identifiable for Target {
    fn id(&self) -> String {
        self.id.clone()
    }
}

pub struct TargetManager {
    base_path: PathBuf,
}

impl TargetManager {
    pub fn new() -> Self {
        let path = PathBuf::from("src/configs/targets");
        if !path.exists() {
            fs::create_dir_all(&path).unwrap_or_default();
        }
        Self { base_path: path }
    }

    pub fn save(&self, target: &Target) -> anyhow::Result<()> {
        let file_path = self.base_path.join(format!("{}.json", target.id));
        let json = serde_json::to_string_pretty(target)?;
        fs::write(file_path, json)?;
        Ok(())
    }

    pub fn list(&self) -> Vec<Target> {
        let mut targets = Vec::new();
        if let Ok(entries) = fs::read_dir(&self.base_path) {
            for entry in entries.flatten() {
                if entry.path().extension().and_then(|s| s.to_str()) == Some("json") {
                    if let Ok(content) = fs::read_to_string(entry.path()) {
                        if let Ok(target) = serde_json::from_str::<Target>(&content) {
                            targets.push(target);
                        }
                    }
                }
            }
        }
        targets.sort_by(|a, b| a.name.cmp(&b.name));
        targets
    }

    pub fn get(&self, id: &str) -> Option<Target> {
        let file_path = self.base_path.join(format!("{}.json", id));
        if let Ok(content) = fs::read_to_string(file_path) {
            serde_json::from_str(&content).ok()
        } else {
            None
        }
    }

    pub fn delete(&self, id: &str) -> bool {
        let file_path = self.base_path.join(format!("{}.json", id));
        fs::remove_file(file_path).is_ok()
    }
}
