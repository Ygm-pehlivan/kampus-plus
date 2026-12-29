import type { AppState, Club, CampusEvent, ClubChannel, ClubMemberRole, ClubMessage, InterestId, Post, Reward, Ticket } from './types';
import { offsetISO, nowISO } from './lib/dates';
import { CURRENT_USER_ID } from './lib/chatRepo';

export const INTERESTS: { id: InterestId; label: string }[] = [
  { id: 'ai', label: 'Yapay zekâ ve teknoloji' },
  { id: 'software', label: 'Yazılım ve bilişim' },
  { id: 'career', label: 'Kariyer ve girişimcilik' },
  { id: 'security', label: 'Siber güvenlik' },
  { id: 'science', label: 'Bilim ve araştırma' },
  { id: 'sport', label: 'Spor' },
  { id: 'art', label: 'Sanat ve kültür' },
  { id: 'social', label: 'Sosyal sorumluluk' },
  { id: 'volunteer', label: 'Gönüllülük' },
  { id: 'selfdev', label: 'Kişisel gelişim' },
];

export const EVENT_TYPES = ['Seminer', 'Konferans', 'Workshop', 'Eğitim', 'Kariyer Fuarı', 'Hackathon', 'Sosyal Sorumluluk', 'Kültür ve Sanat', 'Spor'] as const;

export const TICKET_CATEGORIES = [
  'Eğitim ve akademik işlemler', 'Ders programı ve sınavlar', 'Öğrenci işleri', 'Yemekhane ve kafeterya',
  'Kampüs temizliği ve hijyen', 'Kütüphane', 'İnternet ve teknoloji', 'Ulaşım ve güvenlik',
  'Öğrenci kulüpleri ve etkinlikler', 'Fiziksel koşullar ve erişilebilirlik', 'Diğer',
];

export const UNITS = ['Öğrenci İşleri Daire Başkanlığı', 'Sağlık Kültür ve Spor Daire Başkanlığı', 'Bilgi İşlem Daire Başkanlığı', 'Yapı İşleri ve Teknik Daire Başkanlığı', 'Kütüphane ve Dokümantasyon', 'Fakülte Dekanlığı', 'Güvenlik Amirliği'];

export const REWARDS: Reward[] = [
  { id: 'r1', title: 'Kahvede %20 indirim', cost: 100, place: 'Kampüs Kafeterya', desc: 'Seçtiğin herhangi bir sıcak kahvede geçerli.' },
  { id: 'r2', title: 'Ücretsiz kahve', cost: 200, place: 'Kampüs Kafeterya', desc: 'Orta boy filtre veya latte.' },
  { id: 'r3', title: 'Kahve + kruvasan', cost: 300, place: 'Kampüs Kafeterya', desc: 'Kahve ve taze kruvasan menüsü.' },
];

const g = ['from-navy-600 to-turq-500', 'from-turq-600 to-navy-500', 'from-navy-700 to-blue-500', 'from-sky-600 to-turq-400', 'from-indigo-700 to-sky-500', 'from-navy-500 to-teal-400', 'from-slate-700 to-turq-500', 'from-navy-800 to-turq-600'];

