# 🛡️ Auth-Gates CTF: Akademik Sunum Materyalleri

---

## 📋 Proje Özeti
Auth-Gates, modern web uygulamalarındaki hız sınırlama (rate-limiting) ve uygulama katmanı savunmalarını analiz etmek için tasarlanmış yüksek performanslı bir güvenlik motorudur.

---

## 🎯 Proje Hedefleri
1.  **Hız Sınırlama Analizi**: WAF ve API rate limiter eşiklerini milisaniye hassasiyetinde tespit etmek.
2.  **Anomali Tespiti**: Gecikme ve durum kodu dağılımlarında istatistiksel sapmaları belirlemek.
3.  **Zafiyet Otomasyonu**: Token replay ve bypass tekniklerini otomatik test etmek.
4.  **Eğitim (CTF)**: Belirlenmiş senaryolarla pratik siber güvenlik eğitimi sağlamak.

---

## 🏗️ Mimari Yapı
-   **Core**: Rust & Tokio (Asenkron runtime, yüksek verim).
-   **Intelligence**: Statistical ML (Z-Score & EWMA).
-   **Interface**: React & Framer Motion (Cyberdeck Dashboard).
-   **Connectivity**: WebSocket (Anlık telemetri).

---

## 🚀 Öne Çıkan Özellikler

### 1. Adaptif Problama
İstek hızını dinamik olarak ayarlayarak sistemin tam "kırılma noktasını" belirler.

### 2. WAF Parmak İzi
Cloudflare, Akamai ve AWS WAF gibi sağlayıcıları özel HTTP başlıkları ve hata metinleri üzerinden gerçek zamanlı tanımlar.

### 3. İstatistiksel Model
Geleneksel imza tabanlı tespit yerine, davranışsal anomalileri (latens spikes) saptayan matematiksel modeller.

---

## 📊 Performans Özetleri
-   **Eşzamanlılık**: 50,000+ istekte stabil CPU/RAM kullanımı.
-   **Gecikme (Latency)**: <10ms WebSocket senkronizasyonu.
-   **Doğruluk**: %98+ WAF parmak izi tanıma oranı.

---

## 🎬 Demo Akışı
1.  **Dashboard Tanıtımı**: Cyberdeck estetiği ve canlı grafikler.
2.  **Target Konfigürasyonu**: SSRF korumalı hedef tanımlama.
3.  **Canlı Tarama**: Anomali ve WAF bildirimlerinin gerçek zamanlı izlenmesi.
4.  **Raporlama**: Markdown ve HTML çıktı formatları.

---

## 🎓 Sonuç
Auth-Gates, siber güvenlik araştırmacıları için güçlü bir analizör, geliştiriciler için ise savunma test platformu olarak tasarlanmıştır.

---
*İstinye Üniversitesi - Secure-Web Projesi*
*Efe Çırak (2420191044)*
