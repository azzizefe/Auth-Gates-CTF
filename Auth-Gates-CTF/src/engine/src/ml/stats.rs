pub fn mean(data: &[f64]) -> f64 {
    if data.is_empty() { return 0.0; }
    data.iter().sum::<f64>() / data.len() as f64
}

pub fn std_dev(data: &[f64]) -> f64 {
    let m = mean(data);
    if data.len() < 2 { return 0.0; }
    let variance = data.iter().map(|&v| (v - m).powi(2)).sum::<f64>() / (data.len() - 1) as f64;
    variance.sqrt()
}

pub fn z_score(value: f64, mean: f64, std: f64) -> f64 {
    if std == 0.0 { return 0.0; }
    (value - mean).abs() / std
}

pub fn ewma(data: &[f64], alpha: f64) -> Vec<f64> {
    let mut result = Vec::with_capacity(data.len());
    if data.is_empty() { return result; }
    
    let mut current = data[0];
    result.push(current);
    
    for &val in data.iter().skip(1) {
        current = alpha * val + (1.0 - alpha) * current;
        result.push(current);
    }
    result
}

pub fn rolling_window(data: &[f64], window: usize) -> Vec<Vec<f64>> {
    let mut result = Vec::new();
    if data.len() < window { return result; }
    
    for i in 0..=(data.len() - window) {
        result.push(data[i..i+window].to_vec());
    }
    result
}
