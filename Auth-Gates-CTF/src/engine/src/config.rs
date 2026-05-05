use arc_swap::ArcSwap;
use lazy_static::lazy_static;
use crate::analyzer::{PhaseConfig, Protocol, TargetConfig};
use crate::payloads::EvasionProfile;
use crate::auth::AuthMethod;
use clap::Parser;
use reqwest::Method;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::fs;
use std::sync::Arc;
use utoipa::ToSchema;

#[derive(Debug, Deserialize, Serialize, Clone, ToSchema)]
pub struct Settings {
    pub server: ServerSettings,
    pub engine: EngineSettings,
    pub ml: MlSettings,
    pub report: ReportSettings,
    pub ctf: CtfSettings,
    pub security: SecuritySettings,
    pub logging: LoggingSettings,
}

#[derive(Debug, Deserialize, Serialize, Clone, ToSchema)]
pub struct ServerSettings {
    pub host: String,
    pub port: u16,
    pub logs_dir: String,
    pub reports_dir: String,
}

#[derive(Debug, Deserialize, Serialize, Clone, ToSchema)]
pub struct EngineSettings {
    pub default_timeout_ms: u64,
    pub max_redirects: usize,
    pub user_agent: String,
    pub connection_pool_size: usize,
    pub pool_max_idle_per_host: usize,
    pub pool_idle_timeout_secs: u64,
    pub tcp_keepalive_secs: u64,
    pub connection_verbose: bool,
}

#[derive(Debug, Deserialize, Serialize, Clone, ToSchema)]
pub struct MlSettings {
    pub latency_sigma: f64,
    pub size_sigma: f64,
    pub status_sigma: f64,
    pub window_size: usize,
    pub ewma_alpha: f64,
}

#[derive(Debug, Deserialize, Serialize, Clone, ToSchema)]
pub struct ReportSettings {
    pub output_dir: String,
    pub max_reports: usize,
    pub auto_generate: bool,
}

#[derive(Debug, Deserialize, Serialize, Clone, ToSchema)]
pub struct CtfSettings {
    pub mock_server_port: u16,
    pub scenario_dir: String,
}

#[derive(Debug, Deserialize, Serialize, Clone, ToSchema)]
pub struct LoggingSettings {
    pub level: String,
    pub json_output: bool,
    pub file_logging: bool,
}

#[derive(Debug, Deserialize, Serialize, Clone, ToSchema)]
pub struct SecuritySettings {
    pub allow_private_ips: bool,
    pub max_payload_size: usize,
    pub api_key: Option<String>,
    pub api_keys: Option<Vec<String>>,
}

lazy_static! {
    pub static ref SETTINGS: ArcSwap<Settings> = ArcSwap::from_pointee(
        load_settings().unwrap_or_else(|_| Settings {
            server: ServerSettings {
                host: "0.0.0.0".into(),
                port: 8080,
                logs_dir: "logs".into(),
                reports_dir: "reports".into(),
            },
            engine: EngineSettings {
                default_timeout_ms: 10000,
                max_redirects: 5,
                user_agent: "Auth-Gates-Analyzer/1.0".into(),
                connection_pool_size: 100,
                pool_max_idle_per_host: 10,
                pool_idle_timeout_secs: 90,
                tcp_keepalive_secs: 60,
                connection_verbose: false,
            },
            ml: MlSettings {
                latency_sigma: 2.0,
                size_sigma: 2.0,
                status_sigma: 3.0,
                window_size: 50,
                ewma_alpha: 0.3,
            },
            report: ReportSettings {
                output_dir: "reports".into(),
                max_reports: 100,
                auto_generate: true,
            },
            ctf: CtfSettings {
                mock_server_port: 9090,
                scenario_dir: "scenarios".into(),
            },
            security: SecuritySettings {
                allow_private_ips: false,
                max_payload_size: 1048576,
                api_key: None,
                api_keys: None,
            },
            logging: LoggingSettings {
                level: "info".into(),
                json_output: false,
                file_logging: false,
            },
        })
    );
}

pub fn get_settings() -> Arc<Settings> {
    SETTINGS.load_full()
}

pub fn update_settings(new_settings: Settings) {
    SETTINGS.store(Arc::new(new_settings));
}

fn load_settings() -> Result<Settings, config::ConfigError> {
    let s = config::Config::builder()
        .add_source(config::File::with_name("config").required(false))
        .add_source(config::Environment::with_prefix("AUTH_GATES").separator("__"))
        .build()?;

    s.try_deserialize()
}

#[derive(Parser, Debug, Clone)]
#[command(author, version, about, long_about = None)]
pub struct Args {
    /// Target URL
    #[arg(short, long)]
    pub url: Option<String>,

    /// HTTP Method (GET, POST, etc.)
    #[arg(short, long, default_value = "GET")]
    pub method: String,

    /// Request body
    #[arg(short, long)]
    pub body: Option<String>,

    /// Custom headers in JSON format (e.g. '{"X-API-Key":"abc"}')
    #[arg(long)]
    pub headers: Option<String>,

