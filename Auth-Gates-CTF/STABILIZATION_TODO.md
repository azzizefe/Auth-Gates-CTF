# 🔧 Auth-Gates-CTF Stabilizasyon Görev Listesi

> **Durum:** 102 derleme hatası, 20 uyarı — Sistem çalışmıyor  
> **Hedef:** Tüm bileşenlerin sorunsuz derlenmesi ve stabil çalışması  
> **Tarih:** 2026-05-05

---

## Bölüm 1: Cargo.toml Bağımlılık Düzeltmeleri (KRİTİK)

Bu düzeltmeler yapılmadan diğer hatalar çözülemez.

### 1.1 — `tower-http` eksik feature flag
- [ ] `src/engine/Cargo.toml` → `tower-http` satırına `"limit"` feature ekle:
  ```toml
  tower-http = { version = "0.4", features = ["cors", "limit"] }
  ```
  > **Hata:** `E0432` — `use tower_http::limit::RequestBodyLimitLayer` çözülemiyor

### 1.2 — `utoipa-swagger-ui` axum versiyonu çakışması
- [ ] `src/engine/Cargo.toml` → `utoipa-swagger-ui` özellik flagını axum 0.6 ile uyumlu hale getir:
  ```toml
  utoipa-swagger-ui = { version = "5", features = ["axum"] }
  ```
  > **Hata:** `E0277` — `SwaggerUi → Router From trait` + `axum 0.6 vs 0.7 çakışması` (server.rs:112)
  > **Not:** `utoipa-swagger-ui v5`, axum 0.7 kullanıyor ama proje axum 0.6'da. Ya swagger-ui versiyonunu `v4` yap ya da axum'u `0.7`ye yükselt. Bu karar tasarımsal.
- [ ] `cargo tree -i axum` komutuyla çift axum versiyonunu doğrula ve çakışmayı gider

### 1.3 — `lazy_static` macro import eksik
- [ ] `src/engine/src/config.rs` → `use lazy_static::lazy_static;` ekle (satır 1 civarı)
  > **Hata:** `cannot find macro lazy_static in this scope` (config.rs:82)

---

## Bölüm 2: Eksik `use` Import İfadeleri

### 2.1 — `server.rs` eksik importlar
- [ ] `server.rs` → `use crate::storage::Repository;` ekle (en üste)
  > **Hata:** `E0599` — `save`, `list`, `get`, `delete` methodları `Arc<JsonFileRepository>` üzerinde bulunamıyor (~20 hata)
- [ ] `server.rs` → `use crate::analyzer::{Protocol, PhaseConfig};` import et (satır 80)
  > **Hata:** `E0425` — `Protocol` ve `PhaseConfig` bulunamıyor

### 2.2 — `auth.rs` eksik importlar
- [ ] `auth.rs` → Dosya başına ekle:
  ```rust
  use http::{HeaderMap, HeaderName, HeaderValue};
  ```
  > **Hata:** `E0425/E0433` — `HeaderMap`, `HeaderName`, `HeaderValue` bulunamıyor (auth.rs:15-18)

### 2.3 — `waf/bypass.rs` eksik importlar
- [ ] `waf/bypass.rs` → Dosya başına ekle:
  ```rust
  use serde::{Serialize, Deserialize};
  use reqwest::Client;
  use std::time::{Duration, Instant};
  ```
  > **Hata:** 8x `Serialize/Deserialize` derive bulunamıyor + `Client`, `Duration`, `Instant` bulunamıyor

### 2.4 — `analyzer.rs` eksik import
- [ ] `analyzer.rs` → `use crate::storage::Repository;` ekle
  > **Hata:** `E0599` — `repos.scans.save()` ve `repos.reports.save()` bulunamıyor (satır 501, 504)

### 2.5 — `commands/report.rs` eksik import
- [ ] `commands/report.rs` → `use crate::storage::Repository;` ekle
  > **Hata:** `E0599` — `self.repos.reports.save(report)` bulunamıyor (satır 34)

### 2.6 — `config.rs` → `SETTINGS` bulunamıyor
- [ ] `config.rs` → `lazy_static!` bloğu düzeltildikten sonra `SETTINGS` değişkeni scope'a girecek (Bölüm 1.3 ile çözülür)
  > **Hata:** `E0425` — `SETTINGS` bulunamıyor (config.rs:87, 91)

---

