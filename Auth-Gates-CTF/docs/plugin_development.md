# 🔌 Plugin Development Guide

Auth-Gates is designed to be extensible. You can add support for new protocols or specialized security tests by implementing the `Prober` trait.

## The Prober Trait

Every plugin must implement the `Prober` trait defined in `src/engine/src/plugins/mod.rs`:

```rust
#[async_trait]
pub trait Prober: Send + Sync {
    fn name(&self) -> &str;
    fn description(&self) -> &str;
    fn default_config(&self) -> Value;
    async fn probe(&self, config: &TargetConfig, client: &Client) -> anyhow::Result<ReqResult>;
}
```

### Methods:
- **`name()`**: Unique identifier for the plugin (e.g., "graphql").
- **`description()`**: Human-readable description.
- **`default_config()`**: A JSON template of the plugin's configuration.
- **`probe()`**: The main logic. This is where you perform the network request and return a `ReqResult`.

## Example: Creating a Simple Plugin

1. Create a new file `src/engine/src/plugins/my_prober.rs`.
2. Implement the trait:

```rust
use async_trait::async_trait;
use crate::plugins::Prober;
use crate::analyzer::{TargetConfig, ReqResult};
use reqwest::Client;
use serde_json::Value;

pub struct MyProber;

#[async_trait]
impl Prober for MyProber {
    fn name(&self) -> &str { "my-custom-test" }
    
    async fn probe(&self, config: &TargetConfig, client: &Client) -> anyhow::Result<ReqResult> {
        // Custom logic here
        let resp = client.get(&config.url).send().await?;
        // ... build ReqResult ...
    }
}
```

3. Register the plugin in `src/engine/src/plugins/mod.rs`:

```rust
lazy_static! {
    pub static ref REGISTRY: PluginRegistry = {
        let registry = PluginRegistry::new();
        registry.register(Arc::new(http_prober::HttpProber::new()));
        // Add yours here:
        registry.register(Arc::new(my_prober::MyProber::new()));
        registry
    };
}
```

## Best Practices
- **Timeout Management**: Always respect the timeout provided in the `Client` or `TargetConfig`.
- **Finding Generation**: If your plugin detects a vulnerability, add it to the `findings` vector in the `ReqResult`.
- **Thread Safety**: Ensure your struct is `Send + Sync`.

---
*Created with ⚡ by Antigravity*
