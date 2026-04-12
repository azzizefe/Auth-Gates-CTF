pub mod http;
pub mod templates;
pub mod evasion;

#[cfg(test)]
mod tests;

pub use http::{PayloadMutator, EvasionTechnique};
pub use templates::{TemplateLibrary, PayloadCategory, PayloadTemplate};
pub use evasion::AdvancedMutator;

use utoipa::ToSchema;

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize, PartialEq, Eq, ToSchema)]
pub enum EvasionProfile {
    None,
    FastMutation,
    AdvancedStealth,
}

impl Default for EvasionProfile {
    fn default() -> Self {
        Self::None
    }
}
