use crate::report::{
    color_status, color_time, print_headers_highlight, AnomalyDetail, EngineMessage, FinalReport,
    LiveUpdate,
};
use chrono::Utc;
use crate::telemetry;
use crate::payloads::EvasionProfile;
use colored::*;
use futures_util::stream::{FuturesUnordered, StreamExt};
use reqwest::{Client, Method};
use tracing::{info, warn, error};
use crate::events::{AppEvent, EventBus};
use crate::storage::repositories::Repositories;
use crate::storage::Repository;


use crate::auth::AuthMethod;
use crate::replay::token::{TOKENS, TokenExtractor};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::Semaphore;



use validator::Validate;
use crate::security::validate_target_url;
use utoipa::ToSchema;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize, ToSchema)]
pub enum Protocol {
    Http,
    WebSocket,
    GraphQL,
    Grpc,
}

#[derive(Clone, Debug, Serialize, Deserialize, Validate, ToSchema)]
pub struct TargetConfig {
    pub name: String,
    pub protocol: Protocol,
    #[validate(custom(function = validate_target_url))]
    pub url: String,
    #[serde(with = "method_serde")]
    pub method: Method,
    pub auth: AuthMethod,
    pub custom_headers: HashMap<String, String>,
    pub body: Option<String>,
    pub evasion_profile: EvasionProfile,
    #[validate(nested)]
    pub phases: Vec<PhaseConfig>,
    pub pre_test_login: Option<Box<TargetConfig>>,
}

mod method_serde {
    use reqwest::Method;
    use serde::{self, Deserialize, Deserializer, Serializer};

    pub fn serialize<S>(method: &Method, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        serializer.serialize_str(method.as_str())
    }

    pub fn deserialize<'de, D>(deserializer: D) -> Result<Method, D::Error>
    where
        D: Deserializer<'de>,
    {
        let s = String::deserialize(deserializer)?;
        Method::from_bytes(s.as_bytes()).map_err(serde::de::Error::custom)
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, Validate, ToSchema)]
pub struct PhaseConfig {
    pub label: String,
    #[validate(range(min = 1))]
    pub count: u64,
    #[validate(range(min = 1))]
    pub concurrency: usize,
}


// ...

pub struct ReqResult {
    pub id: u64,
    pub status: u16,
    pub elapsed_ms: f64,
    pub rl_headers: Vec<(String, String)>,
    pub all_headers: Vec<(String, String)>,
    pub body: String,
    pub body_preview: String,
    pub waf_detected: bool,
    pub is_anomaly: bool,
    pub anomaly_detail: Option<AnomalyDetail>,
}

pub struct Analyzer {
    client: Client,
    event_bus: Arc<EventBus>,
    repos: Arc<Repositories>,
}

impl Default for Analyzer {
    fn default() -> Self {
        Self::new(Arc::new(EventBus::new()), Arc::new(Repositories::new()))
    }
}

impl Analyzer {
    pub fn new(event_bus: Arc<EventBus>, repos: Arc<Repositories>) -> Self {
        let settings = crate::config::get_settings();
        Self {
            client: crate::client::pool::ClientFactory::build(&settings),
            event_bus,
            repos,
        }
    }

    fn log_str(&self, msg: String, level: &str) {
        self.broadcast(AppEvent::LiveUpdate(LiveUpdate {
            id: 0,
            status: 0,
            elapsed_ms: 0.0,
            waf_detected: false,
        }));
        // We'll keep info log for terminal, but AppEvent for UI
        info!("[{}] {}", level, msg);
    }

    fn broadcast(&self, event: AppEvent) {
        self.event_bus.emit(event);
    }

    pub async fn fire_one(&self, id: u64, config: &TargetConfig) -> ReqResult {
        let prober_name = match config.protocol {
            Protocol::Http => "http",
            Protocol::GraphQL => "graphql",
            Protocol::Grpc => "grpc",
            Protocol::WebSocket => "websocket", 
        };

        let prober = crate::plugins::REGISTRY.get(prober_name).expect("Prober not found");
        let mut result = match prober.probe(config, &self.client).await {
            Ok(res) => res,
            Err(e) => {
                return ReqResult {
                    id,
                    status: 0,
                    elapsed_ms: 0.0,
                    rl_headers: vec![],
                    all_headers: vec![],
                    body: String::new(),
                    body_preview: format!("Prober Error: {}", e),
                    waf_detected: false,
                    is_anomaly: false,
                    anomaly_detail: None,
                };
            }
        };

        // Standardize the ID
        result.id = id;

        // Engine-wide Analysis (Tokens, ML, Telemetry)
        self.analyze_and_record(config, &mut result).await;
        
        result
    }

