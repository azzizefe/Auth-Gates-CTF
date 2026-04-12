use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
use std::sync::{Arc, Mutex};
use std::time::{SystemTime, UNIX_EPOCH};
use lazy_static::lazy_static;
use csv::Writer;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct TelemetryRecord {
    pub timestamp: u64,
    pub url: String,
    pub status_code: u16,
    pub latency_ms: f64,
    pub response_size: usize,
    pub waf_triggered: bool,
}

pub struct TelemetryBuffer {
    records: VecDeque<TelemetryRecord>,
    max_capacity: usize,
}

impl TelemetryBuffer {
    pub fn new(max_capacity: usize) -> Self {
        Self {
            records: VecDeque::with_capacity(max_capacity),
            max_capacity,
        }
    }

    pub fn push(&mut self, record: TelemetryRecord) {
        if self.records.len() >= self.max_capacity {
            self.records.pop_front();
        }
        self.records.push_back(record);
    }

    pub fn get_all(&self) -> Vec<TelemetryRecord> {
        self.records.iter().cloned().collect()
    }

    pub fn export_json(&self) -> String {
        serde_json::to_string(&self.get_all()).unwrap_or_else(|_| "[]".to_string())
    }

    pub fn export_csv(&self) -> Result<String, Box<dyn std::error::Error>> {
        let mut wtr = Writer::from_writer(vec![]);
        for record in &self.records {
            wtr.serialize(record)?;
        }
        let data = String::from_utf8(wtr.into_inner()?)?;
        Ok(data)
    }

    pub fn get_stats(&self) -> serde_json::Value {
        let count = self.records.len();
        if count == 0 {
            return serde_json::json!({ "count": 0 });
        }
        
        let avg_latency = self.records.iter().map(|r| r.latency_ms).sum::<f64>() / count as f64;
        let waf_count = self.records.iter().filter(|r| r.waf_triggered).count();
        
        serde_json::json!({
            "count": count,
            "avg_latency_ms": avg_latency,
            "waf_count": waf_count,
            "last_timestamp": self.records.back().map(|r| r.timestamp).unwrap_or(0)
        })
    }
}

lazy_static! {
    pub static ref TELEMETRY: Arc<Mutex<TelemetryBuffer>> = Arc::new(Mutex::new(TelemetryBuffer::new(10000)));
}

pub fn record_request(url: &str, status: u16, latency_ms: f64, size: usize, waf: bool) {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();

    let record = TelemetryRecord {
        timestamp: now,
        url: url.to_string(),
        status_code: status,
        latency_ms,
        response_size: size,
        waf_triggered: waf,
    };

    if let Ok(mut buffer) = TELEMETRY.lock() {
        buffer.push(record);
    }
}
