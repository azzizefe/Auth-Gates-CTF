use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use http::{HeaderMap, HeaderName, HeaderValue};

#[derive(Debug, Clone, Serialize, Deserialize, ToSchema)]
#[serde(tag = "type", content = "value")]
pub enum AuthMethod {
    None,
    Bearer(String),
    ApiKey { key: String, value: String },
    Basic { user: String, pass: String },
    Cookie(String),
}

impl AuthMethod {
    pub fn apply(&self, headers: &mut HeaderMap) {
        for (k, v) in self.headers() {
            if let Ok(hk) = HeaderName::from_bytes(k.as_bytes()) {
                if let Ok(hv) = HeaderValue::from_str(&v) {
                    headers.insert(hk, hv);
                }
            }
        }
    }

    pub fn headers(&self) -> Vec<(String, String)> {
        let mut res = Vec::new();
        match self {
            AuthMethod::None => {}
            AuthMethod::Bearer(token) => {
                let val = if token.starts_with("Bearer ") {
                    token.clone()
                } else {
                    format!("Bearer {}", token)
                };
                res.push(("Authorization".into(), val));
            }
            AuthMethod::ApiKey { key, value } => {
                res.push((key.clone(), value.clone()));
            }
            AuthMethod::Basic { user, pass } => {
                let auth = format!("{}:{}", user, pass);
                let encoded = b64_encode(&auth);
                res.push(("Authorization".into(), format!("Basic {}", encoded)));
            }
            AuthMethod::Cookie(cookie) => {
                res.push(("Cookie".into(), cookie.clone()));
            }
        }
        res
    }
}

fn b64_encode(input: &str) -> String {
    use base64::{engine::general_purpose, Engine as _};
    general_purpose::STANDARD.encode(input)
}
