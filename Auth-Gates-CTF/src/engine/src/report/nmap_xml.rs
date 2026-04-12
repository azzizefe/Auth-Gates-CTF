use crate::report::FinalReport;

pub struct NmapXmlRenderer;

impl NmapXmlRenderer {
    pub fn render(report: &FinalReport) -> String {
        let mut xml = String::new();
        xml.push_str("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        xml.push_str("<!DOCTYPE nmaprun>\n");
        xml.push_str(&format!("<nmaprun scanner=\"Auth-Gates\" args=\"auth-gates scan {}\" start=\"\" version=\"1.0\" xmloutputversion=\"1.0\">\n", report.target_url));
        
        xml.push_str("  <host>\n");
        xml.push_str(&format!("    <hostnames><hostname name=\"{}\" type=\"user\"/></hostnames>\n", report.target_name));
        xml.push_str("    <ports>\n");
        
        // Mock a port for the service based on URL protocol
        let port = if report.target_url.starts_with("https") { "443" } else { "80" };
        xml.push_str(&format!("      <port protocol=\"tcp\" portid=\"{}\">\n", port));
        xml.push_str("        <state state=\"open\" reason=\"syn-ack\" reason_ttl=\"0\"/>\n");
        xml.push_str(&format!("        <service name=\"http\" product=\"Auth-Gates Protege\" version=\"1.0\" method=\"probed\" conf=\"10\">\n"));
        
        for finding in &report.findings {
            xml.push_str(&format!("          <script id=\"{}\" output=\"{}\">\n", 
                Self::escape_xml(&finding.title), Self::escape_xml(&finding.description)));
            xml.push_str(&format!("            <elem key=\"severity\">{:?}</elem>\n", finding.severity));
            xml.push_str(&format!("            <elem key=\"remediation\">{}</elem>\n", Self::escape_xml(&finding.remediation)));
            xml.push_str("          </script>\n");
        }
        
        xml.push_str("        </service>\n");
        xml.push_str("      </port>\n");
        xml.push_str("    </ports>\n");
        xml.push_str("  </host>\n");
        xml.push_str("  <runstats>\n");
        xml.push_str(&format!("    <finished time=\"{}\" timestr=\"{}\" summary=\"Auth-Gates scan completed. Score: {}/100\" elapsed=\"0\" exit=\"success\"/>\n", 
            report.timestamp, report.timestamp, report.score));
        xml.push_str("  </runstats>\n");
        xml.push_str("</nmaprun>\n");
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
