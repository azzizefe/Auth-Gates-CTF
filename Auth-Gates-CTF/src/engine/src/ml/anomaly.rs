use serde::{Deserialize, Serialize};
use crate::ml::stats;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
/// Represents the severity level of a detected anomaly.
pub enum Severity {
    /// Within normal statistical bounds.
    Normal,
    /// Deviation detected but within moderate levels.
    Warning,
    /// Significant statistical outlier.
    Critical,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
/// The result of an anomaly detection prediction.
pub struct AnomalyResult {
    /// Whether the value is considered a statistical outlier.
    pub is_anomaly: bool,
    /// The calculated Z-Score (standard deviations from mean).
    pub score: f64,
    /// The categorized severity based on the score.
    pub severity: Severity,
}

/// A statistical engine that identifies outliers in telemetry data
/// using Z-Score and EWMA-based baselining.
pub struct AnomalyDetector {
    /// Size of the sliding window for baseline calculation.
    pub window_size: usize,
    /// Number of standard deviations to trigger an anomaly.
    pub threshold_sigma: f64,
    /// Alpha factor for Exponentially Weighted Moving Average.
    pub ewma_alpha: f64,
    baseline_mean: f64,
    baseline_std: f64,
}

impl AnomalyDetector {
    /// Creates a new detector with specific thresholds.
    pub fn new(window: usize, sigma: f64, alpha: f64) -> Self {
        Self {
            window_size: window,
            threshold_sigma: sigma,
            ewma_alpha: alpha,
            baseline_mean: 0.0,
            baseline_std: 0.0,
        }
    }

    /// Calculates the mean and standard deviation from a training set.
    pub fn fit(&mut self, data: &[f64]) {
        if data.len() < 2 { return; }
        self.baseline_mean = stats::mean(data);
        self.baseline_std = stats::std_dev(data);
    }

    /// Predicts if a single value is an anomaly based on the current baseline.
    pub fn predict(&self, value: f64) -> AnomalyResult {
        if self.baseline_std == 0.0 {
            return AnomalyResult {
                is_anomaly: false,
                score: 0.0,
                severity: Severity::Normal,
            };
        }

        let z = stats::z_score(value, self.baseline_mean, self.baseline_std);
        let is_anomaly = z > self.threshold_sigma;
        
        let severity = if z > self.threshold_sigma * 2.0 {
            Severity::Critical
        } else if is_anomaly {
            Severity::Warning
        } else {
            Severity::Normal
        };

        AnomalyResult {
            is_anomaly,
            score: z,
            severity,
        }
    }

    /// Runs prediction on a batch of values.
    pub fn batch_predict(&self, data: &[f64]) -> Vec<AnomalyResult> {
        data.iter().map(|&v| self.predict(v)).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_anomaly_detection() {
        let mut detector = AnomalyDetector::new(10, 3.0, 0.3);
        let normal_data = vec![100.0, 102.0, 98.0, 105.0, 95.0, 100.0, 101.0, 99.0, 103.0, 97.0];
        detector.fit(&normal_data);

        // Test normal value
        let res = detector.predict(102.0);
        assert!(!res.is_anomaly);

        // Test anomaly value (far from mean 100 with small std)
        let res_anomaly = detector.predict(150.0);
        assert!(res_anomaly.is_anomaly);
        assert_eq!(res_anomaly.severity, Severity::Critical);
    }
}
