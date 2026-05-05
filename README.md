# 🔱 Auth-Gates Güvenlik Platformu

Web Uygulaması Güvenlik Duvarlarını (WAF) ve hız sınırlama (rate-limiting) altyapılarını denetlemek için tasarlanmış gelişmiş bir Red Teaming ve Güvenlik Otomasyonu platformu.

## 📂 Proje Yapısı

Bu depo, Auth-Gates platformu için tüm mikro servisleri içeren birleşik bir depodur:

- **Auth-Gates-CTF/**: Çekirdek analiz motoru, CTF senaryoları ve detaylı dokümantasyonun bulunduğu ana dizin.
- **src/panel/**: Gerçek zamanlı gözlemlenebilirlik için Cyberdeck tarzı React paneli.
- **src/engine/**: Güvenlik analizi ve anomali tespiti için yüksek performanslı Rust motoru.
- **src/playground/**: Güvenlik algoritmaları için görselleştirme aracı.
- **src/report-engine/**: HTML/Markdown rapor oluşturma servisi.

## 🏗️ Birleşik Git Mimarisi

Proje bu tek kök dizin altında birleştirilmiştir. Tüm commit ve push işlemleri bu klasör üzerinden yönetilmelidir.

## 🚀 Başlarken

1. **Backend**: `Auth-Gates-CTF/Auth-Gates-CTF/src/engine` dizinine gidin ve `cargo run` komutunu çalıştırın.
2. **Frontend**: `src/panel` dizinine gidin, `npm install` ve ardından `npm run dev` komutlarını çalıştırın.

Daha detaylı bilgi, özellik listesi ve mimari ayrıntılar için lütfen [Auth-Gates-CTF/Auth-Gates-CTF/README.md](Auth-Gates-CTF/Auth-Gates-CTF/README.md) dosyasını inceleyin.

---
*Auth-Gates: Güvenlikte Yeni Nesil Otomasyon*
