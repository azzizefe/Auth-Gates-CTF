//! Vulnerability Knowledge Base
//!
//! Loads vulnerability definitions from JSON files in `src/configs/vulnerabilities/`
//! and matches engine findings against known vulnerability patterns to enrich
//! reports with CWE numbers, CVSS vectors, and remediation guidance.

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::Path;
use crate::audit::cvss::{CvssCalculator, CvssResult};

// ─── Vulnerability Definition ───────────────────────────────────

/// A single vulnerability entry in the knowledge base.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VulnerabilityDef {
    /// Unique identifier (e.g., "VULN-001").
    pub id: String,
    /// Human-readable title.
    pub title: String,
    /// Detailed description of the vulnerability.
    pub description: String,
    /// Category for grouping (e.g., "Authentication", "Injection").
    pub category: String,
    /// Step-by-step remediation guidance.
    pub remediation: String,
    /// External references (URLs to CVE, blog posts, etc.).
    pub references: Vec<String>,
    /// CVSS 3.1 vector string for automated scoring.
    pub cvss_vector: String,
    /// CWE identifier (e.g., "CWE-89").
    pub cwe_id: String,
    /// CWE name for display purposes.
    #[serde(default)]
    pub cwe_name: String,
    /// Keywords for matching against engine findings.
    #[serde(default)]
    pub match_keywords: Vec<String>,
    /// OWASP API Security Top 10 mapping (e.g., "API1:2023").
    #[serde(default)]
    pub owasp_mapping: Option<String>,
}

/// Enriched vulnerability with calculated CVSS score.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EnrichedVulnerability {
    pub definition: VulnerabilityDef,
    pub cvss_score: f64,
    pub cvss_severity: String,
    pub cvss_color: String,
}

// ─── Vulnerability Database ─────────────────────────────────────

/// In-memory vulnerability knowledge base loaded from JSON files.
pub struct VulnDb {
    vulnerabilities: HashMap<String, VulnerabilityDef>,
}

impl VulnDb {
    /// Load vulnerability definitions from a directory of JSON files.
    pub fn load_from_dir(dir: &str) -> Self {
        let mut vulns = HashMap::new();
        let path = Path::new(dir);

        if path.exists() && path.is_dir() {
            if let Ok(entries) = fs::read_dir(path) {
                for entry in entries.flatten() {
                    let file_path = entry.path();
                    if file_path.extension().and_then(|e| e.to_str()) == Some("json") {
                        if let Ok(content) = fs::read_to_string(&file_path) {
                            // Try parsing as array of vulns or single vuln
                            if let Ok(defs) = serde_json::from_str::<Vec<VulnerabilityDef>>(&content) {
                                for def in defs {
                                    vulns.insert(def.id.clone(), def);
                                }
                            } else if let Ok(def) = serde_json::from_str::<VulnerabilityDef>(&content) {
                                vulns.insert(def.id.clone(), def);
                            }
                        }
                    }
                }
            }
        }

        Self { vulnerabilities: vulns }
    }

    /// Load from the default configs path.
    pub fn load_default() -> Self {
        Self::load_from_dir("src/configs/vulnerabilities")
    }

    /// Get all vulnerability definitions.
    pub fn list_all(&self) -> Vec<&VulnerabilityDef> {
        let mut all: Vec<&VulnerabilityDef> = self.vulnerabilities.values().collect();
        all.sort_by(|a, b| a.id.cmp(&b.id));
        all
    }

    /// Get all enriched with CVSS scores.
    pub fn list_enriched(&self) -> Vec<EnrichedVulnerability> {
        self.list_all().iter().map(|v| self.enrich(v)).collect()
    }

    /// Get a specific vulnerability by ID.
    pub fn get(&self, id: &str) -> Option<&VulnerabilityDef> {
        self.vulnerabilities.get(id)
    }

