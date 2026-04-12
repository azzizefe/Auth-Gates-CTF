# 🏁 Auth-Gates CTF — Project Roadmap

> **Süre:** 24 saat | **Başlangıç:** 13 Mart 2026, 15:21 | **Bitiş:** 14 Mart 2026, 15:21
> **Konu:** Rate Limiting Analiz & Güvenlik Test Aracı

## 🦀 Neden Rust ve Bellek Güvenliği (Why Rust & Memory Safety)?

Güvenlik kritik araçlarda bellek yönetimi (memory management) en büyük zafiyet kaynağıdır. Auth-Gates'in Rust ile geliştirilmesinin teknik nedenleri şunlardır:

### 1. Veri Yarışı Önleme (Fearless Concurrency)
Motor, aynı anda yüzlerce probe gönderirken paylaşılan durumu (shared state - örneğin `status_map`) günceller. Rust'ın "Mülkiyet ve Ödünç Alma" (Ownership & Borrowing) kuralları, derleme zamanında veri yarışlarını (data races) engeller. C++ projelerinde aylar sürebilecek "segmentation fault" hataları, Rust'ta henüz kod derlenmeden çözülür.

### 2. Zero-Cost Abstractions
Tokio ve Reqwest gibi kütüphaneler, asenkron yapıyı (Future-based concurrency) en düşük overhead ile sunar. Garbage Collector (GC) içermeyen çalışma zamanı sayesinde, motorun bellek kullanımı tahmin edilebilirdir (deterministic) ve ani GC duraklamaları (GC pauses) yaşanmaz. Bu, telemetri verisindeki "Latency" ölçümlerinin sadece hedefin hızını yansıtmasını sağlar, aracın kendi yavaşlığını değil.

---

## 📦 Mevcut Durum (Başlangıç Noktası)

### Elimizdeki Dosyalar

| Dosya | Ne Yapıyor | Durum |
|-------|-----------|-------|
| `code0.rs` | Rate Limit Detector — Hardcoded Settings + Login endpoint'lerine escalating burst saldırısı | ✅ Çalışır durumda, ama sadece 2 endpoint destekliyor |
| `code1.rs` | Gelişmiş Analyzer — Generic `TargetConfig` yapısı, dinamik header/method/body | ✅ Temel yapı hazır, ama çıktı detayı az |
| `panel.tsx` | React Dashboard — Target listesi, simülasyon, grafikler, log paneli | ✅ UI hazır, gerçek backend bağlantısı yok (simülasyon) |
| `panel2.tsx` | RateLimit.io Playground — Token Bucket görselleştirme, Firebase entegrasyonu | ✅ Eğitim amaçlı demo, interaktif |

---

## 🎯 Hedef Gereksinimler

Roadmap'teki istekler:

1. ✅ **Her şeyin çalışması** — Tüm bileşenler build ve çalıştırılabilir olmalı
2. ✅ **Authentication gereken adresleri desteklemesi ve ayarlanabilir olması**
3. ✅ **Normal website sayfalarını da denemesi**
4. ✅ **Socket bağlantılarını da desteklemesi**

---

## 📋 Yapılacaklar (Detaylı Roadmap)

### Phase 1: Rust Engine — Tam Fonksiyonel Hale Getirme (Öncelik: 🔴 Yüksek)

- [x] **1.1** `code0.rs` ve `code1.rs`'yi birleştir → tek bir `main.rs` oluştur
- [x] **1.2** CLI argüman desteği ekle
- [x] **1.3** Authentication desteği (Bearer, API Key, Basic, Cookie, Login-then-test)
- [x] **1.4** Normal website sayfası testi (HTML, Redirects, WAF Detection)

### Phase 2: WebSocket Desteği (Öncelik: 🔴 Yüksek)

- [x] **2.1** WebSocket bağlantı testi
- [x] **2.2** WebSocket rate limit algılama
- [x] **2.3** WebSocket auth desteği

### Phase 3: Dashboard Panel Entegrasyonu (Öncelik: 🔴 Yüksek)

- [x] **3.1** Panel'i gerçek Rust engine'e bağla (WebSocket Streaming)
- [x] **3.2** Target konfigürasyonunu panel'den yapılabilir hale getir
- [x] **3.3** Sonuç raporlama (JSON + Görsel)

### Phase 4: Eğitim Paneli — Token Bucket Playground (Öncelik: 🔴 Yüksek)

- [x] **4.1** `playground/` bağımsız çalışır hale getir
- [x] **4.2** Leaky Bucket, Token Bucket simülasyonları

