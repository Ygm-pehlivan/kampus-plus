import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { db, seedIfEmpty, hashPassword, verifyPassword, uid, createDefaultChannelsForClub } from './db.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const PORT = Number(process.env.PORT || 3001);

seedIfEmpty();

const REWARDS_MAP = {
  r1: { title: 'Kahvede %20 indirim', cost: 100 },
  r2: { title: 'Ücretsiz kahve', cost: 200 },
  r3: { title: 'Kahve + kruvasan', cost: 300 },
};

const HUES = [
  'from-navy-600 to-turq-500',
  'from-turq-600 to-navy-500',
  'from-navy-700 to-blue-500',
  'from-sky-600 to-turq-400',
  'from-indigo-700 to-sky-500',
  'from-navy-500 to-teal-400',
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

const nowISO = () => new Date().toISOString();

const parseJSON = (str, fallback) => {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch {
    return fallback;
  }
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

function getUserByToken(token) {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`
    )
    .get(token, nowISO());
  return row || null;
}

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    faculty: u.faculty || '',
    department: u.department || '',
    grade: u.grade || '',
    studentNo: u.student_no || '',
    title: u.title || '',
    unit: u.unit || '',
    managedClubId: u.managed_club_id || '',
  };
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const createdAt = nowISO();
  const expiresAt = new Date(Date.now() + 30 * 86400e3).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    token,
    userId,
    createdAt,
    expiresAt
  );
  return token;
}

function addNotification(userId, type, title, body, link = '') {
  db.prepare(
    'INSERT INTO notifications (id, user_id, type, title, body, at, read, link) VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
  ).run(uid('n'), userId, type, title, body, nowISO(), link);
}

function getUserClubRole(clubId, userId) {
  const row = db.prepare('SELECT role FROM chat_roles WHERE club_id = ? AND user_id = ?').get(clubId, userId);
  if (row) return row.role;
  const m = db
    .prepare("SELECT status FROM memberships WHERE club_id = ? AND user_id = ? AND status = 'Onaylandı'")
    .get(clubId, userId);
  return m ? 'uye' : null;
}

function buildStateForUser(u) {
  const userId = u.id;

  const clubs = db
    .prepare('SELECT * FROM clubs ORDER BY rowid ASC')
    .all()
    .map((c) => ({
      id: c.id,
      name: c.name,
      category: c.category,
      interests: parseJSON(c.interests_json, []),
      description: c.description,
      about: c.about,
      goals: parseJSON(c.goals_json, []),
      members: c.members,
      email: c.email,
      instagram: c.instagram,
      hue: c.hue,
      verified: Boolean(c.verified),
      advisorId: c.advisor_id || undefined,
      advisorName: c.advisor_name || undefined,
      createdByUserId: c.created_by_user_id || undefined,
      approvalStatus: c.approval_status || 'approved',
    }));

  const events = db
    .prepare('SELECT * FROM events ORDER BY date ASC, time ASC')
    .all()
    .map((e) => ({
      id: e.id,
      title: e.title,
      clubId: e.club_id,
      type: e.type,
      interests: parseJSON(e.interests_json, []),
      date: e.date,
      time: e.time,
      location: e.location,
      online: Boolean(e.online),
      certificate: Boolean(e.certificate),
      price: e.price,
      capacity: e.capacity,
      registered: e.registered,
      points: e.points,
      description: e.description,
      status: e.status,
    }));

  const likedPostIds = new Set(
    db
      .prepare('SELECT post_id FROM post_likes WHERE user_id = ?')
      .all(userId)
      .map((r) => r.post_id)
  );

  const commentsByPost = new Map();
  for (const c of db.prepare('SELECT * FROM post_comments ORDER BY at ASC').all()) {
    if (!commentsByPost.has(c.post_id)) commentsByPost.set(c.post_id, []);
    commentsByPost.get(c.post_id).push({ id: c.id, author: c.author, text: c.text, at: c.at });
  }

  const posts = db
    .prepare('SELECT * FROM posts ORDER BY created_at DESC')
    .all()
    .map((p) => ({
      id: p.id,
      authorName: p.author_name,
      clubId: p.club_id || undefined,
      mine: p.mine_user_id === userId,
      kind: p.kind,
      category: p.category,
      title: p.title,
      body: p.body,
      date: p.date || undefined,
      time: p.time || undefined,
      location: p.location || undefined,
      tags: parseJSON(p.tags_json, []),
      eventId: p.event_id || undefined,
      imageName: p.image_name || undefined,
      link: p.link || undefined,
      sponsored: Boolean(p.sponsored),
      sponsorName: p.sponsor_name || undefined,
      sponsorStatus: p.sponsor_status || undefined,
      status: p.status,
      createdAt: p.created_at,
      likes: p.likes,
      liked: likedPostIds.has(p.id),
      shares: p.shares,
      comments: commentsByPost.get(p.id) || [],
      interests: parseJSON(p.interests_json, []),
    }));

  const registrations = db
    .prepare('SELECT event_id FROM event_registrations WHERE user_id = ?')
    .all(userId)
    .map((r) => r.event_id);

  const attended = db
    .prepare('SELECT event_id FROM event_attendance WHERE user_id = ?')
    .all(userId)
    .map((r) => r.event_id);

  const memberships = db
    .prepare('SELECT * FROM memberships ORDER BY at DESC')
    .all()
    .map((m) => ({
      id: m.id,
      clubId: m.club_id,
      status: m.status,
      motivation: m.motivation,
      at: m.at,
      student: m.student,
    }));

  const memberOfRows = db
    .prepare("SELECT club_id FROM memberships WHERE user_id = ? AND status = 'Onaylandı'")
    .all(userId)
    .map((m) => m.club_id);
  const roleClubRows = db
    .prepare('SELECT club_id FROM chat_roles WHERE user_id = ?')
    .all(userId)
    .map((r) => r.club_id);
  const memberOf = Array.from(new Set([...memberOfRows, ...roleClubRows]));

  const reminders = db
    .prepare('SELECT * FROM reminders WHERE user_id = ? ORDER BY date ASC, time ASC')
    .all(userId)
    .map((r) => ({ id: r.id, title: r.title, date: r.date, time: r.time, note: r.note || undefined }));

  const pointHistory = db
    .prepare('SELECT * FROM point_history WHERE user_id = ? ORDER BY at DESC')
    .all(userId)
    .map((h) => ({ id: h.id, text: h.text, delta: h.delta, at: h.at, kind: h.kind }));

  const vouchers = db
    .prepare('SELECT * FROM vouchers WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId)
    .map((v) => ({
      id: v.id,
      rewardId: v.reward_id,
      code: v.code,
      status: v.status,
      createdAt: v.created_at,
      usedAt: v.used_at || undefined,
    }));

  const notifs = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY at DESC')
    .all(userId)
    .map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      at: n.at,
      read: Boolean(n.read),
      link: n.link || undefined,
    }));

  const tickets = db
    .prepare('SELECT * FROM tickets ORDER BY updated_at DESC')
    .all()
    .map((t) => ({
      id: t.id,
      no: t.no,
      type: t.type,
      category: t.category,
      title: t.title,
      desc: t.desc,
      attachments: parseJSON(t.attachments_json, []),
      location: t.location || '',
      anonymous: Boolean(t.anonymous),
      status: t.status,
      priority: t.priority,
      unit: t.unit || '',
      createdAt: t.created_at,
      updatedAt: t.updated_at,
      resolvedAt: t.resolved_at || undefined,
      history: parseJSON(t.history_json, []),
      messages: parseJSON(t.messages_json, []),
      mine: t.user_id === userId,
      student: t.student,
    }));

  const advisors = db
    .prepare("SELECT id, name, department, title, email FROM users WHERE role = 'danışman' ORDER BY name ASC")
    .all()
    .map((a) => ({
      id: a.id,
      name: a.name,
      department: a.department || '',
      title: a.title || 'Danışman Öğretim Üyesi',
      email: a.email,
    }));

  const clubRequests = db
    .prepare('SELECT * FROM club_requests ORDER BY created_at DESC')
    .all()
    .map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      interests: parseJSON(r.interests_json, []),
      description: r.description,
      about: r.about,
      goals: parseJSON(r.goals_json, []),
      email: r.email,
      instagram: r.instagram,
      requesterUserId: r.requester_user_id,
      requesterName: r.requester_name,
      advisorId: r.advisor_id,
      advisorName: r.advisor_name,
      advisorNote: r.advisor_note || undefined,
      status: r.status,
      createdClubId: r.created_club_id || undefined,
      createdAt: r.created_at,
      reviewedAt: r.reviewed_at || undefined,
    }));

  const chatChannels = db
    .prepare('SELECT * FROM chat_channels ORDER BY created_at ASC')
    .all()
    .map((c) => ({
      id: c.id,
      clubId: c.club_id,
      name: c.name,
      description: c.description,
      type: c.type,
      createdAt: c.created_at,
      createdBy: c.created_by,
    }));

  const chatMessages = db
    .prepare('SELECT * FROM chat_messages ORDER BY created_at ASC')
    .all()
    .map((m) => ({
      id: m.id,
      clubId: m.club_id,
      channelId: m.channel_id,
      senderId: m.sender_id,
      senderName: m.sender_name,
      senderAvatar: m.sender_avatar || undefined,
      text: m.text,
      createdAt: m.created_at,
      deletedAt: m.deleted_at || undefined,
    }));

  const chatRoles = db
    .prepare('SELECT * FROM chat_roles')
    .all()
    .map((r) => ({ clubId: r.club_id, userId: r.user_id, role: r.role }));

  const chatReads = db
    .prepare('SELECT * FROM chat_reads WHERE user_id = ?')
    .all(userId)
    .map((r) => ({ clubId: r.club_id, channelId: r.channel_id, userId: r.user_id, lastReadAt: r.last_read_at }));

  const seqRow = db.prepare("SELECT value FROM meta WHERE key = 'ticket_seq'").get();

  return {
    userId,
    managedClubId: u.managed_club_id || '',
    staffUnit: u.unit || '',
    advisors,
    clubRequests,
    onboarded: Boolean(u.onboarded),
    interests: parseJSON(u.interests_json, []),
    profile: {
      name: u.name,
      faculty: u.faculty || 'Bilecik Şeyh Edebali Üniversitesi',
      department: u.department || '',
      grade: u.grade || '',
      studentNo: u.student_no || u.title || '',
      email: u.email,
    },
    clubs,
    events,
    posts,
    registrations,
    attended,
    memberships,
    memberOf,
    reminders,
    points: u.points || 0,
    pointHistory,
    vouchers,
    notifs,
    notifPrefs: parseJSON(u.notif_prefs_json, {
      event: true,
      club: true,
      reminder: true,
      points: true,
      solution: true,
      academic: true,
    }),
    tickets,
    calendarSync: parseJSON(u.calendar_sync_json, { google: false, apple: false, obs: true }),
    role: u.role,
    ticketSeq: Number(seqRow?.value || 125),
    chat: parseJSON(u.assistant_chat_json, []),
    privacy: parseJSON(u.privacy_json, { showProfile: true, shareAttendance: false }),
    chatChannels,
    chatMessages,
    chatRoles,
    chatReads,
  };
}

function normalizeChannelName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9çğıöşü_-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 40);
}

async function handleApi(req, res, pathname) {
  const method = req.method || 'GET';

  if (method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = db.prepare('SELECT * FROM users WHERE lower(email) = ?').get(email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return sendJson(res, 401, { error: 'E-posta veya şifre hatalı.' });
    }
    const token = createSession(user.id);
    return sendJson(res, 200, { token, user: sanitizeUser(user), state: buildStateForUser(user) });
  }

  if (method === 'POST' && pathname === '/api/auth/register') {
    const body = await readBody(req);
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const faculty = String(body.faculty || 'İktisadi ve İdari Bilimler Fakültesi').trim();
    const department = String(body.department || 'Yönetim Bilişim Sistemleri').trim();
    const grade = String(body.grade || '1. sınıf').trim();
    const studentNo = String(body.studentNo || '').trim();

    if (!name || !email || password.length < 6) {
      return sendJson(res, 400, { error: 'Ad soyad, geçerli e-posta ve en az 6 karakterli şifre gerekli.' });
    }
    const exists = db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(email);
    if (exists) {
      return sendJson(res, 409, { error: 'Bu e-posta adresi ile kayıtlı bir hesap zaten var.' });
    }

    const userId = uid('u');
    const createdAt = nowISO();
    db.prepare(
      `INSERT INTO users (
        id, name, email, password_hash, role, faculty, department, grade, student_no,
        onboarded, interests_json, points, created_at
      ) VALUES (?, ?, ?, ?, 'öğrenci', ?, ?, ?, ?, 0, '["ai","software"]', 50, ?)`
    ).run(userId, name, email, hashPassword(password), faculty, department, grade, studentNo || `25${Math.floor(100000 + Math.random() * 899999)}`, createdAt);

    db.prepare('INSERT INTO point_history (id, user_id, text, delta, at, kind) VALUES (?, ?, ?, ?, ?, ?)').run(
      uid('ph'),
      userId,
      'Kampüs+ hoş geldin puanı',
      50,
      createdAt,
      'kazanç'
    );
    addNotification(userId, 'academic', "Kampüs+'a hoş geldin!", 'Hesabın oluşturuldu ve 50 hoş geldin puanı tanımlandı.', '/kesfet');

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const token = createSession(userId);
    return sendJson(res, 201, { token, user: sanitizeUser(user), state: buildStateForUser(user) });
  }

  // Authenticated routes below
  const token = getBearerToken(req);
  const user = getUserByToken(token);
  if (!user) {
    return sendJson(res, 401, { error: 'Oturum gerekli veya süresi doldu.' });
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    return sendJson(res, 200, { user: sanitizeUser(user) });
  }

  if (method === 'GET' && pathname === '/api/state') {
    return sendJson(res, 200, { user: sanitizeUser(user), state: buildStateForUser(user) });
  }

  if (method === 'POST' && pathname === '/api/profile/onboarding') {
    const body = await readBody(req);
    const interests = Array.isArray(body.interests) ? body.interests : [];
    db.prepare('UPDATE users SET interests_json = ?, onboarded = 1 WHERE id = ?').run(JSON.stringify(interests), user.id);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'PATCH' && pathname === '/api/profile') {
    const body = await readBody(req);
    if (body.profile) {
      const p = body.profile;
      db.prepare('UPDATE users SET name = ?, email = ?, faculty = ?, department = ?, grade = ? WHERE id = ?').run(
        String(p.name ?? user.name),
        String(p.email ?? user.email),
        String(p.faculty ?? user.faculty),
        String(p.department ?? user.department),
        String(p.grade ?? user.grade),
        user.id
      );
    }
    if (body.interests) {
      db.prepare('UPDATE users SET interests_json = ? WHERE id = ?').run(JSON.stringify(body.interests), user.id);
    }
    if (body.notifPrefs) {
      db.prepare('UPDATE users SET notif_prefs_json = ? WHERE id = ?').run(JSON.stringify(body.notifPrefs), user.id);
    }
    if (body.calendarSync) {
      db.prepare('UPDATE users SET calendar_sync_json = ? WHERE id = ?').run(JSON.stringify(body.calendarSync), user.id);
    }
    if (body.privacy) {
      db.prepare('UPDATE users SET privacy_json = ? WHERE id = ?').run(JSON.stringify(body.privacy), user.id);
    }
    if (body.chat) {
      db.prepare('UPDATE users SET assistant_chat_json = ? WHERE id = ?').run(JSON.stringify(body.chat), user.id);
    }
    return sendJson(res, 200, { ok: true });
  }

  // Posts
  if (method === 'POST' && pathname === '/api/posts') {
    const b = await readBody(req);
    const id = b.id || uid('p');
    const createdAt = b.createdAt || nowISO();
    const status = b.status || (b.sponsored ? 'pending' : 'approved');
    db.prepare(
      `INSERT INTO posts (
        id, author_name, club_id, mine_user_id, kind, category, title, body, date, time, location,
        tags_json, event_id, image_name, link, sponsored, sponsor_name, sponsor_status, status,
        created_at, likes, shares, interests_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)`
    ).run(
      id,
      String(b.authorName || user.name),
      String(b.clubId || ''),
      user.id,
      String(b.kind || 'Kampüs paylaşımı'),
      String(b.category || 'Kampüs'),
      String(b.title || ''),
      String(b.body || ''),
      String(b.date || ''),
      String(b.time || ''),
      String(b.location || ''),
      JSON.stringify(b.tags || []),
      String(b.eventId || ''),
      String(b.imageName || ''),
      String(b.link || ''),
      b.sponsored ? 1 : 0,
      String(b.sponsorName || ''),
      String(b.sponsorStatus || (b.sponsored ? 'pending' : '')),
      status,
      createdAt,
      JSON.stringify(b.interests || [])
    );
    return sendJson(res, 201, { ok: true, id });
  }

  const likeMatch = pathname.match(/^\/api\/posts\/([^/]+)\/like$/);
  if (method === 'POST' && likeMatch) {
    const postId = likeMatch[1];
    const existing = db.prepare('SELECT 1 FROM post_likes WHERE user_id = ? AND post_id = ?').get(user.id, postId);
    if (existing) {
      db.prepare('DELETE FROM post_likes WHERE user_id = ? AND post_id = ?').run(user.id, postId);
      db.prepare('UPDATE posts SET likes = MAX(0, likes - 1) WHERE id = ?').run(postId);
    } else {
      db.prepare('INSERT INTO post_likes (user_id, post_id) VALUES (?, ?)').run(user.id, postId);
      db.prepare('UPDATE posts SET likes = likes + 1 WHERE id = ?').run(postId);
    }
    return sendJson(res, 200, { ok: true, liked: !existing });
  }

  const shareMatch = pathname.match(/^\/api\/posts\/([^/]+)\/share$/);
  if (method === 'POST' && shareMatch) {
    db.prepare('UPDATE posts SET shares = shares + 1 WHERE id = ?').run(shareMatch[1]);
    return sendJson(res, 200, { ok: true });
  }

  const commentMatch = pathname.match(/^\/api\/posts\/([^/]+)\/comment$/);
  if (method === 'POST' && commentMatch) {
    const b = await readBody(req);
    const text = String(b.text || '').trim();
    if (!text) return sendJson(res, 400, { error: 'Yorum boş olamaz.' });
    const id = uid('cm');
    db.prepare('INSERT INTO post_comments (id, post_id, user_id, author, text, at) VALUES (?, ?, ?, ?, ?, ?)').run(
      id,
      commentMatch[1],
      user.id,
      user.name,
      text,
      nowISO()
    );
    return sendJson(res, 201, { ok: true, id });
  }

  const postReviewMatch = pathname.match(/^\/api\/posts\/([^/]+)\/review$/);
  if (method === 'POST' && postReviewMatch) {
    if (user.role !== 'üniversite') return sendJson(res, 403, { error: 'Yalnızca üniversite yöneticisi onaylayabilir.' });
    const b = await readBody(req);
    const postId = postReviewMatch[1];
    if (b.mode === 'sponsor') {
      db.prepare('UPDATE posts SET sponsor_status = ?, status = ? WHERE id = ?').run(
        b.ok ? 'approved' : 'rejected',
        b.ok ? 'approved' : 'rejected',
        postId
      );
    } else {
      db.prepare('UPDATE posts SET status = ? WHERE id = ?').run(b.status, postId);
    }
    return sendJson(res, 200, { ok: true });
  }

  // Events
  if (method === 'POST' && pathname === '/api/events') {
    if (!['kulüp', 'üniversite'].includes(user.role)) {
      return sendJson(res, 403, { error: 'Etkinlik oluşturma yetkiniz yok.' });
    }
    const b = await readBody(req);
    const id = b.id || uid('e');
    db.prepare(
      `INSERT INTO events (id, title, club_id, type, interests_json, date, time, location, online, certificate, price, capacity, registered, points, description, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'approved')`
    ).run(
      id,
      String(b.title || ''),
      String(b.clubId || user.managed_club_id || 'c2'),
      String(b.type || 'Seminer'),
      JSON.stringify(b.interests || []),
      String(b.date || offsetISO(7)),
      String(b.time || '14:00'),
      String(b.location || 'Merkez Kampüs'),
      b.online ? 1 : 0,
      b.certificate ? 1 : 0,
      Number(b.price || 0),
      Number(b.capacity || 100),
      Number(b.points || 20),
      String(b.description || '')
    );
    return sendJson(res, 201, { ok: true, id });
  }

  const evRegMatch = pathname.match(/^\/api\/events\/([^/]+)\/register$/);
  if (method === 'POST' && evRegMatch) {
    const eventId = evRegMatch[1];
    const existing = db.prepare('SELECT 1 FROM event_registrations WHERE user_id = ? AND event_id = ?').get(user.id, eventId);
    if (existing) {
      db.prepare('DELETE FROM event_registrations WHERE user_id = ? AND event_id = ?').run(user.id, eventId);
      db.prepare('UPDATE events SET registered = MAX(0, registered - 1) WHERE id = ?').run(eventId);
      return sendJson(res, 200, { ok: true, registered: false });
    }
    const ev = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!ev) return sendJson(res, 404, { error: 'Etkinlik bulunamadı.' });
    if (ev.registered >= ev.capacity) return sendJson(res, 409, { error: 'Kontenjan dolu.' });
    db.prepare('INSERT INTO event_registrations (user_id, event_id, created_at) VALUES (?, ?, ?)').run(user.id, eventId, nowISO());
    db.prepare('UPDATE events SET registered = registered + 1 WHERE id = ?').run(eventId);
    return sendJson(res, 200, { ok: true, registered: true });
  }

  const evAttMatch = pathname.match(/^\/api\/events\/([^/]+)\/attend$/);
  if (method === 'POST' && evAttMatch) {
    const eventId = evAttMatch[1];
    const already = db.prepare('SELECT 1 FROM event_attendance WHERE user_id = ? AND event_id = ?').get(user.id, eventId);
    if (already) return sendJson(res, 409, { error: 'Bu etkinlik için katılım puanı zaten alındı.' });
    const ev = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
    if (!ev) return sendJson(res, 404, { error: 'Etkinlik bulunamadı.' });
    const at = nowISO();
    db.exec('BEGIN');
    try {
      db.prepare('INSERT INTO event_attendance (user_id, event_id, attended_at) VALUES (?, ?, ?)').run(user.id, eventId, at);
      db.prepare('UPDATE users SET points = points + ? WHERE id = ?').run(ev.points, user.id);
      db.prepare('INSERT INTO point_history (id, user_id, text, delta, at, kind) VALUES (?, ?, ?, ?, ?, ?)').run(
        uid('ph'),
        user.id,
        `${ev.title} katılımı`,
        ev.points,
        at,
        'kazanç'
      );
      addNotification(user.id, 'points', `+${ev.points} puan kazandın!`, `${ev.title} katılımın QR ile doğrulandı.`, '/oduller');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    return sendJson(res, 200, { ok: true, pointsAwarded: ev.points });
  }

  // Memberships
  if (method === 'POST' && pathname === '/api/memberships/apply') {
    const b = await readBody(req);
    const clubId = String(b.clubId || '');
    const motivation = String(b.motivation || '').trim();
    const club = db.prepare('SELECT id, name FROM clubs WHERE id = ?').get(clubId);
    if (!club) return sendJson(res, 404, { error: 'Kulüp bulunamadı.' });
    const id = b.id || uid('m');
    db.prepare('INSERT INTO memberships (id, club_id, user_id, student, status, motivation, at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      id,
      clubId,
      user.id,
      user.name,
      'Beklemede',
      motivation,
      nowISO()
    );
    return sendJson(res, 201, { ok: true, id });
  }

  const memDeleteMatch = pathname.match(/^\/api\/memberships\/([^/]+)$/);
  if (method === 'DELETE' && memDeleteMatch) {
    db.prepare('DELETE FROM memberships WHERE id = ? AND user_id = ?').run(memDeleteMatch[1], user.id);
    return sendJson(res, 200, { ok: true });
  }

  const memReviewMatch = pathname.match(/^\/api\/memberships\/([^/]+)\/review$/);
  if (method === 'POST' && memReviewMatch) {
    if (!['kulüp', 'üniversite'].includes(user.role)) {
      return sendJson(res, 403, { error: 'Üyelik inceleme yetkiniz yok.' });
    }
    const b = await readBody(req);
    const m = db.prepare('SELECT * FROM memberships WHERE id = ?').get(memReviewMatch[1]);
    if (!m) return sendJson(res, 404, { error: 'Başvuru bulunamadı.' });
    const nextStatus = b.ok ? 'Onaylandı' : 'Reddedildi';
    db.exec('BEGIN');
    try {
      db.prepare('UPDATE memberships SET status = ? WHERE id = ?').run(nextStatus, m.id);
      if (b.ok && m.status !== 'Onaylandı') {
        db.prepare('UPDATE clubs SET members = members + 1 WHERE id = ?').run(m.club_id);
        db.prepare('INSERT OR IGNORE INTO chat_roles (club_id, user_id, role) VALUES (?, ?, ?)').run(m.club_id, m.user_id, 'uye');
      }
      const club = db.prepare('SELECT name FROM clubs WHERE id = ?').get(m.club_id);
      addNotification(
        m.user_id,
        'club',
        b.ok ? 'Kulüp üyeliğin onaylandı' : 'Kulüp başvuru sonucu',
        `${club?.name || 'Kulüp'} üyelik başvurun ${b.ok ? 'onaylandı' : 'reddedildi'}.`,
        `/kulup/${m.club_id}`
      );
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    return sendJson(res, 200, { ok: true, status: nextStatus });
  }

  const clubVerifyMatch = pathname.match(/^\/api\/clubs\/([^/]+)\/verify$/);
  if (method === 'POST' && clubVerifyMatch) {
    if (user.role !== 'üniversite') return sendJson(res, 403, { error: 'Yalnızca üniversite yöneticisi doğrulayabilir.' });
    const b = await readBody(req);
    db.prepare('UPDATE clubs SET verified = ? WHERE id = ?').run(b.verified ? 1 : 0, clubVerifyMatch[1]);
    return sendJson(res, 200, { ok: true });
  }

  // Club Creation Requests -> Danışman Kulüp Hocası Onayı -> Kulüp Açılır
  if (method === 'POST' && pathname === '/api/club-requests') {
    if (!['kulüp', 'üniversite'].includes(user.role)) {
      return sendJson(res, 403, { error: 'Kulüp açma talebi yalnızca kulüp yöneticisi hesabı ile oluşturulabilir.' });
    }
    const b = await readBody(req);
    const name = String(b.name || '').trim();
    const category = String(b.category || 'Teknoloji').trim();
    const description = String(b.description || '').trim();
    const about = String(b.about || description).trim();
    const advisorId = String(b.advisorId || '').trim();
    const goals = Array.isArray(b.goals) ? b.goals.map((g) => String(g).trim()).filter(Boolean) : [];
    const interests = Array.isArray(b.interests) && b.interests.length ? b.interests : ['career'];
    const email = String(b.email || `${normalizeChannelName(name) || 'kulup'}@bseu.edu.tr`).trim();
    const instagram = String(b.instagram || `@${normalizeChannelName(name) || 'bseu_kulup'}`).trim();

    if (!name || !description || !advisorId) {
      return sendJson(res, 400, { error: 'Kulüp adı, kısa açıklama ve danışman kulüp hocası seçimi zorunludur.' });
    }
    const advisor = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'danışman'").get(advisorId);
    if (!advisor) {
      return sendJson(res, 400, { error: 'Geçerli bir danışman kulüp hocası seçilmelidir.' });
    }

    const reqId = uid('req');
    const createdAt = nowISO();
    db.prepare(
      `INSERT INTO club_requests (
        id, name, category, interests_json, description, about, goals_json, email, instagram,
        requester_user_id, requester_name, advisor_id, advisor_name, advisor_note, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 'pending_advisor', ?)`
    ).run(
      reqId,
      name,
      category,
      JSON.stringify(interests),
      description,
      about,
      JSON.stringify(goals.length ? goals : ['Dönem içi seminer ve atölyeler', 'Aktif öğrenci projeleri']),
      email,
      instagram,
      user.id,
      user.name,
      advisor.id,
      advisor.name,
      createdAt
    );

    addNotification(
      advisor.id,
      'club',
      'Yeni Kulüp Açma Talebi',
      `${user.name}, "${name}" kulübünü açmak için danışman onayınızı bekliyor.`,
      '/yonetim'
    );

    return sendJson(res, 201, { ok: true, id: reqId });
  }

  const reqReviewMatch = pathname.match(/^\/api\/club-requests\/([^/]+)\/review$/);
  if (method === 'POST' && reqReviewMatch) {
    if (!['danışman', 'üniversite'].includes(user.role)) {
      return sendJson(res, 403, { error: 'Kulüp açma talebini yalnızca danışman kulüp hocası onaylayabilir.' });
    }
    const b = await readBody(req);
    const reqId = reqReviewMatch[1];
    const cr = db.prepare('SELECT * FROM club_requests WHERE id = ?').get(reqId);
    if (!cr) return sendJson(res, 404, { error: 'Kulüp talebi bulunamadı.' });
    if (cr.status !== 'pending_advisor') {
      return sendJson(res, 409, { error: 'Bu talep zaten sonuçlandırılmış.' });
    }
    if (user.role === 'danışman' && cr.advisor_id !== user.id) {
      return sendJson(res, 403, { error: 'Bu talep başka bir danışman hocaya atanmış.' });
    }

    const approve = Boolean(b.approve);
    const note = String(b.note || '').trim();
    const reviewedAt = nowISO();

    if (!approve) {
      db.prepare("UPDATE club_requests SET status = 'rejected', advisor_note = ?, reviewed_at = ? WHERE id = ?").run(
        note || 'Danışman tarafından uygun görülmedi.',
        reviewedAt,
        reqId
      );
      addNotification(
        cr.requester_user_id,
        'club',
        'Kulüp Açma Talebi Reddedildi',
        `"${cr.name}" talebiniz ${cr.advisor_name} tarafından reddedildi.${note ? ` Not: ${note}` : ''}`,
        '/yonetim'
      );
      return sendJson(res, 200, { ok: true, status: 'rejected' });
    }

    const clubId = uid('c');
    const hue = HUES[Math.floor(Math.random() * HUES.length)];
    db.exec('BEGIN');
    try {
      db.prepare(
        `INSERT INTO clubs (
          id, name, category, interests_json, description, about, goals_json, members,
          email, instagram, hue, verified, advisor_id, advisor_name, created_by_user_id, approval_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 1, ?, ?, ?, 'approved')`
      ).run(
        clubId,
        cr.name,
        cr.category,
        cr.interests_json,
        cr.description,
        cr.about,
        cr.goals_json,
        cr.email,
        cr.instagram,
        hue,
        cr.advisor_id,
        cr.advisor_name,
        cr.requester_user_id
      );

      createDefaultChannelsForClub(clubId, cr.requester_user_id);
      db.prepare('INSERT OR IGNORE INTO chat_roles (club_id, user_id, role) VALUES (?, ?, ?)').run(
        clubId,
        cr.requester_user_id,
        'baskan'
      );
      db.prepare('INSERT INTO memberships (id, club_id, user_id, student, status, motivation, at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
        uid('m'),
        clubId,
        cr.requester_user_id,
        cr.requester_name,
        'Onaylandı',
        'Kurucu Kulüp Yöneticisi',
        reviewedAt
      );
      db.prepare('UPDATE users SET managed_club_id = ? WHERE id = ?').run(clubId, cr.requester_user_id);
      db.prepare(
        "UPDATE club_requests SET status = 'approved', advisor_note = ?, created_club_id = ?, reviewed_at = ? WHERE id = ?"
      ).run(note || 'Danışman onayı verildi ve kulüp aktif edildi.', clubId, reviewedAt, reqId);

      addNotification(
        cr.requester_user_id,
        'club',
        'Kulübünüz Onaylandı ve Açıldı!',
        `"${cr.name}" talebiniz ${cr.advisor_name} tarafından onaylandı. Kulübünüz artık öğrencilere açık!`,
        `/kulup/${clubId}`
      );
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return sendJson(res, 200, { ok: true, status: 'approved', clubId });
  }

  // Vouchers & Rewards
  if (method === 'POST' && pathname === '/api/vouchers') {
    const b = await readBody(req);
    const reward = REWARDS_MAP[b.rewardId];
    if (!reward) return sendJson(res, 404, { error: 'Ödül bulunamadı.' });
    const activeVouchers = db
      .prepare("SELECT reward_id FROM vouchers WHERE user_id = ? AND status = 'aktif'")
      .all(user.id);
    const reserved = activeVouchers.reduce((sum, v) => sum + (REWARDS_MAP[v.reward_id]?.cost || 0), 0);
    if ((user.points || 0) - reserved < reward.cost) {
      return sendJson(res, 400, { error: 'Kullanılabilir puanın yetersiz.' });
    }
    const id = b.id || uid('v');
    const code = b.code || `KMP-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
    db.prepare("INSERT INTO vouchers (id, user_id, reward_id, code, status, created_at, used_at) VALUES (?, ?, ?, ?, 'aktif', ?, '')").run(
      id,
      user.id,
      b.rewardId,
      code,
      nowISO()
    );
    return sendJson(res, 201, { ok: true, id, code });
  }

  const voucherRedeemMatch = pathname.match(/^\/api\/vouchers\/([^/]+)\/redeem$/);
  if (method === 'POST' && voucherRedeemMatch) {
    const v = db.prepare('SELECT * FROM vouchers WHERE id = ? AND user_id = ?').get(voucherRedeemMatch[1], user.id);
    if (!v || v.status !== 'aktif') return sendJson(res, 409, { error: 'Kupon aktif değil veya zaten kullanılmış.' });
    const reward = REWARDS_MAP[v.reward_id];
    if (!reward || (user.points || 0) < reward.cost) return sendJson(res, 400, { error: 'Yetersiz puan.' });
    const at = nowISO();
    db.exec('BEGIN');
    try {
      db.prepare("UPDATE vouchers SET status = 'kullanıldı', used_at = ? WHERE id = ?").run(at, v.id);
      db.prepare('UPDATE users SET points = points - ? WHERE id = ?').run(reward.cost, user.id);
      db.prepare('INSERT INTO point_history (id, user_id, text, delta, at, kind) VALUES (?, ?, ?, ?, ?, ?)').run(
        uid('ph'),
        user.id,
        `${reward.title} kullanıldı`,
        -reward.cost,
        at,
        'harcama'
      );
      addNotification(user.id, 'points', 'Ödül kullanıldı', `${reward.title} için ${reward.cost} puan düşüldü.`, '/oduller');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    return sendJson(res, 200, { ok: true });
  }

  // Reminders
  if (method === 'POST' && pathname === '/api/reminders') {
    const b = await readBody(req);
    const id = b.id || uid('rm');
    db.prepare('INSERT INTO reminders (id, user_id, title, date, time, note) VALUES (?, ?, ?, ?, ?, ?)').run(
      id,
      user.id,
      String(b.title || ''),
      String(b.date || ''),
      String(b.time || ''),
      String(b.note || '')
    );
    return sendJson(res, 201, { ok: true, id });
  }

  const rmDelMatch = pathname.match(/^\/api\/reminders\/([^/]+)$/);
  if (method === 'DELETE' && rmDelMatch) {
    db.prepare('DELETE FROM reminders WHERE id = ? AND user_id = ?').run(rmDelMatch[1], user.id);
    return sendJson(res, 200, { ok: true });
  }

  // Notifications
  if (method === 'POST' && pathname === '/api/notifications/read-all') {
    db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(user.id);
    return sendJson(res, 200, { ok: true });
  }

  const notifReadMatch = pathname.match(/^\/api\/notifications\/([^/]+)\/read$/);
  if (method === 'POST' && notifReadMatch) {
    db.prepare('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?').run(notifReadMatch[1], user.id);
    return sendJson(res, 200, { ok: true });
  }

  // Tickets
  if (method === 'POST' && pathname === '/api/tickets') {
    const b = await readBody(req);
    const now = nowISO();
    const seqRow = db.prepare("SELECT value FROM meta WHERE key = 'ticket_seq'").get();
    const nextSeq = Number(seqRow?.value || 125) + 1;
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('ticket_seq', ?)").run(String(nextSeq));
    const id = b.id || uid('tk');
    const no = b.no || `KMP-2026-${String(nextSeq).padStart(5, '0')}`;
    db.prepare(
      `INSERT INTO tickets (
        id, no, user_id, student, type, category, title, desc, attachments_json, location, anonymous,
        status, priority, unit, created_at, updated_at, resolved_at, history_json, messages_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Alındı', ?, '', ?, ?, '', ?, '[]')`
    ).run(
      id,
      no,
      user.id,
      user.name,
      String(b.type || 'Talep'),
      String(b.category || 'Diğer'),
      String(b.title || ''),
      String(b.desc || ''),
      JSON.stringify(b.attachments || []),
      String(b.location || ''),
      b.anonymous ? 1 : 0,
      String(b.priority || 'Normal'),
      now,
      now,
      JSON.stringify([{ status: 'Alındı', at: now }])
    );
    return sendJson(res, 201, { ok: true, id, no });
  }

  const tkMsgMatch = pathname.match(/^\/api\/tickets\/([^/]+)\/message$/);
  if (method === 'POST' && tkMsgMatch) {
    const b = await readBody(req);
    const tk = db.prepare('SELECT * FROM tickets WHERE id = ?').get(tkMsgMatch[1]);
    if (!tk) return sendJson(res, 404, { error: 'Başvuru bulunamadı.' });
    const now = nowISO();
    const messages = parseJSON(tk.messages_json, []);
    const history = parseJSON(tk.history_json, []);
    const from = b.from === 'yetkili' ? 'yetkili' : 'öğrenci';
    messages.push({ from, text: String(b.text || ''), at: now });
    let status = tk.status;
    if (from === 'yetkili' && !['Çözüldü', 'Kapandı'].includes(status)) {
      status = 'Yanıtlandı';
      history.push({ status: 'Yanıtlandı', at: now });
    }
    db.prepare('UPDATE tickets SET messages_json = ?, history_json = ?, status = ?, updated_at = ? WHERE id = ?').run(
      JSON.stringify(messages),
      JSON.stringify(history),
      status,
      now,
      tk.id
    );
    if (from === 'yetkili') {
      addNotification(tk.user_id, 'solution', 'Başvuruna yanıt geldi', `${tk.no} numaralı başvurunda yeni mesaj var.`, `/cozum/basvuru/${tk.id}`);
    }
    return sendJson(res, 200, { ok: true });
  }

  const tkStaffMatch = pathname.match(/^\/api\/tickets\/([^/]+)\/staff-update$/);
  if (method === 'POST' && tkStaffMatch) {
    if (!['üniversite', 'personel'].includes(user.role)) {
      return sendJson(res, 403, { error: 'Başvuru güncelleme yetkiniz yok.' });
    }
    const b = await readBody(req);
    const tk = db.prepare('SELECT * FROM tickets WHERE id = ?').get(tkStaffMatch[1]);
    if (!tk) return sendJson(res, 404, { error: 'Başvuru bulunamadı.' });
    const now = nowISO();
    const history = parseJSON(tk.history_json, []);
    const nextStatus = b.status || tk.status;
    const nextUnit = b.unit !== undefined ? b.unit : tk.unit;
    const nextPriority = b.priority || tk.priority;
    if (b.status || b.note) {
      history.push({ status: nextStatus, at: now, note: b.note || undefined });
    }
    const resolvedAt = nextStatus === 'Çözüldü' ? now : tk.resolved_at;
    db.prepare('UPDATE tickets SET status = ?, unit = ?, priority = ?, updated_at = ?, resolved_at = ?, history_json = ? WHERE id = ?').run(
      nextStatus,
      nextUnit,
      nextPriority,
      now,
      resolvedAt || '',
      JSON.stringify(history),
      tk.id
    );
    addNotification(tk.user_id, 'solution', `Başvuru güncellendi: ${tk.no}`, `Durum: ${nextStatus}${b.note ? ` · ${b.note}` : ''}`, `/cozum/basvuru/${tk.id}`);
    return sendJson(res, 200, { ok: true });
  }

  // Chat
  const chatMsgCreateMatch = pathname.match(/^\/api\/chat\/([^/]+)\/messages$/);
  if (method === 'POST' && chatMsgCreateMatch) {
    const clubId = chatMsgCreateMatch[1];
    const role = getUserClubRole(clubId, user.id);
    if (!role) return sendJson(res, 403, { error: 'Bu sohbet alanına yalnızca onaylı kulüp üyeleri erişebilir.' });
    const b = await readBody(req);
    const channel = db.prepare('SELECT * FROM chat_channels WHERE id = ? AND club_id = ?').get(b.channelId, clubId);
    if (!channel) return sendJson(res, 404, { error: 'Kanal bulunamadı.' });
    if (channel.type === 'announcement' && !['baskan', 'yonetici'].includes(role)) {
      return sendJson(res, 403, { error: 'Duyuru kanalına yalnızca yöneticiler yazabilir.' });
    }
    const text = String(b.text || '').trim();
    if (!text) return sendJson(res, 400, { error: 'Mesaj boş olamaz.' });
    const id = b.id || uid('msg');
    const createdAt = nowISO();
    db.prepare(`INSERT INTO chat_messages (id, club_id, channel_id, sender_id, sender_name, sender_avatar, text, created_at, deleted_at) VALUES (?, ?, ?, ?, ?, '', ?, ?, '')`).run(
      id,
      clubId,
      b.channelId,
      user.id,
      user.name,
      text,
      createdAt
    );
    return sendJson(res, 201, { ok: true, id, createdAt });
  }

  const chatMsgDelMatch = pathname.match(/^\/api\/chat\/([^/]+)\/messages\/([^/]+)$/);
  if (method === 'DELETE' && chatMsgDelMatch) {
    const [, clubId, msgId] = chatMsgDelMatch;
    const role = getUserClubRole(clubId, user.id);
    if (!role) return sendJson(res, 403, { error: 'Yetkisiz.' });
    const msg = db.prepare('SELECT * FROM chat_messages WHERE id = ? AND club_id = ?').get(msgId, clubId);
    if (!msg) return sendJson(res, 404, { error: 'Mesaj bulunamadı.' });
    if (msg.sender_id !== user.id && !['baskan', 'yonetici'].includes(role)) {
      return sendJson(res, 403, { error: 'Bu mesajı silme yetkiniz yok.' });
    }
    db.prepare('UPDATE chat_messages SET deleted_at = ? WHERE id = ?').run(nowISO(), msgId);
    return sendJson(res, 200, { ok: true });
  }

  const chatChCreateMatch = pathname.match(/^\/api\/chat\/([^/]+)\/channels$/);
  if (method === 'POST' && chatChCreateMatch) {
    const clubId = chatChCreateMatch[1];
    const role = getUserClubRole(clubId, user.id);
    if (!['baskan', 'yonetici'].includes(role)) return sendJson(res, 403, { error: 'Kanal yönetme yetkisi gerekli.' });
    const b = await readBody(req);
    const name = normalizeChannelName(b.name);
    if (!name) return sendJson(res, 400, { error: 'Geçerli kanal adı girin.' });
    const id = b.id || uid('ch');
    db.prepare('INSERT INTO chat_channels (id, club_id, name, description, type, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      id,
      clubId,
      name,
      String(b.description || '').slice(0, 120),
      b.type === 'announcement' ? 'announcement' : 'text',
      nowISO(),
      user.id
    );
    return sendJson(res, 201, { ok: true, id, name });
  }

  const chatChUpdateMatch = pathname.match(/^\/api\/chat\/([^/]+)\/channels\/([^/]+)$/);
  if (method === 'PATCH' && chatChUpdateMatch) {
    const [, clubId, channelId] = chatChUpdateMatch;
    const role = getUserClubRole(clubId, user.id);
    if (!['baskan', 'yonetici'].includes(role)) return sendJson(res, 403, { error: 'Yetkisiz.' });
    const b = await readBody(req);
    const name = normalizeChannelName(b.name);
    if (!name) return sendJson(res, 400, { error: 'Geçerli kanal adı girin.' });
    db.prepare('UPDATE chat_channels SET name = ?, description = ? WHERE id = ? AND club_id = ?').run(
      name,
      String(b.description || '').slice(0, 120),
      channelId,
      clubId
    );
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'DELETE' && chatChUpdateMatch) {
    const [, clubId, channelId] = chatChUpdateMatch;
    const role = getUserClubRole(clubId, user.id);
    if (!['baskan', 'yonetici'].includes(role)) return sendJson(res, 403, { error: 'Yetkisiz.' });
    db.prepare('DELETE FROM chat_channels WHERE id = ? AND club_id = ?').run(channelId, clubId);
    db.prepare('DELETE FROM chat_messages WHERE club_id = ? AND channel_id = ?').run(clubId, channelId);
    return sendJson(res, 200, { ok: true });
  }

  const chatReadMatch = pathname.match(/^\/api\/chat\/([^/]+)\/channels\/([^/]+)\/read$/);
  if (method === 'POST' && chatReadMatch) {
    const [, clubId, channelId] = chatReadMatch;
    db.prepare('INSERT OR REPLACE INTO chat_reads (club_id, channel_id, user_id, last_read_at) VALUES (?, ?, ?, ?)').run(
      clubId,
      channelId,
      user.id,
      nowISO()
    );
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'API uç noktası bulunamadı.' });
}

function serveStatic(res, pathname) {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Kampüs+ API çalışıyor. Geliştirme arayüzü için npm run dev kullanın veya npm run build çalıştırın.');
    return;
  }
  const safePath = path.normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.(\/|\\|$))+/, '');
  let filePath = path.join(DIST_DIR, safePath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  if (url.pathname.startsWith('/api/')) {
    try {
      await handleApi(req, res, url.pathname);
    } catch (err) {
      console.error('API Error:', err);
      sendJson(res, 500, { error: 'Sunucu hatası oluştu.' });
    }
    return;
  }
  serveStatic(res, url.pathname);
});

server.listen(PORT, () => {
  console.log(`Kampüs+ sunucusu http://localhost:${PORT} adresinde çalışıyor`);
});