## Bölüm 3: Eksik Derive Makroları (Struct'lar)

### 3.1 — `storage/targets.rs` → `Target` struct
- [ ] `Target` struct'ına derive ekle:
  ```rust
  #[derive(Debug, Clone, Serialize, Deserialize)]
  pub struct Target { ... }
  ```
  > **Hata:** `E0277` — `Serialize/Deserialize` eksik (targets.rs:7) + `Clone` eksik (server.rs:1038)

### 3.2 — `storage/scan_history.rs` → `ScanRecord` struct
- [ ] `ScanRecord` struct'ına derive ekle:
  ```rust
  #[derive(Debug, Clone, Serialize, Deserialize)]
  pub struct ScanRecord { ... }
  ```
  > **Hata:** `E0277` — `Serialize/Deserialize` eksik (scan_history.rs:9)
  > **Not:** `use serde::{Serialize, Deserialize};` dosyada zaten var ama derive uygulanmamış

### 3.3 — `waf/bypass.rs` → Tüm struct/enum'lar
- [ ] `BypassPayload`, `BypassResult`, `BypassReport`, `BypassRequest` struct'larına derive doğru uygulandığından emin ol
  > Bölüm 2.3'teki import düzeltmesiyle çözülecek

---

## Bölüm 4: Tip Uyumsuzlukları ve API Hataları

### 4.1 — `server.rs` → duplicate fonksiyon tanımı
- [ ] `get_integrations_config` fonksiyonu iki kez tanımlanmış (satır 876 ve 1093). Birini sil.
  > **Hata:** `E0428` — `get_integrations_config` redefined

### 4.2 — `server.rs` → `AppState.tx` alanı yok
- [ ] `state.tx` referanslarını `state.event_bus` ile değiştir (satır 779, 787, 799)
  > **Hata:** `E0609` — `no field tx on type AppState`, mevcut alanlar: `event_bus`, `repos`, `executor`, `scan_semaphore`, `queued_scans`

### 4.3 — `server.rs` → `RuntimeMetrics` eksik methodlar
- [ ] `metrics.active_tasks_count()` ve `metrics.budget_forced_yield_count()` çağrılarını düzelt veya kaldır (satır 237, 240)
  > **Hata:** `E0599` — Bu methodlar mevcut `tokio` versiyonunda olmayabilir. Tokio versiyonuna uygun metrikleri kullan.

### 4.4 — `server.rs` → `Response` tip uyumsuzlukları
- [ ] Rapor endpoint'lerinde (`get_report_html`, `get_report_markdown`, `get_report_sarif`, `get_report_json`, vb.) `.into_response()` kullanımlarını düzelt
  > **Hata:** `E0308` — `Response<Body>` vs `Response<UnsyncBoxBody<Bytes, Error>>` uyumsuzluğu (satır 633, 652, 671, 690, 948, 967, 986)
  > **Çözüm:** Tüm dalları `.into_response()` ile bitir, tutarsız return tiplerini gider

### 4.5 — `server.rs` → Tip çıkarım hataları
- [ ] `Json(list)` kullanımlarına tip annotation ekle: `Json::<Vec<_>>(list)` (satır 617, 998, 1016, 1026)
  > **Hata:** `E0282` — `cannot infer type`
- [ ] `e.to_string()` kullanımlarına tip annotation ekle (satır 314, 618, 637, 656, 675, 694, 952, 971, 990, 999, 1040, 1052)
  > **Çözüm:** `String::from(e.to_string())` veya error handler'ı ayır

### 4.6 — `server.rs` → `run_target` return tipi uyumsuzluğu
- [ ] `run_target` fonksiyonunda erken return `.into_response()` ile son return `Json(...)` karışıyor (satır 368)
  > **Çözüm:** Son satırı da `.into_response()` ile sarmalayarak tutarlı hale getir:
  ```rust
  Json(RunTargetResponse { ... }).into_response()
  ```

### 4.7 — `server.rs` → `validate()` methodu bulunamıyor
- [ ] `payload.config.validate()` çağrısı düzelt (satır 311)
  > **Hata:** `E0599` — `TargetConfig` struct'ı `Validate` trait'ini implement etmiyor
  > **Çözüm:** `analyzer.rs`'deki `TargetConfig`'e `#[derive(Validate)]` ekle veya validator attribute'ları düzelt (Bölüm 5.1)

