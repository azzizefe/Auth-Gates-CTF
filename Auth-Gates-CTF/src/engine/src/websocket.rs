use crate::analyzer::TargetConfig;
use crate::report::{color_status, color_time, EngineMessage, LiveUpdate};
use crate::events::{AppEvent, EventBus};

use futures_util::SinkExt;
use http::header::{HeaderName, HeaderValue};
use std::sync::Arc;
use std::time::Instant;
use tokio_tungstenite::connect_async;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::protocol::Message;
use url::Url;
use tracing::{info, error};

pub struct WsAnalyzer;

impl WsAnalyzer {
    pub async fn test_connection(_id: u64, config: &TargetConfig) -> (u16, f64) {
        let t0 = Instant::now();
        let url_res = Url::parse(&config.url);

        let url = match url_res {
            Ok(u) => u,
            Err(_) => return (0, t0.elapsed().as_secs_f64() * 1000.0),
        };

        let mut request = match url.into_client_request() {
            Ok(req) => req,
            Err(_) => return (0, t0.elapsed().as_secs_f64() * 1000.0),
        };

        // Add User-Agent
        if let Ok(hv) = "Auth-Gates-Analyzer/1.0".parse() {
            request.headers_mut().insert("User-Agent", hv);
        }

        // Apply custom headers
        for (k, v) in &config.custom_headers {
            if let Ok(hk) = HeaderName::from_bytes(k.as_bytes()) {
                if let Ok(hv) = HeaderValue::from_str(v) {
                    request.headers_mut().insert(hk, hv);
                }
            }
        }

        // Apply auth headers
        for (k, v) in config.auth.headers() {
            if let Ok(hk) = HeaderName::from_bytes(k.as_bytes()) {
                if let Ok(hv) = HeaderValue::from_str(&v) {
                    request.headers_mut().insert(hk, hv);
                }
            }
        }

        match connect_async(request).await {
            Ok((mut ws_stream, _)) => {
                let elapsed = t0.elapsed().as_secs_f64() * 1000.0;
                let _ = ws_stream.close(None).await;
                (101, elapsed) // 101 Switching Protocols
            }
            Err(e) => {
                let elapsed = t0.elapsed().as_secs_f64() * 1000.0;
                let status = match e {
                    tokio_tungstenite::tungstenite::Error::Http(ref resp) => resp.status().as_u16(),
                    tokio_tungstenite::tungstenite::Error::Io(_) => 503,
                    _ => 500,
                };
                (status, elapsed)
            }
        }
    }

    pub async fn test_message_rate_limit(config: &TargetConfig, count: u64) -> (u16, f64, u64) {
        let t0 = Instant::now();
        let url_res = Url::parse(&config.url);
        let url = match url_res {
            Ok(u) => u,
            Err(_) => return (0, 0.0, 0),
        };

        let mut request = match url.into_client_request() {
            Ok(req) => req,
            Err(_) => return (0, 0.0, 0),
        };

        // Apply Auth
        for (k, v) in config.auth.headers() {
            if let Ok(hk) = HeaderName::from_bytes(k.as_bytes()) {
                if let Ok(hv) = HeaderValue::from_str(&v) {
                    request.headers_mut().insert(hk, hv);
                }
            }
        }

        match connect_async(request).await {
            Ok((mut ws_stream, _)) => {
                let mut sent = 0;
                let mut last_status = 101;

                for _ in 0..count {
                    match ws_stream.send(Message::Text("ping".into())).await {
                        Ok(_) => sent += 1,
                        Err(_) => {
                            last_status = 403; // Simulated limit/disconnect
                            break;
                        }
                    }
                }
                let elapsed = t0.elapsed().as_secs_f64() * 1000.0;
                let _ = ws_stream.close(None).await;
                (last_status, elapsed, sent)
            }
            Err(_) => (500, 0.0, 0),
        }
    }

