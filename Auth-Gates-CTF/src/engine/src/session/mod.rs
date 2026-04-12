use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;
use lazy_static::lazy_static;
use chrono::{DateTime, Utc};
use reqwest::Client;
use std::time::Duration;
use tracing::{info, warn};

lazy_static! {
    pub static ref SESSION_POOL: Arc<RwLock<SessionPool>> = Arc::new(RwLock::new(SessionPool::new()));
}

/// A managed session with token, cookies, and metadata.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ManagedSession {
    pub id: String,
    pub token: String,
    pub token_type: TokenType,
    pub cookies: HashMap<String, String>,
    pub csrf_token: Option<String>,
    pub last_used: DateTime<Utc>,
    pub is_valid: bool,
    pub login_url: Option<String>,
    pub login_body: Option<String>,
}

/// The type of authentication token.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum TokenType {
    Bearer,
    Cookie,
    ApiKey,
    Basic,
    Custom(String),
}

impl std::fmt::Display for TokenType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Bearer => write!(f, "Bearer"),
            Self::Cookie => write!(f, "Cookie"),
            Self::ApiKey => write!(f, "API Key"),
            Self::Basic => write!(f, "Basic"),
            Self::Custom(name) => write!(f, "Custom({})", name),
        }
    }
}

/// Selection strategy for picking sessions from the pool.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SelectionStrategy {
    RoundRobin,
    Random,
}

/// Manages a pool of authenticated sessions.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SessionPool {
    pub sessions: Vec<ManagedSession>,
    pub strategy: SelectionStrategy,
    #[serde(skip)]
    round_robin_index: usize,
}

impl SessionPool {
    pub fn new() -> Self {
        Self {
            sessions: Vec::new(),
            strategy: SelectionStrategy::RoundRobin,
            round_robin_index: 0,
        }
    }

    /// Add a new session to the pool.
    pub fn add(&mut self, session: ManagedSession) {
        info!(id = %session.id, token_type = %session.token_type, "Session added to pool");
        self.sessions.push(session);
    }

    /// Remove a session by ID.
    pub fn remove(&mut self, id: &str) -> bool {
        let before = self.sessions.len();
        self.sessions.retain(|s| s.id != id);
        self.sessions.len() < before
    }

    /// Get the next session based on the selection strategy.
    pub fn next(&mut self) -> Option<&ManagedSession> {
        let valid: Vec<usize> = self.sessions.iter()
            .enumerate()
            .filter(|(_, s)| s.is_valid)
            .map(|(i, _)| i)
            .collect();

        if valid.is_empty() {
            return None;
        }

        let idx = match self.strategy {
            SelectionStrategy::RoundRobin => {
                let i = self.round_robin_index % valid.len();
                self.round_robin_index += 1;
                valid[i]
            }
            SelectionStrategy::Random => {
                valid[rand::random::<usize>() % valid.len()]
            }
        };

        self.sessions[idx].last_used = Utc::now();
        Some(&self.sessions[idx])
    }

    /// Mark a session as invalid.
    pub fn invalidate(&mut self, id: &str) {
        if let Some(s) = self.sessions.iter_mut().find(|s| s.id == id) {
            s.is_valid = false;
            warn!(id = %id, "Session invalidated");
        }
    }

    /// List all sessions with their status.
    pub fn list(&self) -> Vec<SessionInfo> {
        self.sessions.iter().map(|s| SessionInfo {
            id: s.id.clone(),
            token_type: format!("{}", s.token_type),
            token_preview: format!("{}...", &s.token[..s.token.len().min(12)]),
            cookie_count: s.cookies.len(),
            has_csrf: s.csrf_token.is_some(),
            last_used: s.last_used.to_rfc3339(),
            is_valid: s.is_valid,
        }).collect()
    }
}

/// Summary info for a session (safe for API responses).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SessionInfo {
    pub id: String,
    pub token_type: String,
    pub token_preview: String,
    pub cookie_count: usize,
    pub has_csrf: bool,
    pub last_used: String,
    pub is_valid: bool,
}

/// Request to add a new session.
#[derive(Debug, Clone, Deserialize)]
pub struct AddSessionRequest {
    pub token: String,
    pub token_type: String,
    pub login_url: Option<String>,
    pub login_body: Option<String>,
}

/// Extract cookies from response headers.
pub fn extract_cookies(headers: &reqwest::header::HeaderMap) -> HashMap<String, String> {
    let mut cookies = HashMap::new();
    for val in headers.get_all("set-cookie") {
        if let Ok(cookie_str) = val.to_str() {
            // Parse "name=value; ..." format
            if let Some(nv) = cookie_str.split(';').next() {
                let parts: Vec<&str> = nv.splitn(2, '=').collect();
                if parts.len() == 2 {
                    cookies.insert(parts[0].trim().to_string(), parts[1].trim().to_string());
                }
            }
        }
    }
    cookies
}

/// Extract CSRF token from an HTML response body.
pub fn extract_csrf_token(body: &str) -> Option<String> {
    // Look for common patterns:
    // <input type="hidden" name="csrf_token" value="..." />
    // <meta name="csrf-token" content="..." />
    let patterns = [
        (r#"name="csrf_token" value=""#, r#"""#),
        (r#"name="_csrf" value=""#, r#"""#),
        (r#"name="csrf-token" content=""#, r#"""#),
        (r#"name="authenticity_token" value=""#, r#"""#),
        (r#"name="_token" value=""#, r#"""#),
    ];

    for (start_pattern, end_char) in &patterns {
        if let Some(start_idx) = body.find(start_pattern) {
            let value_start = start_idx + start_pattern.len();
            if let Some(end_offset) = body[value_start..].find(end_char) {
                let token = &body[value_start..value_start + end_offset];
                if !token.is_empty() {
                    return Some(token.to_string());
                }
            }
        }
    }

    None
}

/// Attempt to re-authenticate a session using its stored login credentials.
pub async fn re_authenticate(session: &mut ManagedSession) -> bool {
    let login_url = match &session.login_url {
        Some(u) => u.clone(),
        None => {
            warn!(id = %session.id, "Cannot re-authenticate: no login URL stored");
            return false;
        }
    };

    let client = Client::builder()
        .timeout(Duration::from_secs(10))
        .danger_accept_invalid_certs(true)
        .build()
        .unwrap();

    let mut req = client.post(&login_url);
    if let Some(body) = &session.login_body {
        req = req.header("Content-Type", "application/json").body(body.clone());
    }

    match req.send().await {
        Ok(resp) => {
            let headers = resp.headers().clone();
            let body = resp.text().await.unwrap_or_default();

            // Update cookies from response
            let new_cookies = extract_cookies(&headers);
            session.cookies.extend(new_cookies);

            // Try to extract new token from JSON response
            if let Ok(json) = serde_json::from_str::<serde_json::Value>(&body) {
                if let Some(token) = json.get("token").and_then(|t| t.as_str()) {
                    session.token = token.to_string();
                    session.is_valid = true;
                    session.last_used = Utc::now();
                    info!(id = %session.id, "Session re-authenticated successfully");
                    return true;
                }
            }

            // Try extracting CSRF for future form submissions
            if let Some(csrf) = extract_csrf_token(&body) {
                session.csrf_token = Some(csrf);
            }

            false
        }
        Err(e) => {
            warn!(id = %session.id, error = %e, "Re-authentication failed");
            session.is_valid = false;
            false
        }
    }
}
