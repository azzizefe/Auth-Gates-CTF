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

## 🛡️ Auth-Gates Nedir? (Sistem Tanımı)

**Auth-Gates**, modern web mimarilerinin (Microservices, Serverless, Edge Computing) önündeki koruma katmanlarını test etmek için tasarlanmış **yüksek performanslı bir güvenlik analizörüdür.** 

Sistem, geleneksel sızma testi araçlarının (Burp Suite, OWASP ZAP vb.) aksine, bir saldırganın WAF (Web Application Firewall) veya Rate Limiter tarafından nasıl algılandığını ve bu sistemlerin hangi noktada "pes ettiğini" matematiksel ve istatistiksel modellerle analiz eder. 

### 🎯 Neden Auth-Gates?
- **WAF Körlüğü**: Çoğu tarayıcı, WAF blokladığında sadece durur. Auth-Gates, WAF'ın neden ve nasıl blokladığını, hangi payload'ların "gölgede kaldığını" analiz eder.
- **Hız Sınırı Manipülasyonu**: Uygulamanızın saniyede kaç istekten sonra cevap vermeyi kestiğini tam olarak biliyor musunuz? Auth-Gates bunu milisaniyelik sapmalarla bulur.
- **Anomali Odaklılık**: "Hata kodu yoksa zafiyet yoktur" mantığını kırar; yanıt süresindeki 50ms'lik bir artışın bile bir SQL Injection belirtisi olabileceğini ML motoruyla yakalar.

---

## 🛠️ Neler Yapılabilir? (Kullanım Durumları)

Auth-Gates ile gerçekleştirebileceğiniz temel operasyonlar şunlardır:

### 1. 🔬 WAF Bypass ve Bağışıklık Testi
Hedef sistemdeki WAF'ın (Cloudflare, AWS, vb.) ne kadar katı olduğunu test edin.
- **Otomatik Mutasyon**: Bir SQL payload'unu 10 farklı encode yöntemiyle göndererek hangisinin geçtiğini bulun.
- **İmza Analizi**: WAF'ın hangi kural setini kullandığını (OWASP Core Rule Set vb.) tahmin edin.

### 2. ⚡ Gelişmiş Rate-Limit Analizi
Uygulamanın backpressure (geri basınç) kapasitesini ölçün.
- **Threshold Discovery**: Sistemin bloklama eşiğini bulmak için istek hızını logaritmik olarak artırın.
- **Jitter & Delay Testi**: Sabit hız yerine değişken hızlarla (jitter) rate limiter'ları "şaşırtma" denemeleri yapın.

### 3. 🧠 İstatistiksel Güvenlik Analizi
Yanıt paternlerindeki gizli anomalileri yakalayın.
- **Latency Analysis**: ML motoruyla sunucu üzerindeki yük değişimlerini analiz ederek zamanlama saldırılarına (Timing Attacks) karşı zayıflıkları bulun.
- **Content-Length Drift**: Yanıt boyutlarındaki ufak değişimleri takip ederek veri sızıntılarını tespit edin.

### 4. 🔁 Token ve Session Hijacking Simülasyonu
Oturum yönetiminin ne kadar güvenli olduğunu test edin.
- **Automatic Extraction**: Scan sırasında yakalanan tüm tokenları (JWT, Cookie) depolayın.
- **Replay Testing**: Yakalanan tokenları farklı parametrelerle tekrar göndererek "Broken Access Control" açıklarını simüle edin.

### 5. 🎓 CTF ve Siber Güvenlik Eğitimi
Gerçek dünya senaryoları üzerinde pratik yapın.
- **Scenario Mode**: "Admin paneline erişim", "WAF bypass" gibi senaryoları başlatın.
- **Progress Tracking**: Başarımlarınızı ve yakaladığınız zafiyet skorlarını görün.

---

## 🔬 Teknik Derin Bakış: Nasıl Çalışıyor?

### 🦀 Analiz Motoru (The Core)
Rust dili ile yazılan motor, `Tokio` runtime üzerinde çalışır.
- **Zero-Cost Abstractions**: Bellek güvenliği ve hızdan ödün vermeden karmaşık analizleri gerçekleştirir.
- **Event-Driven Architecture**: Her bir istek, yanıt ve anomali bir event bus üzerinden akarak gerçek zamanlı telemetri sağlar.

### 🧠 Anomali Tespit Algoritmaları
Sistem iki ana istatistiksel model kullanır:
1.  **Z-Score Analysis**: Yanıt süresinin normalden kaç standart sapma uzaklaştığını ölçer. `Z > 3` ise sistem bunu kritik bir anomali olarak işaretler.
2.  **EWMA (Üstel Hareketli Ortalama)**: Eski yanıtları unutmadan yeni verilere daha fazla ağırlık vererek hedefin o anki "sağlık durumunu" dinamik olarak takip eder.

### 📝 Gelişmiş Raporlama Sistemi
Analiz sonuçlarını sadece ekrana basmaz, profesyonel formatlarda dışa aktarır:
- **SARIF Desteği**: GitHub Actions veya VS Code gibi araçlarla entegre olabilen standart güvenlik raporu formatı.
- **HTML & Markdown**: İnsan dostu, grafiklerle desteklenmiş yönetici raporları.
- **CSV/JSON**: Veri bilimciler için ham analiz verisi.

---

## 📂 Proje Yapısı ve Modüller

```text
.
├── src/engine/             # 🦀 Çekirdek Rust Analizörü
│   ├── audit/              # Zafiyet değerlendirme algoritmaları (CVSS/OWASP)
│   ├── ml/                 # Makine öğrenmesi ve istatistik motoru
│   ├── payloads/           # Gelişmiş payload kütüphanesi ve mutasyon motoru
│   ├── probing/            # Adaptif ve WebSocket tarama protokolleri
│   ├── waf/                # WAF tanıma ve bypass mantığı
│   ├── storage/            # JSON/File tabanlı veritabanı katmanı
│   └── commands/           # Komut ve görev yönetim sistemi (CQRS yapısı)
├── src/panel/              # 📡 React Cyberdeck Arayüzü (Vite & Tailwind)
├── src/replay-engine/      # 🔁 Trafik replay ve saldırı otomasyonu
└── STABILIZATION_TODO.md   # ✅ Güncel sistem sağlık raporu
```

---

## 🚀 Başlangıç Rehberi

### 🐳 Docker ile 1 Dakikada Kurulum
Tüm platformu (Backend + Frontend + DB) tek komutla ayağa kaldırın:
```bash
docker-compose up --build
```
- **Dashboard**: `http://localhost:3000`
- **API Docs (Swagger)**: `http://localhost:3001/swagger-ui`

### 🦀 Rust Motorunu Manuel Başlatma
```bash
cd src/engine
cargo run --release
```

---

## 📜 Akademik Arkaplan ve Lisans

Bu proje, **İstinye Üniversitesi** bünyesinde **secure-web** dersi bitirme projesi olarak **Aziz Efe Çırak** tarafından geliştirilmiştir. Akademik bir vaka çalışması olmasının yanı sıra, endüstriyel standartlarda kod kalitesi ve mimari sunmaktadır.

- **Lisans**: MIT (Eğitim ve etik amaçlı kullanım serbesttir.)
- **Versiyon**: 0.1.0-Stabilized

---
<div align="center">
  <i>"Güvenlik bir varış noktası değil, bir yolculuktur. Auth-Gates bu yolculukta pusulanızdır." 🛡️</i>
</div>