    async fn analyze_and_record(&self, config: &TargetConfig, result: &mut ReqResult) {
        // 1. Record Telemetry
        telemetry::record_request(
            &config.url,
            result.status,
            result.elapsed_ms,
            result.body.len(),
            result.waf_detected,
        );

        // 2. Token Extraction
        {
            let headers_map: HashMap<String, String> = result.all_headers.iter().cloned().collect();
            let mut tokens_found = TokenExtractor::from_headers(&config.url, &headers_map);
            tokens_found.extend(TokenExtractor::from_body(&config.url, &result.body));
            
            if !tokens_found.is_empty() {
                if let Ok(mut store) = TOKENS.lock() {
                    for token in tokens_found {
                        store.add(token);
                    }
                }
            }
        }

        // 3. ML Anomaly Detection (if applicable)
        let anomalies = if let Ok(mut ml) = crate::ml::ML_STATE.lock() {
            ml.analyze(result.elapsed_ms, result.body.len() as f64, result.status)
        } else {
            vec![]
        };
        
        for anomaly in anomalies {
            result.is_anomaly = true;
            let detail = AnomalyDetail {
                timestamp: anomaly.timestamp,
                metric: anomaly.metric.clone(),
                value: anomaly.value,
                score: anomaly.result.score,
                severity: anomaly.result.severity,
            };

            if result.anomaly_detail.is_none() {
                result.anomaly_detail = Some(detail.clone());
            }

            self.broadcast(AppEvent::AnomalyDetected {
                metric: detail.metric.clone(),
                score: detail.score,
                severity: detail.severity,
            });
        }
    }

