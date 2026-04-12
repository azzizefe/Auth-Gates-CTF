use crate::report::FinalReport;
use crate::ml::Severity;

pub struct JUnitRenderer;

impl JUnitRenderer {
    pub fn render(report: &FinalReport) -> String {
        let mut xml = String::new();
        xml.push_str("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        
        let failures = report.findings.iter().filter(|f| matches!(f.severity, Severity::Critical | Severity::Warning)).count();
        let total_tests = report.findings.len().max(1); // At least one test for the scan itself
        
        xml.push_str(&format!("<testsuites name=\"Auth-Gates Audit\" tests=\"{}\" failures=\"{}\">\n", total_tests, failures));
        xml.push_str(&format!("  <testsuite name=\"{}\" tests=\"{}\" failures=\"{}\" timestamp=\"{}\">\n", 
            report.target_name, total_tests, failures, report.timestamp));

        if report.findings.is_empty() {
            xml.push_str("    <testcase name=\"Security Baseline Scan\" classname=\"Auth-Gates.Scan\" />\n");
        } else {
            for finding in &report.findings {
                let status = if matches!(finding.severity, Severity::Critical | Severity::Warning) { "failure" } else { "passed" };
                xml.push_str(&format!("    <testcase name=\"{}\" classname=\"Auth-Gates.{}\">\n", 
                    Self::escape_xml(&finding.title), finding.severity as u8));
                
                if status == "failure" {
                    xml.push_str(&format!("      <failure message=\"{}\" type=\"{:?}\">\n", 
                        Self::escape_xml(&finding.description), finding.severity));
                    xml.push_str(&format!("Evidence: {}\nRemediation: {}\n", 
                        Self::escape_xml(&finding.evidence), Self::escape_xml(&finding.remediation)));
                    xml.push_str("      </failure>\n");
                }
                xml.push_str("    </testcase>\n");
            }
        }

        xml.push_str("  </testsuite>\n");
        xml.push_str("</testsuites>\n");
        xml
    }

    fn escape_xml(s: &str) -> String {
        s.replace('&', "&amp;")
         .replace('<', "&lt;")
         .replace('>', "&gt;")
         .replace('"', "&quot;")
         .replace('\'', "&apos;")
    }
}
