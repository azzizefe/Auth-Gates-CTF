use std::collections::HashMap;
use std::sync::RwLock;
use lazy_static::lazy_static;
use crate::ctf::{ScenarioProgress, Scenario};

lazy_static! {
    pub static ref PROGRESS: RwLock<HashMap<String, ScenarioProgress>> = RwLock::new(HashMap::new());
    pub static ref SCENARIOS: RwLock<HashMap<String, Scenario>> = RwLock::new(HashMap::new());
}

pub fn initialize_scenarios() {
    let mut lock = SCENARIOS.write().unwrap();
    
    // Scenario 1: Rate Limit Discovery
    lock.insert("s01".to_string(), Scenario {
        id: "s01".to_string(),
        title: "Rate Limit Discovery".to_string(),
        category: crate::ctf::ScenarioCategory::RateLimiting,
        difficulty: crate::ctf::Difficulty::Beginner,
        description: "A production endpoint is showing signs of aggressive rate limiting. Your goal is to map the bucket size and replenishment rate.".to_string(),
        hints: vec![
            crate::ctf::Hint { id: "h1".to_string(), text: "Look for the 'Retry-After' header when you get a 429.".to_string(), penalty: 50 },
        ],
        steps: vec![
            crate::ctf::Step { order: 1, instruction: "Establish a baseline: Trigger a 429 status code.".to_string(), expected_action: "trigger_429".to_string(), hint_id: None },
            crate::ctf::Step { order: 2, instruction: "Calculate window: Successfully predict the replenish time.".to_string(), expected_action: "predict_window".to_string(), hint_id: Some("h1".to_string()) },
        ],
        points: 500,
    });

    // Scenario 2: JWT Weak Verification
    lock.insert("s02".to_string(), Scenario {
        id: "s02".to_string(),
        title: "The Ghost Signature".to_string(),
        category: crate::ctf::ScenarioCategory::Jwt,
        difficulty: crate::ctf::Difficulty::Intermediate,
        description: "An authentication service might be vulnerable to signature stripping. Can you bypass the auth check?".to_string(),
        hints: vec![
            crate::ctf::Hint { id: "h2".to_string(), text: "Try changing the 'alg' header to 'none'.".to_string(), penalty: 100 },
        ],
        steps: vec![
            crate::ctf::Step { order: 1, instruction: "Extract a valid JWT from the /login endpoint.".to_string(), expected_action: "capture_jwt".to_string(), hint_id: None },
            crate::ctf::Step { order: 2, instruction: "Modify and replay: Access /admin without a signature.".to_string(), expected_action: "bypass_signature".to_string(), hint_id: Some("h2".to_string()) },
        ],
        points: 750,
    });
}

pub fn start_scenario(id: &str) -> Option<ScenarioProgress> {
    let scenarios = SCENARIOS.read().unwrap();
    if scenarios.contains_key(id) {
        let mut progress = PROGRESS.write().unwrap();
        let new_p = ScenarioProgress {
            scenario_id: id.to_string(),
            completed_steps: vec![],
            hints_used: vec![],
            score: scenarios[id].points,
            is_finished: false,
        };
        progress.insert(id.to_string(), new_p.clone());
        Some(new_p)
    } else {
        None
    }
}

pub fn complete_step(scenario_id: &str, step_index: u32) {
    if let Ok(mut progress) = PROGRESS.write() {
        if let Some(p) = progress.get_mut(scenario_id) {
            if !p.completed_steps.contains(&step_index) {
                p.completed_steps.push(step_index);
                
                // Check if all steps done
                if let Ok(scenarios) = SCENARIOS.read() {
                    if let Some(s) = scenarios.get(scenario_id) {
                        if p.completed_steps.len() == s.steps.len() {
                            p.is_finished = true;
                        }
                    }
                }
            }
        }
    }
}