    /// Match a finding's text against the vulnerability knowledge base.
    /// Returns matching vulnerabilities whose keywords appear in the finding text.
    pub fn match_finding(&self, finding_title: &str, finding_description: &str) -> Vec<EnrichedVulnerability> {
        let search_text = format!("{} {}", finding_title, finding_description).to_lowercase();
        let mut matches = Vec::new();

        for vuln in self.vulnerabilities.values() {
            let matched = vuln.match_keywords.iter().any(|kw| search_text.contains(&kw.to_lowercase()));
            if matched {
                matches.push(self.enrich(vuln));
            }
        }

        // Sort by CVSS score descending
        matches.sort_by(|a, b| b.cvss_score.partial_cmp(&a.cvss_score).unwrap_or(std::cmp::Ordering::Equal));
        matches
    }

    /// Enrich a vulnerability definition with calculated CVSS data.
    fn enrich(&self, vuln: &VulnerabilityDef) -> EnrichedVulnerability {
        let cvss = CvssCalculator::from_vector_string(&vuln.cvss_vector)
            .map(|m| CvssCalculator::calculate_full(&m))
            .unwrap_or(CvssResult {
                score: 0.0,
                severity_label: "Unknown".to_string(),
                vector_string: vuln.cvss_vector.clone(),
                color: "#6b7280".to_string(),
            });

        EnrichedVulnerability {
            definition: vuln.clone(),
            cvss_score: cvss.score,
            cvss_severity: cvss.severity_label,
            cvss_color: cvss.color,
        }
    }

    /// Total count of known vulnerabilities.
    pub fn count(&self) -> usize {
        self.vulnerabilities.len()
    }

    /// Get all unique categories.
    pub fn categories(&self) -> Vec<String> {
        let mut cats: Vec<String> = self.vulnerabilities.values()
            .map(|v| v.category.clone())
            .collect();
        cats.sort();
        cats.dedup();
        cats
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_vuln() -> VulnerabilityDef {
        VulnerabilityDef {
            id: "VULN-TEST-001".to_string(),
            title: "SQL Injection".to_string(),
            description: "Unsanitized input allows SQL injection".to_string(),
            category: "Injection".to_string(),
            remediation: "Use parameterized queries".to_string(),
            references: vec!["https://cwe.mitre.org/data/definitions/89.html".to_string()],
            cvss_vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H".to_string(),
            cwe_id: "CWE-89".to_string(),
            cwe_name: "SQL Injection".to_string(),
            match_keywords: vec!["sql injection".to_string(), "sql syntax".to_string()],
            owasp_mapping: Some("API8:2023".to_string()),
        }
    }

    #[test]
    fn test_vuln_db_match() {
        let mut db = VulnDb { vulnerabilities: HashMap::new() };
        let vuln = sample_vuln();
        db.vulnerabilities.insert(vuln.id.clone(), vuln);

        let matches = db.match_finding("Potential SQL Injection", "The parameter is vulnerable to SQL injection attacks");
        assert_eq!(matches.len(), 1);
        assert_eq!(matches[0].definition.cwe_id, "CWE-89");
    }

    #[test]
    fn test_vuln_db_no_match() {
        let mut db = VulnDb { vulnerabilities: HashMap::new() };
        let vuln = sample_vuln();
        db.vulnerabilities.insert(vuln.id.clone(), vuln);

        let matches = db.match_finding("Rate Limiting", "No rate limit detected on the API");
        assert_eq!(matches.len(), 0);
    }

    #[test]
    fn test_enrichment() {
        let mut db = VulnDb { vulnerabilities: HashMap::new() };
        let vuln = sample_vuln();
        db.vulnerabilities.insert(vuln.id.clone(), vuln);

        let enriched = db.list_enriched();
        assert_eq!(enriched.len(), 1);
        assert!(enriched[0].cvss_score > 9.0);
        assert_eq!(enriched[0].cvss_severity, "Critical");
    }
}