### 4.8 — `server.rs` → `add_target` response
- [ ] `(StatusCode::CREATED, Json(t)).into_response()` çalışmıyor çünkü `Target` Serialize implement etmiyor
  > Bölüm 3.1 ile çözülecek

### 4.9 — `server.rs` → RateLimitLayer Clone trait
- [ ] `RateLimitLayer::new(...)` ile `.layer()` kullanımı Clone sorunu veriyor (satır 121, 122, 148, 149)
  > **Hata:** `E0277` — `RateLimit<Route<_>>: Clone` karşılanmıyor
  > **Çözüm:** `tower::ServiceBuilder` ile `.layer()` kullan veya rate limit yaklaşımını değiştir

### 4.10 — `server.rs` → Handler trait çakışması (axum 0.6 vs 0.7)
- [ ] `waf_bypass`, `add_target`, `update_target` handler fonksiyonları axum versiyon çakışması nedeniyle Handler trait'ini karşılamıyor (satır 151, 178, 180)
  > **Kök Neden:** `utoipa-swagger-ui v5` axum 0.7 çekiyor ama proje axum 0.6 kullanıyor
  > **Çözüm:** Bölüm 1.2'deki çözümle giderilecek

---

## Bölüm 5: Validator ve Analiz Hataları

### 5.1 — `analyzer.rs` → validator attribute hataları
- [ ] `#[validate(custom = "validate_target_url")]` söz dizimini düzelt (satır 44)
  > **Hata:** `Unexpected type string` → validator v0.18 closure syntax kullanır:
  ```rust
  #[validate(custom(function = validate_target_url))]
  ```
- [ ] `#[validate(recursive)]` → `#[validate(nested)]` olarak değiştir (satır 52)
  > **Hata:** `Unknown field: recursive`

### 5.2 — `analyzer.rs` → `Analyzer::new()` argüman uyumsuzluğu
- [ ] `Self::new()` çağrısını `Self::new(event_bus, repos)` olarak düzelt (satır 110)
  > **Hata:** `E0061` — 2 argüman bekliyor ama 0 verilmiş

### 5.3 — `analyzer.rs` → `AppEvent::AnomalyDetected` alanları yanlış
- [ ] `timestamp` ve `value` alanlarını enum tanımıyla eşleştir (satır 222, 224)
  > **Hata:** `E0559` — Bu alanlar enum variant'ında yok

---

## Bölüm 6: Diğer Modül Hataları

### 6.1 — `websocket.rs` → Tip uyumsuzluğu
- [ ] `broadcast(EngineMessage::Log { ... })` çağrısını `broadcast(AppEvent::...)` ile değiştir (satır 126-129)
  > **Hata:** `E0308` — `AppEvent` bekliyor, `EngineMessage` gönderiliyor

### 6.2 — `waf/bypass.rs` → `log` closure imza uyumsuzluğu
- [ ] `log(format!(...))` çağrılarını closure imzasına uygun hale getir: closure `(u16, f64)` bekliyor ama `String` veriliyor (satır 153, 164, 217)
  > **Hata:** `E0308` + `E0057` — tip ve argüman sayısı uyumsuzluğu
  > **Çözüm:** Log closure'ını `|msg: String|` olarak yeniden tanımla veya çağrıları güncelle

### 6.3 — `waf/bypass.rs` → tip çıkarım hataları
- [ ] `resp.status()` ve `resp.text()` çağrılarına tip annotation ekle (satır 242, 244)
  > **Hata:** `E0282` — axum versiyon çakışması nedeniyle reqwest tipi çıkarılamıyor. Bölüm 1.2 ile çözülecek.

### 6.4 — `report/diff.rs` → `.color()` methodu
- [ ] `lat_diff.color(lat_color)` çağrısını düzelt. `f64` üzerinde `.color()` yok (satır 22)
  > **Çözüm:** `colored` crate'inin `format!("{}", lat_diff).color(lat_color)` syntax'ını kullan

---

## Bölüm 7: Uyarıların Temizlenmesi (20 warning)

