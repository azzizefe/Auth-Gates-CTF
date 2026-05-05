use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};
use std::fs;
use std::path::PathBuf;
use crate::report::FinalReport;
use crate::storage::json_repo::Identifiable;


#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScanRecord {
    pub id: String,
    pub target_name: String,
    pub target_url: String,
    pub started_at: DateTime<Utc>,
    pub finished_at: DateTime<Utc>,
    pub findings_count: usize,
    pub anomalies_count: usize,
    pub status: String,
    pub score: u8,
}

impl Identifiable for ScanRecord {
    fn id(&self) -> String {
        self.id.clone()
    }
}

pub struct HistoryManager {
    base_path: PathBuf,
}

impl HistoryManager {
    pub fn new() -> Self {
        let path = PathBuf::from("scans");
        if !path.exists() {
            fs::create_dir_all(&path).unwrap_or_default();
        }
        Self { base_path: path }
    }

    pub fn save(&self, report: &FinalReport, started_at: DateTime<Utc>) -> anyhow::Result<String> {
        let id = format!("SCAN-{}", uuid::Uuid::new_v4().to_string()[..8].to_uppercase());
        let record = ScanRecord {
            id: id.clone(),
            target_name: report.target_name.clone(),
            target_url: report.target_url.clone(),
            started_at,
            finished_at: Utc::now(),
            findings_count: report.findings.len(),
            anomalies_count: report.anomalies.len(),
            status: "Completed".to_string(),
            score: report.score,
        };

        let file_path = self.base_path.join(format!("{}.json", id));
        let json = serde_json::to_string_pretty(&record)?;
        fs::write(file_path, json)?;
        Ok(id)
    }

    pub fn list(&self) -> Vec<ScanRecord> {
        let mut records = Vec::new();
        if let Ok(entries) = fs::read_dir(&self.base_path) {
            for entry in entries.flatten() {
                if entry.path().extension().and_then(|s| s.to_str()) == Some("json") {
                    if let Ok(content) = fs::read_to_string(entry.path()) {
                        if let Ok(record) = serde_json::from_str::<ScanRecord>(&content) {
                            records.push(record);
                        }
                    }
                }
            }
        }
        records.sort_by(|a, b| b.finished_at.cmp(&a.finished_at));
        records
    }

    pub fn delete(&self, id: &str) -> bool {
        let file_path = self.base_path.join(format!("{}.json", id));
        fs::remove_file(file_path).is_ok()
    }
}