export const CLUBS: Club[] = [
  { id: 'c1', name: 'Yapay Zekâ Topluluğu', category: 'Teknoloji', interests: ['ai', 'science'], description: 'Yapay zekâ ve veri bilimi üzerine seminerler ve projeler.', about: 'Yapay zekâ, makine öğrenmesi ve veri bilimi alanlarında öğrencileri bir araya getirir.', goals: ['Haftalık okuma grupları', 'Sektör konuşmacılı seminerler', 'Ortak proje ve yarışma takımları'], members: 214, email: 'yz@kampusplus-demo.edu', instagram: '@yz_topluluk_demo', hue: g[0], verified: true },
  { id: 'c2', name: 'Yazılım ve Bilişim Kulübü', category: 'Teknoloji', interests: ['software', 'ai'], description: 'Web, mobil ve açık kaynak geliştirme atölyeleri.', about: 'Yazılım geliştirmeyi sevenler için atölyeler, kod geceleri ve proje takımları.', goals: ['Web geliştirme atölyeleri', 'Hackathon organizasyonu', 'Açık kaynak katkı günleri'], members: 187, email: 'yazilim@kampusplus-demo.edu', instagram: '@yazilim_kulubu_demo', hue: g[1], verified: true },
  { id: 'c3', name: 'Girişimcilik Kulübü', category: 'Kariyer', interests: ['career', 'selfdev'], description: 'Girişimcilik ekosistemi, kariyer zirveleri ve mentorluk.', about: 'Girişimci adaylarını yatırımcılar ve mentorlarla buluşturur.', goals: ['Kariyer zirveleri', 'İş fikri yarışmaları', 'Mentorluk programı'], members: 142, email: 'girisim@kampusplus-demo.edu', instagram: '@girisim_kulubu_demo', hue: g[2], verified: true },
  { id: 'c4', name: 'Siber Güvenlik Kulübü', category: 'Teknoloji', interests: ['security', 'software'], description: 'CTF yarışmaları ve güvenlik farkındalığı eğitimleri.', about: 'Etik hackerlık ve siber farkındalık odaklı eğitimler düzenler.', goals: ['CTF takımı', 'Güvenlik farkındalık eğitimleri', 'Sertifika hazırlık grupları'], members: 96, email: 'siber@kampusplus-demo.edu', instagram: '@siber_kulubu_demo', hue: g[3], verified: true },
  { id: 'c5', name: 'Fotoğrafçılık Kulübü', category: 'Sanat', interests: ['art'], description: 'Fotoğraf yürüyüşleri, sergiler ve teknik atölyeler.', about: 'Kampüs ve şehir fotoğrafçılığı üzerine buluşmalar.', goals: ['Aylık fotoğraf yürüyüşü', 'Yıl sonu sergisi', 'Editing atölyeleri'], members: 78, email: 'foto@kampusplus-demo.edu', instagram: '@foto_kulubu_demo', hue: g[4], verified: true },
  { id: 'c6', name: 'Tiyatro Kulübü', category: 'Sanat', interests: ['art', 'selfdev'], description: 'Oyunculuk atölyeleri ve dönem sonu oyunları.', about: 'Sahne sanatlarını sevenler için oyunculuk ve sahne atölyeleri.', goals: ['Dönem sonu oyunu', 'Doğaçlama geceleri', 'Sahne atölyeleri'], members: 64, email: 'tiyatro@kampusplus-demo.edu', instagram: '@tiyatro_kulubu_demo', hue: g[5], verified: true },
  { id: 'c7', name: 'Spor Kulübü', category: 'Spor', interests: ['sport'], description: 'Turnuvalar, koşu grupları ve açık hava etkinlikleri.', about: 'Farklı branşlarda turnuva ve antrenman etkinlikleri.', goals: ['Kampüs turnuvaları', 'Haftalık koşu grubu', 'Spor günleri'], members: 120, email: 'spor@kampusplus-demo.edu', instagram: '@spor_kulubu_demo', hue: g[6], verified: true },
  { id: 'c8', name: 'Sosyal Sorumluluk Kulübü', category: 'Sosyal', interests: ['social', 'volunteer'], description: 'Gönüllülük projeleri, bağış ve ağaç dikim etkinlikleri.', about: 'Toplumsal fayda üreten gönüllülük projeleri yürütür.', goals: ['Ağaç dikim kampanyaları', 'Bağış toplama', 'Gönüllülük günleri'], members: 133, email: 'sosyal@kampusplus-demo.edu', instagram: '@sosyal_kulubu_demo', hue: g[7], verified: false },
];

