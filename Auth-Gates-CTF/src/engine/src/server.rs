use crate::analyzer::{Analyzer, TargetConfig, Protocol, PhaseConfig};
use crate::storage::Repository;
use crate::plugins::REGISTRY;
use crate::events::{AppEvent, EventBus};
use crate::report::{EngineMessage, FinalReport, ReportRepository};
use crate::report::markdown::MarkdownRenderer;
use crate::report::html::HtmlRenderer;
use crate::report::json_export::JsonExporter;
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        State, Path,
    },
    response::{IntoResponse, Response},
    routing::{get, post, delete, put},
    Json, Router,
    middleware::{self, Next},
    error_handling::HandleErrorLayer,
    BoxError,
};
use crate::storage::repositories::Repositories;
use crate::commands::queue::CommandExecutor;
use crate::commands::scan::StartScanCommand;
use crate::commands::report::GenerateReportCommand;

use crate::telemetry;
use crate::ml;
use crate::replay::{TOKENS, ReplayAttacker, ReplayConfig, ReplayResult};
use crate::payloads::{TemplateLibrary, AdvancedMutator};
use crate::ctf::progress;
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use lazy_static::lazy_static;
use futures_util::{sink::SinkExt, stream::StreamExt};
use serde::{Deserialize, Serialize};
use tokio::sync::broadcast;
use tower_http::cors::CorsLayer;
use tower_http::limit::RequestBodyLimitLayer;
use http::{header, StatusCode};
use validator::Validate;
use tower::ServiceBuilder;
use tower::limit::RateLimitLayer;
use std::time::Duration;
use utoipa::{OpenApi, ToSchema};
use utoipa_swagger_ui::SwaggerUi;
use std::sync::atomic::{AtomicUsize, Ordering};

lazy_static! {
    pub static ref ATTACK_RESULTS: Arc<Mutex<HashMap<String, Vec<ReplayResult>>>> = Arc::new(Mutex::new(HashMap::new()));
    pub static ref LAST_REPORT: Arc<Mutex<Option<FinalReport>>> = Arc::new(Mutex::new(None));
}

#[derive(Clone)]
pub struct AppState {
    pub event_bus: Arc<EventBus>,
    pub repos: Arc<Repositories>,
    pub executor: Arc<CommandExecutor>,
    pub scan_semaphore: Arc<tokio::sync::Semaphore>,
    pub queued_scans: Arc<AtomicUsize>,
}

#[derive(Deserialize, ToSchema)]
pub struct RunTargetRequest {
    pub config: TargetConfig,
}

#[derive(Serialize, ToSchema)]
pub struct RunTargetResponse {
    pub success: bool,
    pub report: Option<FinalReport>,
}

#[derive(OpenApi)]
#[openapi(
    paths(
        run_target,
        get_engine_config,
        update_engine_config
    ),
    components(
        schemas(
            RunTargetRequest, RunTargetResponse, 
            TargetConfig, Protocol, PhaseConfig,
            crate::auth::AuthMethod,
            crate::payloads::EvasionProfile,
            crate::config::Settings,
            crate::config::ServerSettings,
            crate::config::EngineSettings,
            crate::config::MlSettings,
            crate::config::ReportSettings,
            crate::config::CtfSettings,
            crate::config::SecuritySettings,
            crate::config::LoggingSettings
        )
    ),
    tags(
        (name = "Auth-Gates Engine", description = "Core security analysis and configuration endpoints")
    )
)]
struct ApiDoc;

