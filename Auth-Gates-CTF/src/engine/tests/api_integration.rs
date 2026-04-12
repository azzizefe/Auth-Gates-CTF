use axum::{
    body::Body,
    http::{Request, StatusCode},
};
use auth_gates_engine::server::create_app;
use tower::ServiceExt; // for `oneshot`, `ready`, and `call`
use serde_json::Value;

#[tokio::test]
async fn test_health_check() {
    let app = create_app();

    let response = app
        .oneshot(Request::builder().uri("/health").body(Body::empty()).unwrap())
        .await
        .unwrap();

    assert_eq!(response.status(), StatusCode::OK);

    let body = hyper::body::to_bytes(response.into_body()).await.unwrap();
    let body: Value = serde_json::from_slice(&body).unwrap();
    assert_eq!(body["status"], "ok");
}

#[tokio::test]
async fn test_list_plugins() {
    let app = create_app();

    let response = app
        .oneshot(Request::builder().uri("/api/plugins").body(Body::empty()).unwrap())
        .await
        .unwrap();

    assert_eq!(response.status(), StatusCode::OK);

    let body = hyper::body::to_bytes(response.into_body()).await.unwrap();
    let body: Value = serde_json::from_slice(&body).unwrap();
    assert!(body.is_array());
    assert!(body.as_array().unwrap().len() > 0);
}

#[tokio::test]
async fn test_ctf_scenarios() {
    // Initialize scenarios first as they are static
    auth_gates_engine::ctf::progress::initialize_scenarios();
    let app = create_app();

    let response = app
        .oneshot(Request::builder().uri("/api/ctf/scenarios").body(Body::empty()).unwrap())
        .await
        .unwrap();

    assert_eq!(response.status(), StatusCode::OK);

    let body = hyper::body::to_bytes(response.into_body()).await.unwrap();
    let body: Value = serde_json::from_slice(&body).unwrap();
    assert!(body.is_array());
}
