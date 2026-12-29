import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const DB_PATH = path.join(DATA_DIR, 'kampusplus.sqlite');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

const nowISO = () => new Date().toISOString();
const offsetISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(String(password), salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL,
      faculty TEXT DEFAULT '',
      department TEXT DEFAULT '',
      grade TEXT DEFAULT '',
      student_no TEXT DEFAULT '',
      title TEXT DEFAULT '',
      unit TEXT DEFAULT '',
      managed_club_id TEXT DEFAULT '',
      onboarded INTEGER DEFAULT 1,
      interests_json TEXT DEFAULT '["ai","software","career"]',
      points INTEGER DEFAULT 0,
      notif_prefs_json TEXT DEFAULT '{"event":true,"club":true,"reminder":true,"points":true,"solution":true,"academic":true}',
      calendar_sync_json TEXT DEFAULT '{"google":false,"apple":false,"obs":true}',
      privacy_json TEXT DEFAULT '{"showProfile":true,"shareAttendance":false}',
      assistant_chat_json TEXT DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS clubs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      interests_json TEXT NOT NULL,
      description TEXT NOT NULL,
      about TEXT NOT NULL,
      goals_json TEXT NOT NULL,
      members INTEGER NOT NULL DEFAULT 1,
      email TEXT NOT NULL,
      instagram TEXT NOT NULL,
      hue TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 1,
      advisor_id TEXT DEFAULT '',
      advisor_name TEXT DEFAULT '',
      created_by_user_id TEXT DEFAULT '',
      approval_status TEXT NOT NULL DEFAULT 'approved'
    );

    CREATE TABLE IF NOT EXISTS club_requests (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      interests_json TEXT NOT NULL,
      description TEXT NOT NULL,
      about TEXT NOT NULL,
      goals_json TEXT NOT NULL,
      email TEXT NOT NULL,
      instagram TEXT NOT NULL,
      requester_user_id TEXT NOT NULL,
      requester_name TEXT NOT NULL,
      advisor_id TEXT NOT NULL,
      advisor_name TEXT NOT NULL,
      advisor_note TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending_advisor',
      created_club_id TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      reviewed_at TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      club_id TEXT NOT NULL,
      type TEXT NOT NULL,
      interests_json TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      location TEXT NOT NULL,
      online INTEGER NOT NULL DEFAULT 0,
      certificate INTEGER NOT NULL DEFAULT 0,
      price REAL NOT NULL DEFAULT 0,
      capacity INTEGER NOT NULL DEFAULT 100,
      registered INTEGER NOT NULL DEFAULT 0,
      points INTEGER NOT NULL DEFAULT 20,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'approved'
    );

    CREATE TABLE IF NOT EXISTS event_registrations (
      user_id TEXT NOT NULL,
      event_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, event_id)
    );

    CREATE TABLE IF NOT EXISTS event_attendance (
      user_id TEXT NOT NULL,
      event_id TEXT NOT NULL,
      attended_at TEXT NOT NULL,
      PRIMARY KEY (user_id, event_id)
    );

    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      author_name TEXT NOT NULL,
      club_id TEXT DEFAULT '',
      mine_user_id TEXT DEFAULT '',
      kind TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      date TEXT DEFAULT '',
      time TEXT DEFAULT '',
      location TEXT DEFAULT '',
      tags_json TEXT NOT NULL DEFAULT '[]',
      event_id TEXT DEFAULT '',
      image_name TEXT DEFAULT '',
      link TEXT DEFAULT '',
      sponsored INTEGER NOT NULL DEFAULT 0,
      sponsor_name TEXT DEFAULT '',
      sponsor_status TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'approved',
      created_at TEXT NOT NULL,
      likes INTEGER NOT NULL DEFAULT 0,
      shares INTEGER NOT NULL DEFAULT 0,
      interests_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS post_likes (
      user_id TEXT NOT NULL,
      post_id TEXT NOT NULL,
      PRIMARY KEY (user_id, post_id)
    );

    CREATE TABLE IF NOT EXISTS post_comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      user_id TEXT DEFAULT '',
      author TEXT NOT NULL,
      text TEXT NOT NULL,
      at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS memberships (
      id TEXT PRIMARY KEY,
      club_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      student TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Beklemede',
      motivation TEXT NOT NULL,
      at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      note TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS point_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      text TEXT NOT NULL,
      delta INTEGER NOT NULL,
      at TEXT NOT NULL,
      kind TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vouchers (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      reward_id TEXT NOT NULL,
      code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'aktif',
      created_at TEXT NOT NULL,
      used_at TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      at TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      link TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      no TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL,
      student TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      desc TEXT NOT NULL,
      attachments_json TEXT NOT NULL DEFAULT '[]',
      location TEXT DEFAULT '',
      anonymous INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Alındı',
      priority TEXT NOT NULL DEFAULT 'Normal',
      unit TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      resolved_at TEXT DEFAULT '',
      history_json TEXT NOT NULL DEFAULT '[]',
      messages_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS chat_channels (
      id TEXT PRIMARY KEY,
      club_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'text',
      created_at TEXT NOT NULL,
      created_by TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      club_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      sender_avatar TEXT DEFAULT '',
      text TEXT NOT NULL,
      created_at TEXT NOT NULL,
      deleted_at TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS chat_roles (
      club_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      PRIMARY KEY (club_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS chat_reads (
      club_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      last_read_at TEXT NOT NULL,
      PRIMARY KEY (club_id, channel_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

export function createDefaultChannelsForClub(clubId, createdBy) {
  const defs = [
    { key: 'genel', name: 'genel', description: 'Kulüp üyeleri için genel sohbet', type: 'text' },
    { key: 'duyurular', name: 'duyurular', description: 'Yönetim duyuruları ve önemli bilgiler', type: 'announcement' },
    { key: 'etkinlik-organizasyon', name: 'etkinlik-organizasyon', description: 'Etkinlik planlama ve görev paylaşımı', type: 'text' },
    { key: 'proje-ve-calismalar', name: 'proje-ve-calismalar', description: 'Projeler, kaynaklar ve çalışma notları', type: 'text' },
  ];
  const insertCh = db.prepare(`
    INSERT OR IGNORE INTO chat_channels (id, club_id, name, description, type, created_at, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  defs.forEach((c, i) => {
    const at = new Date(Date.now() - (30 - i) * 86400e3).toISOString();
    insertCh.run(`ch-${clubId}-${c.key}`, clubId, c.name, c.description, c.type, at, createdBy);
  });
}

export function seedIfEmpty() {
  initSchema();
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (count > 0) return;

  const insertUser = db.prepare(`
    INSERT INTO users (
      id, name, email, password_hash, role, faculty, department, grade, student_no,
      title, unit, managed_club_id, onboarded, interests_json, points, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const passHash = hashPassword('Kampus2026!');
  const createdAt = nowISO();

  // 1. Öğrenci hesapları
  insertUser.run(
    'u-yagmur', 'Yağmur Pehlivan', 'yagmur.pehlivan@bseu.edu.tr', passHash, 'öğrenci',
    'İktisadi ve İdari Bilimler Fakültesi', 'Yönetim Bilişim Sistemleri', '4. sınıf', '210410023',
    '', '', '', 1, JSON.stringify(['ai', 'software', 'career']), 120, createdAt
  );
  insertUser.run(
    'u-elif', 'Elif Kaya', 'elif.kaya@bseu.edu.tr', passHash, 'öğrenci',
    'Mühendislik Fakültesi', 'Bilgisayar Mühendisliği', '3. sınıf', '220310045',
    '', '', '', 1, JSON.stringify(['software', 'security']), 90, createdAt
  );
  // 2. Kulüp Yöneticisi hesabı
  insertUser.run(
    'u-kulup', 'Burak Demir', 'kulup.yonetici@bseu.edu.tr', passHash, 'kulüp',
    'Mühendislik Fakültesi', 'Bilgisayar Mühendisliği', '4. sınıf', '210310018',
    'Kulüp Başkanı', '', 'c2', 1, JSON.stringify(['software', 'ai', 'career']), 150, createdAt
  );
  // 3. Danışman Kulüp Hocaları
  insertUser.run(
    'u-danisman-1', 'Dr. Öğr. Üyesi Ahmet Yılmaz', 'danisman.hoca@bseu.edu.tr', passHash, 'danışman',
    'Mühendislik Fakültesi', 'Bilgisayar Mühendisliği', '', '',
    'Dr. Öğr. Üyesi', '', '', 1, JSON.stringify(['ai', 'science']), 0, createdAt
  );
  insertUser.run(
    'u-danisman-2', 'Doç. Dr. Ayşe Özkan', 'ayse.ozkan@bseu.edu.tr', passHash, 'danışman',
    'İktisadi ve İdari Bilimler Fakültesi', 'Yönetim Bilişim Sistemleri', '', '',
    'Doç. Dr. (Kulüp Danışmanı)', '', '', 1, JSON.stringify(['career', 'selfdev']), 0, createdAt
  );
  // 4. Üniversite Yöneticisi
  insertUser.run(
    'u-uni', 'Prof. Dr. Mehmet Kaya', 'universite.yonetici@bseu.edu.tr', passHash, 'üniversite',
    'Rektörlük', 'Sağlık Kültür ve Spor Daire Başkanlığı', '', '',
    'Üniversite Yöneticisi', 'Sağlık Kültür ve Spor Daire Başkanlığı', '', 1, JSON.stringify([]), 0, createdAt
  );
  // 5. Yetkili Personel
  insertUser.run(
    'u-personel', 'Selin Aydın', 'personel@bseu.edu.tr', passHash, 'personel',
    'İdari Birim', 'Bilgi İşlem Daire Başkanlığı', '', '',
    'Birim Yetkilisi', 'Bilgi İşlem Daire Başkanlığı', '', 1, JSON.stringify([]), 0, createdAt
  );

  // Kulüpler
  const hues = [
    'from-navy-600 to-turq-500', 'from-turq-600 to-navy-500', 'from-navy-700 to-blue-500', 'from-sky-600 to-turq-400',
    'from-indigo-700 to-sky-500', 'from-navy-500 to-teal-400', 'from-slate-700 to-turq-500', 'from-navy-800 to-turq-600',
  ];
  const clubsSeed = [
    ['c1', 'Yapay Zekâ Topluluğu', 'Teknoloji', ['ai', 'science'], 'Yapay zekâ ve veri bilimi üzerine seminerler ve projeler.', 'Yapay zekâ, makine öğrenmesi ve veri bilimi alanlarında öğrencileri bir araya getirir.', ['Haftalık okuma grupları', 'Sektör konuşmacılı seminerler', 'Ortak proje ve yarışma takımları'], 214, 'yz@bseu.edu.tr', '@bseu_yz', hues[0], 1, 'u-danisman-1', 'Dr. Öğr. Üyesi Ahmet Yılmaz'],
    ['c2', 'Yazılım ve Bilişim Kulübü', 'Teknoloji', ['software', 'ai'], 'Web, mobil ve açık kaynak geliştirme atölyeleri.', 'Yazılım geliştirmeyi sevenler için atölyeler, kod geceleri ve proje takımları.', ['Web geliştirme atölyeleri', 'Hackathon organizasyonu', 'Açık kaynak katkı günleri'], 187, 'yazilim@bseu.edu.tr', '@bseu_yazilim', hues[1], 1, 'u-danisman-1', 'Dr. Öğr. Üyesi Ahmet Yılmaz'],
    ['c3', 'Girişimcilik Kulübü', 'Kariyer', ['career', 'selfdev'], 'Girişimcilik ekosistemi, kariyer zirveleri ve mentorluk.', 'Girişimci adaylarını yatırımcılar ve mentorlarla buluşturur.', ['Kariyer zirveleri', 'İş fikri yarışmaları', 'Mentorluk programı'], 142, 'girisim@bseu.edu.tr', '@bseu_girisim', hues[2], 1, 'u-danisman-2', 'Doç. Dr. Ayşe Özkan'],
    ['c4', 'Siber Güvenlik Kulübü', 'Teknoloji', ['security', 'software'], 'CTF yarışmaları ve güvenlik farkındalığı eğitimleri.', 'Etik hackerlık ve siber farkındalık odaklı eğitimler düzenler.', ['CTF takımı', 'Güvenlik farkındalık eğitimleri', 'Sertifika hazırlık grupları'], 96, 'siber@bseu.edu.tr', '@bseu_siber', hues[3], 1, 'u-danisman-1', 'Dr. Öğr. Üyesi Ahmet Yılmaz'],
    ['c5', 'Fotoğrafçılık Kulübü', 'Sanat', ['art'], 'Fotoğraf yürüyüşleri, sergiler ve teknik atölyeler.', 'Kampüs ve şehir fotoğrafçılığı üzerine buluşmalar.', ['Aylık fotoğraf yürüyüşü', 'Yıl sonu sergisi', 'Editing atölyeleri'], 78, 'foto@bseu.edu.tr', '@bseu_foto', hues[4], 1, 'u-danisman-2', 'Doç. Dr. Ayşe Özkan'],
    ['c6', 'Tiyatro Kulübü', 'Sanat', ['art', 'selfdev'], 'Oyunculuk atölyeleri ve dönem sonu oyunları.', 'Sahne sanatlarını sevenler için oyunculuk ve sahne atölyeleri.', ['Dönem sonu oyunu', 'Doğaçlama geceleri', 'Sahne atölyeleri'], 64, 'tiyatro@bseu.edu.tr', '@bseu_tiyatro', hues[5], 1, 'u-danisman-2', 'Doç. Dr. Ayşe Özkan'],
    ['c7', 'Spor Kulübü', 'Spor', ['sport'], 'Turnuvalar, koşu grupları ve açık hava etkinlikleri.', 'Farklı branşlarda turnuva ve antrenman etkinlikleri.', ['Kampüs turnuvaları', 'Haftalık koşu grubu', 'Spor günleri'], 120, 'spor@bseu.edu.tr', '@bseu_spor', hues[6], 1, 'u-danisman-2', 'Doç. Dr. Ayşe Özkan'],
    ['c8', 'Sosyal Sorumluluk Kulübü', 'Sosyal', ['social', 'volunteer'], 'Gönüllülük projeleri, bağış ve ağaç dikim etkinlikleri.', 'Toplumsal fayda üreten gönüllülük projeleri yürütür.', ['Ağaç dikim kampanyaları', 'Bağış toplama', 'Gönüllülük günleri'], 133, 'sosyal@bseu.edu.tr', '@bseu_sosyal', hues[7], 0, 'u-danisman-2', 'Doç. Dr. Ayşe Özkan'],
  ];
  const insertClub = db.prepare(`
    INSERT INTO clubs (id, name, category, interests_json, description, about, goals_json, members, email, instagram, hue, verified, advisor_id, advisor_name, created_by_user_id, approval_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'system', 'approved')
  `);
  for (const c of clubsSeed) {
    insertClub.run(c[0], c[1], c[2], JSON.stringify(c[3]), c[4], c[5], JSON.stringify(c[6]), c[7], c[8], c[9], c[10], c[11], c[12], c[13]);
    createDefaultChannelsForClub(c[0], c[0] === 'c2' ? 'u-yagmur' : 'u-kulup');
  }

  // Örnek bekleyen kulüp açma talebi (Danışman Hoca onayından sonra kulüp açılacak)
  db.prepare(`
    INSERT INTO club_requests (
      id, name, category, interests_json, description, about, goals_json, email, instagram,
      requester_user_id, requester_name, advisor_id, advisor_name, advisor_note, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'pending_advisor', ?)
  `).run(
    'req-1',
    'Havacılık ve İHA Teknolojileri Kulübü',
    'Teknoloji',
    JSON.stringify(['science', 'ai', 'software']),
    'İnsansız hava araçları, model roketçilik ve otonom uçuş yarışmalarına hazırlık.',
    'TEKNOFEST İHA ve roket kategorileri için disiplinlerarası öğrenci takımları yetiştirir.',
    JSON.stringify(['TEKNOFEST İHA takımı kurulumu', 'Haftalık aerodinamik ve kontrol atölyeleri', 'Sektör teknik gezileri']),
    'iha@bseu.edu.tr',
    '@bseu_iha',
    'u-kulup',
    'Burak Demir',
    'u-danisman-1',
    'Dr. Öğr. Üyesi Ahmet Yılmaz',
    new Date(Date.now() - 4 * 3600e3).toISOString()
  );

  // Etkinlikler
  const eventsSeed = [
    ['e1', 'Yapay Zekâ ve Gelecek Semineri', 'c1', 'Seminer', ['ai', 'career'], 2, '14:00', 'Mühendislik Fakültesi Konferans Salonu', 0, 1, 0, 150, 112, 20, 'Yapay zekânın geleceği, güncel teknolojiler ve kariyer fırsatları üzerine sektör konuşmacılarıyla açık oturum.'],
    ['e2', 'Siber Güvenlik Atölyesi', 'c4', 'Workshop', ['security', 'software'], 1, '13:30', 'Bilgisayar Lab-2', 0, 1, 0, 40, 36, 30, 'Temel sızma testi kavramları ve CTF uygulamalı atölye. Kendi dizüstü bilgisayarını getir.'],
    ['e3', 'Kariyer ve Girişimcilik Zirvesi', 'c3', 'Konferans', ['career', 'selfdev'], 5, '10:00', 'Kongre ve Kültür Merkezi', 0, 1, 0, 400, 230, 20, 'Girişimciler, yatırımcılar ve insan kaynakları uzmanlarıyla panel ve networking.'],
    ['e4', "Web Geliştirme Workshop'u", 'c2', 'Workshop', ['software'], 4, '15:00', 'Bilgisayar Lab-1', 0, 0, 0, 50, 41, 30, 'React ile sıfırdan bir web uygulaması geliştiriyoruz. Başlangıç seviyesi uygundur.'],
    ['e5', 'Veri Bilimi Eğitimi', 'c1', 'Eğitim', ['ai', 'science'], 8, '10:00', 'Online (Teams)', 1, 1, 0, 200, 87, 50, 'Python ile veri analizi ve makine öğrenmesine giriş. Katılım belgesi verilir.'],
    ['e6', 'Kampüs Hackathon: 24 Saat', 'c2', 'Hackathon', ['software', 'ai', 'career'], 12, '09:00', 'Teknoloji Geliştirme Bölgesi', 0, 1, 0, 80, 55, 50, '24 saat sürecek takım tabanlı geliştirme maratonu. Mentorlar ve ödüller.'],
    ['e7', 'Ağaç Dikim Günü', 'c8', 'Sosyal Sorumluluk', ['social', 'volunteer'], 6, '11:00', 'Kampüs Yeşil Alan', 0, 0, 0, 120, 64, 40, 'Kampüsü birlikte yeşillendiriyoruz. Fidanlar ve eldivenler kulüpten.'],
    ['e8', 'Fotoğraf Yürüyüşü', 'c5', 'Kültür ve Sanat', ['art'], 0, '16:30', 'Kampüs Giriş Meydanı', 0, 0, 0, 30, 22, 20, 'Gün batımında kampüs fotoğraf yürüyüşü, bol pratik.'],
    ['e9', 'Üniversiteler Arası Futbol Turnuvası', 'c7', 'Spor', ['sport'], 9, '13:00', 'Spor Salonu / Halı Saha', 0, 0, 25, 64, 48, 20, 'Takım kayıtları açık; ücret hakem ve ekipman içindir.'],
    ['e10', 'Kariyer Fuarı: Staj Günleri', 'c3', 'Kariyer Fuarı', ['career'], 15, '10:00', 'Kapalı Spor Salonu', 0, 0, 0, 800, 320, 30, 'Staj ve yarı zamanlı iş ilanları için firmalarla yüz yüze görüşme.'],
    ['e11', 'Kişisel Gelişim: Etkili Sunum', 'c6', 'Eğitim', ['selfdev'], 3, '17:00', 'Online (Zoom)', 1, 1, 0, 150, 60, 50, 'Sahne tekniklerinden akademik sunuma etkili anlatım.'],
    ['e12', 'Tiyatro Gecesi', 'c6', 'Kültür ve Sanat', ['art'], 18, '19:30', 'Kültür Merkezi Sahnesi', 0, 0, 0, 250, 140, 20, 'Dönem oyununun prömiyeri.'],
  ];
  const insertEv = db.prepare(`
    INSERT INTO events (id, title, club_id, type, interests_json, date, time, location, online, certificate, price, capacity, registered, points, description, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')
  `);
  for (const e of eventsSeed) {
    insertEv.run(e[0], e[1], e[2], e[3], JSON.stringify(e[4]), offsetISO(e[5]), e[6], e[7], e[8], e[9], e[10], e[11], e[12], e[13], e[14]);
  }

  // Paylaşımlar
  const insertPost = db.prepare(`
    INSERT INTO posts (id, author_name, club_id, mine_user_id, kind, category, title, body, tags_json, event_id, sponsored, sponsor_name, sponsor_status, status, created_at, likes, shares, interests_json)
    VALUES (?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', ?, ?, 0, ?)
  `);
  insertPost.run('p1', 'Yapay Zekâ Topluluğu', 'c1', 'Etkinlik duyurusu', 'Etkinlikler', 'Yapay Zekâ ve Gelecek Semineri', 'Yapay zekânın geleceğini, güncel teknolojileri ve kariyer fırsatlarını birlikte keşfediyoruz. Tüm öğrenciler davetlidir!', JSON.stringify(['#YapayZeka', '#Teknoloji', '#BŞEÜ']), 'e1', 0, '', '', new Date(Date.now() - 3600e3).toISOString(), 128, JSON.stringify(['ai', 'career']));
  insertPost.run('p2', 'Yazılım ve Bilişim Kulübü', 'c2', 'Üyelik çağrısı', 'Kulüpler', 'Ekibimize yeni üyeler arıyoruz!', 'Yazılım, web geliştirme ve teknolojiyle ilgileniyorsan aramıza katıl. Birlikte projeler geliştirelim!', JSON.stringify(['#Yazılım', '#Kulüp']), '', 0, '', '', new Date(Date.now() - 5 * 3600e3).toISOString(), 86, JSON.stringify(['software']));
  insertPost.run('p3', 'Girişimcilik Kulübü', 'c3', 'Etkinlik duyurusu', 'Kariyer', 'Kariyer ve Girişimcilik Zirvesi', 'Girişimcilik dünyasını tanımak ve kariyer fırsatlarını keşfetmek isteyen öğrenciler için seminer ve networking.', JSON.stringify(['#Kariyer', '#Girişimcilik']), 'e3', 0, '', '', new Date(Date.now() - 20 * 3600e3).toISOString(), 64, JSON.stringify(['career']));
  insertPost.run('p4', 'CyberSafe Akademi', '', 'Eğitim / atölye duyurusu', 'Eğitimler', 'Ücretsiz Siber Güvenlik Eğitimi', 'Sponsor kuruluş tarafından BŞEÜ öğrencilerine özel ücretsiz online temel siber güvenlik eğitimi.', JSON.stringify(['#SiberGüvenlik']), '', 1, 'CyberSafe Akademi', 'approved', new Date(Date.now() - 30 * 3600e3).toISOString(), 31, JSON.stringify(['security']));
  insertPost.run('p5', 'Sosyal Sorumluluk Kulübü', 'c8', 'Etkinlik duyurusu', 'Etkinlikler', 'Ağaç Dikim Günü', 'Kampüsü birlikte yeşillendiriyoruz. Fidanlar kulüpten, eldivenlerini unutma!', JSON.stringify(['#Gönüllülük']), 'e7', 0, '', '', new Date(Date.now() - 48 * 3600e3).toISOString(), 45, JSON.stringify(['social', 'volunteer']));
  insertPost.run('p6', 'Siber Güvenlik Kulübü', 'c4', 'Etkinlik duyurusu', 'Eğitimler', 'Siber Güvenlik Atölyesi kayıtları açıldı', 'Kontenjan sınırlı! CTF uygulamalı atölyede yerini ayırt.', JSON.stringify(['#CTF', '#Siber']), 'e2', 0, '', '', new Date(Date.now() - 8 * 3600e3).toISOString(), 72, JSON.stringify(['security', 'software']));
  insertPost.run('p7', 'BŞEÜ Öğrenci İşleri', '', 'Kampüs paylaşımı', 'Kampüs', 'Kütüphane sınav dönemi çalışma saatleri', 'Vize ve final haftalarında merkez kütüphane 24 saat hizmet verecektir.', JSON.stringify(['#Kütüphane']), '', 0, '', '', new Date(Date.now() - 12 * 3600e3).toISOString(), 19, JSON.stringify(['selfdev']));

  db.prepare('INSERT INTO post_comments (id, post_id, user_id, author, text, at) VALUES (?, ?, ?, ?, ?, ?)').run(
    'cm1', 'p1', 'u-elif', 'Elif Kaya', 'Kesinlikle katılacağım! 🙌', nowISO()
  );

  // Üyelikler & roller
  db.prepare('INSERT INTO memberships (id, club_id, user_id, student, status, motivation, at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    'm0', 'c2', 'u-yagmur', 'Yağmur Pehlivan', 'Onaylandı', 'Web geliştirmeye ilgim var.', new Date(Date.now() - 20 * 86400e3).toISOString()
  );
  db.prepare('INSERT INTO memberships (id, club_id, user_id, student, status, motivation, at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    'm1', 'c2', 'u-elif', 'Elif Kaya', 'Onaylandı', 'Frontend ve UI/UX ekiplerine katılmak istiyorum.', new Date(Date.now() - 15 * 86400e3).toISOString()
  );
  db.prepare('INSERT INTO memberships (id, club_id, user_id, student, status, motivation, at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    'm00', 'c2', 'u-elif', 'Mert Aydın', 'Beklemede', 'React ve TypeScript atölyelerine katılmak istiyorum.', new Date(Date.now() - 2 * 86400e3).toISOString()
  );

  db.prepare('INSERT INTO chat_roles (club_id, user_id, role) VALUES (?, ?, ?)').run('c2', 'u-yagmur', 'baskan');
  db.prepare('INSERT INTO chat_roles (club_id, user_id, role) VALUES (?, ?, ?)').run('c2', 'u-kulup', 'baskan');
  db.prepare('INSERT INTO chat_roles (club_id, user_id, role) VALUES (?, ?, ?)').run('c2', 'u-elif', 'uye');

  // Sohbet mesajları
  const insertMsg = db.prepare(`INSERT INTO chat_messages (id, club_id, channel_id, sender_id, sender_name, sender_avatar, text, created_at, deleted_at) VALUES (?, ?, ?, ?, ?, '', ?, ?, '')`);
  insertMsg.run('m-c2-g1', 'c2', 'ch-c2-genel', 'u-elif', 'Elif Kaya', 'Herkese merhaba! Yeni dönem çalışmalarımıza hoş geldiniz.', new Date(Date.now() - 180 * 60e3).toISOString());
  insertMsg.run('m-c2-g2', 'c2', 'ch-c2-genel', 'u-yagmur', 'Yağmur Pehlivan', 'Hoş geldin Elif! Bu dönem web projelerine başlayacağız 🚀', new Date(Date.now() - 170 * 60e3).toISOString());
  insertMsg.run('m-c2-d1', 'c2', 'ch-c2-duyurular', 'u-kulup', 'Burak Demir', 'Cumartesi günü proje toplantımız var. Tüm ekip davetlidir.', new Date(Date.now() - 300 * 60e3).toISOString());
  insertMsg.run('m-c2-e1', 'c2', 'ch-c2-etkinlik-organizasyon', 'u-elif', 'Elif Kaya', 'Hackathon hazırlıkları için görev dağılımı yapalım.', new Date(Date.now() - 90 * 60e3).toISOString());
  insertMsg.run('m-c2-p1', 'c2', 'ch-c2-proje-ve-calismalar', 'u-yagmur', 'Yağmur Pehlivan', 'Kampüs+ geliştirme notlarını burada paylaşıyoruz.', new Date(Date.now() - 60 * 60e3).toISOString());

  // Hatırlatıcılar & puan geçmişi & bildirimler (Yağmur)
  db.prepare('INSERT INTO reminders (id, user_id, title, date, time, note) VALUES (?, ?, ?, ?, ?, ?)').run(
    'rm1', 'u-yagmur', 'Bitirme projesi ara teslim', offsetISO(3), '23:59', 'Rapor + sunum'
  );
  const phSeed = [
    ['ph1', 'Yapay Zekâ Konuşmaları Semineri', 20, 12, 'kazanç'],
    ['ph2', 'React Workshop', 30, 9, 'kazanç'],
    ['ph3', 'Sertifikalı Python Eğitimi', 50, 6, 'kazanç'],
    ['ph4', 'Sosyal Sorumluluk Günü', 40, 3, 'kazanç'],
    ['ph5', 'Kampüs Kafeterya indirim kuponu', -20, 2, 'harcama'],
  ];
  const insertPh = db.prepare('INSERT INTO point_history (id, user_id, text, delta, at, kind) VALUES (?, ?, ?, ?, ?, ?)');
  for (const ph of phSeed) {
    insertPh.run(ph[0], 'u-yagmur', ph[1], ph[2], new Date(Date.now() - ph[3] * 86400e3).toISOString(), ph[4]);
  }

  const notifSeed = [
    ['n1', 'u-yagmur', 'event', 'Sana özel etkinlik', 'Yapay Zekâ ve Gelecek Semineri ilgi alanlarına uygun.', 1800e3, 0, '/etkinlik/e1'],
    ['n2', 'u-yagmur', 'event', 'Yeni sertifikalı eğitim', 'Veri Bilimi Eğitimi için kayıtlar açıldı.', 3 * 3600e3, 0, '/etkinlik/e5'],
    ['n3', 'u-yagmur', 'club', 'Yazılım ve Bilişim Kulübü', "Web Geliştirme Workshop'u için son kayıt 2 gün sonra.", 6 * 3600e3, 0, '/etkinlik/e4'],
    ['n4', 'u-yagmur', 'academic', 'Akademik takvim', 'Ders kayıt haftası yaklaşıyor.', 26 * 3600e3, 1, '/ajandam'],
    ['n5', 'u-yagmur', 'solution', 'Başvurun yanıtlandı', 'KMP-2026-00118 numaralı başvurunda yeni yanıt var.', 86400e3, 1, '/cozum/basvuru/t0'],
    ['n6', 'u-danisman-1', 'club', 'Yeni Kulüp Açma Talebi', 'Burak Demir "Havacılık ve İHA Teknolojileri Kulübü" için danışman onayınızı bekliyor.', 4 * 3600e3, 0, '/yonetim'],
  ];
  const insertN = db.prepare('INSERT INTO notifications (id, user_id, type, title, body, at, read, link) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  for (const n of notifSeed) {
    insertN.run(n[0], n[1], n[2], n[3], n[4], new Date(Date.now() - n[5]).toISOString(), n[6], n[7]);
  }

  // Çözüm Merkezi Talepleri
  const insertTicket = db.prepare(`
    INSERT INTO tickets (
      id, no, user_id, student, type, category, title, desc, attachments_json, location, anonymous,
      status, priority, unit, created_at, updated_at, resolved_at, history_json, messages_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertTicket.run(
    't0', 'KMP-2026-00118', 'u-yagmur', 'Yağmur Pehlivan', 'Şikâyet', 'Kütüphane', 'Kütüphane klima sorunu',
    'Birinci katta klima çalışmıyor, çalışma imkânsız hale geliyor.', 'Merkez Kütüphane 1. Kat', 0,
    'Yanıtlandı', 'Normal', 'Yapı İşleri ve Teknik Daire Başkanlığı',
    new Date(Date.now() - 4 * 86400e3).toISOString(), new Date(Date.now() - 86400e3).toISOString(), '',
    JSON.stringify([
      { status: 'Alındı', at: new Date(Date.now() - 4 * 86400e3).toISOString() },
      { status: 'İlgili birime iletildi', at: new Date(Date.now() - 3 * 86400e3).toISOString(), note: 'Yapı İşleri birimine iletildi.' },
      { status: 'Yanıtlandı', at: new Date(Date.now() - 86400e3).toISOString(), note: 'Teknik ekip yarın kontrol edecek.' },
    ]),
    JSON.stringify([{ from: 'yetkili', text: "Teknik ekibimiz yarın 10:00'da klimayı kontrol edecektir. Bilginize.", at: new Date(Date.now() - 86400e3).toISOString() }])
  );
  insertTicket.run(
    'td0', 'KMP-2026-00119', 'u-elif', 'Elif Kaya', 'Şikâyet', 'Yemekhane ve kafeterya', 'Yemekhane kuyruğu çok uzun',
    'Öğle saatlerinde 40 dakikalık kuyruk oluşuyor.', 'Merkez Yemekhane', 1,
    'Alındı', 'Normal', '', new Date(Date.now() - 2 * 86400e3).toISOString(), new Date(Date.now() - 2 * 86400e3).toISOString(), '',
    JSON.stringify([{ status: 'Alındı', at: new Date(Date.now() - 2 * 86400e3).toISOString() }]), '[]'
  );
  insertTicket.run(
    'td1', 'KMP-2026-00120', 'u-elif', 'Elif Kaya', 'Öneri', 'İnternet ve teknoloji', 'Kampüs Wi-Fi kapsama alanı artırılsın',
    'Yurt çevresinde eduroam bağlantısı zayıf.', 'Merkez Kampüs Yurt Çevresi', 0,
    'İnceleniyor', 'Normal', 'Bilgi İşlem Daire Başkanlığı', new Date(Date.now() - 2 * 86400e3).toISOString(), new Date(Date.now() - 86400e3).toISOString(), '',
    JSON.stringify([
      { status: 'Alındı', at: new Date(Date.now() - 2 * 86400e3).toISOString() },
      { status: 'İnceleniyor', at: new Date(Date.now() - 86400e3).toISOString(), note: 'Bilgi İşlem ekibine aktarıldı.' },
    ]), '[]'
  );
  insertTicket.run(
    'td2', 'KMP-2026-00121', 'u-yagmur', 'Yağmur Pehlivan', 'Talep', 'Ulaşım ve güvenlik', 'Akşam ring seferi talebi',
    '22:00 sonrası ring seferi eklenmesini rica ediyoruz.', 'Kampüs Ring Durağı', 0,
    'Alındı', 'Yüksek', '', new Date(Date.now() - 86400e3).toISOString(), new Date(Date.now() - 86400e3).toISOString(), '',
    JSON.stringify([{ status: 'Alındı', at: new Date(Date.now() - 86400e3).toISOString() }]), '[]'
  );
  insertTicket.run(
    'td3', 'KMP-2026-00122', 'u-elif', 'Elif Kaya', 'Teşekkür / Memnuniyet', 'Öğrenci işleri', 'Öğrenci İşleri çalışanlarına teşekkür',
    'Belge işlemlerim çok hızlı çözüldü.', 'Merkez Kampüs', 0,
    'Çözüldü', 'Düşük', 'Öğrenci İşleri Daire Başkanlığı', new Date(Date.now() - 6 * 86400e3).toISOString(), new Date(Date.now() - 4 * 86400e3).toISOString(), new Date(Date.now() - 4 * 86400e3).toISOString(),
    JSON.stringify([{ status: 'Alındı', at: new Date(Date.now() - 6 * 86400e3).toISOString() }, { status: 'Çözüldü', at: new Date(Date.now() - 4 * 86400e3).toISOString() }]), '[]'
  );

  db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run('ticket_seq', '125');
}