const ev = (id: string, title: string, clubId: string, type: CampusEvent['type'], interests: InterestId[], off: number, time: string, location: string, o: Partial<CampusEvent>, points: number, description: string): CampusEvent => ({
  id, title, clubId, type, interests, date: offsetISO(off), time, location, online: false, certificate: false, price: 0, capacity: 100, registered: 40, points, description, status: 'approved', ...o,
});

export const EVENTS: CampusEvent[] = [
  ev('e1', 'Yapay Zekâ ve Gelecek Semineri', 'c1', 'Seminer', ['ai', 'career'], 2, '14:00', 'Mühendislik Fakültesi Konferans Salonu', { certificate: true, capacity: 150, registered: 112 }, 20, 'Yapay zekânın geleceği, güncel teknolojiler ve kariyer fırsatları üzerine sektör konuşmacılarıyla açık oturum.'),
  ev('e2', 'Siber Güvenlik Atölyesi', 'c4', 'Workshop', ['security', 'software'], 1, '13:30', 'Bilgisayar Lab-2', { capacity: 40, registered: 36, certificate: true }, 30, 'Temel sızma testi kavramları ve CTF uygulamalı atölye. Kendi dizüstü bilgisayarını getir.'),
  ev('e3', 'Kariyer ve Girişimcilik Zirvesi', 'c3', 'Konferans', ['career', 'selfdev'], 5, '10:00', 'Kongre ve Kültür Merkezi', { certificate: true, capacity: 400, registered: 230 }, 20, 'Girişimciler, yatırımcılar ve insan kaynakları uzmanlarıyla panel ve networking.'),
  ev('e4', 'Web Geliştirme Workshop\'u', 'c2', 'Workshop', ['software'], 4, '15:00', 'Bilgisayar Lab-1', { capacity: 50, registered: 41 }, 30, 'React ile sıfırdan bir web uygulaması geliştiriyoruz. Başlangıç seviyesi uygundur.'),
  ev('e5', 'Veri Bilimi Eğitimi', 'c1', 'Eğitim', ['ai', 'science'], 8, '10:00', 'Online (Teams)', { online: true, certificate: true, capacity: 200, registered: 87 }, 50, 'Python ile veri analizi ve makine öğrenmesine giriş. Katılım belgesi verilir.'),
  ev('e6', 'Kampüs Hackathon: 24 Saat', 'c2', 'Hackathon', ['software', 'ai', 'career'], 12, '09:00', 'Teknoloji Geliştirme Bölgesi', { capacity: 80, registered: 55, certificate: true }, 50, '24 saat sürecek takım tabanlı geliştirme maratonu. Mentorlar ve ödüller.'),
  ev('e7', 'Ağaç Dikim Günü', 'c8', 'Sosyal Sorumluluk', ['social', 'volunteer'], 6, '11:00', 'Kampüs Yeşil Alan', { capacity: 120, registered: 64 }, 40, 'Kampüsü birlikte yeşillendiriyoruz. Fidanlar ve eldivenler kulüpten.'),
  ev('e8', 'Fotoğraf Yürüyüşü', 'c5', 'Kültür ve Sanat', ['art'], 0, '16:30', 'Kampüs Giriş Meydanı', { capacity: 30, registered: 22 }, 20, 'Gün batımında kampüs fotoğraf yürüyüşü, bol pratik.'),
  ev('e9', 'Üniversiteler Arası Futbol Turnuvası', 'c7', 'Spor', ['sport'], 9, '13:00', 'Spor Salonu / Halı Saha', { price: 25, capacity: 64, registered: 48 }, 20, 'Takım kayıtları açık; ücret hakem ve ekipman içindir.'),
  ev('e10', 'Kariyer Fuarı: Staj Günleri', 'c3', 'Kariyer Fuarı', ['career'], 15, '10:00', 'Kapalı Spor Salonu', { certificate: false, capacity: 800, registered: 320 }, 30, 'Staj ve yarı zamanlı iş ilanları için firmalarla yüz yüze görüşme.'),
  ev('e11', 'Kişisel Gelişim: Etkili Sunum', 'c6', 'Eğitim', ['selfdev'], 3, '17:00', 'Online (Zoom)', { online: true, certificate: true, capacity: 150, registered: 60 }, 50, 'Sahne tekniklerinden akademik sunuma etkili anlatım.'),
  ev('e12', 'Tiyatro Gecesi', 'c6', 'Kültür ve Sanat', ['art'], 18, '19:30', 'Kültür Merkezi Sahnesi', { capacity: 250, registered: 140 }, 20, 'Dönem oyununun prömiyeri.'),
];

