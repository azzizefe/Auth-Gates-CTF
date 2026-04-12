# 🔬 Teknik Derinlik (Technical Depth)

Auth-Gates-CTF projesi, sadece bir sızma testi aracı değil, aynı zamanda hız sınırlama (rate limiting) algoritmalarını anlamak ve atlatmak (bypass) için tasarlanmış kapsamlı bir güvenlik laboratuvarıdır. Bu belge, sistemin teknik mimarisini, güvenlik yeteneklerini ve savunma mekanizmalarını derinlemesine açıklar.

---

## 🛡️ Güvenlik Analizi Sağlamlığı (Security Analysis Robustness)

Sistem, modern Web Uygulama Güvenlik Duvarlarını (WAF) ve yük dengeleyicileri (Load Balancer) gerçek zamanlı olarak tanımlayabilen gelişmiş sezgisellere sahiptir.

### Desteklenen WAF İmzaları (Detected Signatures)

Motor, her yanıtta aşağıdaki imzaları tarar:

| WAF Sağlayıcı | Tespit Yöntemi (Headers/Body) |
| :--- | :--- |
| **Cloudflare** | `CF-Ray` header, "cloudflare" body text, "ray id" pattern |
| **AWS WAF** | `x-amzn-waf` header, "awswaf" body text |
| **Akamai** | `ak-grn` header, "akamai" body text |
| **Sucuri** | `x-sucuri-id` header, "sucuri" body text |
| **Imperva/Incapsula** | `x-iinfo` header, "incapsula" body text |
| **F5 BIG-IP** | `x-csh-trace` header, "f5" body text |
| **ModSecurity** | `x-mod-security` header, "mod_security" body text |
| **Citrix NetScaler** | `ns_af`, `citrix_ns_id` headers |
| **Varnish/Fastly** | `x-varnish`, `fastly-ssl` headers |

