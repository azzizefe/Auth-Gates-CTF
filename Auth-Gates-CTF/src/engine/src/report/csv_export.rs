use crate::report::FinalReport;
use std::io::Write;

pub struct CsvRenderer;

impl CsvRenderer {
    pub fn render(report: &FinalReport) -> String {
        let mut wtr = csv::WriterBuilder::new()
            .has_headers(true)
            .from_writer(vec![]);

        // Findings table
        if !report.findings.is_empty() {
            // Write a header for findings
            let _ = wtr.write_record(&["Type", "Severity", "Title", "Description", "Evidence", "Remediation"]);
            for finding in &report.findings {
                let _ = wtr.write_record(&[
                    "Finding",
                    &format!("{:?}", finding.severity),
                    &finding.title,
                    &finding.description,
                    &finding.evidence,
                    &finding.remediation,
                ]);
            }
        }

        // Stats table
        let _ = wtr.write_record(&["Metric", "Value"]);
        let _ = wtr.write_record(&["Target Name", &report.target_name]);
        let _ = wtr.write_record(&["Target URL", &report.target_url]);
        let _ = wtr.write_record(&["Total Requests", &report.total_requests.to_string()]);
        let _ = wtr.write_record(&["Score", &report.score.to_string()]);
        let _ = wtr.write_record(&["Timestamp", &report.timestamp]);

        let inner = wtr.into_inner().unwrap_or_default();
        String::from_utf8(inner).unwrap_or_default()
    }
}