const base = (p: Partial<Post> & Pick<Post, 'id' | 'title' | 'body' | 'authorName' | 'kind' | 'category'>): Post => ({
  tags: [], status: 'approved', createdAt: nowISO(), likes: 0, liked: false, shares: 0, comments: [], interests: [], ...p,
});

export const POSTS: Post[] = [
  base({ id: 'p1', clubId: 'c1', authorName: 'Yapay Zekâ Topluluğu', kind: 'Etkinlik duyurusu', category: 'Etkinlikler', title: 'Yapay Zekâ ve Gelecek Semineri', body: 'Yapay zekânın geleceğini, güncel teknolojileri ve kariyer fırsatlarını birlikte keşfediyoruz. Tüm öğrenciler davetlidir!', tags: ['#YapayZeka', '#Teknoloji', '#BŞEÜ'], eventId: 'e1', likes: 128, interests: ['ai', 'career'], comments: [{ id: 'cm1', author: 'Elif K. (demo)', text: 'Kesinlikle katılacağım! 🙌', at: nowISO() }], createdAt: new Date(Date.now() - 3600e3).toISOString() }),
  base({ id: 'p2', clubId: 'c2', authorName: 'Yazılım ve Bilişim Kulübü', kind: 'Üyelik çağrısı', category: 'Kulüpler', title: 'Ekibimize yeni üyeler arıyoruz!', body: 'Yazılım, web geliştirme ve teknolojiyle ilgileniyorsan aramıza katıl. Birlikte projeler geliştirelim!', tags: ['#Yazılım', '#Kulüp'], likes: 86, interests: ['software'], createdAt: new Date(Date.now() - 5 * 3600e3).toISOString() }),
  base({ id: 'p3', clubId: 'c3', authorName: 'Girişimcilik Kulübü', kind: 'Etkinlik duyurusu', category: 'Kariyer', title: 'Kariyer ve Girişimcilik Zirvesi', body: 'Girişimcilik dünyasını tanımak ve kariyer fırsatlarını keşfetmek isteyen öğrenciler için örnek etkinlik duyurusu.', tags: ['#Kariyer', '#Girişimcilik'], eventId: 'e3', likes: 64, interests: ['career'], createdAt: new Date(Date.now() - 20 * 3600e3).toISOString() }),
  base({ id: 'p4', authorName: 'CyberSafe Akademi (demo reklam)', kind: 'Eğitim / atölye duyurusu', category: 'Eğitimler', title: 'Ücretsiz Siber Güvenlik Eğitimi', body: 'Sponsor kuruluş tarafından sunulan ücretsiz online temel siber güvenlik eğitimi. Bu içerik prototip verisidir; gerçek bir BŞEÜ etkinliği değildir.', tags: ['#SiberGüvenlik'], sponsored: true, sponsorName: 'CyberSafe Akademi', sponsorStatus: 'approved', likes: 31, interests: ['security'], createdAt: new Date(Date.now() - 30 * 3600e3).toISOString() }),
  base({ id: 'p5', clubId: 'c8', authorName: 'Sosyal Sorumluluk Kulübü', kind: 'Etkinlik duyurusu', category: 'Etkinlikler', title: 'Ağaç Dikim Günü', body: 'Kampüsü birlikte yeşillendiriyoruz. Fidanlar kulüpten, eldivenlerini unutma!', tags: ['#Gönüllülük'], eventId: 'e7', likes: 45, interests: ['social', 'volunteer'], createdAt: new Date(Date.now() - 48 * 3600e3).toISOString() }),
  base({ id: 'p6', clubId: 'c4', authorName: 'Siber Güvenlik Kulübü', kind: 'Etkinlik duyurusu', category: 'Eğitimler', title: 'Siber Güvenlik Atölyesi kayıtları açıldı', body: 'Kontenjan sınırlı! CTF uygulamalı atölyede yerini ayırt.', tags: ['#CTF', '#Siber'], eventId: 'e2', likes: 72, interests: ['security', 'software'], createdAt: new Date(Date.now() - 8 * 3600e3).toISOString() }),
  base({ id: 'p7', authorName: 'Kampüs Duyurusu (demo)', kind: 'Kampüs paylaşımı', category: 'Kampüs', title: 'Kütüphane sınav dönemi çalışma saatleri', body: 'Final haftasında kütüphane 24 saat açık olacaktır (örnek duyuru).', tags: ['#Kütüphane'], likes: 19, interests: ['selfdev'], createdAt: new Date(Date.now() - 12 * 3600e3).toISOString() }),
];

