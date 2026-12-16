import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppState, CampusEvent, InterestId, Notif, NotifType, Post, Role, Ticket, TicketStatus } from './types';
import { initialState, REWARDS } from './data';
import { nowISO, todayISO } from './lib/dates';

const KEY = 'kampusplus-v1';
const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initialState(), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return initialState();
}

interface Store {
  s: AppState;
  toast: string | null;
  say: (m: string) => void;
  setInterests: (i: InterestId[]) => void;
  finishOnboarding: (i: InterestId[]) => void;
  toggleLike: (id: string) => void;
  addComment: (id: string, text: string) => void;
  sharePost: (id: string) => void;
  reportPost: (id: string, reason: string) => void;
  createPost: (p: Partial<Post> & { title: string; body: string }) => void;
  reviewPost: (id: string, ok: boolean, reason?: string) => void;
  approveSponsor: (id: string, ok: boolean) => void;
  register: (id: string) => void;
  cancelReg: (id: string) => void;
  attend: (id: string) => boolean;
  applyClub: (clubId: string, motivation: string) => void;
  cancelApplication: (id: string) => void;
  reviewMembership: (id: string, ok: boolean) => void;
  verifyClub: (id: string, v: boolean) => void;
  addReminder: (r: { title: string; date: string; time: string; note?: string }) => void;
  delReminder: (id: string) => void;
  toggleSync: (k: 'google' | 'apple' | 'obs') => void;
  reserved: number;
  createVoucher: (rewardId: string) => string | null;
  redeemVoucher: (id: string) => void;
  readNotif: (id: string) => void;
  readAll: () => void;
  setPref: (k: NotifType, v: boolean) => void;
  createTicket: (t: Partial<Ticket> & Pick<Ticket, 'type' | 'category' | 'title' | 'desc'>) => string;
  studentMessage: (id: string, text: string) => void;
  staffUpdate: (id: string, patch: { status?: TicketStatus; unit?: string; priority?: Ticket['priority']; reply?: string }) => void;
  createEvent: (e: Partial<CampusEvent> & { title: string }) => void;
  updateProfile: (p: Partial<AppState['profile']>) => void;
  setPrivacy: (p: Partial<AppState['privacy']>) => void;
  setRole: (r: Role) => void;
  sendChat: (q: string, a: string) => void;
  reset: () => void;
}