    /// Load phase configuration from JSON file
    #[arg(long)]
    pub phases: Option<String>,

    /// Load full target configuration from JSON file
    #[arg(short, long)]
    pub config: Option<String>,

    /// Authentication (Bearer token, API key, etc.)
    #[arg(long)]
    pub auth_type: Option<String>,

    /// Authentication value
    #[arg(long)]
    pub auth_val: Option<String>,

    /// Start in server mode (web API for dashboard)
    #[arg(long, default_value_t = false)]
    pub server: bool,

    /// Dry run: validate configuration without executing targets
    #[arg(long, default_value_t = false)]
    pub dry_run: bool,

    /// Output format (text, json, table)
    #[arg(long, default_value = "text")]
    pub format: String,

    /// Save final report to file
    #[arg(short, long)]
    pub output: Option<String>,

    /// Compare two reports and show delta
    #[arg(long, num_args = 2, value_names = ["OLD", "NEW"])]
    pub compare: Option<Vec<String>>,
}

pub fn parse_config(args: Args) -> anyhow::Result<TargetConfig> {
    if let Some(config_path) = args.config {
        let content = fs::read_to_string(config_path)?;
        let json: Value = serde_json::from_str(&content)?;

        let url = json["url"].as_str().unwrap_or("").to_string();
        let protocol = if url.starts_with("ws") {
            Protocol::WebSocket
        } else {
            Protocol::Http
        };

        return Ok(TargetConfig {
            name: json["name"].as_str().unwrap_or("Target").to_string(),
            protocol,
            url,
            method: Method::from_bytes(json["method"].as_str().unwrap_or("GET").as_bytes())?,
            auth: parse_auth_json(&json["auth"]),
            custom_headers: parse_headers_json(&json["headers"]),
            body: json["body"].as_str().map(|s| s.to_string()),
            evasion_profile: parse_evasion_profile(&json["evasion_profile"]),
            phases: parse_phases_json(&json["phases"]),
            pre_test_login: None,
        });
    }

    // Manual CLI args override
    let url = args
        .url
        .ok_or_else(|| anyhow::anyhow!("URL is required if --config is not provided"))?;
    let protocol = if url.starts_with("ws") {
        Protocol::WebSocket
    } else {
        Protocol::Http
    };
    let method = Method::from_bytes(args.method.to_uppercase().as_bytes())?;

    let mut custom_headers = HashMap::new();
    if let Some(h_json) = args.headers {
        let h_val: Value = serde_json::from_str(&h_json)?;
        if let Some(obj) = h_val.as_object() {
            for (k, v) in obj {
                custom_headers.insert(k.clone(), v.as_str().unwrap_or("").to_string());
            }
        }
    }

    let auth = if let Some(at) = args.auth_type {
        match at.to_lowercase().as_str() {
            "bearer" => AuthMethod::Bearer(args.auth_val.unwrap_or_default()),
            "cookie" => AuthMethod::Cookie(args.auth_val.unwrap_or_default()),
            _ => AuthMethod::None,
        }
    } else {
        AuthMethod::None
    };

    let phases = if let Some(p_path) = args.phases {
        let content = fs::read_to_string(p_path)?;
        parse_phases_json(&serde_json::from_str(&content)?)
    } else {
        vec![
            PhaseConfig {
                label: "Warmup".into(),
                count: 10,
                concurrency: 2,
            },
            PhaseConfig {
                label: "Standard".into(),
                count: 50,
                concurrency: 10,
            },
        ]
    };

    Ok(TargetConfig {
        name: "CLI Target".into(),
        protocol,
        url,
        method,
        auth,
        custom_headers,
        body: args.body,
        evasion_profile: EvasionProfile::None,
        phases,
        pre_test_login: None,
    })
}

fn parse_evasion_profile(val: &Value) -> EvasionProfile {
    match val.as_str().unwrap_or("None") {
        "FastMutation" => EvasionProfile::FastMutation,
        "AdvancedStealth" => EvasionProfile::AdvancedStealth,
        _ => EvasionProfile::None,
    }
}

fn parse_auth_json(val: &Value) -> AuthMethod {
    if val.is_null() {
        return AuthMethod::None;
    }
    AuthMethod::None
}

fn parse_headers_json(val: &Value) -> HashMap<String, String> {
    let mut map = HashMap::new();
    if let Some(obj) = val.as_object() {
        for (k, v) in obj {
            map.insert(k.clone(), v.as_str().unwrap_or("").to_string());
        }
    }
    map
}

fn parse_phases_json(val: &Value) -> Vec<PhaseConfig> {
    let mut vec = Vec::new();
    if let Some(arr) = val.as_array() {
        for item in arr {
            vec.push(PhaseConfig {
                label: item["label"].as_str().unwrap_or("Phase").to_string(),
                count: item["count"].as_u64().unwrap_or(0),
                concurrency: item["concurrency"].as_u64().unwrap_or(1) as usize,
            });
        }
    }
    vec
}
