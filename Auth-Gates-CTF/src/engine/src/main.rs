use auth_gates_engine::analyzer::Analyzer;
use auth_gates_engine::config::{self, SETTINGS};
use auth_gates_engine::report::print_final_summary;
use auth_gates_engine::server;
use clap::Parser;
use colored::*;
use tracing::{info, Level};
use tracing_subscriber::FmtSubscriber;

fn main() -> anyhow::Result<()> {
    // 1. Load environment variables
    dotenvy::dotenv().ok();

    // 2. Initialize Tracing
    let subscriber = FmtSubscriber::builder()
        .with_max_level(Level::INFO)
        .finish();
    tracing::subscriber::set_global_default(subscriber)
        .expect("setting default subscriber failed");

    // 3. Configure and Create Tokio Runtime
    let num_cpus = num_cpus::get();
    let runtime = tokio::runtime::Builder::new_multi_thread()
        .worker_threads(num_cpus)
        .thread_stack_size(8 * 1024 * 1024)
        .thread_name("auth-gates-worker")
        .enable_all()
        .build()?;

    // 4. Run the application logic within the runtime
    runtime.block_on(async {
        // Print ASCII Banner
        info!("Starting Auth-Gates Security Analyzer...");
        println!(
            "\n{}\n{}\n{}\n",
            "╔══════════════════════════════════════════════════════╗"
                .cyan()
                .bold(),
            "║     ⚡ AUTH-GATES SECURITY ANALYZER — v0.1.0 ⚡     ║"
                .cyan()
                .bold(),
            "╚══════════════════════════════════════════════════════╝"
                .cyan()
                .bold(),
        );

        let args = config::Args::parse();

        // Handle Report Comparison
        if let Some(ref reports) = args.compare {
            if reports.len() == 2 {
                info!("Comparing reports: {} and {}", reports[0], reports[1]);
                let old_content = std::fs::read_to_string(&reports[0])?;
                let new_content = std::fs::read_to_string(&reports[1])?;
                
                let old_data = if let Ok(audit) = serde_json::from_str::<auth_gates_engine::report::AuditReport>(&old_content) {
                    audit.data
                } else {
                    serde_json::from_str::<auth_gates_engine::report::FinalReport>(&old_content)?
                };

                let new_data = if let Ok(audit) = serde_json::from_str::<auth_gates_engine::report::AuditReport>(&new_content) {
                    audit.data
                } else {
                    serde_json::from_str::<auth_gates_engine::report::FinalReport>(&new_content)?
                };

                auth_gates_engine::report::diff::compare_reports(&old_data, &new_data);
                return Ok(());
            }
        }
        
        // Initialize CTF Content
        auth_gates_engine::ctf::progress::initialize_scenarios();

        let event_bus = std::sync::Arc::new(auth_gates_engine::events::EventBus::new());
        let repos = std::sync::Arc::new(auth_gates_engine::storage::repositories::Repositories::new());

        if args.server {
            let settings = config::get_settings();
            info!("Server mode enabled. Listening on {}:{}", settings.server.host, settings.server.port);
            
            // Start Mock Server for CTF in a separate task
            tokio::spawn(async {
                auth_gates_engine::ctf::mock_server::start_mock_server().await;
            });
            
            server::start_server().await?;
        } else {
            let target_config = config::parse_config(args.clone())?;
            
            if args.dry_run {
                info!("{}", "Dry run enabled. Configuration validated successfully.".green().bold());
                println!("{:#?}", target_config);
                return Ok(());
            }

            let analyzer = Analyzer::new(event_bus, repos);
            let report = analyzer.run_test(target_config).await;

            match args.format.to_lowercase().as_str() {
                "json" => {
                    let json = serde_json::to_string_pretty(&report)?;
                    if let Some(path) = args.output {
                        std::fs::write(path, json)?;
                    } else {
                        println!("{}", json);
                    }
                },
                _ => {
                    print_final_summary(&report);
                    if let Some(path) = args.output {
                        let audit_report = auth_gates_engine::report::ReportBuilder::from_final(report).build();
                        let md = auth_gates_engine::report::markdown::MarkdownRenderer::render(&audit_report);
                        std::fs::write(path, md)?;
                    }
                }
            }
        }

        Ok(())
    })
}
