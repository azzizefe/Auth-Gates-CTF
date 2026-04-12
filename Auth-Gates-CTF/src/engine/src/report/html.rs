use crate::report::AuditReport;

pub struct HtmlRenderer;

#[derive(Default, Debug, Clone, Copy)]
pub enum ReportTemplate {
    #[default]
    Default,
    Academic,
    Minimal,
}

impl HtmlRenderer {
    pub fn render(report: &AuditReport) -> String {
        Self::render_with_template(report, ReportTemplate::Default)
    }

    pub fn render_with_template(report: &AuditReport, template: ReportTemplate) -> String {
        let data = &report.data;
        let created_at = report.created_at.format("%Y-%m-%d %H:%M:%S UTC");

        // 1. Status Code Rows
        let mut status_rows = String::new();
        let mut codes: Vec<_> = data.status_breakdown.keys().collect();
        codes.sort();
        for code in codes {
            status_rows.push_str(&format!(
                "<tr><td>{}</td><td>{}</td></tr>",
                code, data.status_breakdown.get(code).unwrap()
            ));
        }

        // 2. Findings Rows (Security Events)
        let mut findings_html = String::new();
        if !data.findings.is_empty() {
            for finding in &data.findings {
                let severity_class = format!("{:?}", finding.severity).to_lowercase();
                findings_html.push_str(&format!(
                    r#"<div class="finding-card border-l-4 sev-border-{severity_class}">
                        <div class="flex justify-between items-start mb-2">
                            <h4 class="text-lg font-bold text-white">{title}</h4>
                            <span class="sev-tag sev-{severity_class}">{severity}</span>
                        </div>
                        <p class="text-slate-300 text-sm mb-3">{desc}</p>
                        <div class="bg-black/30 p-2 rounded font-mono text-xs text-blue-300 mb-2 truncate">
                            Evidence: {evidence}
                        </div>
                        <div class="text-xs text-emerald-400">
                            <strong>Remediation:</strong> {rem}
                        </div>
                    </div>"#,
                    severity_class = severity_class,
                    title = finding.title,
                    severity = severity_class.to_uppercase(),
                    desc = finding.description,
                    evidence = finding.evidence,
                    rem = finding.remediation
                ));
            }
        } else {
            findings_html = "<p class='text-slate-500 italic'>No critical security findings reported.</p>".to_string();
        }

        // 3. Header Rows
        let mut header_rows = String::new();
        for (k, v) in &data.security_headers {
            header_rows.push_str(&format!(
                "<tr><td>{}</td><td>{}</td></tr>",
                k, v
            ));
        }

        // 4. ML Anomalies Rows
        let mut anomaly_rows = String::new();
        for anomaly in &data.anomalies {
            let sev = format!("{:?}", anomaly.severity).to_lowercase();
            anomaly_rows.push_str(&format!(
                "<tr class='sev-{}'><td>{}</td><td>{}</td><td>{:.2}</td><td>{}</td></tr>",
                sev, sev.to_uppercase(), anomaly.metric, anomaly.score, anomaly.timestamp
            ));
        }

        // Template specific logic
        let (brand_logo, brand_name) = match template {
            ReportTemplate::Academic => (
                "https://www.istinye.edu.tr/sites/default/files/inline-images/isu-logo.png",
                "İstinye Üniversitesi - Cyber Security Lab"
            ),
            _ => (
                "https://img.icons8.com/nolan/64/shield.png",
                "Auth-Gates Analyzer Pro"
            )
        };

        let is_minimal = matches!(template, ReportTemplate::Minimal);

        let infra_section = if !is_minimal {
            format!(r#"
            <div class="infra-grid">
                <div class="glass infra-item">
                    <h4>Web Application Firewall (WAF)</h4>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span>Status:</span>
                        <span class="status-badge {waf_status_class}">{waf_status}</span>
                    </div>
                    <p style="font-size: 0.75rem; color: var(--dim)">{waf_evidence}</p>
                </div>
                <div class="glass infra-item">
                    <h4>Rate Limiting Analysis</h4>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span>Detected:</span>
                        <span class="status-badge {rl_status_class}">{rl_status}</span>
                    </div>
                    <p style="font-size: 0.75rem; color: var(--dim)">Guess: {rl_algo}</p>
                </div>
            </div>

            <div class="glass">
                <h2> Machine Learning Insights (Anomalies)</h2>
                <table>
                    <thead>
                        <tr><th>Severity</th><th>Metric</th><th>Score</th><th>Timestamp</th></tr>
                    </thead>
                    <tbody>{anomaly_rows}</tbody>
                </table>
            </div>

            <div class="glass">
                <h2> Observed Security Headers</h2>
                <table>
                    <thead><tr><th>Header</th><th>Value</th></tr></thead>
                    <tbody>{header_rows}</tbody>
                </table>
            </div>
            "#,
            waf_status_class = if data.waf_info.as_ref().map(|w| w.detected).unwrap_or(false) { "" } else { "no" },
            waf_status = if data.waf_info.as_ref().map(|w| w.detected).unwrap_or(false) { "DETECTED" } else { "NOT FOUND" },
            waf_evidence = data.waf_info.as_ref().map(|w| w.evidence.as_str()).unwrap_or("No WAF indicators detected during scan."),
            rl_status_class = if data.rate_limited { "" } else { "no" },
            rl_status = if data.rate_limited { "PROVISIONED" } else { "NONE" },
            rl_algo = data.rate_limit_info.as_ref().map(|r| r.algorithm_guess.as_str()).unwrap_or("Unknown / Not Detected"),
            anomaly_rows = anomaly_rows,
            header_rows = header_rows
            )
        } else {
            String::new()
        };

        format!(
            r#"<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{report_title}</title>
    <style>
        :root {{
            --primary: #3b82f6;
            --secondary: #6366f1;
            --bg: #0f172a;
            --card: #1e293b;
            --text: #f8fafc;
            --dim: #94a3b8;
            --high: #ef4444;
            --medium: #f59e0b;
            --low: #10b981;
            --info: #3b82f6;
        }}
        body {{
            font-family: 'Inter', system-ui, sans-serif;
            background: var(--bg);
            color: var(--text);
            line-height: 1.6;
            margin: 0;
            padding: 40px 20px;
        }}
        .container {{ max-width: 1000px; margin: 0 auto; }}
        .glass {{
            background: rgba(30, 41, 59, 0.7);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 16px;
            padding: 30px;
            margin-bottom: 30px;
        }}
        header {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 40px;
        }}
        .brand-box {{ display: flex; align-items: center; gap: 15px; }}
        .brand-logo {{ width: 48px; height: 48px; object-fit: contain; }}
        .brand-name {{ font-size: 1.5rem; font-weight: 800; color: white; }}
        
        .title-section h1 {{ margin: 0; font-size: 2.25rem; font-weight: 900; }}
        .meta-grid {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 40px;
        }}
        .metric-card {{
            background: rgba(255,255,255,0.03);
            border: 1px solid rgba(255,255,255,0.05);
            padding: 20px;
            border-radius: 12px;
        }}
        .metric-label {{ color: var(--dim); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 5px; }}
        .metric-value {{ font-size: 1.5rem; font-weight: 700; color: white; }}
        