export const MY_TICKET_SEED: Ticket[] = [
  {
    id: 't0', no: 'KMP-2026-00118', type: 'Şikâyet', category: 'Kütüphane', title: 'Kütüphane klima sorunu', desc: 'Birinci katta klima çalışmıyor, çalışma imkânsız hale geliyor.', attachments: [], location: 'Merkez Kütüphane 1. Kat', anonymous: false,
    status: 'Yanıtlandı', priority: 'Normal', unit: 'Yapı İşleri ve Teknik Daire Başkanlığı', createdAt: new Date(Date.now() - 4 * 86400e3).toISOString(), updatedAt: new Date(Date.now() - 86400e3).toISOString(),
    history: [
      { status: 'Alındı', at: new Date(Date.now() - 4 * 86400e3).toISOString() },
      { status: 'İlgili birime iletildi', at: new Date(Date.now() - 3 * 86400e3).toISOString(), note: 'Yapı İşleri birimine iletildi.' },
      { status: 'Yanıtlandı', at: new Date(Date.now() - 86400e3).toISOString(), note: 'Teknik ekip yarın kontrol edecek.' },
    ],
    messages: [{ from: 'yetkili', text: 'Teknik ekibimiz yarın 10:00\'da klimayı kontrol edecektir. Bilginize.', at: new Date(Date.now() - 86400e3).toISOString() }],
    mine: true, student: 'Yağmur Pehlivan',
  },
  // Diğer öğrenciler (demo) — yönetici panelinde görünür
  ...[
    ['KMP-2026-00119', 'Şikâyet', 'Yemekhane ve kafeterya', 'Yemekhane kuyruğu çok uzun', 'Öğle saatlerinde 40 dakikalık kuyruk oluşuyor.', 'Alındı', 'Normal', '', 2],
    ['KMP-2026-00120', 'Öneri', 'İnternet ve teknoloji', 'Kampüs Wi-Fi kapsama alanı artırılsın', 'Yurt çevresinde Wi-Fi zayıf.', 'İnceleniyor', 'Normal', 'Bilgi İşlem Daire Başkanlığı', 2],
    ['KMP-2026-00121', 'Talep', 'Ulaşım ve güvenlik', 'Akşam ring seferi talebi', '22:00 sonrası ring seferi eklenmesini rica ediyoruz.', 'Alındı', 'Yüksek', '', 1],
    ['KMP-2026-00122', 'Teşekkür / Memnuniyet', 'Öğrenci işleri', 'Öğrenci İşleri çalışanlarına teşekkür', 'Belge işlemlerim çok hızlı çözüldü.', 'Çözüldü', 'Düşük', 'Öğrenci İşleri Daire Başkanlığı', 6],
  ].map((t, i): Ticket => ({
    id: `td${i}`, no: t[0] as string, type: t[1] as Ticket['type'], category: t[2] as string, title: t[3] as string, desc: t[4] as string, attachments: [], location: 'Merkez Kampüs', anonymous: i === 0,
    status: t[5] as Ticket['status'], priority: t[6] as Ticket['priority'], unit: t[7] as string, createdAt: new Date(Date.now() - (t[8] as number) * 86400e3).toISOString(), updatedAt: new Date(Date.now() - (t[8] as number) * 86400e3).toISOString(),
    resolvedAt: t[5] === 'Çözüldü' ? new Date(Date.now() - 4 * 86400e3).toISOString() : undefined,
    history: [{ status: 'Alındı', at: new Date(Date.now() - (t[8] as number) * 86400e3).toISOString() }], messages: [], mine: false, student: `Öğrenci ${i + 2} (demo)`,
  })),
];

