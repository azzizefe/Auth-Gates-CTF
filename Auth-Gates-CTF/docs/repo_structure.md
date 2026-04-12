# 📂 Depo Profesyonelliği (Repository Structure)

Auth-Gates-CTF projesi, kurumsal düzeyde bir yazılım geliştirme disiplini ile yapılandırılmıştır. Bu belge, deponun (repo) profesyonel standartlara nasıl uyum sağladığını ve güvenli geliştirme süreçlerini açıklar.

---

## 🏗️ Yapısal Derinlik (Structural Depth)

Proje, mantıksal olarak birbirinden ayrılmış bağımsız modüllerden oluşur:

-   **/src**: Rust tabanlı yüksek performanslı motorun çekirdek kodları.
-   **/panel**: Modern React & TailwindCSS ile geliştirilmiş yönetim dashboard'u.
-   **/playground**: Algoritma görselleştirme için izole edilmiş eğitim alanı.
-   **/docs**: Sistem özelliklerini, mimariyi ve teknik derinliği açıklayan detaylı dökümantasyon.
-   **/configs**: JSON tabanlı, paylaşılabilir hedef yapılandırmaları.

---

## 🛡️ Güvenlik ve Gizlilik (Security & .env)

Güvenlik analiz araçlarında en kritik unsur, kimlik bilgilerini ve konfigürasyonları güvenli tutmaktır.

-   **Tehlikeli Dosyaların Atlanması**: `.gitignore` dosyası, `.env`, `.env.local`, `secrets.json`, `.pem` ve `.key` gibi hassas dosyaların yanlışlıkla depoya (commit) eklenmesini otomatik olarak engeller.
-   **.env.example**: Hassas veriler içermeyen, ancak geliştiricilere projenin hangi değişkenlere ihtiyaç duyduğunu gösteren şablon dosyalar kullanılır.

---

## 🔧 Git Konfigürasyonu (.gitignore & .gitattributes)

-   **.gitignore**: Rust (`target/`), Node.js (`node_modules/`), Docker ve işletim sistemi tabanlı geçici dosyalar için optimize edilmiştir.
-   **.gitattributes**: Farklı işletim sistemlerinde (Windows/Linux/macOS) çalışan geliştiriciler arasında satır sonu (line ending) uyumsuzluklarını önler ve ikili (binary) dosyaların doğru işlenmesini sağlar.

---

## 📜 Lisans (License)

Proje, açık kaynak topluluğu tarafından özgürce kullanılabilmesi, geliştirilebilmesi ve eğitim amaçlı sunulabilmesi için **MIT Lisansı** ile lisanslanmıştır. Bu, projenin şeffaflığını ve güvenilirliğini artırır.

---

## 🚀 CI/CD ve Otomasyon

-   **GitHub Actions**: `.github/workflows/ci.yml` dosyası aracılığıyla her "push" ve "pull request" işleminde kodun otomatik olarak build edilmesi ve testlerden geçmesi sağlanır. Bu, deponun her zaman çalışır durumda kalmasını garanti eder.

---

## 🐳 Docker Yapılandırması

Projenin her ortamda (local, staging, production) aynı şekilde çalışması için kapsamlı Docker desteği sunulmuştur:

-   **Multi-stage Builds**: Rust ve React için optimize edilmiş, hafif (lightweight) Docker image'ları oluşturulur.
-   **Docker Compose**: Backend, Frontend ve Playground servislerinin tek bir komutla orkestra edilmesini sağlar.

---
*Created with ⚡ by Antigravity*

---
*Created with ⚡ by Antigravity*
