use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Scenario {
    pub id: String,
    pub title: String,
    pub category: ScenarioCategory,
    pub difficulty: Difficulty,
    pub description: String,
    pub hints: Vec<Hint>,
    pub steps: Vec<Step>,
    pub points: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum ScenarioCategory {
    RateLimiting,
    Jwt,
    Replay,
    Waf,
    GraphQL,
    WebSocket,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Difficulty {
    Beginner,
    Intermediate,
    Advanced,
    Expert,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Step {
    pub order: u32,
    pub instruction: String,
    pub expected_action: String,
    pub hint_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Hint {
    pub id: String,
    pub text: String,
    pub penalty: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScenarioProgress {
    pub scenario_id: String,
    pub completed_steps: Vec<u32>,
    pub hints_used: Vec<String>,
    pub score: u32,
    pub is_finished: bool,
}

pub mod progress;
pub mod mock_server;
