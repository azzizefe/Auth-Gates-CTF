use crate::report::FinalReport;
use colored::*;

pub fn compare_reports(old: &FinalReport, new: &FinalReport) {
    println!("\n{}", "📊 ANALYSIS DELTA REPORT".cyan().bold());
    println!("Old: {} ({})", old.target_name, old.timestamp);
    println!("New: {} ({})", new.target_name, new.timestamp);
    println!("{}", "═".repeat(50).dimmed());

    // Score Delta
    let score_diff = new.score as i32 - old.score as i32;
    let score_color = if score_diff > 0 { "green" } else if score_diff < 0 { "red" } else { "white" };
    println!("Security Score: {} -> {} ({})", old.score, new.score, format!("{:+.1}%", score_diff).color(score_color));

    // Request Count Delta
    let req_diff = new.total_requests as i64 - old.total_requests as i64;
    println!("Total Requests: {} -> {} ({:+})", old.total_requests, new.total_requests, req_diff);

    // Latency Delta
    let lat_diff = new.avg_latency - old.avg_latency;
    let lat_color = if lat_diff < 0.0 { "green" } else { "red" };
    println!("Avg Latency: {:.2}ms -> {:.2}ms ({})", old.avg_latency, new.avg_latency, format!("{:+.2}ms", lat_diff).color(lat_color));

    // WAF Detection Delta
    if old.rate_limited != new.rate_limited {
        let msg = if new.rate_limited { "🚨 NEW BLOCK DETECTED" } else { "✅ BLOCK REMOVED" };
        println!("{}", msg.yellow().bold());
    }

    // New Findings
    let old_titles: std::collections::HashSet<_> = old.findings.iter().map(|f| &f.title).collect();
    let new_findings: Vec<_> = new.findings.iter().filter(|f| !old_titles.contains(&f.title)).collect();

    if !new_findings.is_empty() {
        println!("\n{}", "🆕 NEW FINDINGS".bright_red().bold());
        for f in new_findings {
            println!("   • [{:?}] {}", f.severity, f.title.bold());
        }
    }

    println!("\n{}", "═".repeat(50).dimmed());
}
