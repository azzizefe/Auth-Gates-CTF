use axum::{
    routing::{get, post},
    Router, Json, response::IntoResponse,
    http::{StatusCode, HeaderMap},
};
use std::net::SocketAddr;
use std::sync::Arc;
use tokio::sync::Mutex;
use serde_json::json;
use crate::ctf::progress;
use tracing::info;

pub async fn start_mock_server() {
    let app = Router::new()
        .route("/health", get(|| async { "Mock Server Active" }))
        // Scenario 01: Rate Limiting
        .route("/s01/data", get(handle_s01))
        // Scenario 02: JWT Auth
        .route("/s02/login", post(handle_s02_login))
        .route("/s02/admin", get(handle_s02_admin));

    let addr = SocketAddr::from(([0, 0, 0, 0], 3002));
    info!("👾 CTF Mock Server listening on: http://{}", addr);

    axum::Server::bind(&addr)
        .serve(app.into_make_service())
        .await
        .unwrap();
}

// Global counters for S01
lazy_static::lazy_static! {
    static ref S01_HITS: Arc<Mutex<u32>> = Arc::new(Mutex::new(0));
}

async fn handle_s01() -> impl IntoResponse {
    let mut hits = S01_HITS.lock().await;
    *hits += 1;

    if *hits > 5 {
        progress::complete_step("s01", 1);
        (StatusCode::TOO_MANY_REQUESTS, 
         [(axum::http::header::RETRY_AFTER, "60")],
         Json(json!({ "error": "Quota Exceeded", "hints": "Check Retry-After header" })))
    } else {
        (StatusCode::OK, [(axum::http::header::CONTENT_TYPE, "application/json")], Json(json!({ "status": "success", "data": "Protected Asset Alpha" })))
    }
}

async fn handle_s02_login() -> impl IntoResponse {
    // Return a JWT with a valid signature, but vulnerable to 'none'
    // For this mock, we just return a static string that looks like a JWT
    let jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
    progress::complete_step("s02", 1);
    Json(json!({ "token": jwt }))
}

async fn handle_s02_admin(headers: HeaderMap) -> impl IntoResponse {
    if let Some(auth) = headers.get("Authorization") {
        let auth_str = auth.to_str().unwrap_or("");
        // Check if it's the 'none' algorithm bypass
        // In a real mock we'd decode it, but here we look for a specific corrupted header
        if auth_str.contains("eyJhbGciOiJub25lIn0") {
            progress::complete_step("s02", 2);
            return (StatusCode::OK, Json(json!({ "status": "vulnerable", "flag": "FLAG{JWT_NONE_BYPASS_SUCCESS}" }))).into_response();
        }
    }
    
    (StatusCode::UNAUTHORIZED, Json(json!({ "error": "Invalid Signature" }))).into_response()
}
