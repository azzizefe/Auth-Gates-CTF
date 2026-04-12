use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use thiserror::Error;

#[derive(Error, Debug)]
pub enum EngineError {
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),

    #[error("Serialization error: {0}")]
    Serde(#[from] serde_json::Error),

    #[error("Validation error: {0}")]
    ValidationError(String),

    #[error("Target error: {0}")]
    TargetError(String),

    #[error("Internal server error: {0}")]
    Internal(String),

    #[error("Auth error: {0}")]
    Auth(String),

    #[error("Conflict: {0}")]
    Conflict(String),

    #[error("Not Found: {0}")]
    NotFound(String),
}

impl IntoResponse for EngineError {
    fn into_response(self) -> Response {
        let (status, error_message) = match self {
            EngineError::ValidationError(msg) => (StatusCode::BAD_REQUEST, msg),
            EngineError::Auth(msg) => (StatusCode::UNAUTHORIZED, msg),
            EngineError::NotFound(msg) => (StatusCode::NOT_FOUND, msg),
            EngineError::Conflict(msg) => (StatusCode::CONFLICT, msg),
            _ => (StatusCode::INTERNAL_SERVER_ERROR, self.to_string()),
        };

        let body = Json(json!({
            "error": error_message,
        }));

        (status, body).into_response()
    }
}
