use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::sync::{Arc, RwLock};
use lazy_static::lazy_static;
use reqwest::Client;
use crate::analyzer::{TargetConfig, ReqResult};

pub mod http_prober;
pub mod graphql_prober;
pub mod grpc_prober;
pub mod websocket_prober;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProbeResult {
    pub success: bool,
    pub status: u16,
    pub latency_ms: f64,
    pub findings: Vec<String>,
    pub metadata: HashMap<String, String>,
}

#[async_trait]
/// Core trait for any security prober plugin.
pub trait Prober: Send + Sync {
    /// Unique identifier for the plugin (e.g., "http", "graphql").
    fn name(&self) -> &str;
    /// Brief explanation of what the plugin tests.
    fn description(&self) -> &str;
    /// Recommended JSON configuration structure.
    fn default_config(&self) -> Value;
    /// Executes the actual probing logic.
    async fn probe(&self, config: &TargetConfig, client: &Client) -> anyhow::Result<ReqResult>;
}

/// A thread-safe container that manages the availability of security plugins.
pub struct PluginRegistry {
    plugins: RwLock<HashMap<String, Arc<dyn Prober>>>,
}

lazy_static! {
    /// Global registry of all built-in and dynamically loaded plugins.
    pub static ref REGISTRY: PluginRegistry = {
        let registry = PluginRegistry::new();
        registry.register(Arc::new(http_prober::HttpProber::new()));
        registry.register(Arc::new(graphql_prober::GraphQLProber::new()));
        registry.register(Arc::new(grpc_prober::GrpcProber::new()));
        registry.register(Arc::new(websocket_prober::WebSocketProber::new()));
        registry
    };
}

impl PluginRegistry {
    /// Creates a new empty registry.
    pub fn new() -> Self {
        Self {
            plugins: RwLock::new(HashMap::new()),
        }
    }

    /// Adds a plugin instance to the registry.
    pub fn register(&self, prober: Arc<dyn Prober>) {
        if let Ok(mut lock) = self.plugins.write() {
            lock.insert(prober.name().to_string(), prober);
        }
    }

    /// Retrieves a plugin by its unique name.
    pub fn get(&self, name: &str) -> Option<Arc<dyn Prober>> {
        if let Ok(lock) = self.plugins.read() {
            lock.get(name).cloned()
        } else {
            None
        }
    }

    /// Returns metadata for all currently registered plugins.
    pub fn list(&self) -> Vec<PluginMeta> {
        if let Ok(lock) = self.plugins.read() {
            lock.values()
                .map(|p| PluginMeta {
                    name: p.name().to_string(),
                    description: p.description().to_string(),
                })
                .collect()
        } else {
            vec![]
        }
    }
}

#[derive(Serialize, Deserialize)]
pub struct PluginMeta {
    pub name: String,
    pub description: String,
}
