# BŞEÜ Kampüs+ — Akıllı Kampüs Uygulaması

> **Üniversitede hiçbir fırsatı kaçırma!**
> Bilecik Şeyh Edebali Üniversitesi öğrencileri, kulüp yöneticileri, danışman öğretim üyeleri, üniversite yöneticileri ve yetkili personel için etkinlik, kulüp, ajanda, ödül ve Çözüm Merkezi modüllerini birleştiren tam yığın (full-stack) web uygulaması.

## Teknolojiler
- **Frontend:** React 18 · TypeScript · Tailwind CSS 3 · Vite · React Router (`HashRouter`) · Lucide Icons · `qrcode.react`
- **Backend & Veritabanı:** Node.js (`node:http`, `node:crypto` `scrypt` parola hash & oturum yönetimi) · SQLite (`node:sqlite`, `data/kampusplus.sqlite`)

## Kurulum ve Çalıştırma
```bash
npm install
npm run dev        # Backend API (:3001) + Vite arayüz (:5173) birlikte başlatır
```
Üretim derlemesi ile tek sunucuda çalıştırmak için:
```bash
npm run build      # TypeScript kontrolü + Vite üretimi (dist/)
npm start          # http://localhost:3001 üzerinden hem API hem arayüzü sunar
```

## Rol Tabanlı Hesaplar ve Giriş Bilgileri
Giriş ekranından e-posta ve şifre ile giriş yapılabilir veya yeni öğrenci hesabı oluşturulabilir (**Öğrenci Kaydı** sekmesi). Tüm hazır hesaplar için şifre: **`Kampus2026!`**

| Rol | Kullanıcı | E-posta | Yetkiler |
|---|---|---|---|
| **Öğrenci** | Yağmur Pehlivan | `yagmur.pehlivan@bseu.edu.tr` | Etkinlik kayıt/QR katılım, kulüp başvurusu & kulüp sohbeti, ödül kuponları, Ajandam, Çözüm Merkezi |
| **Kulüp Yöneticisi** | Burak Demir | `kulup.yonetici@bseu.edu.tr` | Kulüp üyelik/etkinlik/sohbet yönetimi + **Danışman Hoca onaylı Yeni Kulüp Açma Talebi** |
| **Danışman Kulüp Hocası** | Dr. Öğr. Üyesi Ahmet Yılmaz | `danisman.hoca@bseu.edu.tr` | Kendisine atanan yeni kulüp açma taleplerini inceleme, **Onayla ve Kulübü Aç** / **Reddet** |
| **Üniversite Yöneticisi** | Prof. Dr. Mehmet Kaya | `universite.yonetici@bseu.edu.tr` | İçerik/sponsor onayları, kulüp doğrulama, tüm kulüp talepleri ve Çözüm Merkezi yönlendirme |
| **Yetkili Personel** | Selin Aydın | `personel@bseu.edu.tr` | İlgili birime yönlendirilen Çözüm Merkezi başvurularını yanıtlama ve durum güncelleme |

## Danışman Onaylı Kulüp Açma Akışı
1. **Kulüp Yöneticisi** (`kulup.yonetici@bseu.edu.tr`) Yönetim Paneli → **Yeni Kulüp Aç** sekmesinden kulüp bilgilerini girer ve listeden **Danışman Kulüp Hocası** seçerek talebi gönderir (`pending_advisor`).
2. **Danışman Kulüp Hocası** (`danisman.hoca@bseu.edu.tr`) kendi hesabıyla giriş yaptığında onay bekleyen talebi görür ve **Onayla ve Kulübü Aç** butonuna tıklar.
3. Onay verildiğinde yeni kulüp SQLite veritabanında otomatik oluşturulur, varsayılan sohbet kanalları (`#genel`, `#duyurular`, `#etkinlik-organizasyon`, `#proje-ve-calismalar`) açılır ve talebi gönderen kulüp yöneticisine yönetim yetkisi (`baskan`) atanır.

## Proje Yapısı
```text
server/
  db.mjs             SQLite şeması, scrypt parola hash ve başlangıç verileri
  server.mjs         REST API, oturum doğrulama, rol yetki kontrolleri ve statik sunum
src/
  screens/Login.tsx  5 rol için giriş + yeni öğrenci kayıt ekranı
  admin/Admin.tsx    Kulüp, Danışman Hoca, Üniversite ve Personel panelleri
  store.tsx          API destekli durum yönetimi ve kimlik doğrulama
  data.ts, types.ts  Paylaşılan veri modelleri ve tipler
dev.mjs              Backend + Vite eşzamanlı geliştirme başlatıcısı
```
