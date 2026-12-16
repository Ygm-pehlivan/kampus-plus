# BŞEÜ Kampüs+ — Akıllı Kampüs Mobil Uygulama Prototipi

> **Üniversitede hiçbir fırsatı kaçırma!**
> Bilecik Şeyh Edebali Üniversitesi öğrencileri için etkinlik, kulüp, ajanda, ödül ve Çözüm Merkezi'ni tek yerde toplayan, tamamen etkileşimli bir prototip.

⚠️ **Bu bir prototiptir.** Tüm kullanıcı, etkinlik, kulüp, OBS ve kampanya verileri demo amaçlıdır; gerçek BŞEÜ kayıtları değildir. Backend yoktur; veriler tarayıcıda (`localStorage`) tutulur.

## Projenin amacı
Öğrenciler etkinlikleri, kulüpleri, eğitimleri ve duyuruları farklı platformlardan takip etmek zorunda kalıyor. Kampüs+ bunları tek uygulamada birleştirir ve katılımı puan/ödül sistemiyle teşvik eder.

## Teknolojiler
React 18 · TypeScript · Tailwind CSS 3 · Vite · React Router (HashRouter) · Lucide Icons · qrcode.react · localStorage

## Kurulum ve çalıştırma
```bash
npm install
npm run dev        # geliştirme sunucusu
npm run build      # tip kontrolü + üretim derlemesi
npm run preview    # derlenmiş sürümü önizle
```
Mobil görünüm için tarayıcıda dar ekran / cihaz modunu kullanın (masaüstünde telefon çerçevesi görünür). Yönetim paneli: `#/yonetim` veya Profil → "Yönetim paneline geç". Veriyi sıfırlamak için Profil → "Demoyu sıfırla".

## Modüller
| Modül | İçerik |
|---|---|
| Ana Sayfa | Karşılama, puan, yaklaşan/önerilen etkinlikler, öne çıkan kulüpler, haftanın etkinlikleri, duyurular, Asistan ve Çözüm Merkezi kısayolları |
| İlk giriş | İlgi alanı seçimi (profilden değiştirilebilir); öneriler ilgi alanına göre sıralanır |
| Keşfet | Instagram benzeri akış, kategori filtresi, arama, paylaşım oluşturma (onay akışı), beğeni/yorum/paylaş/şikâyet, sponsorlu içerik etiketi |
| Etkinlikler | Arama, filtreler (sertifikalı, ücretsiz, online, bugün/hafta/ay, tür), detay, kayıt / iptal, Ajandam'a otomatik ekleme |
| Kulüpler | Arama, filtre, detay (hakkında, etkinlikler, duyurular, iletişim), üyelik başvurusu ve durum takibi |
| Ajandam | Aylık/haftalık takvim, kayıtlı etkinlikler, demo OBS (ders, sınav, ödev, akademik takvim, notlar), kişisel hatırlatma ekle/sil, Google/Apple takvim demo arayüzü |
| Ödüller | Puan, puan geçmişi, ödül seçimi, tek kullanımlık QR kupon, kullanım simülasyonu, etkinlik katılım QR simülasyonu |
| Bildirimler | Liste, okundu işaretleme, okunmamış sayacı, tercihler |
| Kampüs Asistanı | Sohbet ekranı, hızlı sorular, demo (kural tabanlı) yanıtlar |
| Çözüm Merkezi | Şikâyet/öneri/talep/teşekkür formu, başvuru numarası (KMP-YYYY-NNNNN), takip listesi, detay, durum geçmişi, ek açıklama, yetkili cevabı |
| Profil | Bilgiler, ilgi alanları, kulüpler, katılımlar, bildirim/takvim/gizlilik/hesap ayarları |
| Yönetim paneli | Kulüp yöneticisi, Üniversite yöneticisi, Yetkili personel (demo rol seçimi; öğrenci arayüzünden görsel olarak ayrı) |

## Demo özellikleri (gerçek entegrasyon YOK)
- Örnek kullanıcı: Yağmur Pehlivan (BŞEÜ, YBS, 4. sınıf), 120 puan.
- OBS verileri, ders/sınav programı, Google/Apple Calendar eşleştirmesi demo'dur.
- Yapay zekâ asistanı hazır kurallarla yanıt verir; gerçek bir yapay zekâ API'sine bağlı değildir.
- QR kodlar (katılım ve ödül) gerçekten üretilir, **okutma işlemi butonla simüle edilir**.
- Sponsorlu reklam sistemi simüledir; içerikler açıkça "SPONSORLU · TANITIM" etiketlidir.
- Yönetici onayı, kulüp doğrulama ve birim yönlendirmesi aynı tarayıcıdaki demo durumunu değiştirir.

## Gerçek entegrasyon / backend gerektiren özellikler
- **Kimlik doğrulama ve roller:** Üniversite SSO'su ile; roller sunucuda yetkilendirilmeli.
- **OBS:** Yalnızca üniversitenin onaylı API ve kimlik doğrulamasıyla (OBS şifresi hiçbir zaman istenmez/saklanmaz).
- **QR ve puan işlemleri:** Tek kullanımlılık, tekrar puan engeli ve puan düşümü sunucu tarafında doğrulanmalı; istemci tarafı güvenli kabul edilmemeli.
- **Çözüm Merkezi:** Gerçek birimlere yönlendirme ve gizlilik için yetkili entegrasyon gerekir. "Gizli başvuru" bu prototipte gerçek anonimlik garantisi vermez.
- **Kulüp ve etkinlik verileri:** Üniversitenin yetkili kayıtlarından alınmalı; kulüp hesapları üniversite sistemiyle doğrulanmalı.
- **Bildirimler:** Push servisi ve zamanlayıcı (1 gün / 1 saat önce) sunucuda çalışmalı.
- **Kafeterya kampanyaları:** Kafeteryalarla yapılacak anlaşmalara bağlıdır; doğrulama terminali/uygulaması gerekir.
- **Yapay zekâ asistanı:** Gerçek bir model API'si ve kampüs verisi erişimi.
- **Dosya yükleme (afiş, belge):** Prototipte yalnızca dosya adı saklanır.

## Yapı
```
src/
  App.tsx, main.tsx      yönlendirme, telefon çerçevesi
  store.tsx              tüm durum + eylemler + localStorage kalıcılığı
  data.ts, types.ts      demo veriler ve tipler
  ui.tsx                 tasarım sistemi (kart, rozet, sheet, alt gezinme…)
  screens/               Home, Discover, Clubs, Agenda, Rewards, More (bildirim, asistan, çözüm merkezi, profil)
  admin/Admin.tsx        yönetim paneli (kulüp / üniversite / personel)
```
Tarihler çalışma anına göre göreli üretilir; böylece demo etkinlikler her zaman "yaklaşan" görünür.
