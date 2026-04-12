use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Finding {
    pub id: String,
    pub severity: String,
    pub title: String,
    pub description: String,
    pub evidence: String,
    pub remediation: String,
}

pub struct ReplayFindings;

impl ReplayFindings {
    pub fn list_all() -> Vec<Finding> {
        // Placeholder
        vec![]
    }
}
