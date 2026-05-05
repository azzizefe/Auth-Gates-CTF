# Auth-Gates-CTF Stabilization Roadmap

Bu dosya, projedeki 102 derleme hatasını gidermek ve sistemi stabil hale getirmek için izlenen adımları içerir.

## Durum: ✅ TAMAMLANDI (STABILIZED)

### Bölüm 1: Bağımlılık Yönetimi (Cargo.toml)
- [x] 1.1 — `src/engine/Cargo.toml` → `tower-http` için `limit` özelliği aktif edildi.
- [x] 1.2 — `src/engine/Cargo.toml` → `utoipa-swagger-ui` versiyonu v4'e çekildi (Axum 0.6 uyumu).
- [x] 1.3 — `src/engine/Cargo.toml` → `num_cpus` bağımlılığı eklendi.
- [x] 1.4 — `src/engine/Cargo.toml` → `tower` için `buffer` özelliği aktif edildi.

### Bölüm 2: Eksik Modül ve Importlar
- [x] 2.1 — `server.rs` → `Protocol`, `PhaseConfig`, `Repository` importları eklendi.
- [x] 2.2 — `config.rs` → `lazy_static` importu eklendi.
- [x] 2.3 — `auth.rs` → `HeaderMap`, `HeaderName`, `HeaderValue` eklendi.
- [x] 2.4 — `waf/bypass.rs` → `serde`, `reqwest`, `time` importları eklendi.
- [x] 2.5 — `analyzer.rs` & `commands/report.rs` → `Repository` trait importu eklendi.

### Bölüm 3: Serde ve Trait Implementasyonları
- [x] 3.1 — `storage/targets.rs` → `Target` struct'ına `#[derive(Serialize, Deserialize, Clone)]` eklendi.
- [x] 3.2 — `storage/scan_history.rs` → `ScanRecord` struct'ına `#[derive(Serialize, Deserialize, Clone)]` eklendi.
- [x] 3.3 — `waf/bypass.rs` → `BypassPayload` ve `BypassResult` struct'larına `Serialize` eklendi.

### Bölüm 4: Tip Uyumsuzlukları ve API Hataları (server.rs)
- [x] 4.1 — `server.rs` → Duplicate `get_integrations_config` silindi.
- [x] 4.2 — `server.rs` → `state.tx` referansları `state.event_bus` ile değiştirildi.
- [x] 4.3 — `server.rs` → `RuntimeMetrics` metrikleri tokio versiyonuna uyarlandı.
- [x] 4.4 — `server.rs` → `Response` tip uyumsuzlukları giderildi (`into_response()`).
- [x] 4.5 — `server.rs` → Tip çıkarım hataları giderildi (`Json::<Vec<_>>`).
- [x] 4.6 — `server.rs` → `run_target` return tipi uyumluluğu sağlandı.
- [x] 4.7 — `server.rs` → `validator` trait scope hataları düzeltildi.
- [x] 4.8 — `server.rs` → `add_target` response nesnesi düzeltildi.
- [x] 4.9 — `server.rs` → `RateLimitLayer` için `Buffer` ve `HandleErrorLayer` eklendi.
- [x] 4.10 — `server.rs` → Handler trait çakışmaları giderildi.

### Bölüm 5: Validator ve Analiz Hataları
- [x] 5.1 — `analyzer.rs` → validator attribute hataları düzeltildi (`custom(function=...)`).
- [x] 5.2 — `analyzer.rs` → `Analyzer::new()` argüman uyumsuzluğu giderildi.
- [x] 5.3 — `analyzer.rs` → `AppEvent::AnomalyDetected` alanları definition ile eşlendi.

### Bölüm 6: Diğer Modül Hataları
- [x] 6.1 — `websocket.rs` → Tip uyumsuzluğu (`AppEvent` vs `EngineMessage`) giderildi.
- [x] 6.2 — `waf/bypass.rs` → `log` closure imza uyumsuzluğu düzeltildi.
- [x] 6.3 — `events/mod.rs` → `AppEvent` enum'ına `Log` variantı eklendi.
- [x] 6.4 — `report/diff.rs` → `.color()` float hatası giderildi.

### Bölüm 7: Binary ve Replay Engine Hataları
- [x] 7.1 — `main.rs` → `args.clone()` sorunu (`Args` struct'ına `Clone` eklendi).
- [x] 7.2 — `main.rs` → `AuditReport` vs `FinalReport` çakışması giderildi.
- [x] 7.3 — `replay-engine` → `u64 % usize` tip uyumsuzlukları giderildi.
- [x] 7.4 — `main.rs` → `num_cpus` entegrasyonu tamamlandı.

---
**Sonuç:** Proje başarıyla derleniyor (`cargo check` passed). Tüm kritik hatalar giderildi. Sistem çalışmaya hazır.