    pub async fn run_ws_test(
        config: TargetConfig,
        event_bus: Arc<EventBus>,
    ) -> crate::report::FinalReport {
        let broadcast = |event: AppEvent| {
            event_bus.emit(event);
        };

        let log_str = |msg: String, level: &str| {
            broadcast(AppEvent::Log {
                msg,
                level: level.to_string(),
            });
        };

        let msg = format!(
            "🔌 STARTING WEBSOCKET ANALYSIS: {} [{}]",
            config.name, config.url
        );
        info!("{}", msg);
        log_str(msg, "warning");

        let mut status_map = std::collections::HashMap::new();
        let mut detected_limit = false;
        let mut first_limit_at = None;
        let mut total_reqs = 0;
        let mut latency_samples = Vec::new();
        let security_headers = Vec::new(); // WS doesn't typically show HTTP RL headers after handshake

        for phase in &config.phases {
            let is_msg_phase = phase.label.to_lowercase().contains("message")
                || phase.label.to_lowercase().contains("msg");

            if is_msg_phase {
                let msg_ph = format!(
                    "── WS Message Phase: {} ({} messages) ──",
                    phase.label, phase.count
                );
                info!("{}", msg_ph);
                log_str(msg_ph, "info");

                let (status, elapsed, sent) =
                    Self::test_message_rate_limit(&config, phase.count).await;

                *status_map.entry(status).or_insert(0) += 1;
                total_reqs += sent;

                let msg_res = format!(
                    "   Sent {} messages in {}ms. Status: {}",
                    sent,
                    color_time(elapsed),
                    color_status(status)
                );
                info!("{}", msg_res);
                log_str(msg_res, "info");

                broadcast(AppEvent::LiveUpdate(LiveUpdate {
                    id: total_reqs,
                    status,
                    elapsed_ms: elapsed,
                    waf_detected: false,
                }));

                if status != 101 && status != 0 {
                    detected_limit = true;
                    first_limit_at = Some(total_reqs);
                }
            } else {
                let msg_ph = format!(
                    "── WS Connection Phase: {} ({} conns, {} concurrency) ──",
                    phase.label, phase.count, phase.concurrency
                );
                info!("{}", msg_ph);
                log_str(msg_ph, "info");

                let sem = Arc::new(tokio::sync::Semaphore::new(phase.concurrency));
                let mut handles: Vec<tokio::task::JoinHandle<Result<(u16, f64), ()>>> = Vec::new();

                for i in 1..=phase.count {
                    let sem = sem.clone();
                    let config_clone = config.clone();
                    handles.push(tokio::spawn(async move {
                        let _permit = sem.acquire().await.map_err(|_| ())?;
                        Ok(Self::test_connection(i, &config_clone).await)
                    }));
                }

                let results = futures_util::future::join_all(handles).await;
                for res in results {
                    let (status, elapsed) = match res {
                        Ok(Ok(val)) => val,
                        _ => (500, 0.0),
                    };
                    *status_map.entry(status).or_insert(0) += 1;
                    total_reqs += 1;

                    if latency_samples.len() < 100 {
                        latency_samples.push(elapsed);
                    }

                    broadcast(AppEvent::LiveUpdate(LiveUpdate {
                        id: total_reqs,
                        status,
                        elapsed_ms: elapsed,
                        waf_detected: false,
                    }));

                    if status != 101 && status != 0 {
                        detected_limit = true;
                        first_limit_at = Some(total_reqs);
                        let msg_rl = format!(
                            "   🚨 Connection failed/limited at #{} (Status: {})",
                            total_reqs,
                            color_status(status)
                        );
                        error!("{}", msg_rl);
                        log_str(msg_rl, "error");
                    }
                }
                let msg_comp = format!("   Completed {} WS connections.", phase.count);
                info!("{}", msg_comp);
                log_str(msg_comp, "success");
            }
            if detected_limit {
                break;
            }
        }

        let avg_latency = if !latency_samples.is_empty() {
            latency_samples.iter().sum::<f64>() / latency_samples.len() as f64
        } else {
            0.0
        };
        let max_latency = latency_samples.iter().copied().fold(0.0, f64::max);

        let mut findings = Vec::new();
        if detected_limit {
            findings.push(crate::report::Finding {
                severity: crate::ml::Severity::Warning,
                title: "WS Message Rate Limit".to_string(),
                description: "The websocket server terminates the connection after a high frequency of messages.".to_string(),
                evidence: format!("Connection interrupted at {} operations", first_limit_at.unwrap_or(0)),
                remediation: "Implement message throttling on the client side to avoid being blocked by the server firewall.".to_string(),
            });
        }

        let report = crate::report::FinalReport {
            target_name: config.name,
            target_url: config.url,
            total_requests: total_reqs,
            status_breakdown: status_map,
            rate_limited: detected_limit,
            first_429_at: first_limit_at,
            latency_samples,
            security_headers,
            avg_latency,
            max_latency,
            anomalies: vec![],
            anomalies_count: 0,
            evasion_profile: format!("{:?}", config.evasion_profile),
            score: if detected_limit { 70 } else { 100 },
            timestamp: chrono::Utc::now().to_rfc3339(),
            waf_info: None,
            rate_limit_info: None,
            findings,
        };

        broadcast(AppEvent::FinalReport(report.clone()));
        report
    }
}