    pub async fn run_test(&self, config: TargetConfig) -> FinalReport {
        if config.protocol == Protocol::WebSocket {
            return crate::websocket::WsAnalyzer::run_ws_test(config, self.event_bus.clone()).await;
        }

        let msg = format!("🚀 STARTING ANALYSIS: {} [{}]", config.name, config.url);
        info!("{}", msg);
        self.log_str(msg, "warning");

        let c_total = AtomicU64::new(0);
        let c_anomalies = AtomicU64::new(0);
        let status_map = Arc::new(tokio::sync::Mutex::new(HashMap::new()));
        let mut detected_limit = false;
        let mut latency_samples = Vec::new();
        let mut security_headers = Vec::new();
        let mut all_anomalies = Vec::new();
        let mut first_429: Option<u64> = None;

        // Phase 0: Probe
        let msg0 = "Phase 0: Single Probe".to_string();
        info!("{}", msg0);
        self.log_str(msg0, "info");

        let probe = self.fire_one(0, &config).await;
        latency_samples.push(probe.elapsed_ms);

        // Extract security/ratelimit headers from probe
        for (k, v) in &probe.rl_headers {
            security_headers.push((k.clone(), v.clone()));
        }

        let msg_res = format!(
            "  Status: {}  Time: {}",
            color_status(probe.status),
            color_time(probe.elapsed_ms)
        );
        info!("{}", msg_res);
        self.log_str(msg_res, "info");

        self.broadcast(AppEvent::LiveUpdate(LiveUpdate {
            id: 0,
            status: probe.status,
            elapsed_ms: probe.elapsed_ms,
            waf_detected: probe.waf_detected,
        }));
        if !probe.all_headers.is_empty() {
            info!("  Headers captured from probe.");
            print_headers_highlight(&probe.all_headers);
        }

        {
            let mut sm = status_map.lock().await;
            *sm.entry(probe.status).or_insert(0) += 1;
        }

        if probe.status == 429 {
            detected_limit = true;
            first_429 = Some(0);
        } else {
            // LOGIN-THEN-TEST FLOW
            let mut active_config = config.clone();
            if let Some(login_config) = config.pre_test_login {
                println!("\n{}", "🔑 Attempting Login-then-test...".yellow().bold());
                let login_res = self.fire_one(0, &login_config).await;
                println!(
                    "   Login Status: {}  Time: {}",
                    color_status(login_res.status),
                    color_time(login_res.elapsed_ms)
                );

                // Try to extract token from body if it's a JSON response containing "token" or "accessToken"
                if let Ok(json) = serde_json::from_str::<Value>(&login_res.body_preview) {
                    let token = json["token"]
                        .as_str()
                        .or(json["accessToken"].as_str())
                        .or(json["data"]["token"].as_str());

                    if let Some(t) = token {
                        info!("Found token during login, applying to analyzer.");
                        active_config.auth = AuthMethod::Bearer(t.to_string());
                    } else {
                        warn!("No token found in login response, continuing with original auth.");
                    }
                }
            }

            // Wait a bit after probe or login
            tokio::time::sleep(Duration::from_secs(1)).await;

            for phase in &config.phases {
                if detected_limit {
                    break;
                }

                let msg_ph = format!(
                    "── Phase: {} ({} reqs, {} concurrency) ──",
                    phase.label, phase.count, phase.concurrency
                );
                println!("\n{}", msg_ph.yellow());
                self.log_str(msg_ph, "warning");

                let sem = Arc::new(Semaphore::new(phase.concurrency));
                let mut futures: FuturesUnordered<tokio::task::JoinHandle<Result<crate::analyzer::ReqResult, ()>>> = FuturesUnordered::new();
                for i in 0..phase.count {
                    let sem = sem.clone();
                    let config_clone = active_config.clone();
                    let client_clone = self.clone_self();

                    futures.push(tokio::spawn(async move {
                        let _permit = sem.acquire().await.map_err(|_| ())?;
                        Ok(client_clone.fire_one(i, &config_clone).await)
                    }));
                }

                while let Some(res) = futures.next().await {
                    let r = match res {
                        Ok(Ok(val)) => val,
                        _ => continue, // Skip failed tasks or log them
                    };
                    {
                        let mut sm = status_map.lock().await;
                        *sm.entry(r.status).or_insert(0) += 1;
                    }
                    c_total.fetch_add(1, Ordering::Relaxed);

                    self.broadcast(AppEvent::LiveUpdate(LiveUpdate {
                        id: r.id,
                        status: r.status,
                        elapsed_ms: r.elapsed_ms,
                        waf_detected: r.waf_detected,
                    }));

                    if r.waf_detected {
                        warn!("🛡️ WAF/Cloudflare DETECTED! Challenge page or 403/429 block encountered.");
                    }

                    if r.status == 429 && !detected_limit {
                        detected_limit = true;
                        first_429 = Some(r.id);
                        let msg_rl = format!("🚨 RATE LIMITED at request #{}", r.id);
                        error!("{}", msg_rl);
                        self.log_str(msg_rl, "error");
                        print_headers_highlight(&r.all_headers);

                        // Collect headers from the first 429
                        for (k, v) in &r.rl_headers {
                            if !security_headers.iter().any(|(sk, _)| sk == k) {
                                security_headers.push((k.clone(), v.clone()));
                            }
                        }
                    }

                    if r.is_anomaly {
                        c_anomalies.fetch_add(1, Ordering::Relaxed);
                        if let Some(detail) = r.anomaly_detail {
                            all_anomalies.push(detail);
                        }
                    }

                    // Collect latency sample (max 100 samples to avoid UI bloat)
                    if latency_samples.len() < 200 {
                        latency_samples.push(r.elapsed_ms);
                    }
                }

                let msg_comp = format!("   Completed {} requests in this phase.", phase.count);
                info!("{}", msg_comp);
                self.log_str(msg_comp, "success");
            }
        }

        let final_status_map = status_map.lock().await.clone();
        let total = final_status_map.values().sum();
        
        let avg_latency = if !latency_samples.is_empty() {
            latency_samples.iter().sum::<f64>() / latency_samples.len() as f64
        } else {
            0.0
        };
        let max_latency = latency_samples.iter().copied().fold(0.0, f64::max);
        let anomalies_count = c_anomalies.load(Ordering::Relaxed);

        // Advanced WAF / Rate Limit Analysis
        let waf_info = if detected_limit || final_status_map.get(&403).copied().unwrap_or(0) > 0 {
            Some(crate::report::WafInfo {
                detected: true,
                provider: Some("Inferred from status codes".to_string()),
                evidence: format!("Status 429/403 observed during phase testing."),
                bypass_attempted: config.evasion_profile != EvasionProfile::None,
                bypass_succeeded: false, // Would need manual/more complex check
            })
        } else {
            None
        };

        let rate_limit_info = if detected_limit {
            Some(crate::report::RateLimitInfo {
                threshold_detected: true,
                requests_to_limit: first_429.unwrap_or(0),
                retry_after_obs: security_headers.iter()
                    .find(|(k, _)| k.to_lowercase() == "retry-after")
                    .map(|(_, v)| v.clone()),
                algorithm_guess: "Token Bucket (Inferred)".to_string(),
            })
        } else {
            None
        };

        // Populate Findings
        let mut findings = Vec::new();
        if detected_limit {
            findings.push(crate::report::Finding {
                severity: crate::ml::Severity::Warning,
                title: "Rate Limiting Policy Found".to_string(),
                description: "The server enforces a rate limit policy that triggers after a certain threshold.".to_string(),
                evidence: format!("Received 429 status code at request #{}", first_429.unwrap_or(0)),
                remediation: "Ensure your application handles 429 responses with proper backoff, or increase server-side limits.".to_string(),
            });
        }
        
        if waf_info.is_some() {
            findings.push(crate::report::Finding {
                severity: crate::ml::Severity::Normal,
                title: "WAF/IPS Presence Detected".to_string(),
                description: "The target seems to be protected by a Web Application Firewall or similar filtering system.".to_string(),
                evidence: "Received forbidden or rate-limited responses when high-concurrency or suspicious payloads were sent.".to_string(),
                remediation: "This is a security feature. Ensure the policy is not too aggressive for legitimate users.".to_string(),
            });
        }

        // Score Calculation (Cyber-Audit Logic)
        let mut score: i32 = 100;
        if detected_limit { score -= 30; }
        score -= (anomalies_count as i32 * 5).min(40);
        if avg_latency > 500.0 { score -= 10; }
        if score < 0 { score = 0; }

        let report = FinalReport {
            target_name: config.name.clone(),
            target_url: config.url.clone(),
            total_requests: total,
            status_breakdown: final_status_map,
            rate_limited: detected_limit,
            first_429_at: first_429,
            latency_samples,
            security_headers,
            avg_latency,
            max_latency,
            anomalies: all_anomalies,
            anomalies_count,
            evasion_profile: format!("{:?}", config.evasion_profile),
            score: score as u8,
            timestamp: chrono::Utc::now().to_rfc3339(),
            waf_info,
            rate_limit_info,
            findings,
        };

        // Save to Repositories
        let scan_record = crate::storage::scan_history::ScanRecord {
            id: format!("SCAN-{}", uuid::Uuid::new_v4().to_string()[..8].to_uppercase()),
            target_name: report.target_name.clone(),
            target_url: report.target_url.clone(),
            started_at: Utc::now(),
            finished_at: Utc::now(),
            findings_count: report.findings.len(),
            anomalies_count: report.anomalies.len() as usize,
            status: "Completed".to_string(),
            score: report.score,
        };
        let _ = self.repos.scans.save(scan_record);

        let audit = crate::report::ReportBuilder::from_final(report.clone()).build();
        let _ = self.repos.reports.save(audit);

        // Trigger Integrations (Webhooks, Slack, etc.)
        let integrations = crate::integrations::IntegrationManager::new();
        let report_clone = report.clone();
        tokio::spawn(async move {
            integrations.trigger_all(&report_clone).await;
        });

        self.broadcast(AppEvent::FinalReport(report.clone()));
        report
    }


    fn clone_self(&self) -> Self {
        Self {
            client: self.client.clone(),
            event_bus: self.event_bus.clone(),
            repos: self.repos.clone(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use validator::Validate;

    #[test]
    fn test_target_config_validation() {
        let mut config = TargetConfig {
            name: "Test".into(),
            protocol: Protocol::Http,
            url: "http://example.com".into(),
            method: Method::GET,
            auth: AuthMethod::None,
            custom_headers: HashMap::new(),
            body: None,
            evasion_profile: EvasionProfile::None,
            phases: vec![
                PhaseConfig { label: "P1".into(), count: 10, concurrency: 2 }
            ],
            pre_test_login: None,
        };

        // Valid
        assert!(config.validate().is_ok());

        // Invalid URL (SSRF)
        config.url = "http://127.0.0.1".into();
        assert!(config.validate().is_err());

        // Invalid Phase (0 count)
        config.url = "http://example.com".into();
        config.phases[0].count = 0;
        assert!(config.validate().is_err());
    }
}