const DEFAULT_CHANNELS: Array<{ key: string; name: string; description: string; type: ClubChannel['type'] }> = [
  { key: 'genel', name: 'genel', description: 'Kulüp üyeleri için genel sohbet', type: 'text' },
  { key: 'duyurular', name: 'duyurular', description: 'Yönetim duyuruları ve önemli bilgiler', type: 'announcement' },
  { key: 'etkinlik-organizasyon', name: 'etkinlik-organizasyon', description: 'Etkinlik planlama ve görev paylaşımı', type: 'text' },
  { key: 'proje-ve-calismalar', name: 'proje-ve-calismalar', description: 'Projeler, kaynaklar ve çalışma notları', type: 'text' },
];

const makeChannels = (clubId: string, createdBy: string): ClubChannel[] =>
  DEFAULT_CHANNELS.map((c, i) => ({
    id: `ch-${clubId}-${c.key}`,
    clubId,
    name: c.name,
    description: c.description,
    type: c.type,
    createdAt: new Date(Date.now() - (30 - i) * 86400e3).toISOString(),
    createdBy,
  }));

export const CHAT_CHANNELS: ClubChannel[] = CLUBS.flatMap((c) => makeChannels(c.id, c.id === 'c2' ? CURRENT_USER_ID : 'system'));

export const CHAT_ROLES: ClubMemberRole[] = [
  { clubId: 'c2', userId: CURRENT_USER_ID, role: 'baskan' },
  // Demo: another member in c2 for realism
  { clubId: 'c2', userId: 'u-elif', role: 'uye' },
  // Demo: c4 has a manager (not current user) so c1/c4 access rules are visible
  { clubId: 'c4', userId: 'u-mert', role: 'uye' },
];

const msg = (id: string, clubId: string, channelKey: string, senderId: string, senderName: string, text: string, minsAgo: number): ClubMessage => ({
  id,
  clubId,
  channelId: `ch-${clubId}-${channelKey}`,
  senderId,
  senderName,
  text,
  createdAt: new Date(Date.now() - minsAgo * 60e3).toISOString(),
});

