use serde::{Deserialize, Serialize};
use std::collections::{HashMap, VecDeque};
use chrono::{DateTime, Utc};
use std::sync::{Arc, Mutex};
use lazy_static::lazy_static;
use serde_json::Value;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
/// Represents different types of security tokens identified by the engine.
pub enum TokenType {
    /// RFC 6750 Bearer Token.
    Bearer,
    /// JSON Web Token.
    JWT,
    /// Standard HTTP Cookie.
    Cookie,
    /// Generic API Key (detected via header name).
    ApiKey,
    /// HTTP Basic Authentication credentials.
    Basic,
    /// Any other unidentified or custom token type.
    Custom(String),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
/// Decoded representation of a JWT's public claims.
pub struct JwtPayload {
    /// Expiration time (unix timestamp).
    pub exp: Option<i64>,
    /// Issued at time (unix timestamp).
    pub iat: Option<i64>,
    /// Subject (usually user ID).
    pub sub: Option<String>,
    /// The full raw JSON claims object.
    pub claims: Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
/// A security token intercepted during an audit session.
pub struct CapturedToken {
    /// Unique ID for referencing this token in the UI.
    pub id: String,
    /// The raw string value of the token.
    pub raw: String,
    /// The identified nature of the token.
    pub token_type: TokenType,
    /// When the token was first seen.
    pub captured_at: DateTime<Utc>,
    /// The URL path where the token was found.
    pub source_url: String,
    /// Full set of headers associated with the capture.
    pub headers: HashMap<String, String>,
    /// Decoded JWT fields if the token is a valid JWT.
    pub jwt_payload: Option<JwtPayload>,
}

/// thread-safe storage for intercepted tokens with a fixed-size buffer.
pub struct TokenStore {
    tokens: VecDeque<CapturedToken>,
    max_capacity: usize,
}

impl TokenStore {
    /// Initializes a token store with a maximum number of records.
    pub fn new(max_capacity: usize) -> Self {
        Self {
            tokens: VecDeque::with_capacity(max_capacity),
            max_capacity,
        }
    }

    /// Adds a new token if it doesn't already exist. Automatically decodes JWTs.
    pub fn add(&mut self, mut token: CapturedToken) {
        if self.tokens.iter().any(|t| t.raw == token.raw) {
            return;
        }

        if token.token_type == TokenType::Bearer || token.token_type == TokenType::JWT {
            if let Some(payload) = decode_jwt_simple(&token.raw) {
                token.jwt_payload = Some(payload);
                token.token_type = TokenType::JWT;
            }
        }

        if self.tokens.len() >= self.max_capacity {
            self.tokens.pop_front();
        }
        self.tokens.push_back(token);
    }

    /// Returns a snapshot of all stored tokens.
    pub fn get_all(&self) -> Vec<CapturedToken> {
        self.tokens.iter().cloned().collect()
    }

    /// Wipes the token storage.
    pub fn clear(&mut self) {
        self.tokens.clear();
    }
}

lazy_static! {
    /// Global instance of the token storage.
    pub static ref TOKENS: Arc<Mutex<TokenStore>> = Arc::new(Mutex::new(TokenStore::new(100)));
}

/// Utility for scanning HTTP responses and bodies for potential session identifiers.
pub struct TokenExtractor;

impl TokenExtractor {
    /// Scans HTTP headers for common authorization schemes.
    pub fn from_headers(url: &str, headers: &HashMap<String, String>) -> Vec<CapturedToken> {
        let mut found = Vec::new();
        let now = Utc::now();

        // 1. Authorization Header
        if let Some(val) = headers.get("Authorization").or_else(|| headers.get("authorization")) {
            let (token_type, raw) = if val.to_lowercase().starts_with("bearer ") {
                (TokenType::Bearer, val[7..].to_string())
            } else if val.to_lowercase().starts_with("basic ") {
                (TokenType::Basic, val[6..].to_string())
            } else {
                (TokenType::Custom("Authorization".into()), val.to_string())
            };

            found.push(CapturedToken {
                id: uuid::Uuid::new_v4().to_string(),
                raw,
                token_type,
                captured_at: now,
                source_url: url.to_string(),
                headers: headers.clone(),
                jwt_payload: None,
            });
        }

        // 2. Cookie Header
        if let Some(val) = headers.get("Cookie").or_else(|| headers.get("cookie")) {
            found.push(CapturedToken {
                id: uuid::Uuid::new_v4().to_string(),
                raw: val.to_string(),
                token_type: TokenType::Cookie,
                captured_at: now,
                source_url: url.to_string(),
                headers: headers.clone(),
                jwt_payload: None,
            });
        }

        // 3. API Keys
        for (name, val) in headers {
            let key_name = name.to_lowercase();
            if key_name.contains("api-key") || key_name.contains("x-api-token") || key_name.contains("x-access-token") {
                found.push(CapturedToken {
                    id: uuid::Uuid::new_v4().to_string(),
                    raw: val.to_string(),
                    token_type: TokenType::ApiKey,
                    captured_at: now,
                    source_url: url.to_string(),
                    headers: headers.clone(),
                    jwt_payload: None,
                });
            }
        }

        found
    }

    pub fn from_body(url: &str, body: &str) -> Vec<CapturedToken> {
        let mut found = Vec::new();
        if let Ok(v) = serde_json::from_str::<Value>(body) {
            if let Some(obj) = v.as_object() {
                for (k, val) in obj {
                    let key_lc = k.to_lowercase();
                    if key_lc.contains("token") || key_lc.contains("session") || key_lc.contains("secret") {
                        if let Some(s) = val.as_str() {
                            if s.len() > 10 {
                                found.push(CapturedToken {
                                    id: uuid::Uuid::new_v4().to_string(),
                                    raw: s.to_string(),
                                    token_type: TokenType::Custom(k.to_string()),
                                    captured_at: Utc::now(),
                                    source_url: url.to_string(),
                                    headers: HashMap::new(),
                                    jwt_payload: None,
                                });
                            }
                        }
                    }
                }
            }
        }
        found
    }
}

pub(crate) fn decode_jwt_simple(token: &str) -> Option<JwtPayload> {
    let parts: Vec<&str> = token.split('.').collect();
    if parts.len() != 3 { return None; }

    use base64::{engine::general_purpose, Engine as _};
    let payload_b64 = parts[1];
    let decoded = general_purpose::URL_SAFE_NO_PAD.decode(payload_b64).ok()?;
    let json: Value = serde_json::from_slice(&decoded).ok()?;
    
    Some(JwtPayload {
        exp: json.get("exp").and_then(|v| v.as_i64()),
        iat: json.get("iat").and_then(|v| v.as_i64()),
        sub: json.get("sub").and_then(|v| v.as_str().map(|s| s.to_string())),
        claims: json,
    })
}