pub fn create_app() -> Router {
    let event_bus = Arc::new(EventBus::new());
    let repos = Arc::new(Repositories::new());
    let executor = Arc::new(CommandExecutor::new());
    let state = AppState { 
        event_bus,
        repos,
        executor,
        scan_semaphore: Arc::new(tokio::sync::Semaphore::new(5)), // Max 5 concurrent scans
        queued_scans: Arc::new(AtomicUsize::new(0)),
    };

    Router::new()
        .merge(SwaggerUi::new("/swagger-ui").url("/api-docs/openapi.json", ApiDoc::openapi()))
        .layer(ServiceBuilder::new()
            .layer(RequestBodyLimitLayer::new(1024 * 1024)) // 1MB Limit
        )
        .route("/", get(root_info))
        .route("/health", get(health_check))
        .route("/health/ready", get(ready_check))
        .route("/api/health", get(health_check))
        .route("/api/v1/health", get(health_check))
        .route("/api/run", post(run_target).layer(
            ServiceBuilder::new()
                .layer(HandleErrorLayer::new(|err: BoxError| async move {
                    (StatusCode::INTERNAL_SERVER_ERROR, format!("Unhandled error: {}", err))
                }))
                .layer(tower::buffer::BufferLayer::new(100))
                .layer(RateLimitLayer::new(5, Duration::from_secs(60)))
        ))
        .route("/api/telemetry/export", get(export_telemetry).layer(
            ServiceBuilder::new()
                .layer(HandleErrorLayer::new(|err: BoxError| async move {
                    (StatusCode::INTERNAL_SERVER_ERROR, format!("Unhandled error: {}", err))
                }))
                .layer(tower::buffer::BufferLayer::new(100))
                .layer(RateLimitLayer::new(20, Duration::from_secs(60)))
        ))
        .route("/api/telemetry/stats", get(telemetry_stats))
        .route("/api/ml/status", get(ml_status))
        .route("/api/ml/train", post(ml_train))
        .route("/api/ml/anomalies", get(ml_anomalies))
        .route("/api/replay/tokens", get(get_captured_tokens))
        .route("/api/replay/start-attack", post(start_replay_attack))
        .route("/api/replay/attack-results/:id", get(get_attack_results))
        .route("/api/replay/tokens/clear", post(clear_tokens))
        .route("/api/payloads/templates", get(get_payload_templates))
        .route("/api/payloads/mutate", post(mutate_payload))
        .route("/api/payloads/test", post(test_payload_engagement))
        // New Reporting Routes
        .route("/api/reports", get(get_reports))
        .route("/api/reports/generate", post(generate_report))
        .route("/api/reports/:id/markdown", get(export_report_markdown))
        .route("/api/reports/:id/html", get(export_report_html))
        .route("/api/reports/:id/json", get(export_report_json))
        .route("/api/reports/:id/sarif", get(export_report_sarif))
        .route("/api/reports/:id", delete(delete_report))
        .route("/api/plugins", get(list_plugins))
        // CTF Routes
        .route("/api/ctf/scenarios", get(list_scenarios))
        .route("/api/ctf/start/:id", post(start_scenario))
        .route("/api/ctf/progress", get(get_all_progress))
        // Probing Routes
        .route("/api/probe/adaptive", post(probe_adaptive).layer(
            ServiceBuilder::new()
                .layer(HandleErrorLayer::new(|err: BoxError| async move {
                    (StatusCode::INTERNAL_SERVER_ERROR, format!("Unhandled error: {}", err))
                }))
                .layer(tower::buffer::BufferLayer::new(100))
                .layer(RateLimitLayer::new(10, Duration::from_secs(60)))
        ))
        .route("/api/probe/websocket", post(probe_websocket).layer(
            ServiceBuilder::new()
                .layer(HandleErrorLayer::new(|err: BoxError| async move {
                    (StatusCode::INTERNAL_SERVER_ERROR, format!("Unhandled error: {}", err))
                }))
                .layer(tower::buffer::BufferLayer::new(100))
                .layer(RateLimitLayer::new(10, Duration::from_secs(60)))
        ))
        // WAF Routes
        .route("/api/waf/bypass", post(waf_bypass))
        // Session Routes
        .route("/api/session/add", post(session_add))
        .route("/api/session/list", get(session_list))
        // Audit Routes
        .route("/api/audit/owasp", post(audit_owasp))
        .route("/api/audit/cvss", post(audit_cvss))
        .route("/api/audit/vulnerabilities", get(audit_vulnerabilities))
        .layer(middleware::from_fn(api_key_middleware))
        // Integration Routes
        .route("/api/integrations/config", get(get_integrations_config))
        // Config Routes
        .route("/api/config", get(get_engine_config))
        .route("/api/config", put(update_engine_config))
        .route("/api/integrations/webhook", post(add_webhook))
        .route("/api/integrations/webhook/:id", delete(delete_webhook))
        .route("/api/integrations/webhook/test", post(test_webhook))
        .route("/api/integrations/slack", post(update_slack_config))
        // Extended Reporting Routes
        .route("/api/reports/:id/junit", get(export_report_junit))
        .route("/api/reports/:id/csv", get(export_report_csv))
        .route("/api/reports/:id/nmap", get(export_report_nmap))
        // History Routes
        .route("/api/scans", get(list_scans))
        .route("/api/scans/:id", delete(delete_scan))
        // Target Routes
        .route("/api/targets", get(list_targets))
        .route("/api/targets", post(add_target))
        .route("/api/targets/:id", get(get_target))
        .route("/api/targets/:id", put(update_target))
        .route("/api/targets/:id", delete(delete_target))
        .route("/ws", get(ws_handler))
        .route("/api/metrics/runtime", get(runtime_metrics))
        .route("/api/metrics/load", get(load_metrics))
        .layer(CorsLayer::permissive())
        .with_state(state)
}

pub async fn start_server() -> anyhow::Result<()> {
    let app = create_app();

    let settings = crate::config::get_settings();
    let addr_str = format!("{}:{}", settings.server.host, settings.server.port);
    let addr: std::net::SocketAddr = addr_str.parse()
        .expect("Invalid server host or port in config.toml");

    tracing::info!("📡 Server listening on: http://{}", addr);

    axum::Server::bind(&addr)
        .serve(app.into_make_service())
        .with_graceful_shutdown(shutdown_signal())
        .await?;

    Ok(())
}