### 7.1 — Kullanılmayan import'lar
- [ ] `analyzer.rs` → `EngineMessage` import'unu kaldır (satır 2)
- [ ] `analyzer.rs` → `use crate::security::validate_target_url` kaldır veya kullan (satır 29)
- [ ] `config.rs` → `use arc_swap::ArcSwap` kaldır (satır 1)
- [ ] `report/csv_export.rs` → `use std::io::Write` kaldır (satır 2)
- [ ] `server.rs` → `Analyzer` import'unu kaldır (satır 1)
- [ ] `server.rs` → `AppEvent` import'unu kaldır (satır 3)
- [ ] `server.rs` → `EngineMessage`, `ReportRepository` import'larını kaldır (satır 4)
- [ ] `server.rs` → `use tokio::sync::broadcast` kaldır (satır 33)
- [ ] `probing/adaptive.rs` → `use crate::report::EngineMessage` kaldır (satır 2)
- [ ] `probing/adaptive.rs` → `use tokio::sync::broadcast` kaldır (satır 6)
- [ ] `probing/adaptive.rs` → `use std::sync::Arc` kaldır (satır 10)
- [ ] `probing/ws_prober.rs` → `use crate::report::EngineMessage` kaldır (satır 1)
- [ ] `probing/ws_prober.rs` → `use tokio::sync::broadcast` kaldır (satır 5)
- [ ] `storage/scan_history.rs` → `Deserialize, Serialize` import'u kullanılmıyor (derive'a taşı) (satır 1)
- [ ] `storage/targets.rs` → `Deserialize, Serialize` import'u kullanılmıyor (derive'a taşı) (satır 1)
- [ ] `security.rs` → `use ipnet::IpNet` kaldır (satır 3)
- [ ] `commands/queue.rs` → `use std::sync::Arc` ve `use tokio::sync::Mutex` kaldır (satır 1-2)

### 7.2 — Kullanılmayan değişkenler
- [ ] `probing/adaptive.rs` → `msg` → `_msg` olarak yeniden adlandır (satır 109)
- [ ] `probing/ws_prober.rs` → `msg` → `_msg` olarak yeniden adlandır (satır 46)

---

## Bölüm 8: Frontend Kurulumu

### 8.1 — Panel (React Dashboard)
- [ ] `cd src/panel && npm install` çalıştır
- [ ] `npm run build` ile hatasız derleme doğrula
- [ ] `npm run dev` ile dev server'ı test et (http://localhost:3000)

### 8.2 — Playground
- [ ] `cd src/playground && npm install` çalıştır
- [ ] `npm run build` ile hatasız derleme doğrula

### 8.3 — Report Engine
- [ ] `cd src/report-engine && npm install` çalıştır
- [ ] `node -c index.js` ile syntax doğrula

---

## Bölüm 9: Entegrasyon Testi

### 9.1 — Backend tam derleme
- [ ] `cargo check --workspace` → 0 hata
- [ ] `cargo clippy --workspace -- -D warnings` → 0 uyarı
- [ ] `cargo test --workspace` → testler geçiyor

### 9.2 — Frontend testleri
- [ ] `cd src/panel && npm test -- --run` → testler geçiyor

### 9.3 — Uçtan uca doğrulama
- [ ] Backend `cargo run -- --server` ile başlatılabiliyor
- [ ] Panel `npm run dev` ile başlatılabiliyor ve backend'e bağlanıyor
- [ ] WebSocket bağlantısı çalışıyor
- [ ] API endpoint'leri yanıt veriyor (`/health`, `/api/status`)

---

## Bölüm 10: Docker Doğrulama

- [ ] `docker-compose build` hatasız tamamlanıyor
- [ ] `docker-compose up` ile tüm servisler ayağa kalkıyor
- [ ] Servisler arası iletişim çalışıyor

---

## ⚡ Önerilen Çalışma Sırası

1. **Bölüm 1** (Cargo.toml) → En kritik, her şeyi etkiliyor
2. **Bölüm 2** (Import'lar) → En çok hatayı tek seferde çözer (~30+ hata)
3. **Bölüm 3** (Derive makroları) → ~15 hata çözer
4. **Bölüm 4** (Tip hataları) → Kalan ~40 hata
5. **Bölüm 5** (Validator) → 3-4 hata
6. **Bölüm 6** (Diğer modüller) → 5-6 hata
7. **Bölüm 7** (Uyarılar) → Kod temizliği
8. **Bölüm 8** (Frontend) → Paralel yapılabilir
9. **Bölüm 9-10** (Test + Docker) → Final doğrulama

> **Tahmini İş:** Bölüm 1-6 toplam ~102 hatayı giderir. Çoğu birbirine bağlı olduğu için doğru sırayla yapılması önemli.