        h2 {{ display: flex; align-items: center; gap: 10px; margin-top: 50px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 15px; }}
        
        .finding-card {{
            background: rgba(255,255,255,0.02);
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 15px;
        }}
        .sev-tag {{ padding: 2px 8px; border-radius: 4px; font-size: 0.7rem; font-weight: 800; }}
        .sev-critical {{ background: rgba(239, 68, 68, 0.2); color: var(--high); border: 1px solid var(--high); }}
        .sev-warning {{ background: rgba(245, 158, 11, 0.2); color: var(--medium); border: 1px solid var(--medium); }}
        .sev-normal {{ background: rgba(16, 185, 129, 0.2); color: var(--low); border: 1px solid var(--low); }}
        
        .sev-border-critical {{ border-left-color: var(--high); }}
        .sev-border-warning {{ border-left-color: var(--medium); }}
        .sev-border-normal {{ border-left-color: var(--low); }}

        table {{ width: 100%; border-collapse: collapse; margin: 20px 0; }}
        th, td {{ padding: 12px 15px; text-align: left; border-bottom: 1px solid rgba(255,255,255,0.05); }}
        th {{ color: var(--dim); font-size: 0.8rem; text-transform: uppercase; }}
        
        .infra-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }}
        .infra-item {{ background: rgba(0,0,0,0.2); padding: 15px; border-radius: 10px; }}
        .infra-item h4 {{ margin: 0 0 10px 0; color: var(--primary); font-size: 0.9rem; }}
        .status-badge {{ display: inline-block; padding: 2px 8px; border-radius: 5px; font-size: 0.75rem; background: var(--low); color: black; font-weight: bold; }}
        .status-badge.no {{ background: #475569; color: white; }}

        .footer {{ text-align: center; margin-top: 80px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.1); color: var(--dim); font-size: 0.8rem; }}
        
        @media print {{
            body {{ background: white; color: black; padding: 0; }}
            .glass {{ background: white; border: 1px solid #eee; backdrop-filter: none; }}
            .metric-card, .finding-card {{ border: 1px solid #ddd; page-break-inside: avoid; }}
            .metric-value, .brand-name {{ color: black !important; }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <header>
            <div class="brand-box">
                <img src="{brand_logo}" class="brand-logo" alt="logo">
                <span class="brand-name">{brand_name}</span>
            </div>
            <div class="text-right">
                <div style="font-size: 0.8rem; color: var(--dim)">REPORT ID</div>
                <div style="font-family: monospace; font-weight: bold;">{report_id}</div>
            </div>
        </header>

        <div class="glass title-section">
            <h1>{report_title}</h1>
            <p style="color: var(--dim); margin-top: 10px;">Target: <strong style="color: white;">{target_url}</strong> &bull; Generated: {created_at}</p>
        </div>

        <div class="meta-grid">
            <div class="metric-card">
                <div class="metric-label">Security Score</div>
                <div class="metric-value" style="color: {score_color}">{score}%</div>
            </div>
            <div class="metric-card">
                <div class="metric-label">Total Requests</div>
                <div class="metric-value">{total_reqs}</div>
            </div>
            <div class="metric-card">
                <div class="metric-label">Avg Latency</div>
                <div class="metric-value">{avg_lat} ms</div>
            </div>
            <div class="metric-card">
                <div class="metric-label">Findings Count</div>
                <div class="metric-value">{findings_count}</div>
            </div>
        </div>

        <div class="glass">
            <h2> Executive Summary</h2>
            <p style="font-size: 1.1rem; opacity: 0.9;">{summary}</p>
        </div>

        <div class="glass">
            <h2> Security Key Findings</h2>
            <div class="findings-list">
                {findings_html}
            </div>
        </div>

        {infra_section}

        <div class="footer">
            <p>&copy; 2026 Auth-Gates Security Analyzer &bull; Automated Deployment v1.1.0-PRO &bull; {brand_name}</p>
            <p style="margin-top: 5px; font-size: 0.7rem; opacity: 0.5;">This report is intended for the recipient only and contains sensitive security information.</p>
        </div>
    </div>
</body>
</html>"#,
            report_title = report.title,
            report_id = report.id,
            target_url = data.target_url,
            created_at = created_at,
            score = data.score,
            score_color = if data.score > 80 { "var(--low)" } else if data.score > 50 { "var(--medium)" } else { "var(--high)" },
            total_reqs = data.total_requests,
            avg_lat = format!("{:.1}", data.avg_latency),
            findings_count = report.findings_count,
            summary = report.summary,
            findings_html = findings_html,
            infra_section = infra_section,
            brand_logo = brand_logo,
            brand_name = brand_name
        )
    }
}