async fn shutdown_signal() {
    let ctrl_c = async {
        tokio::signal::ctrl_c()
            .await
            .expect("failed to install Ctrl+C handler");
    };

    #[cfg(unix)]
    let terminate = async {
        tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
            .expect("failed to install signal handler")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }

    tracing::info!("🛑 Graceful shutdown initiated. Waiting for active scans to complete...");
}

async fn runtime_metrics() -> impl IntoResponse {
    let handle = tokio::runtime::Handle::current();
    let metrics = handle.metrics();
    Json(serde_json::json!({
        "worker_count": metrics.num_workers(),
        "timestamp": chrono::Utc::now().to_rfc3339()
    }))
}

async fn load_metrics(State(state): State<AppState>) -> impl IntoResponse {
    Json(serde_json::json!({
        "active_scans": 5 - state.scan_semaphore.available_permits(),
        "queued_scans": state.queued_scans.load(Ordering::Relaxed),
        "max_concurrent_scans": 5,
        "max_queue_size": 100
    }))
}

async fn root_info() -> impl IntoResponse {
    Json(serde_json::json!({
        "engine": "Auth-Gates Security Analyzer",
        "status": "online",
        "api_v1": "/api/v1/health",
        "websocket": "/ws"
    }))
}

async fn health_check() -> impl IntoResponse {
    use sysinfo::{System, SystemExt, ProcessExt};
    let mut sys = System::new_all();
    sys.refresh_all();
    
    let process = sys.process(sysinfo::get_current_pid().unwrap_or_else(|_| sysinfo::Pid::from(0)));
    let (cpu, memory) = if let Some(p) = process {
        (p.cpu_usage(), p.memory() / 1024 / 1024)
    } else {
        (0.0, 0)
    };

    Json(serde_json::json!({
        "status": "ok",
        "version": env!("CARGO_PKG_VERSION"),
        "uptime_sec": sys.uptime(),
        "memory_usage_mb": memory,
        "cpu_usage_pct": cpu,
        "timestamp": chrono::Utc::now().to_rfc3339()
    }))
}

async fn ready_check() -> impl IntoResponse {
    let settings = crate::config::get_settings();
    let reports_dir = std::path::Path::new(&settings.server.reports_dir);
    let is_ready = reports_dir.exists();
    
    if is_ready {
        (StatusCode::OK, Json(serde_json::json!({ "ready": true })))
    } else {
        (StatusCode::SERVICE_UNAVAILABLE, Json(serde_json::json!({ "ready": false, "error": "Reports directory missing" })))
    }
}

#[utoipa::path(
    post,
    path = "/api/run",
    request_body = RunTargetRequest,
    responses(
        (status = 200, description = "Engagement started successfully", body = RunTargetResponse),
        (status = 400, description = "Validation failed")
    )
)]
async fn run_target(
    State(state): State<AppState>,
    Json(payload): Json<RunTargetRequest>,
) -> impl IntoResponse {
    // 1. Validate incoming target configuration
    if let Err(e) = payload.config.validate() {
        return (StatusCode::BAD_REQUEST, Json(serde_json::json!({
            "error": "Security Restriction / Validation Failed",
            "details": String::from(e.to_string())
        }))).into_response();
    }

    // 2. Load Control / Backpressure
    let current_queued = state.queued_scans.load(Ordering::Relaxed);
    if current_queued >= 100 {
        return (StatusCode::SERVICE_UNAVAILABLE, Json(serde_json::json!({
            "error": "Engine Load Limit Reached",
            "details": "The scanning queue is full (max 100). Please try again later."
        }))).into_response();
    }

    state.queued_scans.fetch_add(1, Ordering::SeqCst);
    
    // Acquire permit (Backpressure)
    let _permit = match state.scan_semaphore.clone().try_acquire_owned() {
        Ok(p) => p,
        Err(_) => {
            // If we can't acquire immediately, we are "queued" in the semaphore's wait list
            // but for simplicity here we use a counter.
            // Actually, try_acquire returns immediately. 
            // Let's use acquire_owned which waits.
            match state.scan_semaphore.clone().acquire_owned().await {
                Ok(p) => p,
                Err(_) => {
                    state.queued_scans.fetch_sub(1, Ordering::SeqCst);
                    return (StatusCode::INTERNAL_SERVER_ERROR, "Semaphore closed").into_response();
                }
            }
        }
    };

    state.queued_scans.fetch_sub(1, Ordering::SeqCst);

    // Run the test via Command Pattern
    let cmd = StartScanCommand {
        config: payload.config,
        event_bus: state.event_bus.clone(),
        repos: state.repos.clone(),
    };
    
    let result = state.executor.execute(Box::new(cmd)).await;
    
    // Fetch the generated report from LAST_REPORT (which Analyzer updates)
    // Actually, StartScanCommand just runs it. Let's make sure LAST_REPORT is updated.
    let report = if let Ok(mut last) = LAST_REPORT.lock() {
        last.clone().unwrap_or_default()
    } else {
        FinalReport::default()
    };

    // permit dropped here automatically when it goes out of scope

    Json(RunTargetResponse {
        success: result.is_ok(),
        report: Some(report),
    }).into_response()
}