export const CHAT_MESSAGES: ClubMessage[] = [
  msg('m-c2-g1', 'c2', 'genel', 'u-elif', 'Elif K. (demo)', 'Herkese merhaba! Yeni dönem çalışmalarımıza hoş geldiniz.', 180),
  msg('m-c2-g2', 'c2', 'genel', CURRENT_USER_ID, 'Yağmur Pehlivan', 'Hoş geldin Elif! Bu dönem web projelerine başlayacağız 🚀', 170),
  msg('m-c2-g3', 'c2', 'genel', 'u-can', 'Can D. (demo)', 'Ben de React tarafında katkı vermek isterim.', 120),
  msg('m-c2-d1', 'c2', 'duyurular', CURRENT_USER_ID, 'Yağmur Pehlivan', 'Cumartesi günü proje toplantımız var.', 300),
  msg('m-c2-d2', 'c2', 'duyurular', CURRENT_USER_ID, 'Yağmur Pehlivan', 'Toplantı öncesi GitHub hesaplarınızı kanala bırakmayı unutmayın.', 290),
  msg('m-c2-e1', 'c2', 'etkinlik-organizasyon', 'u-elif', 'Elif K. (demo)', 'Hackathon hazırlıkları için görev dağılımı yapalım.', 90),
  msg('m-c2-e2', 'c2', 'etkinlik-organizasyon', CURRENT_USER_ID, 'Yağmur Pehlivan', 'Tasarım ve sunum kısmını ben üstlenebilirim.', 80),
  msg('m-c2-p1', 'c2', 'proje-ve-calismalar', 'u-can', 'Can D. (demo)', 'GitHub projelerinizi burada paylaşabilirsiniz.', 60),
  msg('m-c2-p2', 'c2', 'proje-ve-calismalar', 'u-elif', 'Elif K. (demo)', 'Ben kampüs uygulaması için bir repo açtım, birazdan link atıyorum.', 45),
  // A small sample for another club (visible only if member; keeps structure realistic)
  msg('m-c3-g1', 'c3', 'genel', 'u-demo', 'Kulüp Yöneticisi (demo)', 'Girişimcilik Kulübü sohbet alanına hoş geldiniz!', 240),
  msg('m-c3-d1', 'c3', 'duyurular', 'u-demo', 'Kulüp Yöneticisi (demo)', 'Bu hafta tanışma toplantımız var. Detaylar yakında paylaşılacak.', 200),
];

export const initialState = (): AppState => ({
  onboarded: false,
  interests: ['ai', 'software', 'career'],
  profile: { name: 'Yağmur Pehlivan', faculty: 'İktisadi ve İdari Bilimler Fakültesi', department: 'Yönetim Bilişim Sistemleri', grade: '4. sınıf', studentNo: '2021******01 (demo)', email: 'yagmur.pehlivan@demo.edu' },
  clubs: CLUBS, events: EVENTS, posts: POSTS,
  registrations: [], attended: [],
  memberships: [{ id: 'm0', clubId: 'c2', status: 'Onaylandı', motivation: 'Web geliştirmeye ilgim var.', at: new Date(Date.now() - 20 * 86400e3).toISOString(), student: 'Yağmur Pehlivan' },
    { id: 'm00', clubId: 'c4', status: 'Beklemede', motivation: 'CTF takımına katılmak istiyorum.', at: new Date(Date.now() - 2 * 86400e3).toISOString(), student: 'Mert Aydın (demo)' }],
  memberOf: ['c2'],
  reminders: [{ id: 'rm1', title: 'Bitirme projesi ara teslim', date: offsetISO(3), time: '23:59', note: 'Rapor + sunum' }],
  points: 120,
  pointHistory: [
    { id: 'ph1', text: 'Yapay Zekâ Konuşmaları Semineri (demo)', delta: 20, at: new Date(Date.now() - 12 * 86400e3).toISOString(), kind: 'kazanç' },
    { id: 'ph2', text: 'React Workshop (demo)', delta: 30, at: new Date(Date.now() - 9 * 86400e3).toISOString(), kind: 'kazanç' },
    { id: 'ph3', text: 'Sertifikalı Python Eğitimi (demo)', delta: 50, at: new Date(Date.now() - 6 * 86400e3).toISOString(), kind: 'kazanç' },
    { id: 'ph4', text: 'Sosyal Sorumluluk Günü (demo)', delta: 40, at: new Date(Date.now() - 3 * 86400e3).toISOString(), kind: 'kazanç' },
    { id: 'ph5', text: 'Ücretsiz çay ödülü kullanıldı (demo)', delta: -20, at: new Date(Date.now() - 2 * 86400e3).toISOString(), kind: 'harcama' },
  ],
  vouchers: [],
  notifs: [
    { id: 'n1', type: 'event', title: 'Sana özel etkinlik', body: 'Yapay Zekâ ve Gelecek Semineri ilgi alanlarına uygun.', at: new Date(Date.now() - 1800e3).toISOString(), read: false, link: '/etkinlik/e1' },
    { id: 'n2', type: 'event', title: 'Yeni sertifikalı eğitim', body: 'Veri Bilimi Eğitimi için kayıtlar açıldı.', at: new Date(Date.now() - 3 * 3600e3).toISOString(), read: false, link: '/etkinlik/e5' },
    { id: 'n3', type: 'club', title: 'Yazılım ve Bilişim Kulübü', body: 'Web Geliştirme Workshop\'u için son kayıt 2 gün sonra.', at: new Date(Date.now() - 6 * 3600e3).toISOString(), read: false, link: '/etkinlik/e4' },
    { id: 'n4', type: 'academic', title: 'Akademik takvim', body: 'Ders kayıt haftası yaklaşıyor (demo).', at: new Date(Date.now() - 26 * 3600e3).toISOString(), read: true, link: '/ajandam' },
    { id: 'n5', type: 'solution', title: 'Başvurun yanıtlandı', body: 'KMP-2026-00118 numaralı başvurunda yeni yanıt var.', at: new Date(Date.now() - 86400e3).toISOString(), read: true, link: '/cozum/basvuru/t0' },
  ],
  notifPrefs: { event: true, club: true, reminder: true, points: true, solution: true, academic: true },
  tickets: MY_TICKET_SEED, ticketSeq: 125,
  calendarSync: { google: false, apple: false, obs: true },
  role: 'öğrenci', chat: [], privacy: { showProfile: true, shareAttendance: false },
  chatChannels: CHAT_CHANNELS,
  chatMessages: CHAT_MESSAGES,
  chatRoles: CHAT_ROLES,
  chatReads: [],
});

