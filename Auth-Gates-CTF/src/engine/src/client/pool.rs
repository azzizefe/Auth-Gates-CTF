use reqwest::Client;
use std::time::Duration;
use crate::config::Settings;

pub struct ClientFactory;

impl ClientFactory {
    pub fn build(settings: &Settings) -> Client {
        let mut builder = Client::builder()
            .timeout(Duration::from_millis(settings.engine.default_timeout_ms))
            .pool_max_idle_per_host(settings.engine.pool_max_idle_per_host)
            .pool_idle_timeout(Duration::from_secs(settings.engine.pool_idle_timeout_secs))
            .tcp_keepalive(Duration::from_secs(settings.engine.tcp_keepalive_secs))
            .danger_accept_invalid_certs(true) // Default for tool flexibility
            .redirect(reqwest::redirect::Policy::limited(settings.engine.max_redirects))
            .user_agent(&settings.engine.user_agent);

        if settings.engine.connection_verbose {
            builder = builder.connection_verbose(true);
        }

        builder.build().unwrap_or_else(|e| {
            tracing::error!("Failed to build reqwest client: {}", e);
            Client::new()
        })
    }
}
