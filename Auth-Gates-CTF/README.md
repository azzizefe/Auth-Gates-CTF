# 🔱 Auth-Gates CTF: Profesyonel Güvenlik Analiz ve Denetim Platformu

<div align="center">
  <h1>Aziz Efe Çırak</h1>

<img src="docs/istinye_logo.png" width="450" alt="İstinye Üniversitesi Logo">

![Kahraman Görseli](assets/hero.png)

![Üniversite Logosu](https://img.shields.io/badge/%C3%9Cniversite-Akademik--Proje-blue?style=for-the-badge&logo=icloud)
<br />
**Danışman Hoca:** Keyvan Arasteh | **Öğrenci:** Aziz Efe Çırak (2420191044)

[![Sistem Durumu](https://img.shields.io/badge/Sistem-Stabil--%C3%87al%C4%B1%C5%9F%C4%B1yor-success?style=for-the-badge&logo=rust)](STABILIZATION_TODO.md)
[![Test Durumu](https://img.shields.io/badge/Testler-29%2F29--Ge%C3%A7ti-brightgreen?style=for-the-badge&logo=github-actions)](tests/)
[![Docker](https://img.shields.io/badge/Docker-Etkin-blue?logo=docker&style=for-the-badge)](docs/docker.md)

</div>

---

## 🛡️ Auth-Gates Nedir?

**Auth-Gates**, modern web uygulamalarının savunma katmanlarını (WAF, Rate Limiter, Auth mekanizmaları) test etmek, analiz etmek ve zayıflıklarını raporlamak için geliştirilmiş **üst düzey bir güvenlik analiz platformudur.** 

Geleneksel tarayıcıların aksine, Auth-Gates **istatistiksel makine öğrenmesi (ML)** ve **adaptif problama** tekniklerini kullanarak, hedef sistemin sadece zafiyetlerini değil, aynı zamanda operasyonel sınırlarını (örneğin: kaç istekten sonra bloklandığınızı) milisaniyelik hassasiyetle tespit eder.

---

## ✨ Temel Yetenekler ve Sistem Özellikleri

Platform, her biri bir güvenlik uzmanının ihtiyaç duyacağı kritik yetenekleri kapsayan modüllerden oluşur:

### 1. 🚀 Yüksek Performanslı Probing Motoru (Rust & Tokio)
Sistemin kalbi, binlerce eş zamanlı isteği minimum kaynak tüketimiyle yönetebilen asenkron bir motordur.
- **Adaptif Algoritma**: Hedefin rate-limit eşiğini bulmak için otomatik hız artırımı ve akıllı yük dengeleme uygular.
- **WebSocket Desteği**: Sadece HTTP değil, WebSocket bağlantıları üzerinden de güvenlik denetimleri yapabilir.

### 2. 🛡️ Akıllı WAF Algılama ve Bypass Analizi
WAF katmanlarını tanır ve etkisiz hale getirme potansiyelini test eder.
- **İmza Tespiti**: Cloudflare, Akamai, AWS WAF, Imperva gibi sağlayıcıları özel HTTP başlıkları ve yanıt paternlerinden tanır.
- **Evasion (Atlatma) Motoru**: `AdvancedMutator` ile payload'ları gerçek zamanlı olarak mutasyona uğratır (Double URL encoding, Random casing, SQL Junk Comments, vb.).

### 3. 🧠 ML-Tabanlı Anomali Tespit Sistemi
Sistem, sadece hata kodlarına bakmaz, yanıtların "karakterini" analiz eder.
- **İstatistiksel Analiz**: Z-Score ve EWMA (Exponential Weighted Moving Average) kullanarak yanıt süresi (latency) ve boyutlarındaki sapmaları anomali olarak işaretler.
- **Baseline Oluşturma**: Normal çalışma trafiğini öğrenir ve bu profilin dışına çıkan her şeyi (örneğin sızıntı yapan veritabanı yanıtları) yakalar.

### 4. 🔁 Replay Attack & Otomatik Token Analizi
Güvenlik duvarlarını geçtikten sonra iç katmanlardaki zayıflıkları hedefler.
- **Token Capture**: Trafik akışındaki JWT, Bearer ve Cookie tokenlarını otomatik olarak ayıklar.
- **Güvenlik Testleri**: Token süresinin dolup dolmadığını, IP-binding eksikliğini ve token reuse (yeniden kullanım) açıklarını otomatik test eder.

### 5. 🏁 CTF ve Eğitim Modu
Güvenlik araştırmacıları için bir öğrenme ortamı sunar.
- **Senaryo Sistemi**: Önceden tanımlanmış siber güvenlik senaryoları ile hedefleri test edebilir ve ilerlemenizi takip edebilirsiniz.
- **Progress Tracking**: Hangi aşamada olduğunuzu ve hangi bayrakları (flags) yakaladığınızı görselleştirir.

---

## 📊 Nasıl Çalışır? (Adım Adım Denetim Süreci)

1.  **Hedef Tanımlama**: Analiz edilecek URL ve protokol (HTTP/WS) ayarlanır.
2.  **Baseline Oluşturma**: Sistem, hedefin normal yanıt sürelerini ve boyutlarını öğrenmek için güvenli bir profil çıkarır.
3.  **Adaptif Problama**: Yük yavaşça artırılarak WAF/Rate Limiter eşiği tespit edilir.
4.  **Payload Deneyleri**: Seçilen zafiyet türüne göre (SQLi, XSS, vb.) mutasyona uğratılmış payload'lar gönderilir.
5.  **Anomali Yakalama**: ML motoru, yanıtlar arasındaki milisaniyelik farkları veya byte bazlı boyut değişimlerini analiz ederek "başarılı sızıntıları" yakalar.
6.  **Raporlama**: Tüm süreç profesyonel formatlarda raporlanır.

---

## 🏗️ Teknoloji Yığını

| Katman | Teknoloji | Açıklama |
| :--- | :--- | :--- |
| **Backend (Motor)** | Rust (Tokio & Axum) | Sıfır gecikmeli, bellek güvenli analiz çekirdeği. |
| **Frontend (Panel)** | React 18 & Vite | Cyberdeck tarzı, gerçek zamanlı telemetri arayüzü. |
| **İletişim** | WebSocket & REST | Motor ve panel arasında eşzamanlı veri akışı. |
| **Veri Analizi** | Statistical ML | Z-Score ve EWMA algoritmaları. |
| **Raporlama** | Multi-Engine | Markdown, HTML, JSON, SARIF çıktıları. |

---

## 📂 Proje Organizasyonu

```text
.
├── src/
│   ├── engine/         # 🦀 Ana Analiz Motoru (Rust)
│   │   ├── audit/      # Denetim metodolojileri (CVSS, OWASP)
│   │   ├── ml/         # Anomali tespit algoritmaları
│   │   ├── payloads/   # Mutasyon ve evasion teknikleri
│   │   ├── report/     # Gelişmiş raporlama modülü
│   │   └── server/     # REST API ve WebSocket sunucusu
│   ├── panel/          # 📡 Cyberdeck Dashboard (React)
│   ├── replay-engine/  # 🔁 Trafik tekrar oynatma servisi
│   └── ml-engine/      # 🧠 Harici ML analiz modülü
├── docs/               # 📖 Detaylı mimari ve API dokümantasyonu
└── STABILIZATION_TODO.md # ✅ Sistem sağlık ve gelişim takibi
```

---

## 🚀 Hızlı Başlangıç

### Docker ile Çalıştırma (Önerilen)
```bash
docker-compose up --build
```

### Manuel Kurulum (Geliştirici)
1. **Motoru Başlat:** `cd src/engine && cargo run`
2. **Paneli Başlat:** `cd src/panel && npm install && npm run dev`

---

## 📜 Lisans ve Akademik Notlar

Bu proje, **İstinye Üniversitesi** bünyesinde **secure-web** dersi kapsamında bir vaka çalışması olarak geliştirilmiştir. **MIT Lisansı** ile korunmaktadır.

-   **Danışman Hoca:** Keyvan Arasteh
-   **Geliştirici:** Aziz Efe Çırak (2420191044)

---
<div align="center">
  <i>Auth-Gates: Geleceğin Güvenlik Denetim Altyapısı ⚡</i>
</div>