/** OBS demo verisi (gerçek OBS bağlantısı YOKTUR). 0=Pzt */
export const OBS_COURSES = [
  { day: 0, time: '09:00–11:50', name: 'Kurumsal Kaynak Planlaması', room: 'D-204' },
  { day: 1, time: '13:00–15:50', name: 'Veri Madenciliği', room: 'Lab-3' },
  { day: 2, time: '10:00–12:50', name: 'Yönetim Bilişim Sistemleri Projesi', room: 'D-110' },
  { day: 3, time: '09:00–11:50', name: 'E-Ticaret Sistemleri', room: 'D-207' },
  { day: 4, time: '13:00–14:50', name: 'Bitirme Projesi Danışmanlık', room: 'Ofis' },
];
export const OBS_EXAMS = [
  { off: 4, time: '10:00', name: 'Veri Madenciliği — Vize', room: 'A-301' },
  { off: 7, time: '14:00', name: 'E-Ticaret Sistemleri — Vize', room: 'D-207' },
  { off: 10, time: '09:30', name: 'Kurumsal Kaynak Planlaması — Vize', room: 'D-204' },
];
export const OBS_ASSIGNMENTS = [
  { off: 2, name: 'Veri Madenciliği — Ödev 2' },
  { off: 6, name: 'E-Ticaret — Vaka Analizi' },
];
export const ACADEMIC_CAL = [
  { off: 3, name: 'Ders kayıt dönemi başlangıcı' },
  { off: 9, name: 'Ders ekleme-bırakma son günü' },
  { off: 20, name: 'Final sınavları başlangıcı' },
];
export const OBS_GRADES = [
  { course: 'Veri Madenciliği', note: 'Vize bekleniyor', attendance: '%92' },
  { course: 'Kurumsal Kaynak Planlaması', note: 'Ödev: 85', attendance: '%88' },
  { course: 'E-Ticaret Sistemleri', note: 'Quiz: 78', attendance: '%95' },
];