async fn ws_handler(ws: WebSocketUpgrade, State(state): State<AppState>) -> impl IntoResponse {
    ws.on_upgrade(|socket| handle_socket(socket, state))
}

async fn export_telemetry(axum::extract::Query(params): axum::extract::Query<HashMap<String, String>>) -> impl IntoResponse {
    if let Ok(buffer) = telemetry::TELEMETRY.lock() {
        let format = params.get("format").map(|s| s.as_str()).unwrap_or("json");
        if format == "csv" {
            match buffer.export_csv() {
                Ok(csv) => (
                    [(header::CONTENT_TYPE, "text/csv")],
                    csv,
                ).into_response(),
                Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "CSV export failed").into_response(),
            }
        } else {
            Json(buffer.get_all()).into_response()
        }
    } else {
        (StatusCode::INTERNAL_SERVER_ERROR, "Buffer lock failed").into_response()
    }
}

async fn telemetry_stats() -> impl IntoResponse {
    if let Ok(buffer) = telemetry::TELEMETRY.lock() {
        Json(buffer.get_stats()).into_response()
    } else {
        (StatusCode::INTERNAL_SERVER_ERROR, "Lock failed").into_response()
    }
}

async fn ml_status() -> impl IntoResponse {
    if let Ok(ml) = ml::ML_STATE.lock() {
        Json(serde_json::json!({
            "status": "ready",
            "last_trained": ml.last_trained.to_rfc3339(),
            "total_anomalies": ml.total_anomalies
        })).into_response()
    } else {
        (StatusCode::INTERNAL_SERVER_ERROR, "Lock failed").into_response()
    }
}

async fn ml_train() -> impl IntoResponse {
    if let Ok(mut ml) = ml::ML_STATE.lock() {
        ml.train();
        Json(serde_json::json!({ "success": true })).into_response()
    } else {
        (StatusCode::INTERNAL_SERVER_ERROR, "Lock failed").into_response()
    }
}

async fn ml_anomalies() -> impl IntoResponse {
    if let Ok(ml) = ml::ML_STATE.lock() {
        Json(ml.recent_anomalies.clone()).into_response()
    } else {
        Json(vec![] as Vec<ml::AnomalyResultWithMeta>).into_response()
    }
}

async fn get_captured_tokens() -> impl IntoResponse {
    let tokens = if let Ok(store) = TOKENS.lock() {
        store.get_all()
    } else {
        vec![]
    };
    Json(tokens)
}

async fn clear_tokens() -> impl IntoResponse {
    if let Ok(mut store) = TOKENS.lock() {
        store.clear();
        (StatusCode::OK, "Tokens cleared").into_response()
    } else {
        (StatusCode::INTERNAL_SERVER_ERROR, "Lock failed").into_response()
    }
}

async fn start_replay_attack(Json(config): Json<ReplayConfig>) -> impl IntoResponse {
    let token = if let Ok(store) = TOKENS.lock() {
        store.get_all().into_iter().find(|t| t.id == config.token_id)
    } else {
        None
    };

    if let Some(t) = token {
        let attacker = ReplayAttacker::new(config.clone(), t);
        let id = uuid::Uuid::new_v4().to_string();
        let id_clone = id.clone();
        tokio::spawn(async move {
            let results = attacker.run().await;
            if let Ok(mut store) = ATTACK_RESULTS.lock() {
                store.insert(id_clone, results);
            }
        });
        Json(serde_json::json!({ "task_id": id })).into_response()
    } else {
        (StatusCode::NOT_FOUND, "Token not found").into_response()
    }
}

async fn get_attack_results(Path(id): Path<String>) -> impl IntoResponse {
    if let Ok(store) = ATTACK_RESULTS.lock() {
        if let Some(res) = store.get(&id) {
            Json(serde_json::json!({ "status": "finished", "results": res })).into_response()
        } else {
            Json(serde_json::json!({ "status": "processing" })).into_response()
        }
    } else {
        (StatusCode::INTERNAL_SERVER_ERROR, "Lock failed").into_response()
    }
}

async fn get_payload_templates() -> impl IntoResponse {
    Json(TemplateLibrary::get_all())
}

#[derive(Deserialize)]
struct MutateRequest {
    payload: String,
    techniques: Vec<String>,
}

async fn mutate_payload(Json(req): Json<MutateRequest>) -> impl IntoResponse {
    let mut mutated = req.payload;
    for tech in req.techniques {
        match tech.as_str() {
            "double_url" => mutated = AdvancedMutator::double_url_encode(&mutated),
            "random_case" => mutated = AdvancedMutator::random_case(&mutated),
            "sql_comments" => mutated = AdvancedMutator::sql_junk_comments(&mutated),
            "obfuscate_spaces" => mutated = AdvancedMutator::obfuscate_spaces(&mutated),
            "html_entities" => mutated = AdvancedMutator::wrap_html_entities(&mutated),
            _ => {}
        }
    }
    Json(serde_json::json!({ "mutated": mutated }))
}

