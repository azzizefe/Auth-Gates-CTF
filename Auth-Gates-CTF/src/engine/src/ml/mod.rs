pub mod stats;
pub mod anomaly;

pub use stats::*;
pub use anomaly::*;

use std::sync::{Arc, Mutex};
use lazy_static::lazy_static;
use crate::telemetry::TELEMETRY;

pub struct MLManager {
    pub latency_detector: AnomalyDetector,
    pub size_detector: AnomalyDetector,
    pub status_detector: AnomalyDetector,
    pub last_trained: chrono::DateTime<chrono::Utc>,
    pub total_anomalies: usize,
    pub recent_anomalies: Vec<AnomalyResultWithMeta>,
}

#[derive(serde::Serialize, Clone, Debug)]
pub struct AnomalyResultWithMeta {
    pub result: AnomalyResult,
    pub metric: String,
    pub value: f64,
    pub timestamp: u64,
}

impl MLManager {
    pub fn new() -> Self {
        Self {
            latency_detector: AnomalyDetector::new(10, 3.0, 0.3),
            size_detector: AnomalyDetector::new(10, 3.0, 0.3),
            status_detector: AnomalyDetector::new(10, 2.0, 0.3), // Lower threshold for status codes
            last_trained: chrono::Utc::now(),
            total_anomalies: 0,
            recent_anomalies: Vec::with_capacity(100),
        }
    }

    pub fn train(&mut self) {
        if let Ok(buffer) = TELEMETRY.lock() {
            let data = buffer.get_all();
            if data.len() < 10 { return; }

            let latencies: Vec<f64> = data.iter().map(|r| r.latency_ms).collect();
            let sizes: Vec<f64> = data.iter().map(|r| r.response_size as f64).collect();
            let statuses: Vec<f64> = data.iter().map(|r| r.status_code as f64).collect();

            self.latency_detector.fit(&latencies);
            self.size_detector.fit(&sizes);
            self.status_detector.fit(&statuses);
            
            self.last_trained = chrono::Utc::now();
        }
    }

    pub fn analyze(&mut self, latency: f64, size: f64, status: u16) -> Vec<AnomalyResultWithMeta> {
        let mut results = Vec::new();
        let now = chrono::Utc::now().timestamp() as u64;

        // Latency
        let lat_res = self.latency_detector.predict(latency);
        if lat_res.is_anomaly {
            results.push(AnomalyResultWithMeta {
                result: lat_res,
                metric: "latency".to_string(),
                value: latency,
                timestamp: now,
            });
        }

        // Size
        let size_res = self.size_detector.predict(size);
        if size_res.is_anomaly {
            results.push(AnomalyResultWithMeta {
                result: size_res,
                metric: "size".to_string(),
                value: size,
                timestamp: now,
            });
        }

        // Status
        let status_res = self.status_detector.predict(status as f64);
        if status_res.is_anomaly {
            results.push(AnomalyResultWithMeta {
                result: status_res,
                metric: "status_code".to_string(),
                value: status as f64,
                timestamp: now,
            });
        }

        for res in &results {
            self.total_anomalies += 1;
            if self.recent_anomalies.len() >= 100 {
                self.recent_anomalies.remove(0);
            }
            self.recent_anomalies.push(res.clone());
        }

        results
    }
}

lazy_static! {
    pub static ref ML_STATE: Arc<Mutex<MLManager>> = Arc::new(Mutex::new(MLManager::new()));
}
