# 🔱 Auth-Gates CTF: Gerçek Dünya Güvenlik Analizörü

<div align="center">
  <h1>Aziz Efe Çırak</h1>

<img src="docs/istinye_logo.png" width="450" alt="İstinye Üniversitesi Logo">

![Kahraman Görseli](assets/hero.png)

![Üniversite Logosu](https://img.shields.io/badge/%C3%9Cniversite-Akademik--Proje-blue?style=for-the-badge&logo=icloud)
<br />
**Danışman Hoca:** Keyvan Arasteh | **Öğrenci:** Aziz Efe Çırak (2420191044)

[![CI Durumu](https://github.com/efe/Auth-Gates-CTF/actions/workflows/ci.yml/badge.svg)](https://github.com/efe/Auth-Gates-CTF/actions)
[![Proje Durumu](https://img.shields.io/badge/Durum-Aktif-success?style=flat-square)](status.md)
[![Versiyon](https://img.shields.io/badge/Versiyon-0.1.0-orange?style=flat-square)](Cargo.toml)
[![Docker](https://img.shields.io/badge/Docker-Etkin-blue?logo=docker&style=flat-square)](docs/docker.md)
[![Rust](https://img.shields.io/badge/Motor-Rust-orange?logo=rust&style=flat-square)](https://www.rust-lang.org/)
[![React](https://img.shields.io/badge/Frontend-React-blue?logo=react&style=flat-square)](https://reactjs.org/)
[![Lisans](https://img.shields.io/badge/Lisans-MIT-green?style=flat-square)](LICENSE)

</div>

---

**Auth-Gates CTF**, profesyonel düzeyde bir güvenlik denetimi ve hız sınırlama (rate-limiting) analiz paketidir. Yüksek performanslı bir **Rust** motoru ve sürükleyici bir **Cyberdeck** React paneli ile inşa edilmiş olup, API, Web ve WebSocket zafiyetleri için gerçek zamanlı telemetri sağlar. Güvenlik araştırmacıları, CTF oyuncuları ve uygulama katmanı savunmalarını anlamak ve test etmek isteyen geliştiriciler için tasarlanmıştır.

### 🔬 Teknik Çekirdek
Auth-Gates'in kalbinde, `Tokio` çalışma zamanı ve `Axum` framework'ü tarafından desteklenen non-blocking, asenkron bir motor bulunur. Bu, geleneksel araçlardan çok daha verimli bir şekilde, minimum CPU ve bellek kullanımıyla binlerce eş zamanlı isteği işlemesine olanak tanır. Motor, HTTP yanıt başlıklarını ve gövde içeriğini gerçek zamanlı olarak analiz ederek Cloudflare, Akamai ve AWS WAF gibi büyük sağlayıcıların imzalarını tanımlayan özel bir WAF algılama katmanı uygular.

---

## 📑 İçindekiler
1. [✨ Temel Özellikler](#-temel-%C3%B6zellikler)
2. [🛠️ Teknoloji Yığını](#%EF%B8%8F-teknoloji-y%C4%B1%C4%9F%C4%B1n%C4%B1)
3. [🚀 Hızlı Başlangıç (Docker)](#-h%C4%B1zl%C4%B1-ba%C5%9Flang%C4%B1%C3%A7-docker)
4. [🖥️ Manuel Kurulum](#%EF%B8%8F-manuel-kurulum)
5. [📖 Detaylı Dokümantasyon](#-detayl%C4%B1-dok%C3%BCmantasyon)
6. [📂 Proje Yapısı](#-proje-yap%C4%B1s%C4%B1)
7. [📊 Görselleştirme Paketi](#-g%C3%B6rselle%C5%9Ftirme-paketi)
8. [🗃️ Yönetim ve Raporlar](#%EF%B8%8F-y%C9%99netim-ve-raporlar)
9. [🎓 Akademik Krediler](#-akademik-krediler)
10. [📜 Lisans](#-lisans)

---

## ✨ Temel Özellikler

### 🚀 Yüksek Performanslı Rust Motoru
- **Asenkron Yürütme**: Yüksek verimli, non-blocking G/Ç için `Tokio` kullanımı.
- **Bağlantı Havuzu**: Özel bağlantı havuzu ve keep-alive ayarlarıyla optimize edilmiş `reqwest` istemcisi.
- **Adaptif Problama**: Kesin hız sınırı eşiklerini belirlemek için çok aşamalı test stratejisi.

### 🛡️ Gelişmiş WAF Algılama
- **Gerçek Zamanlı Tanımlama**: Cloudflare, Akamai, Sucuri, AWS WAF, Imperva ve daha fazlasını algılar.
- **İmza Analizi**: Durum kodlarını (403, 429), belirli HTTP başlıklarını (`CF-Ray`, `X-Amzn-Waf`) ve gövde yapılarını analiz eder.

### 🧠 İstatistiksel Anomali Tespiti (ML)
- **Z-Score & EWMA**: Latency, yanıt boyutu ve durum kodu dağılımlarındaki anomalileri tespit etmek için gelişmiş istatistiksel modeller kullanır.
- **Dinamik Baseline**: Kayan pencere (Rolling Window) analizi ile değişen ağ koşullarına otomatik uyum sağlar.

### 🔁 Replay Attack & Token Analizi
- **Token Capture**: Problama sırasında Bearer, JWT ve Cookie tokenlarını otomatik olarak ayıklar ve saklar.
- **Zafiyet Tespiti**: Token reuse, IP binding eksikliği ve zamansal geçerlilik (token timing) testlerini otomatikleştirir.

### 📡 Canlı Telemetri ve Görselleştirme
- **Cyberdeck Paneli**: Gerçek zamanlı grafiklere sahip retro-fütüristik bir React arayüzü.
- **WebSocket Akışı**: `tokio-tungstenite` kullanarak Rust motorundan panele sıfır gecikmeli durum güncellemeleri.
- **Anomali Uyarıları**: Tespit edilen her anomali anında görselleştirilir ve skorlanır.

### ⚙️ Merkezi Konfigürasyon ve Güvenlik
- **Hot-Reloading**: `ArcSwap` ve `TOML` tabanlı merkezi kayıt sistemi ile motor ayarlarını (ML hassasiyeti, timeout) restart gerekmeden güncelleyin.
- **SSRF Koruması**: Gömülü IP karalisteleme ve host çözme (resolution) kontrolleri ile engine'in iç ağlara yönelik saldırı aracı olarak kullanılmasını engeller.
- **API Hardening**: `tower` middleware'leri ile rate limiting (istek sınırlama) ve 1MB payload kısıtlaması.

---

## 🏗️ Sistem Mimarisi

```mermaid
graph TD
    subgraph "Frontend Layer (React)"
        P[Cyberdeck Dashboard]
        WS[WebSocket Client]
    end

    subgraph "Engine Core (Rust)"
        S[Axum Server]
        AS[ArcSwap Settings Registry]
        A[Analyzer / Prober]
        ML[ML Anomaly Engine]
        R[Report Generator]
    end

    P -->|API / Hot-Reload| S
    S -->|Atomically Updates| AS
    AS -->|Direct Reference| A
    WS <-->|Real-time Stream| S
    A -->|Telemetry Feed| ML
    A -->|Results| R
    A -->|Audit Logs| S
```

---

## 🛠️ Teknoloji Yığını
| Bileşen | Teknoloji |
| :--- | :--- |
| **Motor Çekirdeği** | Rust (Tokio, reqwest, tungstenite, axum, serde, uuid) |
| **Zeka Katmanı** | Statistical ML (Z-Score, EWMA, Moving Average) |
| **Panel** | React 18, Vite, TypeScript, TailwindCSS, Framer Motion |
| **Raporlama** | Multi-format Engine (Markdown, HTML, JSON, SARIF) |
| **Konteyner** | Docker & Docker Compose |
| **CI/CD** | GitHub Actions |

---

## 🚀 Hızlı Başlangıç (Docker)
Tüm paketi çalıştırmanın önerilen yolu Docker Compose kullanmaktır:

```powershell
docker-compose up --build
```
- **Panel**: `http://localhost:3000`
- **Motor API**: `http://localhost:3001`
- **Playground**: `http://localhost:3002`

---

## 🖥️ Manuel Kurulum

### 1. Motoru Başlatın (Backend)
```powershell
# Rust motorunu derleyin ve çalıştırın
cargo run -- --server
```

### 2. Paneli Başlatın (Frontend)
```powershell
cd src/panel
npm install
npm run dev
```

---

## 📖 Detaylı Dokümantasyon
Daha fazla teknik ayrıntı için lütfen aşağıdaki kılavuzlara bakın:
- [🏗️ Sistem Mimarisi](docs/architecture.md)
- [🔬 Teknik Derinlik ve Analiz](docs/technical_depth.md)
- [🔌 API ve WebSocket Referansı](docs/api.md)
- [🔌 Plugin Geliştirme Rehberi](docs/plugin_development.md)
- [🏁 CTF Senaryo Yazımı](docs/ctf_scenario_authoring.md)
- [🛡️ Güvenlik Denetim Metodolojisi](docs/security_audit_guide.md)
- [🐳 Detaylı Docker Kılavuzu](docs/docker.md)
- [📂 Depo Yapısı ve Standartlar](docs/repo_structure.md)
- [👾 Cyberdeck Frontend Mimarisi](docs/frontend_cyberdeck.md)

---

## 📂 Proje Yapısı

```text
.
├── docs/               # Teknik dokümantasyon ve kılavuzlar
├── scripts/            # Otomasyon ve kurulum betikleri
├── src/                # Birleşik kaynak kod kökü
│   ├── engine/         # 🦀 Rust analizörü (Çekirdek)
│   ├── panel/          # 📡 React paneli (Arayüz)
│   ├── playground/     # 🧪 Algoritma görselleştirici (Playground)
│   ├── assets/         # 📁 Medya ve ekran görüntüleri
│   └── configs/        # ⚙️ Hedef JSON yapılandırmaları
├── .github/            # 🚀 CI/CD İş Akışları
├── Dockerfile          # Motor konteynerizasyonu
└── docker-compose.yml  # Çoklu servis orkestrasyonu
```

---

## 📊 Görselleştirme Paketi

### 🖥️ Cyberdeck Paneli
Güvenlik denetimlerini izlemek için ana arayüz. Canlı durum akışı, gecikme dağılım çizelgeleri ve WAF uyarı göstergelerine sahiptir.

![Panel Ekran Görüntüsü](assets/dashboard.png)

### 🧪 Hız Sınırı Playground
Token Bucket ve Leaky Bucket gibi hız sınırlama algoritmalarını gerçek zamanlı olarak görselleştirmek için eğitici bir bileşen.

![Playground Ekran Görüntüsü](assets/playground.png)

---

## 🗃️ Yönetim ve Raporlar
Projenin sağlığını ve ilerlemesini takip edin:

- [🛡️ **Grading Checkup**](CHECKUP.md): En son otomatik derecelendirme ve sağlık raporu.
- [📊 **Güncel Durum**](status.md): Özellik durumu ve tamamlanma metrikleri.
- [🗺️ **Yol Haritası**](ROADMAP.md): Planlanan özellikler ve gelecekteki iyileştirmeler.
- [📝 **Yapılacaklar Listesi**](todo.md): Acil görevler ve küçük düzeltmeler.

---

## 🎓 Akademik Krediler
Bu proje, **İstinye Üniversitesi** bünyesinde **secure-web** dersi kapsamında geliştirilmiştir. Modern web güvenliği, asenkron sistem programlama ve gerçek zamanlı veri görselleştirme konularında bir vaka çalışması niteliğindedir.

-   **Danışman Hoca:** Keyvan Arasteh
-   **Geliştirici:** Aziz Efe Çırak (2420191044)

---

## 📜 Lisans
Bu proje **MIT Lisansı** altında lisanslanmıştır. Eğitim ve güvenlik denetimi amaçlı oluşturulmuştur.

---
<div align="center">
  <i>Auth-Gates CTF Pro için Antigravity tarafından ⚡ ile oluşturuldu</i>
</div>