const Ctx = createContext<Store>(null as unknown as Store);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<AppState>(load);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } }, [s]);
  const say = useCallback((m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? null : t)), 2400); }, []);
  const up = useCallback((f: (s: AppState) => Partial<AppState>) => setS((p) => ({ ...p, ...f(p) })), []);

  const withNotif = (p: AppState, n: Omit<Notif, 'id' | 'at' | 'read'>): Notif[] =>
    p.notifPrefs[n.type] ? [{ ...n, id: uid('n'), at: nowISO(), read: false }, ...p.notifs] : p.notifs;

  const reserved = useMemo(() => s.vouchers.filter((v) => v.status === 'aktif').reduce((a, v) => a + (REWARDS.find((r) => r.id === v.rewardId)?.cost ?? 0), 0), [s.vouchers]);

  const store: Store = {
    s, toast, say, reserved,
    setInterests: (i) => up(() => ({ interests: i })),
    finishOnboarding: (i) => up(() => ({ interests: i, onboarded: true })),
    toggleLike: (id) => up((p) => ({ posts: p.posts.map((x) => (x.id === id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x)) })),
    addComment: (id, text) => up((p) => ({ posts: p.posts.map((x) => (x.id === id ? { ...x, comments: [...x.comments, { id: uid('c'), author: p.profile.name, text, at: nowISO() }] } : x)) })),
    sharePost: (id) => {
      up((p) => ({ posts: p.posts.map((x) => (x.id === id ? { ...x, shares: x.shares + 1 } : x)) }));
      try { navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/kesfet?post=${id}`); } catch { /* ignore */ }
      say('Paylaşım bağlantısı kopyalandı');
    },
    reportPost: (id, reason) => { up((p) => ({ posts: p.posts.map((x) => (x.id === id ? { ...x, reported: reason } : x)) })); say('Şikâyetin yöneticiye iletildi'); },
    createPost: (d) => {
      const post: Post = {
        id: uid('p'), authorName: d.authorName ?? s.profile.name, clubId: d.clubId, mine: true, kind: d.kind ?? 'Kampüs paylaşımı', category: d.category ?? 'Kampüs',
        title: d.title, body: d.body, tags: d.tags ?? [], date: d.date, time: d.time, location: d.location, link: d.link, imageName: d.imageName,
        sponsored: d.sponsored, sponsorName: d.sponsorName, sponsorStatus: d.sponsored ? 'pending' : undefined,
        status: 'pending', createdAt: nowISO(), likes: 0, liked: false, shares: 0, comments: [], interests: d.interests ?? [],
      };
      up((p) => ({ posts: [post, ...p.posts] }));
      say('Paylaşımın onay bekliyor');
    },
    reviewPost: (id, ok, reason) => up((p) => {
      const post = p.posts.find((x) => x.id === id);
      return {
        posts: p.posts.map((x) => (x.id === id ? { ...x, status: ok ? 'approved' : 'rejected', rejectReason: ok ? undefined : reason, createdAt: ok ? nowISO() : x.createdAt } : x)),
        notifs: post?.mine ? withNotif(p, { type: 'club', title: ok ? 'Paylaşımın yayında' : 'Paylaşımın reddedildi', body: ok ? `"${post.title}" herkese açık akışta yayınlandı.` : `"${post.title}" reddedildi: ${reason}`, link: '/kesfet' }) : p.notifs,
      };
    }),
    approveSponsor: (id, ok) => up((p) => ({ posts: p.posts.map((x) => (x.id === id ? { ...x, sponsorStatus: ok ? 'approved' : 'pending', sponsored: ok } : x)) })),
    register: (id) => up((p) => {
      if (p.registrations.includes(id)) return {};
      const e = p.events.find((x) => x.id === id)!;
      return { registrations: [...p.registrations, id], notifs: withNotif(p, { type: 'reminder', title: 'Kaydın alındı', body: `${e.title} Ajandam'a eklendi. 1 gün ve 1 saat önce hatırlatılacaksın.`, link: `/etkinlik/${id}` }) };
    }),
    cancelReg: (id) => { up((p) => ({ registrations: p.registrations.filter((x) => x !== id) })); say('Kayıt iptal edildi'); },
    attend: (id) => {
      if (s.attended.includes(id)) { say('Bu etkinlikten zaten puan kazandın'); return false; }
      const e = s.events.find((x) => x.id === id)!;
      up((p) => ({
        attended: [...p.attended, id], points: p.points + e.points,
        pointHistory: [{ id: uid('ph'), text: e.title, delta: e.points, at: nowISO(), kind: 'kazanç' }, ...p.pointHistory],
        notifs: withNotif(p, { type: 'points', title: `+${e.points} puan kazandın`, body: `${e.title} katılımın QR ile doğrulandı.`, link: '/oduller' }),
      }));
      return true;
    },
    applyClub: (clubId, motivation) => {
      up((p) => ({ memberships: [{ id: uid('m'), clubId, status: 'Beklemede', motivation, at: nowISO(), student: p.profile.name }, ...p.memberships] }));
      say('Üyelik başvurun gönderildi');
    },
    cancelApplication: (id) => up((p) => ({ memberships: p.memberships.filter((m) => m.id !== id) })),
    reviewMembership: (id, ok) => up((p) => {
      const m = p.memberships.find((x) => x.id === id)!;
      const mine = m.student === p.profile.name;
      const club = p.clubs.find((c) => c.id === m.clubId)!;
      return {
        memberships: p.memberships.map((x) => (x.id === id ? { ...x, status: ok ? 'Onaylandı' : 'Reddedildi' } : x)),
        memberOf: ok && mine ? [...new Set([...p.memberOf, m.clubId])] : p.memberOf,
        notifs: mine ? withNotif(p, { type: 'club', title: `Üyelik başvurun ${ok ? 'onaylandı' : 'reddedildi'}`, body: club.name, link: `/kulup/${club.id}` }) : p.notifs,
      };
    }),
    verifyClub: (id, v) => up((p) => ({ clubs: p.clubs.map((c) => (c.id === id ? { ...c, verified: v } : c)) })),
    addReminder: (r) => { up((p) => ({ reminders: [...p.reminders, { id: uid('rm'), ...r }] })); say('Hatırlatma eklendi'); },
    delReminder: (id) => { up((p) => ({ reminders: p.reminders.filter((r) => r.id !== id) })); say('Hatırlatma silindi'); },
    toggleSync: (k) => up((p) => ({ calendarSync: { ...p.calendarSync, [k]: !p.calendarSync[k] } })),
    createVoucher: (rid) => {
      const r = REWARDS.find((x) => x.id === rid)!;
      if (s.points - reserved < r.cost) { say('Yetersiz puan'); return null; }
      const v = { id: uid('v'), rewardId: rid, code: `KMPV-${Math.random().toString(36).slice(2, 8).toUpperCase()}`, status: 'aktif' as const, createdAt: nowISO() };
      up((p) => ({ vouchers: [v, ...p.vouchers] }));
      return v.id;
    },
    redeemVoucher: (id) => up((p) => {
      const v = p.vouchers.find((x) => x.id === id);
      if (!v || v.status !== 'aktif') return {};
      const r = REWARDS.find((x) => x.id === v.rewardId)!;
      return {
        vouchers: p.vouchers.map((x) => (x.id === id ? { ...x, status: 'kullanıldı', usedAt: nowISO() } : x)),
        points: p.points - r.cost,
        pointHistory: [{ id: uid('ph'), text: `${r.title} ödülü kullanıldı`, delta: -r.cost, at: nowISO(), kind: 'harcama' }, ...p.pointHistory],
        notifs: withNotif(p, { type: 'points', title: 'Ödül kullanıldı', body: `${r.title} · −${r.cost} puan`, link: '/oduller' }),
      };
    }),
    readNotif: (id) => up((p) => ({ notifs: p.notifs.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
    readAll: () => up((p) => ({ notifs: p.notifs.map((n) => ({ ...n, read: true })) })),
    setPref: (k, v) => up((p) => ({ notifPrefs: { ...p.notifPrefs, [k]: v } })),
    createTicket: (t) => {
      const seq = s.ticketSeq + 1;
      const no = `KMP-${new Date().getFullYear()}-${String(seq).padStart(5, '0')}`;
      const id = uid('t');
      const now = nowISO();
      const tk: Ticket = { attachments: [], location: '', anonymous: false, status: 'Alındı', priority: 'Normal', unit: '', createdAt: now, updatedAt: now, history: [{ status: 'Alındı', at: now }], messages: [], mine: true, student: s.profile.name, ...t, id, no };
      up((p) => ({ tickets: [tk, ...p.tickets], ticketSeq: seq }));
      return id;
    },
    studentMessage: (id, text) => up((p) => ({ tickets: p.tickets.map((t) => (t.id === id ? { ...t, messages: [...t.messages, { from: 'öğrenci', text, at: nowISO() }], updatedAt: nowISO() } : t)) })),
    staffUpdate: (id, patch) => up((p) => {
      const t = p.tickets.find((x) => x.id === id)!;
      const now = nowISO();
      const status = patch.status ?? (patch.reply ? 'Yanıtlandı' : t.status);
      const changed = status !== t.status;
      const nt: Ticket = {
        ...t, status, unit: patch.unit ?? t.unit, priority: patch.priority ?? t.priority, updatedAt: now,
        resolvedAt: status === 'Çözüldü' ? now : t.resolvedAt,
        history: changed ? [...t.history, { status, at: now, note: patch.reply }] : t.history,
        messages: patch.reply ? [...t.messages, { from: 'yetkili', text: patch.reply, at: now }] : t.messages,
      };
      return {
        tickets: p.tickets.map((x) => (x.id === id ? nt : x)),
        notifs: t.mine && (changed || patch.reply) ? withNotif(p, { type: 'solution', title: `Başvurun: ${status}`, body: `${t.no} numaralı başvurunun durumu güncellendi.`, link: `/cozum/basvuru/${id}` }) : p.notifs,
      };
    }),
    createEvent: (e) => {
      const ev: CampusEvent = { id: uid('e'), clubId: 'c2', type: 'Workshop', interests: [], date: todayISO(), time: '14:00', location: 'Belirlenecek', online: false, certificate: false, price: 0, capacity: 50, registered: 0, points: 20, description: '', status: 'approved', ...e };
      up((p) => ({ events: [ev, ...p.events] }));
      say('Etkinlik oluşturuldu');
    },
    updateProfile: (pr) => up((p) => ({ profile: { ...p.profile, ...pr } })),
    setPrivacy: (pr) => up((p) => ({ privacy: { ...p.privacy, ...pr } })),
    setRole: (r) => up(() => ({ role: r })),
    sendChat: (q, a) => up((p) => ({ chat: [...p.chat, { from: 'ben', text: q }, { from: 'asistan', text: a }] })),
    reset: () => { localStorage.removeItem(KEY); setS(initialState()); say('Demo verileri sıfırlandı'); },
  };
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** Etkinlikleri ilgi alanına göre puanla */
export const relevance = (interests: InterestId[], target: InterestId[]) => target.filter((t) => interests.includes(t)).length;
