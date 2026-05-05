use serde::{Serialize, Deserialize};
use crate::report::{FinalReport, LiveUpdate};
use crate::ml::Severity;
use tokio::sync::broadcast;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", content = "data")]
pub enum AppEvent {
    ScanStarted { 
        scan_id: String, 
        target_url: String 
    },
    ScanCompleted { 
        scan_id: String, 
        findings_count: usize 
    },
    AnomalyDetected { 
        metric: String, 
        score: f64, 
        severity: Severity 
    },
    RateLimitHit { 
        url: String, 
        status_code: u16, 
        retry_after: Option<String> 
    },
    WafDetected { 
        provider: String, 
        confidence: u8 
    },
    ReportGenerated { 
        report_id: String, 
        path: String 
    },
    TokenCaptured { 
        token_type: String, 
        url: String 
    },
    LiveUpdate(LiveUpdate),
    FinalReport(FinalReport),
    Log { msg: String, level: String },
}

pub struct EventBus {
    tx: broadcast::Sender<AppEvent>,
}

impl EventBus {
    pub fn new() -> Self {
        let (tx, _) = broadcast::channel(1024);
        Self { tx }
    }

    pub fn subscribe(&self) -> broadcast::Receiver<AppEvent> {
        self.tx.subscribe()
    }

    pub fn emit(&self, event: AppEvent) {
        let _ = self.tx.send(event);
    }
}

impl Default for EventBus {
    fn default() -> Self {
        Self::new()
    }
}