### Gelişmiş Özellikler
-   **Akıllı Başlık Analizi**: Sadece durum kodlarını (status code) değil, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After` gibi standart dışı hız sınırlama başlıklarını da ayrıştırır ve telemetri verisine dahil eder.
-   **Login-then-Test Akışı**: Kimlik doğrulama gerektiren endpoint'ler için otomatik "login" desteği sunar. Başarılı login sonrası dönen JSON'dan `token`, `accessToken` veya `data.token` bilgisini ayıklayıp, ana test döngüsüne otomatik olarak enjekte eder.
-   **Hata Toleransı**: Ağ kesintileri veya TLS hataları durumunda motorun çökmesini önleyen sağlam (robust) bir asenkron hata yakalama mimarisi kullanılır.


---

## 🏗️ Mimari Kararlar (Architectural Decisions)

Platformun her bileşeni, yüksek performans ve asgari gecikme süresi hedeflenerek seçilmiştir.

### 1. Neden Rust?
-   **Bellek Güvenliği (Memory Safety)**: Sızma testi araçlarında sık rastlanan bellek sızıntılarını (memory leaks) önlemek için Rust'ın mülkiyet (ownership) modeli tercih edilmiştir.
-   **Yüksek Performans**: C/C++ seviyesinde çalışma hızı sağlarken, paralel işlemler (concurrency) için güvenli bir ortam sunar.

### 2. Tokio ve Asenkron Mimari
-   Problar arası bekleme sürelerini minimize etmek ve tek bir işlemci çekirdeğinde binlerce eş zamanlı (concurrent) bağlantıyı yönetmek için `Tokio` asenkron çalışma zamanı (runtime) kullanılmıştır.
-   **Semaphore Kontrolü**: Motor, hedefe aşırı yük binmesini önlemek ve testi stabil tutmak için her fazda (phase) ayarlanabilir bir `Semaphore` mekanizması ile eş zamanlılığı sınırlar.

### 3. WebSocket Telemetrisi
-   Anlık veri görselleştirmesi için geleneksel HTTP Polling yerine çift taraflı (bidirectional) WebSocket iletişimi kullanılmıştır. Motor tarafından üretilen her `LiveUpdate` paketi, Dashboard'a milisaniyeler içinde ulaşır.

---

## 💥 Başarılı İstismar (Successful Exploitation)

Tool, siber güvenlik araştırmacılarına şu senaryolarda başarılı sonuçlar sunar:

-   **Faz Bazlı Eşik Tespiti**: İstek sayısını kademeli olarak artırarak (Adaptive Probing), WAF'ın veya uygulama içi rate limiter'ın tam olarak hangi noktada "429 Too Many Requests" döndürdüğünü saptar.
-   **WebSocket Zafiyetleri**: Birçok WAF, WebSocket trafiğini HTTP kadar sıkı denetlemez. Auth-Gates, WebSocket bağlantıları üzerindeki mesaj hız limitlerini test etmek için özel bir modül içerir.
-   **Bypass Testleri**: Özel başlık (custom header) desteği ile `X-Forwarded-For` veya `X-Real-IP` spoofing denemeleri yapılarak IP tabanlı kısıtlamaların atlatılıp atlatılamayacağı analiz edilebilir.

---

## 🛑 Uygulanan Savunma Mekanizmaları (Implemented Defense Mechanisms)

Proje, sadece saldırmayı değil, korunmayı da öğretir.

### Hız Sınırlama Algoritmaları (Rate Limiting Algorithms)

Dashboard üzerindeki **Playground** modülü, aşağıdaki algoritmaların canlı simülasyonunu sunar:

1.  **Token Bucket (Jeton Kovası)**:
    -   **Çalışma Mantığı**: Sabit bir kapasiteye sahip kovaya belirli aralıklarla "token" eklenir. Her istek bir token tüketir. Kova boşsa istek reddedilir.
    -   **Avantajı**: Kısa süreli trafik patlamalarına (burst) izin verirken uzun vadeli ortalama hızı sınırlar.
2.  **Leaky Bucket (Sızdıran Kova)**:
    -   **Çalışma Mantığı**: Gelen istekler bir kovaya doldurulur ve kovanın altından sabit bir hızla "damlatılır" (işlenir). Kova dolarsa gelen istekler atılır.
    -   **Avantajı**: Trafiği pürüzsüzleştirir (traffic shaping) ve sunucunun her zaman sabit bir yük altında kalmasını sağlar.

### Savunma Stratejileri
-   **Fail-Open / Fail-Closed Analizi**: Telemetri verileri sayesinde, bir sistemin aşırı yük altında güvenliği mi öncelediği (Fail-Closed - 403/429 döndürme) yoksa tüm isteklere izin mi verdiği (Fail-Open - limit aşılsa da 200 döndürme) net bir şekilde görülür.
-   **En İyi Uygulama (Best Practice) Kılavuzları**:
    -   **Heuristic Pattern Matching**: Detecting signature strings in 403/429 response bodies.
    -   **Behavioral Analysis**: Identifying rate-limit triggering patterns (e.g., specific RPS thresholds).

---

## 🧠 Statistical Anomaly Detection Engine

Auth-Gates uses a non-parametric statistical approach to identify security anomalies in real-time without requiring pre-labeled training sets.

### 1. Z-Score (Standard Score)
Used to identify how many standard deviations a data point is from the mean.
-   **Formula**: $z = \frac{(x - \mu)}{\sigma}$
-   **Application**: Detecting burst latency spikes or sudden response size changes.
-   **Threshold**: Defaults to $3\sigma$ for critical alerts.

### 2. EWMA (Exponentially Weighted Moving Average)
Gives more weight to recent data points, making the engine sensitive to sudden shifts in performance.
-   **Formula**: $S_t = \alpha \cdot Y_t + (1 - \alpha) \cdot S_{t-1}$
-   **Sensitivity**: Controlled by $\alpha$ (alpha). A higher $\alpha$ makes the model more reactive to recent changes.

### 3. Rolling Window Analysis
To prevent historical data from skewing current results, the engine uses a sliding window (default: 50 samples). This allows the "baseline" to adapt to shifting network conditions during long audits.

---

## 🔁 Replay Testing Logic

The Replay module evaluates **Token Persistence** and **Context Binding**:
-   **Temporal Replay**: Re-sending the same token after $N$ minutes to check for lack of expiration.
-   **Geographic/IP Replay**: Re-sending the token with spoofed `X-Forwarded-For` headers to verify if sessions are bound to a specific client IP.

---
*Created with ⚡ by Antigravity*
