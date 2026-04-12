# 🧠 Smart Security: Identifying Outliers with Statistical ML

Security scanning is often a game of "searching for needles in haystacks." Traditional tools look for specific signatures—a 403 status code, a specific error string, or a 429 "Too Many Requests" header. But what if the defense is more subtle? What if the server just starts slowing down, or the response sizes change slightly?

Auth-Gates-CTF addresses this with its built-in **Statistical Anomaly Detection Engine**.

## Beyond Signatures: The Case for Behavioral Analysis
Modern WAFs (Web Application Firewalls) are evolving. Instead of blocking you outright, they might:
-   **Artificially inflate latency** to "tar-pit" your scanner.
-   **Serve slightly different content** (e.g., a CAPTCHA page) instead of a hard error.
-   **Rate-limit only specific resources** while allowing others.

If your tool only looks for status codes, you'll miss these subtle cues.

## The Auth-Gates Approach
We use two core statistical models to identify behavior shifts in real-time.

### 1. The Z-Score (The Distance from Normal)
In statistics, the Z-Score represents how many standard deviations ($ \sigma $) an element is from the mean ($ \mu $). In Auth-Gates, we use this to monitor **Latency** in real-time.

-   **Formula**: $z = \frac{(x - \mu)}{\sigma}$
-   **Why it works**: Network latency is never perfectly flat, but it usually follows a distribution. A sudden spike might be a fluke, but a sequence of high Z-Score readings is a strong indicator of "Adaptive Rate Limiting."
-   **Practical Case**: A WAF might not block you, but it might inject a 500ms delay into every 10th request to slow down your scanner. Our Z-Score detector picks this up immediately, tagging those specific requests as anomalies.

### 2. EWMA (Sensitivity to Shifting Baselines)
Exponentially Weighted Moving Average (EWMA) is a moving average that applies weighting factors which decrease exponentially. It gives much more importance to recent observations while still not discarding older observations entirely.

-   **Formula**: $S_t = \alpha \cdot Y_t + (1 - \alpha) \cdot S_{t-1}$
-   **The $\alpha$ Factor**: We allow users to tune the "alpha" (sensitivity) via the dashboard. A higher alpha makes the engine react instantly to sudden changes (like a backend server crashing), whereas a lower alpha identifies long-term "drift" in performance.
-   **Practical Case**: Many CDNs (like Cloudflare) use "sliding window" limits. Your baseline for the first minute might be 100 RPS, but the server might tighten that to 50 RPS in the second minute. EWMA helps Auth-Gates adapt its "normal" expectation so it doesn't trigger false positives as conditions shift.

## The "Rolling Window" Advantage
To keep our calculations efficient and relevant, we use a **Rolling Window** (default: 100 samples). This means our "mean" and "standard deviation" are always calculated based on the *most recent* traffic. If the target server's baseline performance changes over time, our model recovers and "re-learns" the new normal automatically.

```rust
// A simplified look at our Anomaly Engine
pub struct AnomalyStats {
    window: VecDeque<f64>,
    max_size: usize,
}

impl AnomalyStats {
    pub fn add_sample(&mut self, val: f64) -> AnomalyResult {
        self.window.push_back(val);
        if self.window.len() > self.max_size {
            self.window.pop_front();
        }
        
        let mean = self.calculate_mean();
        let std_dev = self.calculate_std_dev(mean);
        let z_score = (val - mean) / std_dev;
        
        AnomalyResult {
            score: z_score.abs(),
            is_anomaly: z_score.abs() > 3.0, // 3-sigma threshold
        }
    }
}
```

## Real-time Telemetry via WebSockets
Because the engine is written in Rust, we can perform these calculations for every single request—even at 10,000+ RPS—without introducing any measurable delay into the probing loop. The results are instantly pushed to the **Cyberdeck Dashboard** via WebSockets as `AnomalyEvent` packets. On the UI, these appear as sudden red spikes on the live timeline, allowing an operator to stop or slow down the scan before a hard block occurs.

## Conclusion
Security tools shouldn't just be "blind hammers." By incorporating statistical machine learning, Auth-Gates-CTF provides a "brain" that can sense when a target is pushing back, allowing researchers to adapt their strategy in real-time and find the exact boundaries of a system's defense.

---
*Next up: We'll talk about the design philosophy of our "Cyberdeck" aesthetics and the modular CTF platform.*
