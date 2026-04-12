use crate::report::AuditReport;
use serde_json::json;

pub struct JsonExporter;

impl JsonExporter {
    pub fn to_json(report: &AuditReport) -> String {
        serde_json::to_string_pretty(report).unwrap_or_default()
    }

    pub fn to_sarif(report: &AuditReport) -> String {
        let data = &report.data;
        
        let mut results = Vec::new();

        // 1. Map Anomalies to SARIF Results
        for anomaly in &data.anomalies {
            let level = match anomaly.severity {
                crate::ml::Severity::Critical => "error",
                crate::ml::Severity::Warning => "warning",
                crate::ml::Severity::Normal => "note",
            };

            results.push(json!({
                "ruleId": format!("AUTH-ANOMALY-{}", anomaly.metric.to_uppercase()),
                "level": level,
                "message": {
                    "text": format!("ML Anomaly: {} value {:.2} (score: {:.2})", anomaly.metric, anomaly.value, anomaly.score)
                },
                "locations": [{
                    "physicalLocation": {
                        "artifactLocation": { "uri": data.target_url }
                    }
                }]
            }));
        }

        // 2. Map Key Findings to SARIF Results
        for finding in &data.findings {
            let level = match finding.severity {
                crate::ml::Severity::Critical => "error",
                crate::ml::Severity::Warning => "warning",
                crate::ml::Severity::Normal => "note",
            };

            results.push(json!({
                "ruleId": format!("AUTH-VULN-{}", finding.title.to_uppercase().replace(' ', "-")),
                "level": level,
                "message": {
                    "text": format!("{}: {}", finding.title, finding.description)
                },
                "helpUri": "https://github.com/efe/Auth-Gates-CTF/docs/findings",
                "locations": [{
                    "physicalLocation": {
                        "artifactLocation": { "uri": data.target_url }
                    }
                }],
                "properties": {
                    "evidence": finding.evidence,
                    "remediation": finding.remediation
                }
            }));
        }

        let sarif = json!({
            "$schema": "https://schemastore.azurewebsites.net/schemas/json/sarif-2.1.0-rtm.5.json",
            "version": "2.1.0",
            "runs": [
                {
                    "tool": {
                        "driver": {
                            "name": "Auth-Gates Security Analyzer",
                            "version": "1.1.0",
                            "informationUri": "https://github.com/efe/Auth-Gates-CTF",
                            "rules": []
                        }
                    },
                    "results": results
                }
            ]
        });

        serde_json::to_string_pretty(&sarif).unwrap_or_default()
    }
}

