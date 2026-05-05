use axum::{
    extract::{Path, State},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tokio::sync::broadcast;
use tower_http::cors::CorsLayer;
use chrono::{DateTime, Utc};
use std::time::{Duration, Instant};

// Use models from the shared engine library
use auth_gates_engine::report::{FinalReport, EngineMessage};
use auth_gates_engine::payloads::http::{PayloadMutator, EvasionTechnique};

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ReplayResult {
    pub original_report_id: String,
    pub original_score: u8,
    pub new_score: u8,
    pub delta: i8,
    pub status_comparison: HashMap<u16, (u64, u64)>, // status -> (original, new)
    pub ai_optimization_applied: bool,
    pub active_techniques: Vec<EvasionTechnique>,
    pub timestamp: DateTime<Utc>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
#[serde(tag = "type", content = "data")]
pub enum ReplayMessage {
    Log { msg: String, level: String },
    Progress { current: u64, total: u64, status: u16, mutated: bool },
    Finished(ReplayResult),
}

struct AppState {
    tx: broadcast::Sender<ReplayMessage>,
}

#[tokio::main]
async fn main() {
    let (tx, _) = broadcast::channel(100);
    let state = Arc::new(AppState { tx });

    let app = Router::new()
        .route("/api/replay/start/:id", post(start_replay))
        .route("/api/replay/status/:id", get(check_status))
        .layer(CorsLayer::permissive())
        .with_state(state);

    let host = "0.0.0.0";
    let port = 3005;
    let addr = format!("{}:{}", host, port);
    println!("🚀 Replay Engine (Mutational Mode) listening on http://{}", addr);

    axum::Server::bind(&addr.parse().unwrap())
        .serve(app.into_make_service())
        .await
        .unwrap();
}

async fn start_replay(
    Path(id): Path<String>,
    State(state): State<Arc<AppState>>,
) -> impl IntoResponse {
    let output_dir = std::env::var("REPORT_OUTPUT_DIR").unwrap_or_else(|_| "reports/output".to_string());
    let report_path = std::path::Path::new(&output_dir).join(&id);

    let report_data = match std::fs::read_to_string(&report_path) {
        Ok(s) => s,
        Err(_) => return (axum::http::StatusCode::NOT_FOUND, "Report not found").into_response(),
    };

    let report: FinalReport = match serde_json::from_str(&report_data) {
        Ok(r) => r,
        Err(_) => return (axum::http::StatusCode::BAD_REQUEST, "Invalid report format").into_response(),
    };

    let state_clone = state.clone();
    tokio::spawn(async move {
        run_replay_logic(id, report, state_clone).await;
    });

    (axum::http::StatusCode::ACCEPTED, "Mutational Replay started").into_response()
}

async fn check_status(Path(_id): Path<String>) -> impl IntoResponse {
    Json(serde_json::json!({ "status": "Ready or Processing..." }))
}

async fn run_replay_logic(id: String, original: FinalReport, state: Arc<AppState>) {
    let tx = &state.tx;
    let _ = tx.send(ReplayMessage::Log {
        msg: format!("🔄 Starting Mutational Replay for {}. Searching for bypass vectors...", original.target_name),
        level: "warning".into(),
    });

    let techniques = vec![
        EvasionTechnique::HeaderCaseVariation,
        EvasionTechnique::UnicodeEncoding,
        EvasionTechnique::PathFuzzing,
    ];

    let mut new_statuses = HashMap::new();
    let sample_count = original.total_requests.min(20); // Test with 20 mutated probes
    
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .danger_accept_invalid_certs(true)
        .build()
        .unwrap();

    for i in 1..=sample_count {
        // Apply random mutation
        let tech = if i % 2 == 0 { Some(&techniques[i as usize % techniques.len()]) } else { None };
        
        let mut url = original.target_url.clone();
        let mut body = None; // In a real scenario we'd use original body if available
        
        if let Some(t) = tech {
            let (u, b) = PayloadMutator::apply_evasion(&url, body, t);
            url = u;
            body = b;
        }

        let t0 = Instant::now();
        let mut req = client.get(&url);
        
        // Mutate headers if needed
        if let Some(EvasionTechnique::HeaderCaseVariation) = tech {
            let mut h = HashMap::new();
            h.insert("User-Agent".to_string(), "Auth-Gates-Replay/1.0".to_string());
            let mutated_h = PayloadMutator::mutate_headers(&h);
            for (k, v) in mutated_h {
                req = req.header(k, v);
            }
        }

        let resp = req.send().await;
        let status = resp.map(|r| r.status().as_u16()).unwrap_or(0);
        let _elapsed = t0.elapsed().as_secs_f64() * 1000.0;
        
        *new_statuses.entry(status).or_insert(0) += 1;

        let _ = tx.send(ReplayMessage::Progress {
            current: i,
            total: sample_count,
            status,
            mutated: tech.is_some(),
        });

        tokio::time::sleep(Duration::from_millis(500)).await;
    }

    let mut status_comparison = HashMap::new();
    for (&code, &new_count) in &new_statuses {
        let orig_count = *original.status_breakdown.get(&code).unwrap_or(&0);
        status_comparison.insert(code, (orig_count, new_count));
    }

    let mut new_score = 100;
    if new_statuses.contains_key(&429) { new_score -= 40; }
    if new_statuses.contains_key(&403) { new_score -= 20; }

    let result = ReplayResult {
        original_report_id: id,
        original_score: original.score,
        new_score: new_score as u8,
        delta: (new_score as i16 - original.score as i16) as i8,
        status_comparison,
        ai_optimization_applied: true,
        active_techniques: techniques,
        timestamp: Utc::now(),
    };

    let _ = tx.send(ReplayMessage::Finished(result.clone()));
    let _ = tx.send(ReplayMessage::Log {
        msg: "🎯 Mutational Replay Concluded. Check Dashboard for Delta.".into(),
        level: "success".into(),
    });
}