#[derive(Deserialize)]
struct TestPayloadRequest {
    url: String,
    payload: String,
    method: String,
    headers: HashMap<String, String>,
}

async fn test_payload_engagement(Json(req): Json<TestPayloadRequest>) -> impl IntoResponse {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(5))
        .danger_accept_invalid_certs(true)
        .build()
        .unwrap_or_default();

    let method = match req.method.to_uppercase().as_str() {
        "POST" => reqwest::Method::POST,
        _ => reqwest::Method::GET,
    };

    let mut builder = client.request(method, &req.url);
    for (k, v) in &req.headers {
        builder = builder.header(k, v);
    }

    let final_builder = if req.method.to_uppercase() == "POST" {
        builder.body(req.payload.clone())
    } else {
        let spacer = if req.url.contains('?') { "&" } else { "?" };
        client.get(format!("{}{}{}", req.url, spacer, req.payload))
    };

    let t0 = std::time::Instant::now();
    
    // Validate target before sending
    if let Err(e) = crate::security::is_legal_target(&req.url) {
        return (StatusCode::FORBIDDEN, Json(serde_json::json!({
            "success": false,
            "error": format!("Security Block: {}", e)
        }))).into_response();
    }

    let resp = final_builder.send().await;
    let elapsed = t0.elapsed().as_secs_f64() * 1000.0;

    match resp {
        Ok(r) => {
            let status = r.status().as_u16();
            let body = r.text().await.unwrap_or_default();
            let preview = if body.len() > 500 { format!("{}...", &body[..500]) } else { body };
            Json(serde_json::json!({
                "success": true,
                "status": status,
                "latency_ms": elapsed,
                "body": preview
            })).into_response()
        }
        Err(e) => {
            Json(serde_json::json!({
                "success": false,
                "error": e.to_string()
            })).into_response()
        }
    }
}

#[derive(Deserialize)]
pub struct GenerateReportRequest {
    pub title: String,
    pub summary: String,
    pub template: String,
}

async fn generate_report(
    State(state): State<AppState>,
    Json(req): Json<GenerateReportRequest>
) -> impl IntoResponse {
    let last_opt = if let Ok(last) = LAST_REPORT.lock() {
        last.clone()
    } else {
        None
    };

    if let Some(data) = last_opt {
        let cmd = GenerateReportCommand {
            data,
            title: if req.title.is_empty() { None } else { Some(req.title) },
            summary: if req.summary.is_empty() { None } else { Some(req.summary) },
            repos: state.repos.clone(),
        };
        
        match state.executor.execute(Box::new(cmd)).await {
            Ok(crate::commands::CommandResult::Success(id)) => Json(serde_json::json!({ "id": id })).into_response(),
            Ok(crate::commands::CommandResult::Failure(e)) => (StatusCode::INTERNAL_SERVER_ERROR, e).into_response(),
            Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()).into_response(),
        }
    } else {
        (StatusCode::BAD_REQUEST, "No recent scan data found to generate report").into_response()
    }
}

// --- Report Handlers ---