### Phase 5: Son Kontroller & Teslim (Öncelik: 🔴 Yüksek)

- [x] **5.1** Build doğrulama
- [x] **5.2** README.md iyileştirmesi & Detaylı Dokümantasyon (`/docs`) ✅ (Teknik Derinlik & Repo Yapısı eklendi)
- [x] **5.3** Test senaryoları & CI/CD Pipeline (GitHub Actions) ✅
- [x] **5.4** Canlı Telemetri Entegrasyonu ✅
- [x] **5.5** Docker Konteynerizasyonu (Docker Compose) ✅
 
### Phase 6: Modern React Panel (Öncelik: 🔴 Yüksek) — TAMAMLANDI ✅
 
- [x] **6.1** Bileşen Kütüphanesi (Select, Modal, Toast, Stats)
- [x] **6.2** Güvenlik Telemetri Bileşenleri (FindingCard, WafBadge, RequestViewer)
- [x] **6.3** Dashboard Widget'ları (SparkLine, ActivityFeed, LiveCounter)
- [x] **6.4** Modern "Black-Op" Estetiği & Glassmorphism Entegrasyonu
 
### Phase 7: İleri Seviye Mimari Refaktör (Öncelik: 🔴 Yüksek) — TAMAMLANDI ✅
 
- [x] **7.1** Event-Driven Mimari (Global Event Bus Entegrasyonu)
- [x] **7.2** Repository Pattern (Veri Saklama Katmanı Soyutlaması)
- [x] **7.3** Command Pattern (Operasyonların Komut Nesnelerine Dönüştürülmesi)
- [x] **7.4** Bağımlılık Enjeksiyonu (IoC) & Axum State Refaktörü

---

## 🚀 Gelecek Vizyonu & Araştırma Konuları (Future Vision)

Projenin uzun vadeli gelişimi için planlanan "Next-Gen" özellikler ve üzerine akademik çalışma yapılabilecek alanlar aşağıda detaylandırılmıştır.

### 1. 🤖 Yapay Zeka Destekli WAF Atlatma (AI-Driven WAF Evasion)
Gelecek versiyonlarda, motorun statik User-Agent havuzu yerine, bir Takviyeli Öğrenme (Reinforcement Learning) ajanı ile entegre edilmesi planlanmaktadır. Bu ajan:
- Hedef sistemden gelen gecikme (latency) ve durum kodu (status code) verilerini ödül/ceza (reward/penalty) olarak alır.
- İstek hızını, başlık sıralamasını ve gecikme süresini (jitter) dinamik olarak ayarlar.
- Her fazda en yüksek başarı oranına sahip "imzayı" otonom olarak keşfeder.

### 2. 🏗️ Dağıtık Tarama Kümesi (Distributed Probing Cluster)
Tek bir IP adresinden yapılan taramalar, modern IP-tabanlı rate limiter'lar tarafından kolayca engellenebilir. Bu sorunu çözmek için:
- **Kubernetes Operatör Desteği**: Engine'in yüzlerce farklı pod üzerinde "worker" olarak çalıştırılması.
- **Dinamik IP Rotasyonu**: Proxy listesi veya cloud provider API'leri (AWS Lambda, Google Cloud Functions) üzerinden her isteğin farklı bir node üzerinden gönderilmesi.
- **Merkezi Telemetri Toplayıcı**: Tüm worker'lardan gelen verilerin tek bir Dashboard üzerinde toplanıp aggregate edilmesi.

### 3. 🔬 Derin Paket Analizi (Deep Packet Inspection - DPI) Analizi
HTTP katmanının ötesine geçerek, TLS el sıkışma (TLS Handshake) parmak izlerinin (JA3 Fingerprinting) WAF'lar tarafından nasıl kullanıldığını analiz eden bir modül. Bu, motorun sadece "ne gönderildiğini" değil, "nasıl gönderildiğini" de kontrol etmesini sağlayacaktır.

### Phase 8: Ecosystem & Connectivity (v0.3.0 Ideas)
 
- [ ] **8.1** Burp Suite Eklentisi (HTTP Proxy Entegrasyonu)
- [ ] **8.2** Zamanlanmış Tarama (Custom Cron Syntax via Command Pattern)
- [ ] **8.3** Çoklu Kullanıcı & API Key Yönetimi (Multi-token Auth)
- [ ] **8.4** CLI Standalone Binary İyileştirmeleri (Offline Analiz)
- [ ] **8.5** Tarama Raporu Karşılaştırma (Visual Diff View in Panel)
 
---
*Created with ⚡ by Antigravity*
