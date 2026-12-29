import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { REWARDS, initialState } from './data';
import { canAccessClubChat, getMemberRole, getUnreadCount } from './lib/chatRepo';
import { nowISO } from './lib/dates';
import type {
  AppState,
  AuthUser,
  ClubChannel,
  ClubMemberRole,
  ClubMessage,
  InterestId,
  NotifPrefs,
  Post,
  Role,
  Ticket,
  TicketStatus,
} from './types';

const TOKEN_KEY = 'kampusplus-auth-token';

const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

type ApiResult<T = unknown> = { ok: true; data: T } | { ok: false; error: string };

async function apiFetch<T = unknown>(
  url: string,
  opts: RequestInit = {},
  tokenOverride?: string | null
): Promise<ApiResult<T>> {
  const token = tokenOverride !== undefined ? tokenOverride : localStorage.getItem(TOKEN_KEY);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((opts.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetch(url, { ...opts, headers });
    let isJson = false;
    const rawText = await res.text();
    let data: Record<string, unknown> = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
      isJson = true;
    } catch {
      isJson = false;
    }
    if (!res.ok) {
      if (!isJson && res.status >= 500) {
        return {
          ok: false,
          error: 'Backend sunucusuna (port 3001) ulaşılamıyor. Terminalde "npm run dev" komutunu yeniden başlatın.',
        };
      }
      return { ok: false, error: (data as { error?: string }).error || `İstek hatası (${res.status})` };
    }
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: 'Sunucuya bağlanılamadı. Backend servisinin çalıştığından emin olun.' };
  }
}

export interface CreateClubRequestInput {
  name: string;
  category: string;
  interests: InterestId[];
  description: string;
  about: string;
  goals: string[];
  email: string;
  instagram: string;
  advisorId: string;
}

export interface RegisterStudentInput {
  name: string;
  email: string;
  password: string;
  faculty: string;
  department: string;
  grade: string;
  studentNo: string;
}

interface Store {
  s: AppState;
  user: AuthUser | null;
  authLoading: boolean;
  toast: string | null;
  say: (msg: string) => void;
  reserved: number;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string; role?: Role }>;
  registerStudent: (input: RegisterStudentInput) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshState: () => Promise<void>;
  finishOnboarding: (interests: InterestId[]) => void;
  setInterests: (interests: InterestId[]) => void;
  toggleLike: (postId: string) => void;
  sharePost: (postId: string) => void;
  addComment: (postId: string, text: string) => void;
  createPost: (p: Partial<Post> & Pick<Post, 'title' | 'body'>) => void;
  reviewPost: (id: string, status: Post['status']) => void;
  approveSponsor: (id: string, ok: boolean) => void;
  register: (eventId: string) => void;
  attend: (eventId: string) => boolean;
  applyClub: (clubId: string, motivation: string) => void;
  cancelApplication: (id: string) => void;
  reviewMembership: (id: string, ok: boolean) => void;
  verifyClub: (id: string, v: boolean) => void;
  createClubRequest: (input: CreateClubRequestInput) => Promise<{ ok: boolean; error?: string }>;
  reviewClubRequest: (requestId: string, approve: boolean, note?: string) => Promise<{ ok: boolean; error?: string }>;
  addReminder: (r: { title: string; date: string; time: string; note?: string }) => void;
  delReminder: (id: string) => void;
  createVoucher: (rewardId: string) => string | null;
  redeemVoucher: (voucherId: string) => void;
  readNotif: (id: string) => void;
  readAll: () => void;
  readAllNotifs: () => void;
  setPref: (k: keyof NotifPrefs, v: boolean) => void;
  toggleSync: (k: 'google' | 'apple' | 'obs') => void;
  createTicket: (t: Partial<Ticket> & Pick<Ticket, 'type' | 'category' | 'title' | 'desc'>) => string;
  addTicketMsg: (id: string, from: 'öğrenci' | 'yetkili', text: string) => void;
  studentMessage: (id: string, text: string) => void;
  staffUpdate: (id: string, u: { status?: TicketStatus; unit?: string; priority?: Ticket['priority']; note?: string }) => void;
  createEvent: (e: Omit<AppState['events'][0], 'id' | 'registered' | 'status'>) => void;
  cancelReg: (eventId: string) => void;
  reportPost: (postId: string, reason?: string) => void;
  updateProfile: (p: Partial<AppState['profile']>) => void;
  setRole: (r: Role) => void;
  addChat: (m: { from: 'ben' | 'asistan'; text: string }) => void;
  sendChat: (q: string, a: string) => void;
  setPrivacy: (p: Partial<AppState['privacy']>) => void;
  chatActor: { userId: string; name: string };
  canAccessChat: (clubId: string) => boolean;
  myClubRole: (clubId: string) => ClubMemberRole['role'] | null;
  unreadChatCount: (clubId: string, channelId: string) => number;
  unreadClubTotal: (clubId: string) => number;
  sendClubMessage: (clubId: string, channelId: string, text: string) => boolean;
  deleteClubMessage: (clubId: string, messageId: string) => boolean;
  createClubChannel: (clubId: string, input: { name: string; description: string; type: ClubChannel['type'] }) => boolean;
  updateClubChannel: (clubId: string, channelId: string, input: { name: string; description: string }) => boolean;
  deleteClubChannel: (clubId: string, channelId: string) => boolean;
  markClubChannelRead: (clubId: string, channelId: string) => void;
  reset: () => void;
}