async fn get_reports(State(state): State<AppState>) -> impl IntoResponse {
    match state.repos.reports.list().await {
        Ok(list) => Json::<Vec<crate::report::AuditReport>>(list).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn export_report_markdown(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> Response {
    match state.repos.reports.get(&id).await {
        Ok(Some(report)) => {
            let md = MarkdownRenderer::render(&report);
            Response::builder()
                .header(header::CONTENT_TYPE, "text/markdown")
                .header(header::CONTENT_DISPOSITION, format!("attachment; filename=\"report_{}.md\"", id))
                .body(axum::body::Body::from(md))
                .unwrap()
                .into_response()
        }
        Ok(None) => (StatusCode::NOT_FOUND, "Report not found").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn export_report_html(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> Response {
    match state.repos.reports.get(&id).await {
        Ok(Some(report)) => {
            let html = HtmlRenderer::render(&report);
            Response::builder()
                .header(header::CONTENT_TYPE, "text/html")
                .header(header::CONTENT_DISPOSITION, format!("attachment; filename=\"report_{}.html\"", id))
                .body(axum::body::Body::from(html))
                .unwrap()
                .into_response()
        }
        Ok(None) => (StatusCode::NOT_FOUND, "Report not found").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn export_report_json(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> Response {
    match state.repos.reports.get(&id).await {
        Ok(Some(report)) => {
            let json = JsonExporter::to_json(&report);
            Response::builder()
                .header(header::CONTENT_TYPE, "application/json")
                .header(header::CONTENT_DISPOSITION, format!("attachment; filename=\"report_{}.json\"", id))
                .body(axum::body::Body::from(json))
                .unwrap()
                .into_response()
        }
        Ok(None) => (StatusCode::NOT_FOUND, "Report not found").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn export_report_sarif(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> Response {
    match state.repos.reports.get(&id).await {
        Ok(Some(report)) => {
            let sarif = JsonExporter::to_sarif(&report);
            Response::builder()
                .header(header::CONTENT_TYPE, "application/sarif+json")
                .header(header::CONTENT_DISPOSITION, format!("attachment; filename=\"report_{}.sarif\"", id))
                .body(axum::body::Body::from(sarif))
                .unwrap()
                .into_response()
        }
        Ok(None) => (StatusCode::NOT_FOUND, "Report not found").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn delete_report(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> impl IntoResponse {
    match state.repos.reports.delete(&id).await {
        Ok(_) => StatusCode::OK.into_response(),
        _ => (StatusCode::NOT_FOUND, "Report not found").into_response(),
    }
}

async fn list_plugins() -> impl IntoResponse {
    let plugins = REGISTRY.list();
    Json(plugins)
}

// --- CTF Handlers ---

async fn list_scenarios() -> Response {
    match progress::SCENARIOS.read() {
        Ok(scenarios) => {
            let list: Vec<_> = scenarios.values().cloned().collect();
            Json(list).into_response()
        }
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "Scenarios lock poisoned").into_response(),
    }
}

async fn start_scenario(Path(id): Path<String>) -> impl IntoResponse {
    if let Some(p) = progress::start_scenario(&id) {
        Json(p).into_response()
    } else {
        (StatusCode::NOT_FOUND, "Scenario not found").into_response()
    }
}

async fn get_all_progress() -> Response {
    match progress::PROGRESS.read() {
        Ok(p) => {
            let list: Vec<_> = p.values().cloned().collect();
            Json(list).into_response()
        }
        Err(_) => (StatusCode::INTERNAL_SERVER_ERROR, "Progress lock poisoned").into_response(),
    }
}

async fn handle_socket(socket: WebSocket, state: AppState) {
    let (mut sender, mut receiver) = socket.split();
    let mut rx = state.event_bus.subscribe();

    let mut send_task = tokio::spawn(async move {
        while let Ok(event) = rx.recv().await {
            if let Ok(json) = serde_json::to_string(&event) {
                if sender.send(Message::Text(json)).await.is_err() {
                    break;
                }
            }
        }
    });

    let mut recv_task = tokio::spawn(async move {
        while let Some(Ok(Message::Text(text))) = receiver.next().await {
            println!("Received from WS: {}", text);
        }
    });

    tokio::select! {
        _ = (&mut send_task) => recv_task.abort(),
        _ = (&mut recv_task) => send_task.abort(),
    };
}

// ─── Probing Handlers ───────────────────────────────────────────

async fn probe_adaptive(
    State(state): State<AppState>,
    Json(req): Json<crate::probing::adaptive::AdaptiveProbeConfig>,
) -> impl IntoResponse {
    let min_rps = req.min_rps.unwrap_or(1);
    let max_rps = req.max_rps.unwrap_or(200);
    let max_iter = req.max_iterations.unwrap_or(20);
    let prober = crate::probing::adaptive::AdaptiveProber::new(min_rps, max_rps, max_iter);
    let result = prober.run(&req.target, Some(&state.event_bus)).await;
    Json(serde_json::json!({ "success": true, "result": result }))
}

async fn probe_websocket(
    State(state): State<AppState>,
    Json(req): Json<crate::probing::ws_prober::WsProbeConfig>,
) -> impl IntoResponse {
    let result = crate::probing::ws_prober::WsDeepProber::run(&req, Some(&state.event_bus)).await;
    Json(serde_json::json!({ "success": true, "result": result }))
}

// ─── WAF Handlers ───────────────────────────────────────────────

async fn waf_bypass(
    State(state): State<AppState>,
    Json(req): Json<crate::waf::bypass::BypassRequest>,
) -> impl IntoResponse {
    let tester = crate::waf::bypass::BypassTester::new();
    let baseline = req.baseline_status.unwrap_or(403);
    let report = tester.run(&req.url, baseline, Some(&state.event_bus)).await;
    Json(serde_json::json!({ "success": true, "report": report }))
}

// ─── Session Handlers ───────────────────────────────────────────

async fn session_add(
    Json(req): Json<crate::session::AddSessionRequest>,
) -> impl IntoResponse {
    let token_type = match req.token_type.to_lowercase().as_str() {
        "bearer" => crate::session::TokenType::Bearer,
        "cookie" => crate::session::TokenType::Cookie,
        "apikey" => crate::session::TokenType::ApiKey,
        "basic" => crate::session::TokenType::Basic,
        other => crate::session::TokenType::Custom(other.to_string()),
    };

    let session = crate::session::ManagedSession {
        id: uuid::Uuid::new_v4().to_string(),
        token: req.token.clone(),
        token_type,
        cookies: std::collections::HashMap::new(),
        csrf_token: None,
        last_used: chrono::Utc::now(),
        is_valid: true,
        login_url: req.login_url,
        login_body: req.login_body,
    };

    let id = session.id.clone();
    crate::session::SESSION_POOL.write().await.add(session);
    Json(serde_json::json!({ "success": true, "session_id": id }))
}

async fn session_list() -> impl IntoResponse {
    let pool = crate::session::SESSION_POOL.read().await;
    Json(serde_json::json!({ "sessions": pool.list(), "total": pool.sessions.len() }))
}

// ─── Audit Handlers ─────────────────────────────────────────────

async fn audit_owasp(
    Json(req): Json<crate::audit::owasp::OwaspAuditRequest>,
) -> impl IntoResponse {
    let auditor = crate::audit::owasp::OwaspAuditor::new();
    let report = auditor.run(&req).await;
    Json(serde_json::json!({ "success": true, "report": report }))
}

#[derive(Deserialize)]
pub struct CvssRequest {
    pub vector: String,
}

async fn audit_cvss(
    Json(req): Json<CvssRequest>,
) -> impl IntoResponse {
    if let Some(metrics) = crate::audit::cvss::CvssCalculator::from_vector_string(&req.vector) {
        let result = crate::audit::cvss::CvssCalculator::calculate_full(&metrics);
        Json(serde_json::json!({ "success": true, "result": result })).into_response()
    } else {
        (StatusCode::BAD_REQUEST, Json(serde_json::json!({ "success": false, "error": "Invalid CVSS vector string" }))).into_response()
    }
}

async fn audit_vulnerabilities() -> impl IntoResponse {
    let db = crate::audit::vuln_db::VulnDb::load_default();
    let enriched = db.list_enriched();
    Json(serde_json::json!({
        "total": enriched.len(),
        "categories": db.categories(),
        "vulnerabilities": enriched
    }))
}

// ─── Integration Handlers ───────────────────────────────────────

async fn get_integrations_config() -> impl IntoResponse {
    let config = crate::integrations::IntegrationConfig::load();
    Json(config)
}

async fn add_webhook(Json(wh): Json<crate::integrations::webhook::WebhookConfig>) -> impl IntoResponse {
    let mut config = crate::integrations::IntegrationConfig::load();
    config.webhooks.push(wh);
    if let Err(e) = config.save() {
        return (StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save config: {}", e)).into_response();
    }
    (StatusCode::CREATED, "Webhook added").into_response()
}

async fn delete_webhook(Path(id): Path<String>) -> impl IntoResponse {
    let mut config = crate::integrations::IntegrationConfig::load();
    config.webhooks.retain(|w| w.id != id);
    if let Err(e) = config.save() {
        return (StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save config: {}", e)).into_response();
    }
    StatusCode::OK.into_response()
}

async fn test_webhook(Json(req): Json<crate::integrations::webhook::WebhookConfig>) -> impl IntoResponse {
    let manager = crate::integrations::webhook::WebhookManager::new();
    let report = crate::report::FinalReport {
        target_name: "Test Target".to_string(),
        target_url: "http://example.com".to_string(),
        total_requests: 100,
        status_breakdown: std::collections::HashMap::new(),
        rate_limited: false,
        first_429_at: None,
        latency_samples: vec![],
        security_headers: vec![],
        avg_latency: 0.0,
        max_latency: 0.0,
        anomalies: vec![],
        anomalies_count: 0,
        evasion_profile: "None".to_string(),
        score: 100,
        timestamp: chrono::Utc::now().to_rfc3339(),
        waf_info: None,
        rate_limit_info: None,
        findings: vec![],
    };
    
    manager.notify_scan_complete(&req, &report).await;
    (StatusCode::OK, "Test webhook triggered").into_response()
}

async fn update_slack_config(Json(sc): Json<crate::integrations::slack::SlackConfig>) -> impl IntoResponse {
    let mut config = crate::integrations::IntegrationConfig::load();
    config.slack = Some(sc);
    if let Err(e) = config.save() {
        return (StatusCode::INTERNAL_SERVER_ERROR, format!("Failed to save config: {}", e)).into_response();
    }
    StatusCode::OK.into_response()
}

// ─── Extended Reporting Handlers ────────────────────────────────

async fn export_report_junit(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> Response {
    match state.repos.reports.get(&id).await {
        Ok(Some(report)) => {
            let xml = crate::report::junit::JUnitRenderer::render(&report.data);
            Response::builder()
                .header(header::CONTENT_TYPE, "application/xml")
                .header(header::CONTENT_DISPOSITION, format!("attachment; filename=\"report_{}.xml\"", id))
                .body(axum::body::Body::from(xml))
                .unwrap()
                .into_response()
        }
        Ok(None) => (StatusCode::NOT_FOUND, "Report not found").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn export_report_csv(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> Response {
    match state.repos.reports.get(&id).await {
        Ok(Some(report)) => {
            let csv = crate::report::csv_export::CsvRenderer::render(&report.data);
            Response::builder()
                .header(header::CONTENT_TYPE, "text/csv")
                .header(header::CONTENT_DISPOSITION, format!("attachment; filename=\"report_{}.csv\"", id))
                .body(axum::body::Body::from(csv))
                .unwrap()
                .into_response()
        }
        Ok(None) => (StatusCode::NOT_FOUND, "Report not found").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn export_report_nmap(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> Response {
    match state.repos.reports.get(&id).await {
        Ok(Some(report)) => {
            let xml = crate::report::nmap_xml::NmapXmlRenderer::render(&report.data);
            Response::builder()
                .header(header::CONTENT_TYPE, "application/xml")
                .header(header::CONTENT_DISPOSITION, format!("attachment; filename=\"report_nmap_{}.xml\"", id))
                .body(axum::body::Body::from(xml))
                .unwrap()
                .into_response()
        }
        Ok(None) => (StatusCode::NOT_FOUND, "Report not found").into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

// ─── History Handlers ───────────────────────────────────────────

async fn list_scans(State(state): State<AppState>) -> impl IntoResponse {
    match state.repos.scans.list().await {
        Ok(list) => Json::<Vec<crate::storage::scan_history::ScanRecord>>(list).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn delete_scan(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> impl IntoResponse {
    let _ = state.repos.scans.delete(&id).await;
    let _ = state.repos.reports.delete(&id).await;
    StatusCode::OK
}

// ─── Target Handlers ────────────────────────────────────────────

async fn list_targets(State(state): State<AppState>) -> impl IntoResponse {
    match state.repos.targets.list().await {
        Ok(list) => Json::<Vec<_>>(list).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn get_target(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> impl IntoResponse {
    match state.repos.targets.get(&id).await {
        Ok(Some(t)) => Json(t).into_response(),
        _ => StatusCode::NOT_FOUND.into_response(),
    }
}

async fn add_target(
    State(state): State<AppState>,
    Json(mut t): Json<crate::storage::targets::Target>
) -> impl IntoResponse {
    if t.id.is_empty() {
        t.id = uuid::Uuid::new_v4().to_string();
    }
    match state.repos.targets.save(t.clone()).await {
        Ok(_) => (StatusCode::CREATED, Json(t.clone())).into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn update_target(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(mut t): Json<crate::storage::targets::Target>
) -> impl IntoResponse {
    t.id = id;
    match state.repos.targets.save(t).await {
        Ok(_) => StatusCode::OK.into_response(),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, String::from(e.to_string())).into_response(),
    }
}

async fn delete_target(
    State(state): State<AppState>,
    Path(id): Path<String>
) -> impl IntoResponse {
    match state.repos.targets.delete(&id).await {
        Ok(_) => StatusCode::OK.into_response(),
        _ => StatusCode::NOT_FOUND.into_response(),
    }
}

// ─── Config Handlers ─────────────────────────────────────────────

#[utoipa::path(
    get,
    path = "/api/config",
    responses(
        (status = 200, description = "Current engine configuration retrieved successfully", body = Settings)
    )
)]
async fn get_engine_config() -> impl IntoResponse {
    let settings = crate::config::get_settings();
    Json((*settings).clone())
}

#[utoipa::path(
    put,
    path = "/api/config",
    responses(
        (status = 200, description = "Engine configuration hot-reloaded successfully")
    )
)]
async fn update_engine_config(Json(new_settings): Json<crate::config::Settings>) -> impl IntoResponse {
    tracing::warn!("🔄 Engine configuration hot-reload requested via API");
    crate::config::update_settings(new_settings);
    StatusCode::OK
}


// ─── Security Middleware ──────────────────────────────────────────

async fn api_key_middleware<B>(
    req: http::Request<B>,
    next: Next<B>,
) -> Response {
    let settings = crate::config::get_settings();
    
    // 1. Check if auth is required at all
    let has_single = settings.security.api_key.as_ref().map(|k| !k.is_empty()).unwrap_or(false);
    let has_multi = settings.security.api_keys.as_ref().map(|k| !k.is_empty()).unwrap_or(false);

    if !has_single && !has_multi {
        return next.run(req).await;
    }

    // 2. Extract Header
    let auth_header = req.headers().get("X-API-Key")
        .and_then(|h| h.to_str().ok());
    
    let key = match auth_header {
        Some(k) => k,
        None => return (StatusCode::UNAUTHORIZED, "Missing X-API-Key").into_response(),
    };

    // 3. Validate against single key
    if let Some(required_key) = &settings.security.api_key {
        if !required_key.is_empty() && key == required_key {
            return next.run(req).await;
        }
    }

    // 4. Validate against multi keys
    if let Some(keys) = &settings.security.api_keys {
        if keys.iter().any(|k| k == key) {
            return next.run(req).await;
        }
    }

    (StatusCode::UNAUTHORIZED, "Invalid X-API-Key").into_response()
}
