use colored::*;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use chrono::{DateTime, Utc};
use std::fs;
use std::path::PathBuf;
use crate::storage::json_repo::Identifiable;


pub mod markdown;
pub mod html;
pub mod json_export;
pub mod junit;
pub mod nmap_xml;
pub mod csv_export;
pub mod diff;

#[derive(Serialize, Deserialize, Debug, Clone)]
/// Detailed metadata for a single statistical anomaly.
pub struct AnomalyDetail {
    /// Timestamp of occurrence.
    pub timestamp: u64,
    /// The metric being measured (latency, size, status).
    pub metric: String,
    /// The actual value observed.
    pub value: f64,
    /// The calculated anomaly score.
    pub score: f64,
    /// The severity of the anomaly.
    pub severity: crate::ml::Severity,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
/// Information about detected Web Application Firewalls.
pub struct WafInfo {
    /// Whether a WAF was identified.
    pub detected: bool,
    /// The name of the WAF provider (e.g., Cloudflare).
    pub provider: Option<String>,
    /// Evidence used for detection (e.g., specific header).
    pub evidence: String,
    /// Whether a bypass was attempted.
    pub bypass_attempted: bool,
    /// Whether a bypass was successful.
    pub bypass_succeeded: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct RateLimitInfo {
    pub threshold_detected: bool,
    pub requests_to_limit: u64,
    pub retry_after_obs: Option<String>,
    pub algorithm_guess: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
/// Structured finding representing a security vulnerability.
pub struct Finding {
    /// Impact level of the finding.
    pub severity: crate::ml::Severity,
    /// Human-readable title of the issue.
    pub title: String,
    /// Detailed explanation of the vulnerability.
    pub description: String,
    /// Technical proof of the issue.
    pub evidence: String,
    /// Steps to fix the identified problem.
    pub remediation: String,
}

#[derive(Serialize, Deserialize, Debug, Clone, Default)]
/// Aggregated results of a complete probing session.
pub struct FinalReport {
    pub target_name: String,
    pub target_url: String,
    pub total_requests: u64,
    pub status_breakdown: HashMap<u16, u64>,
    pub rate_limited: bool,
    pub first_429_at: Option<u64>,
    pub latency_samples: Vec<f64>,
    pub security_headers: Vec<(String, String)>,
    pub avg_latency: f64,
    pub max_latency: f64,
    pub anomalies: Vec<AnomalyDetail>,
    pub anomalies_count: u64,
    pub evasion_profile: String,
    pub score: u8, // 0-100
    pub timestamp: String,
    pub waf_info: Option<WafInfo>,
    pub rate_limit_info: Option<RateLimitInfo>,
    pub findings: Vec<Finding>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
/// A persistent audit record stored on disk.
pub struct AuditReport {
    /// Unique report ID (e.g., AUDIT-ABC123).
    pub id: String,
    /// User-defined or auto-generated title.
    pub title: String,
    /// When the report was generated.
    pub created_at: DateTime<Utc>,
    /// The actual scan data.
    pub data: FinalReport,
    /// High-level summary text.
    pub summary: String,
    /// Total number of security findings.
    pub findings_count: u32,
}
impl Identifiable for AuditReport {
    fn id(&self) -> String {
        self.id.clone()
    }
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct LiveUpdate {
    pub id: u64,
    pub status: u16,
    pub elapsed_ms: f64,
    pub waf_detected: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(tag = "type", content = "data")]
/// Encompasses all message types sent over the telemetry WebSocket.
pub enum EngineMessage {
    /// Generic logging message.
    Log { msg: String, level: String },
    /// Periodic update of prober state.
    Update(LiveUpdate),
    /// Final summary at the end of a scan.
    Final(FinalReport),
    /// Real-time alert for a detected anomaly.
    Anomaly {
        timestamp: u64,
        metric: String,
        value: f64,
        score: f64,
        severity: crate::ml::Severity,
    },
}

/// Handles disk persistence and retrieval of security audit reports.
pub struct ReportRepository {
    base_path: PathBuf,
}

impl ReportRepository {
    /// Creates a new repository using the default 'reports' directory.
    pub fn new() -> Self {
        let path = PathBuf::from("reports");
        if !path.exists() {
            fs::create_dir_all(&path).unwrap_or_default();
        }
        Self { base_path: path }
    }

    /// Serializes and saves a report to a JSON file.
    pub fn save(&self, report: AuditReport) -> anyhow::Result<String> {
        let file_path = self.base_path.join(format!("{}.json", report.id));
        let json = serde_json::to_string_pretty(&report)?;
        fs::write(file_path, json)?;
        Ok(report.id)
    }

    /// Lists all reports currently stored in the repository.
    pub fn list(&self) -> Vec<AuditReport> {
        let mut reports = Vec::new();
        if let Ok(entries) = fs::read_dir(&self.base_path) {
            for entry in entries.flatten() {
                if entry.path().extension().and_then(|s| s.to_str()) == Some("json") {
                    if let Ok(content) = fs::read_to_string(entry.path()) {
                        if let Ok(report) = serde_json::from_str::<AuditReport>(&content) {
                            reports.push(report);
                        }
                    }
                }
            }
        }
        reports.sort_by(|a, b| b.created_at.cmp(&a.created_at));
        reports
    }

    /// Retrieves a specific report by ID.
    pub fn get(&self, id: &str) -> Option<AuditReport> {
        let file_path = self.base_path.join(format!("{}.json", id));
        if let Ok(content) = fs::read_to_string(file_path) {
            serde_json::from_str(&content).ok()
        } else {
            None
        }
    }

    /// Deletes a report file from disk.
    pub fn delete(&self, id: &str) -> bool {
        let file_path = self.base_path.join(format!("{}.json", id));
        fs::remove_file(file_path).is_ok()
    }
}

pub struct ReportBuilder {
    report: AuditReport,
}

impl ReportBuilder {
    pub fn from_final(data: FinalReport) -> Self {
        let id = format!("AUDIT-{}", uuid::Uuid::new_v4().to_string()[..8].to_uppercase());
        let summary = format!(
            "Automated security audit for {}. Detected {} anomalies and {} status codes.",
            data.target_name, data.anomalies_count, data.status_breakdown.len()
        );
        let findings_count = (data.anomalies_count as u32) + (data.findings.len() as u32);

        Self {
            report: AuditReport {
                id,
                title: format!("Security Audit: {}", data.target_name),
                created_at: Utc::now(),
                data,
                summary,
                findings_count,
            },
        }
    }

    pub fn with_title(mut self, title: String) -> Self {
        self.report.title = title;
        self
    }

    pub fn with_summary(mut self, summary: String) -> Self {
        self.report.summary = summary;
        self
    }

    pub fn build(self) -> AuditReport {
        self.report
    }
}

// Re-export utility functions
pub fn color_status(code: u16) -> ColoredString {
    match code {
        0 => "ERR".red().bold(),
        200..=299 => format!("{}", code).green().normal(),
        300..=399 => format!("{}", code).blue().normal(),
        401 => "401 UNAUTH".yellow().normal(),
        429 => "429 RATE LIMITED".red().bold(),
        400..=499 => format!("{}", code).red().normal(),
        500..=599 => format!("{}", code).red().bold(),
        _ => format!("{}", code).yellow().normal(),
    }
}

pub fn color_time(ms: f64) -> ColoredString {
    if ms < 100.0 {
        format!("{:>6.0}ms", ms).green().normal()
    } else if ms < 300.0 {
        format!("{:>6.0}ms", ms).yellow().normal()
    } else {
        format!("{:>6.0}ms", ms).red().normal()
    }
}

pub fn print_headers_highlight(headers: &[(String, String)]) {
    for (k, v) in headers {
        let k_lower = k.to_lowercase();
        let is_rl = k_lower.contains("rate")
            || k_lower.contains("limit")
            || k_lower.contains("retry")
            || k_lower.contains("throttl");
        if is_rl {
            println!("    {}: {}", k.cyan().bold(), v.yellow().bold());
        } else {
            println!("    {}: {}", k.dimmed(), v);
        }
    }
}

pub fn print_final_summary(report: &FinalReport) {
    tracing::info!("Final report generated for {}", report.target_name);
    println!(
        "\n{}\n{}\n{}\n",
        "╔══════════════════════════════════════════════════════╗"
            .cyan()
            .bold(),
        "║                   📊 FINAL REPORT                    ║"
            .cyan()
            .bold(),
        "╚══════════════════════════════════════════════════════╝"
            .cyan()
            .bold(),
    );
    println!("  {}: {}", "Target".bold(), report.target_name);
    println!("  {}: {}", "URL".bold(), report.target_url);
    println!("  {}: {}", "Total Requests".bold(), report.total_requests);
    println!("  {}:", "Status Breakdown".bold());

    let mut codes: Vec<_> = report.status_breakdown.keys().collect();
    codes.sort();
    for code in codes {
        let count = report.status_breakdown.get(code).unwrap();
        println!("    {}: {}", color_status(*code), count);
    }

    println!();
    if report.rate_limited {
        println!("  {}", "🚨 RATE LIMITING DETECTED!".red().bold());
    } else {
        println!("  {}", "✅ NO RATE LIMITING DETECTED".green().bold());
    }
    println!();
}