const Ctx = createContext<Store>(null as unknown as Store);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<AppState>(() => initialState());
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number>();

  const say = (msg: string) => {
    setToast(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 2600);
  };

  const refreshState = async () => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    const res = await apiFetch<{ user: AuthUser; state: AppState }>('/api/state', {}, token);
    if (res.ok) {
      setUser(res.data.user);
      setS(res.data.state);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
    }
    setAuthLoading(false);
  };

  useEffect(() => {
    refreshState();
  }, []);

  const up = (fn: (prev: AppState) => Partial<AppState>) => setS((p) => ({ ...p, ...fn(p) }));

  const reserved = s.vouchers
    .filter((v) => v.status === 'aktif')
    .reduce((sum, v) => sum + (REWARDS.find((r) => r.id === v.rewardId)?.cost ?? 0), 0);

  const activeUserId = s.userId || user?.id || 'u-yagmur';

  const bgSync = (url: string, method: string, body?: unknown) => {
    void apiFetch(url, { method, body: body !== undefined ? JSON.stringify(body) : undefined }).then((r) => {
      if (!r.ok) say(r.error);
    });
  };

  const store: Store = {
    s,
    user,
    authLoading,
    toast,
    say,
    reserved,
    refreshState,

    login: async (email, password) => {
      const res = await apiFetch<{ token: string; user: AuthUser; state: AppState }>(
        '/api/auth/login',
        { method: 'POST', body: JSON.stringify({ email, password }) },
        null
      );
      if (!res.ok) return { ok: false, error: res.error };
      localStorage.setItem(TOKEN_KEY, res.data.token);
      setUser(res.data.user);
      setS(res.data.state);
      return { ok: true, role: res.data.user.role };
    },

    registerStudent: async (input) => {
      const res = await apiFetch<{ token: string; user: AuthUser; state: AppState }>(
        '/api/auth/register',
        { method: 'POST', body: JSON.stringify(input) },
        null
      );
      if (!res.ok) return { ok: false, error: res.error };
      localStorage.setItem(TOKEN_KEY, res.data.token);
      setUser(res.data.user);
      setS(res.data.state);
      return { ok: true };
    },

    logout: async () => {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setS(initialState());
      say('Oturum kapatıldı');
    },

    finishOnboarding: (i) => {
      up(() => ({ interests: i, onboarded: true }));
      bgSync('/api/profile/onboarding', 'POST', { interests: i });
    },

    setInterests: (i) => {
      up(() => ({ interests: i }));
      bgSync('/api/profile', 'PATCH', { interests: i });
    },

    toggleLike: (id) => {
      up((p) => ({
        posts: p.posts.map((x) =>
          x.id === id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x
        ),
      }));
      bgSync(`/api/posts/${id}/like`, 'POST');
    },

    sharePost: (id) => {
      up((p) => ({ posts: p.posts.map((x) => (x.id === id ? { ...x, shares: x.shares + 1 } : x)) }));
      bgSync(`/api/posts/${id}/share`, 'POST');
      say('Paylaşım bağlantısı kopyalandı');
    },

    addComment: (id, text) => {
      const t = text.trim();
      if (!t) return;
      up((p) => ({
        posts: p.posts.map((x) =>
          x.id === id ? { ...x, comments: [...x.comments, { id: uid('cm'), author: p.profile.name, text: t, at: nowISO() }] } : x
        ),
      }));
      bgSync(`/api/posts/${id}/comment`, 'POST', { text: t });
    },

    createPost: (d) => {
      const id = uid('p');
      const createdAt = nowISO();
      const post: Post = {
        id,
        authorName: d.authorName ?? s.profile.name,
        clubId: d.clubId,
        mine: true,
        kind: d.kind ?? 'Kampüs paylaşımı',
        category: d.category ?? 'Kampüs',
        title: d.title,
        body: d.body,
        date: d.date,
        time: d.time,
        location: d.location,
        tags: d.tags ?? [],
        eventId: d.eventId,
        imageName: d.imageName,
        link: d.link,
        sponsored: d.sponsored,
        sponsorName: d.sponsorName,
        sponsorStatus: d.sponsored ? 'pending' : undefined,
        status: d.sponsored ? 'pending' : 'approved',
        createdAt,
        likes: 0,
        liked: false,
        shares: 0,
        comments: [],
        interests: d.interests ?? [],
      };
      up((p) => ({ posts: [post, ...p.posts] }));
      bgSync('/api/posts', 'POST', post);
      say(d.sponsored ? 'Sponsorlu paylaşım yönetici onayına gönderildi' : 'Paylaşımın yayınlandı');
    },

    reviewPost: (id, status) => {
      up((p) => ({ posts: p.posts.map((x) => (x.id === id ? { ...x, status } : x)) }));
      bgSync(`/api/posts/${id}/review`, 'POST', { status });
      say('Paylaşım durumu güncellendi');
    },

    approveSponsor: (id, ok) => {
      up((p) => ({
        posts: p.posts.map((x) =>
          x.id === id ? { ...x, sponsorStatus: ok ? 'approved' : 'rejected', status: ok ? 'approved' : 'rejected' } : x
        ),
      }));
      bgSync(`/api/posts/${id}/review`, 'POST', { mode: 'sponsor', ok });
      say(ok ? 'Sponsorlu içerik onaylandı' : 'Sponsorlu içerik reddedildi');
    },

    register: (eid) => {
      const had = s.registrations.includes(eid);
      const ev = s.events.find((x) => x.id === eid);
      if (!had && ev && ev.registered >= ev.capacity) return say('Kontenjan dolu');
      up((p) => ({
        registrations: had ? p.registrations.filter((x) => x !== eid) : [...p.registrations, eid],
        events: p.events.map((x) => (x.id === eid ? { ...x, registered: x.registered + (had ? -1 : 1) } : x)),
      }));
      bgSync(`/api/events/${eid}/register`, 'POST');
      say(had ? 'Etkinlik kaydın iptal edildi' : 'Etkinliğe kaydoldun · Ajandana eklendi');
    },

    attend: (eid) => {
      if (s.attended.includes(eid)) {
        say('Bu etkinlik için puan zaten alındı');
        return false;
      }
      const ev = s.events.find((x) => x.id === eid);
      if (!ev) return false;
      up((p) => ({
        attended: [...p.attended, eid],
        points: p.points + ev.points,
        pointHistory: [{ id: uid('ph'), text: `${ev.title} katılımı`, delta: ev.points, at: nowISO(), kind: 'kazanç' }, ...p.pointHistory],
        notifs: [
          {
            id: uid('n'),
            type: 'points',
            title: `+${ev.points} puan kazandın!`,
            body: `${ev.title} katılımın QR ile doğrulandı.`,
            at: nowISO(),
            read: false,
            link: '/oduller',
          },
          ...p.notifs,
        ],
      }));
      bgSync(`/api/events/${eid}/attend`, 'POST');
      return true;
    },

    applyClub: (clubId, motivation) => {
      const id = uid('m');
      up((p) => ({
        memberships: [{ id, clubId, status: 'Beklemede', motivation, at: nowISO(), student: p.profile.name }, ...p.memberships],
      }));
      bgSync('/api/memberships/apply', 'POST', { id, clubId, motivation });
      say('Kulüp başvurun alındı');
    },

    cancelApplication: (id) => {
      up((p) => ({ memberships: p.memberships.filter((m) => m.id !== id) }));
      bgSync(`/api/memberships/${id}`, 'DELETE');
      say('Başvuru geri çekildi');
    },

    reviewMembership: (id, ok) => {
      const m = s.memberships.find((x) => x.id === id);
      if (!m) return;
      const st = ok ? 'Onaylandı' : 'Reddedildi';
      up((p) => ({
        memberships: p.memberships.map((x) => (x.id === id ? { ...x, status: st } : x)),
        memberOf: ok && m.student === p.profile.name && !p.memberOf.includes(m.clubId) ? [...p.memberOf, m.clubId] : p.memberOf,
        clubs: ok ? p.clubs.map((c) => (c.id === m.clubId ? { ...c, members: c.members + 1 } : c)) : p.clubs,
      }));
      bgSync(`/api/memberships/${id}/review`, 'POST', { ok });
      say(ok ? 'Üyelik onaylandı' : 'Başvuru reddedildi');
    },

    verifyClub: (id, v) => {
      up((p) => ({ clubs: p.clubs.map((c) => (c.id === id ? { ...c, verified: v } : c)) }));
      bgSync(`/api/clubs/${id}/verify`, 'POST', { verified: v });
      say(v ? 'Kulüp hesabı doğrulandı' : 'Doğrulama kaldırıldı');
    },

    createClubRequest: async (input) => {
      const res = await apiFetch<{ ok: boolean; id: string }>('/api/club-requests', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (!res.ok) return { ok: false, error: res.error };
      await refreshState();
      say('Kulüp açma talebi danışman hocaya iletildi');
      return { ok: true };
    },

    reviewClubRequest: async (requestId, approve, note) => {
      const res = await apiFetch<{ ok: boolean; status: string; clubId?: string }>(
        `/api/club-requests/${requestId}/review`,
        { method: 'POST', body: JSON.stringify({ approve, note }) }
      );
      if (!res.ok) return { ok: false, error: res.error };
      await refreshState();
      say(approve ? 'Kulüp talebi onaylandı ve kulüp açıldı!' : 'Kulüp talebi reddedildi');
      return { ok: true };
    },

    addReminder: (r) => {
      const id = uid('rm');
      up((p) => ({ reminders: [...p.reminders, { ...r, id }] }));
      bgSync('/api/reminders', 'POST', { ...r, id });
      say('Hatırlatıcı eklendi');
    },

    delReminder: (id) => {
      up((p) => ({ reminders: p.reminders.filter((r) => r.id !== id) }));
      bgSync(`/api/reminders/${id}`, 'DELETE');
    },

    createVoucher: (rewardId) => {
      const rw = REWARDS.find((r) => r.id === rewardId);
      if (!rw) return null;
      if (s.points - reserved < rw.cost) {
        say('Kullanılabilir puanın yetersiz');
        return null;
      }
      const id = uid('v');
      const code = `KMP-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
      up((p) => ({
        vouchers: [{ id, rewardId, code, status: 'aktif', createdAt: nowISO() }, ...p.vouchers],
      }));
      bgSync('/api/vouchers', 'POST', { id, rewardId, code });
      say('Ödül QR kodu oluşturuldu');
      return id;
    },

    redeemVoucher: (vid) => {
      const v = s.vouchers.find((x) => x.id === vid);
      if (!v || v.status !== 'aktif') return say('Bu kupon zaten kullanıldı');
      const rw = REWARDS.find((r) => r.id === v.rewardId);
      if (!rw || s.points < rw.cost) return say('Puan yetersiz');
      const at = nowISO();
      up((p) => ({
        points: p.points - rw.cost,
        vouchers: p.vouchers.map((x) => (x.id === vid ? { ...x, status: 'kullanıldı', usedAt: at } : x)),
        pointHistory: [{ id: uid('ph'), text: `${rw.title} kullanıldı`, delta: -rw.cost, at, kind: 'harcama' }, ...p.pointHistory],
        notifs: [
          { id: uid('n'), type: 'points', title: 'Ödül kullanıldı', body: `${rw.title} için ${rw.cost} puan düşüldü.`, at, read: false, link: '/oduller' },
          ...p.notifs,
        ],
      }));
      bgSync(`/api/vouchers/${vid}/redeem`, 'POST');
      say(`Kupon doğrulandı · -${rw.cost} puan`);
    },

    readNotif: (id) => {
      up((p) => ({ notifs: p.notifs.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
      bgSync(`/api/notifications/${id}/read`, 'POST');
    },

    readAll: () => {
      up((p) => ({ notifs: p.notifs.map((n) => ({ ...n, read: true })) }));
      bgSync('/api/notifications/read-all', 'POST');
    },

    readAllNotifs: () => {
      up((p) => ({ notifs: p.notifs.map((n) => ({ ...n, read: true })) }));
      bgSync('/api/notifications/read-all', 'POST');
    },

    setPref: (k, v) => {
      const next = { ...s.notifPrefs, [k]: v };
      up(() => ({ notifPrefs: next }));
      bgSync('/api/profile', 'PATCH', { notifPrefs: next });
    },

    toggleSync: (k) => {
      const next = { ...s.calendarSync, [k]: !s.calendarSync[k] };
      up(() => ({ calendarSync: next }));
      bgSync('/api/profile', 'PATCH', { calendarSync: next });
    },

    createTicket: (t) => {
      const seq = s.ticketSeq + 1;
      const no = `KMP-2026-${String(seq).padStart(5, '0')}`;
      const id = uid('tk');
      const now = nowISO();
      const tk: Ticket = {
        attachments: [],
        location: '',
        anonymous: false,
        status: 'Alındı',
        priority: 'Normal',
        unit: '',
        createdAt: now,
        updatedAt: now,
        history: [{ status: 'Alındı', at: now }],
        messages: [],
        mine: true,
        student: s.profile.name,
        ...t,
        id,
        no,
      };
      up((p) => ({ ticketSeq: seq, tickets: [tk, ...p.tickets] }));
      bgSync('/api/tickets', 'POST', tk);
      return id;
    },

    addTicketMsg: (id, from, text) => {
      const now = nowISO();
      up((p) => ({
        tickets: p.tickets.map((t) =>
          t.id === id
            ? {
                ...t,
                updatedAt: now,
                status: from === 'yetkili' && !['Çözüldü', 'Kapandı'].includes(t.status) ? 'Yanıtlandı' : t.status,
                messages: [...t.messages, { from, text, at: now }],
                history: from === 'yetkili' ? [...t.history, { status: 'Yanıtlandı', at: now }] : t.history,
              }
            : t
        ),
      }));
      bgSync(`/api/tickets/${id}/message`, 'POST', { from, text });
    },

    studentMessage: (id, text) => {
      const now = nowISO();
      up((p) => ({
        tickets: p.tickets.map((t) =>
          t.id === id ? { ...t, updatedAt: now, messages: [...t.messages, { from: 'öğrenci', text, at: now }] } : t
        ),
      }));
      bgSync(`/api/tickets/${id}/message`, 'POST', { from: 'öğrenci', text });
    },

    staffUpdate: (id, u) => {
      const now = nowISO();
      up((p) => ({
        tickets: p.tickets.map((t) => {
          if (t.id !== id) return t;
          const status = u.status ?? t.status;
          const history = u.status || u.note ? [...t.history, { status, at: now, note: u.note }] : t.history;
          return {
            ...t,
            ...u,
            status,
            updatedAt: now,
            resolvedAt: status === 'Çözüldü' ? now : t.resolvedAt,
            history,
          };
        }),
      }));
      bgSync(`/api/tickets/${id}/staff-update`, 'POST', u);
      say('Başvuru güncellendi');
    },

    createEvent: (e) => {
      const id = uid('e');
      up((p) => ({ events: [{ ...e, id, registered: 0, status: 'approved' }, ...p.events] }));
      bgSync('/api/events', 'POST', { ...e, id });
      say('Etkinlik oluşturuldu');
    },

    cancelReg: (eid) => {
      if (!s.registrations.includes(eid)) return;
      up((p) => ({
        registrations: p.registrations.filter((x) => x !== eid),
        events: p.events.map((x) => (x.id === eid ? { ...x, registered: Math.max(0, x.registered - 1) } : x)),
      }));
      bgSync(`/api/events/${eid}/register`, 'POST');
      say('Etkinlik kaydın iptal edildi');
    },

    reportPost: (_postId, _reason) => {
      say('Şikâyetin üniversite moderasyon ekibine iletildi');
    },

    updateProfile: (pr) => {
      const next = { ...s.profile, ...pr };
      up(() => ({ profile: next }));
      if (user) setUser({ ...user, name: next.name, email: next.email });
      bgSync('/api/profile', 'PATCH', { profile: next });
    },

    setRole: (r) => up(() => ({ role: r })),

    addChat: (m) => {
      const next = [...s.chat, m];
      up(() => ({ chat: next }));
      bgSync('/api/profile', 'PATCH', { chat: next });
    },

    sendChat: (q, a) => {
      const next = [...s.chat, { from: 'ben' as const, text: q }, { from: 'asistan' as const, text: a }];
      up(() => ({ chat: next }));
      bgSync('/api/profile', 'PATCH', { chat: next });
    },

    setPrivacy: (pr) => {
      const next = { ...s.privacy, ...pr };
      up(() => ({ privacy: next }));
      bgSync('/api/profile', 'PATCH', { privacy: next });
    },

    chatActor: { userId: activeUserId, name: s.profile.name },
    canAccessChat: (clubId) => canAccessClubChat(s, clubId, activeUserId),
    myClubRole: (clubId) => {
      const explicit = getMemberRole(s, clubId, activeUserId);
      if (explicit) return explicit;
      return canAccessClubChat(s, clubId, activeUserId) ? 'uye' : null;
    },
    unreadChatCount: (clubId, channelId) => getUnreadCount(s, clubId, channelId, activeUserId),
    unreadClubTotal: (clubId) =>
      s.chatChannels
        .filter((c) => c.clubId === clubId)
        .reduce((sum, c) => sum + getUnreadCount(s, clubId, c.id, activeUserId), 0),

    sendClubMessage: (clubId, channelId, text) => {
      const clean = text.trim();
      if (!clean) return false;
      const id = uid('msg');
      const createdAt = nowISO();
      const msg: ClubMessage = {
        id,
        clubId,
        channelId,
        senderId: activeUserId,
        senderName: s.profile.name,
        text: clean,
        createdAt,
      };
      up((p) => ({ chatMessages: [...p.chatMessages, msg] }));
      bgSync(`/api/chat/${clubId}/messages`, 'POST', { id, channelId, text: clean });
      return true;
    },

    deleteClubMessage: (clubId, messageId) => {
      const deletedAt = nowISO();
      up((p) => ({
        chatMessages: p.chatMessages.map((m) => (m.id === messageId ? { ...m, deletedAt } : m)),
      }));
      bgSync(`/api/chat/${clubId}/messages/${messageId}`, 'DELETE');
      say('Mesaj silindi');
      return true;
    },

    createClubChannel: (clubId, { name, description, type }) => {
      const cleanName = name.trim().toLowerCase().replace(/\s+/g, '-');
      if (!cleanName) {
        say('Geçerli kanal adı girin');
        return false;
      }
      const id = uid('ch');
      const channel: ClubChannel = {
        id,
        clubId,
        name: cleanName,
        description: description.trim(),
        type,
        createdAt: nowISO(),
        createdBy: activeUserId,
      };
      up((p) => ({ chatChannels: [...p.chatChannels, channel] }));
      bgSync(`/api/chat/${clubId}/channels`, 'POST', { id, name: cleanName, description, type });
      say(`#${cleanName} kanalı oluşturuldu`);
      return true;
    },

    updateClubChannel: (clubId, channelId, { name, description }) => {
      const cleanName = name.trim().toLowerCase().replace(/\s+/g, '-');
      up((p) => ({
        chatChannels: p.chatChannels.map((c) =>
          c.id === channelId ? { ...c, name: cleanName, description: description.trim() } : c
        ),
      }));
      bgSync(`/api/chat/${clubId}/channels/${channelId}`, 'PATCH', { name: cleanName, description });
      say('Kanal güncellendi');
      return true;
    },

    deleteClubChannel: (clubId, channelId) => {
      up((p) => ({
        chatChannels: p.chatChannels.filter((c) => c.id !== channelId),
        chatMessages: p.chatMessages.filter((m) => !(m.clubId === clubId && m.channelId === channelId)),
      }));
      bgSync(`/api/chat/${clubId}/channels/${channelId}`, 'DELETE');
      say('Kanal silindi');
      return true;
    },

    markClubChannelRead: (clubId, channelId) => {
      const at = nowISO();
      up((p) => {
        const idx = p.chatReads.findIndex(
          (r) => r.clubId === clubId && r.channelId === channelId && r.userId === activeUserId
        );
        if (idx === -1) {
          return { chatReads: [...p.chatReads, { clubId, channelId, userId: activeUserId, lastReadAt: at }] };
        }
        return {
          chatReads: p.chatReads.map((r, i) => (i === idx ? { ...r, lastReadAt: at } : r)),
        };
      });
      void apiFetch(`/api/chat/${clubId}/channels/${channelId}/read`, { method: 'POST' });
    },

    reset: () => {
      void refreshState();
      say('Veriler sunucudan yenilendi');
    },
  };

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** Etkinlikleri ilgi alanına göre puanla */
export const relevance = (interests: InterestId[], target: InterestId[]) =>
  target.filter((t) => interests.includes(t)).length;
