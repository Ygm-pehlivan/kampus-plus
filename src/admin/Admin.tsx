import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Building2,
  Check,
  Clock,
  GraduationCap,
  Hash,
  LogOut,
  Megaphone,
  Plus,
  PlusCircle,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../store';
import { EVENT_TYPES, INTERESTS, UNITS } from '../data';
import { Logo, cx } from '../ui';
import { fmtDate, fmtStamp } from '../lib/dates';
import type { InterestId, TicketStatus } from '../types';

const STATUSES: TicketStatus[] = [
  'Alındı',
  'İnceleniyor',
  'İlgili birime iletildi',
  'Yanıtlandı',
  'Çözüldü',
  'Reddedildi',
];

const Box = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={cx('rounded-2xl border border-slate-200 bg-white p-4 shadow-sm', className)}>
    {children}
  </div>
);

const B = ({
  children,
  onClick,
  tone = 'dark',
  disabled = false,
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  tone?: 'dark' | 'green' | 'red' | 'light';
  disabled?: boolean;
  type?: 'button' | 'submit';
}) => (
  <button
    type={type}
    disabled={disabled}
    onClick={onClick}
    className={cx(
      'rounded-xl px-3 py-2 text-xs font-bold transition disabled:opacity-50',
      tone === 'dark' && 'bg-slate-900 text-white hover:bg-slate-800',
      tone === 'green' && 'bg-emerald-600 text-white hover:bg-emerald-700',
      tone === 'red' && 'bg-red-600 text-white hover:bg-red-700',
      tone === 'light' && 'bg-slate-100 text-slate-700 hover:bg-slate-200'
    )}
  >
    {children}
  </button>
);

const inp = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-slate-400 focus:bg-white';

const ROLE_LABELS = {
  öğrenci: 'Öğrenci',
  kulüp: 'Kulüp Yöneticisi',
  danışman: 'Danışman Kulüp Hocası',
  üniversite: 'Üniversite Yöneticisi',
  personel: 'Yetkili Personel',
} as const;

/* ---------- Çözüm Merkezi / Birim Yönetimi ---------- */
function TicketsAdmin({ staffOnly = false, staffUnit = '' }: { staffOnly?: boolean; staffUnit?: string }) {
  const { s, staffUpdate, addTicketMsg } = useStore();
  const [reply, setReply] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState('Tümü');
  const [onlyMyUnit, setOnlyMyUnit] = useState(Boolean(staffOnly && staffUnit));

  const list = s.tickets.filter((t) => {
    if (onlyMyUnit && staffUnit && t.unit && t.unit !== staffUnit) return false;
    if (onlyMyUnit && staffUnit && !t.unit) return false;
    return filter === 'Tümü' ? true : t.status === filter;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {['Tümü', 'Alındı', 'İnceleniyor', 'İlgili birime iletildi', 'Yanıtlandı', 'Çözüldü'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cx(
                'rounded-full px-3 py-1 text-xs font-semibold',
                filter === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
              )}
            >
              {f}
            </button>
          ))}
        </div>
        {staffOnly && staffUnit && (
          <button
            onClick={() => setOnlyMyUnit((v) => !v)}
            className={cx(
              'rounded-xl border px-3 py-1.5 text-xs font-bold',
              onlyMyUnit ? 'border-navy-700 bg-navy-700 text-white' : 'border-slate-200 bg-white text-slate-600'
            )}
          >
            {onlyMyUnit ? `Birimim: ${staffUnit}` : 'Tüm Birimleri Göster'}
          </button>
        )}
      </div>

      {!list.length && (
        <Box>
          <p className="text-sm text-slate-500">Seçili filtreye uygun başvuru bulunamadı.</p>
        </Box>
      )}

      {list.map((t) => (
        <Box key={t.id}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="font-mono text-xs text-slate-400">
                {t.no} · {t.anonymous ? 'Anonim' : t.student}
              </div>
              <div className="font-extrabold">{t.title}</div>
              <div className="text-xs text-slate-500">
                {t.type} · {t.category} {t.location && `· ${t.location}`}
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold">{t.status}</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">{t.desc}</p>
          {t.unit && <div className="mt-2 text-xs font-semibold text-navy-600">İlgili Birim: {t.unit}</div>}

          <div className="mt-3 grid gap-2 md:grid-cols-4">
            <div className="col-span-2">
              <label className="text-[11px] font-semibold text-slate-500">Durumu değiştir</label>
              <select className={inp} value={t.status} onChange={(e) => staffUpdate(t.id, { status: e.target.value as TicketStatus })}>
                {STATUSES.map((st) => (
                  <option key={st}>{st}</option>
                ))}
              </select>
            </div>
            {!staffOnly && (
              <div className="col-span-2">
                <label className="text-[11px] font-semibold text-slate-500">İlgili birime yönlendir</label>
                <select
                  className={inp}
                  value={t.unit}
                  onChange={(e) => {
                    staffUpdate(t.id, {
                      unit: e.target.value,
                      status: t.status === 'Alındı' ? 'İlgili birime iletildi' : t.status,
                      note: e.target.value ? `${e.target.value} birimine yönlendirildi.` : undefined,
                    });
                  }}
                >
                  <option value="">Seçiniz</option>
                  {UNITS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {t.messages.length > 0 && (
            <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-2.5">
              {t.messages.map((m, i) => (
                <div key={i} className="text-xs text-slate-600">
                  <b>{m.from === 'yetkili' ? 'Yetkili:' : 'Öğrenci:'}</b> {m.text}
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 flex gap-2">
            <input
              className={inp}
              placeholder="Öğrenciye yanıt yaz…"
              value={reply[t.id] ?? ''}
              onChange={(e) => setReply({ ...reply, [t.id]: e.target.value })}
            />
            <B
              onClick={() => {
                if ((reply[t.id] ?? '').trim()) {
                  addTicketMsg(t.id, 'yetkili', reply[t.id].trim());
                  setReply({ ...reply, [t.id]: '' });
                }
              }}
            >
              <span className="flex items-center gap-1">
                <Send size={13} /> Yanıtla
              </span>
            </B>
          </div>
        </Box>
      ))}
    </div>
  );
}

/* ---------- Danışman Kulüp Hocası Paneli ---------- */
function AdvisorAdmin() {
  const { s, user, reviewClubRequest } = useStore();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const requests = s.clubRequests || [];
  const myRequests = requests.filter((r) => (user?.role === 'danışman' ? r.advisorId === user.id : true));
  const pending = myRequests.filter((r) => r.status === 'pending_advisor');
  const reviewed = myRequests.filter((r) => r.status !== 'pending_advisor');

  const handleDecision = async (reqId: string, approve: boolean) => {
    setBusyId(reqId);
    await reviewClubRequest(reqId, approve, notes[reqId] || '');
    setBusyId(null);
  };

  return (
    <div className="space-y-4">
      <Box className="bg-gradient-to-r from-navy-800 to-navy-600 text-white border-0">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15">
            <UserCheck size={22} />
          </div>
          <div>
            <h2 className="text-base font-extrabold">Danışman Kulüp Hocası Onay Paneli</h2>
            <p className="text-xs text-white/80">
              Kulüp yöneticilerinin açmak istediği yeni öğrenci kulüpleri danışman onayınızla sistemde aktifleşir.
            </p>
          </div>
        </div>
      </Box>

      <div>
        <h3 className="mb-2 text-sm font-extrabold text-slate-800">
          Onay Bekleyen Kulüp Açma Talepleri ({pending.length})
        </h3>
        {!pending.length ? (
          <Box>
            <p className="text-sm text-slate-500">Şu anda onayınızı bekleyen yeni kulüp açma talebi yok.</p>
          </Box>
        ) : (
          <div className="space-y-3">
            {pending.map((r) => (
              <Box key={r.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-slate-900">{r.name}</span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        Danışman Onayı Bekliyor
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      Kategori: <b>{r.category}</b> · Başvuran Kulüp Yöneticisi: <b>{r.requesterName}</b> · {fmtStamp(r.createdAt)}
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-sm text-slate-700">{r.description}</p>
                {r.about && r.about !== r.description && (
                  <p className="mt-1 text-xs text-slate-500">{r.about}</p>
                )}
                {r.goals.length > 0 && (
                  <div className="mt-2.5 rounded-xl bg-slate-50 p-3">
                    <div className="text-[11px] font-bold text-slate-600">Dönem Hedefleri</div>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600">
                      {r.goals.map((g, i) => (
                        <li key={i}>• {g}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-2 text-xs text-slate-400">
                  İletişim: {r.email} · {r.instagram}
                </div>
                <div className="mt-3">
                  <label className="text-[11px] font-semibold text-slate-500">Danışman değerlendirme notu (opsiyonel)</label>
                  <input
                    className={cx(inp, 'mt-1')}
                    placeholder="Örn. Dönem faaliyet planı uygun, kuruluş onaylandı."
                    value={notes[r.id] || ''}
                    onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <B
                    tone="green"
                    disabled={busyId === r.id}
                    onClick={() => handleDecision(r.id, true)}
                  >
                    <span className="flex items-center gap-1.5">
                      <Check size={14} /> Onayla ve Kulübü Aç
                    </span>
                  </B>
                  <B
                    tone="red"
                    disabled={busyId === r.id}
                    onClick={() => handleDecision(r.id, false)}
                  >
                    <span className="flex items-center gap-1.5">
                      <X size={14} /> Reddet
                    </span>
                  </B>
                </div>
              </Box>
            ))}
          </div>
        )}
      </div>

      {reviewed.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-extrabold text-slate-800">
            Sonuçlandırılan Talepler ({reviewed.length})
          </h3>
          <div className="space-y-2">
            {reviewed.map((r) => (
              <Box key={r.id} className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{r.name}</div>
                  <div className="text-xs text-slate-500">
                    Başvuran: {r.requesterName} · {r.advisorNote || 'Not eklenmedi'}
                  </div>
                </div>
                <span
                  className={cx(
                    'rounded-full px-2.5 py-1 text-xs font-bold',
                    r.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                  )}
                >
                  {r.status === 'approved' ? 'Onaylandı · Kulüp Açıldı' : 'Reddedildi'}
                </span>
              </Box>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Kulüp Yöneticisi Paneli ---------- */
function ClubAdmin() {
  const {
    s,
    user,
    reviewMembership,
    createEvent,
    createPost,
    createClubChannel,
    deleteClubChannel,
    deleteClubMessage,
    createClubRequest,
    myClubRole,
    say,
  } = useStore();

  const manageableClubs = useMemo(() => {
    const ownedIds = new Set<string>();
    if (s.managedClubId) ownedIds.add(s.managedClubId);
    s.clubs.forEach((c) => {
      if (c.createdByUserId === user?.id) ownedIds.add(c.id);
      const role = myClubRole(c.id);
      if (role === 'baskan' || role === 'yonetici') ownedIds.add(c.id);
    });
    const list = s.clubs.filter((c) => ownedIds.has(c.id));
    return list.length ? list : s.clubs.slice(0, 1);
  }, [s.clubs, s.managedClubId, user?.id, myClubRole]);

  const [clubId, setClubId] = useState(manageableClubs[0]?.id || 'c2');
  const club = s.clubs.find((c) => c.id === clubId) ?? manageableClubs[0];

  const [tab, setTab] = useState<'basvurular' | 'etkinlik' | 'paylasim' | 'sohbet' | 'yenikulup'>('basvurular');
  const [ev, setEv] = useState({
    title: '',
    type: EVENT_TYPES[0] as string,
    date: '',
    time: '14:00',
    location: 'Mühendislik Konferans Salonu',
    capacity: 100,
    points: 20,
    description: '',
  });
  const [pt, setPt] = useState({ title: '', body: '', tags: '' });
  const [chName, setChName] = useState('');
  const [chDesc, setChDesc] = useState('');
  const [chType, setChType] = useState<'text' | 'announcement'>('text');

  // Yeni Kulüp Açma Talebi Formu
  const advisors = s.advisors || [];
  const [reqForm, setReqForm] = useState({
    name: '',
    category: 'Teknoloji',
    description: '',
    about: '',
    goalsText: 'Haftalık teknik atölyeler\nSektör buluşmaları ve seminerler\nUlusal yarışma takımları',
    email: '',
    instagram: '',
    advisorId: advisors[0]?.id || '',
    interests: ['ai', 'software'] as InterestId[],
  });
  const [reqBusy, setReqBusy] = useState(false);

  const myClubRequests = (s.clubRequests || []).filter((r) => r.requesterUserId === user?.id);
  const apps = s.memberships.filter((m) => m.clubId === club.id);
  const clubChannels = s.chatChannels.filter((c) => c.clubId === club.id);
  const clubMsgs = s.chatMessages.filter((m) => m.clubId === club.id && !m.deletedAt);
  const role = myClubRole(club.id);

  const submitClubRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqForm.name.trim() || !reqForm.description.trim() || !reqForm.advisorId) {
      say('Kulüp adı, açıklama ve danışman kulüp hocası seçimi zorunludur');
      return;
    }
    setReqBusy(true);
    const res = await createClubRequest({
      name: reqForm.name.trim(),
      category: reqForm.category,
      interests: reqForm.interests,
      description: reqForm.description.trim(),
      about: reqForm.about.trim() || reqForm.description.trim(),
      goals: reqForm.goalsText.split('\n').map((x) => x.trim()).filter(Boolean),
      email: reqForm.email.trim() || 'yeni.kulup@bseu.edu.tr',
      instagram: reqForm.instagram.trim() || '@bseu_yenikulup',
      advisorId: reqForm.advisorId,
    });
    setReqBusy(false);
    if (res.ok) {
      setReqForm({ ...reqForm, name: '', description: '', about: '', email: '', instagram: '' });
    } else {
      say(res.error || 'Talep gönderilemedi');
    }
  };

  return (
    <div className="space-y-4">
      <Box className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm text-slate-500">
            Yönetilen Kulüp: <b className="text-slate-900">{club.name}</b>{' '}
            {club.verified && <BadgeCheck size={14} className="inline text-turq-600" />}
          </div>
          {club.advisorName && (
            <div className="text-xs text-slate-500">Danışman Kulüp Hocası: <b>{club.advisorName}</b></div>
          )}
        </div>
        {manageableClubs.length > 1 && (
          <select
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold"
            value={club.id}
            onChange={(e) => setClubId(e.target.value)}
          >
            {manageableClubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </Box>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['basvurular', `Üyelik başvuruları (${apps.filter((a) => a.status === 'Beklemede').length})`],
            ['etkinlik', 'Etkinlik oluştur'],
            ['paylasim', 'Duyuru / gönderi paylaş'],
            ['sohbet', `Kulüp Sohbeti (${clubChannels.length})`],
            ['yenikulup', `Yeni Kulüp Aç (${myClubRequests.length})`],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={cx(
              'flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold',
              tab === k ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            )}
          >
            {k === 'yenikulup' && <PlusCircle size={14} />}
            {l}
          </button>
        ))}
      </div>

      {tab === 'basvurular' && (
        <div className="space-y-2">
          {apps.map((m) => (
            <Box key={m.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold">{m.student}</div>
                <div className="text-xs text-slate-500">{m.motivation}</div>
                <div className="text-[11px] text-slate-400">
                  {fmtStamp(m.at)} · {m.status}
                </div>
              </div>
              {m.status === 'Beklemede' ? (
                <div className="flex gap-2">
                  <B tone="green" onClick={() => reviewMembership(m.id, true)}>
                    Onayla
                  </B>
                  <B tone="red" onClick={() => reviewMembership(m.id, false)}>
                    Reddet
                  </B>
                </div>
              ) : (
                <span
                  className={cx(
                    'rounded-full px-2.5 py-1 text-xs font-bold',
                    m.status === 'Onaylandı' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                  )}
                >
                  {m.status}
                </span>
              )}
            </Box>
          ))}
          {!apps.length && (
            <Box>
              <p className="text-sm text-slate-500">Bu kulüp için henüz üyelik başvurusu yok.</p>
            </Box>
          )}
        </div>
      )}

      {tab === 'sohbet' && (
        <div className="space-y-4">
          <Box>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold">Kulüp sohbet alanı yönetimi</h3>
                <p className="text-xs text-slate-500">Kanalları yönetin, duyuru gönderin ve mesajları denetleyin.</p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                Rol: {role === 'baskan' ? 'Başkan' : role === 'yonetici' ? 'Yönetici' : role ?? 'Üye'}
              </span>
            </div>
            <div className="grid gap-2 md:grid-cols-4">
              <input className={inp} placeholder="Kanal adı (örn. atolyeler)" value={chName} onChange={(e) => setChName(e.target.value)} />
              <input className={inp} placeholder="Kısa açıklama" value={chDesc} onChange={(e) => setChDesc(e.target.value)} />
              <select className={inp} value={chType} onChange={(e) => setChType(e.target.value as 'text' | 'announcement')}>
                <option value="text">Üye sohbet kanalı</option>
                <option value="announcement">Yönetici duyuru kanalı</option>
              </select>
              <B
                onClick={() => {
                  if (createClubChannel(club.id, { name: chName, description: chDesc, type: chType })) {
                    setChName('');
                    setChDesc('');
                  }
                }}
              >
                <span className="flex items-center justify-center gap-1">
                  <Plus size={14} /> Kanal ekle
                </span>
              </B>
            </div>
          </Box>
          <Box>
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Kanallar ({clubChannels.length})</h4>
            <div className="space-y-2">
              {clubChannels.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                  <div className="flex items-center gap-2">
                    {c.type === 'announcement' ? (
                      <Megaphone size={15} className="text-slate-600" />
                    ) : (
                      <Hash size={15} className="text-slate-600" />
                    )}
                    <div>
                      <div className="text-sm font-bold text-slate-900">#{c.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {c.description || 'Açıklama yok'} · {c.type === 'announcement' ? 'Yalnızca yöneticiler yazabilir' : 'Tüm üyeler'}
                      </div>
                    </div>
                  </div>
                  <B tone="light" onClick={() => deleteClubChannel(club.id, c.id)}>
                    <span className="flex items-center gap-1 text-red-600">
                      <Trash2 size={13} /> Sil
                    </span>
                  </B>
                </div>
              ))}
            </div>
          </Box>
          <Box>
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Son mesajlar ({clubMsgs.length})</h4>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {[...clubMsgs]
                .slice(-20)
                .reverse()
                .map((m) => {
                  const ch = clubChannels.find((c) => c.id === m.channelId);
                  return (
                    <div key={m.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-bold text-slate-900">{m.senderName}</span>
                          <span className="text-slate-400">#{ch?.name ?? 'kanal'}</span>
                          <span className="text-[11px] text-slate-400">{fmtStamp(m.createdAt)}</span>
                        </div>
                        <p className="mt-0.5 text-sm text-slate-700 break-words">{m.text}</p>
                      </div>
                      <B tone="light" onClick={() => deleteClubMessage(club.id, m.id)}>
                        <Trash2 size={13} className="text-red-600" />
                      </B>
                    </div>
                  );
                })}
              {!clubMsgs.length && <div className="text-xs text-slate-400">Henüz mesaj yok.</div>}
            </div>
          </Box>
        </div>
      )}

      {tab === 'etkinlik' && (
        <Box className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-slate-600">Etkinlik adı</label>
              <input className={inp} value={ev.title} onChange={(e) => setEv({ ...ev, title: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Tür</label>
              <select className={inp} value={ev.type} onChange={(e) => setEv({ ...ev, type: e.target.value })}>
                {EVENT_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Tarih</label>
              <input className={inp} type="date" value={ev.date} onChange={(e) => setEv({ ...ev, date: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Konum</label>
              <input className={inp} value={ev.location} onChange={(e) => setEv({ ...ev, location: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Kapasite</label>
              <input className={inp} type="number" value={ev.capacity} onChange={(e) => setEv({ ...ev, capacity: +e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Puan</label>
              <input className={inp} type="number" value={ev.points} onChange={(e) => setEv({ ...ev, points: +e.target.value })} />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600">Açıklama</label>
            <textarea className={inp} rows={2} value={ev.description} onChange={(e) => setEv({ ...ev, description: e.target.value })} />
          </div>
          <B
            onClick={() => {
              if (!ev.title.trim()) return say('Başlık gerekli');
              createEvent({
                title: ev.title,
                clubId: club.id,
                type: ev.type as (typeof EVENT_TYPES)[number],
                interests: club.interests,
                date: ev.date || new Date(Date.now() + 7 * 86400e3).toISOString().slice(0, 10),
                time: ev.time,
                location: ev.location,
                online: false,
                certificate: true,
                price: 0,
                capacity: ev.capacity,
                points: ev.points,
                description: ev.description,
              });
              setEv({ ...ev, title: '', description: '' });
            }}
          >
            Etkinliği yayınla
          </B>
        </Box>
      )}

      {tab === 'paylasim' && (
        <Box className="space-y-3">
          <input className={inp} placeholder="Duyuru / gönderi başlığı" value={pt.title} onChange={(e) => setPt({ ...pt, title: e.target.value })} />
          <textarea className={inp} rows={3} placeholder="İçerik…" value={pt.body} onChange={(e) => setPt({ ...pt, body: e.target.value })} />
          <input className={inp} placeholder="Etiketler (virgülle)" value={pt.tags} onChange={(e) => setPt({ ...pt, tags: e.target.value })} />
          <B
            onClick={() => {
              if (!pt.title.trim()) return;
              createPost({
                authorName: club.name,
                clubId: club.id,
                kind: 'Etkinlik duyurusu',
                category: 'Kulüpler',
                title: pt.title,
                body: pt.body,
                tags: pt.tags.split(',').map((x) => x.trim()).filter(Boolean),
                interests: club.interests,
              });
              setPt({ title: '', body: '', tags: '' });
            }}
          >
            Keşfet akışında paylaş
          </B>
        </Box>
      )}

      {tab === 'yenikulup' && (
        <div className="space-y-4">
          <Box>
            <h3 className="text-base font-extrabold text-slate-900">Yeni Kulüp Açma Talebi (Danışman Hoca Onaylı)</h3>
            <p className="mt-1 text-xs text-slate-500">
              Kulüp açma talebiniz seçtiğiniz <b>Danışman Kulüp Hocasına</b> iletilir. Hocanız onayladığı anda yeni kulübünüz otomatik olarak kurulur ve yönetiminize açılır.
            </p>
            <form onSubmit={submitClubRequest} className="mt-4 space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-600">Yeni Kulüp Adı *</label>
                  <input
                    required
                    className={inp}
                    placeholder="Örn. BŞEÜ Yapay Zekâ ve Robotik Kulübü"
                    value={reqForm.name}
                    onChange={(e) => setReqForm({ ...reqForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Kategori</label>
                  <select
                    className={inp}
                    value={reqForm.category}
                    onChange={(e) => setReqForm({ ...reqForm, category: e.target.value })}
                  >
                    {['Teknoloji', 'Kariyer', 'Bilim', 'Sanat', 'Spor', 'Sosyal'].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-slate-600">Danışman Kulüp Hocası Seçimi *</label>
                  <select
                    required
                    className={inp}
                    value={reqForm.advisorId}
                    onChange={(e) => setReqForm({ ...reqForm, advisorId: e.target.value })}
                  >
                    {advisors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} — {a.department}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-bold text-slate-600">Kısa Açıklama *</label>
                  <input
                    required
                    className={inp}
                    placeholder="Kulübün temel amacı (1-2 cümle)"
                    value={reqForm.description}
                    onChange={(e) => setReqForm({ ...reqForm, description: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Kurumsal E-posta</label>
                  <input
                    className={inp}
                    placeholder="kulup@bseu.edu.tr"
                    value={reqForm.email}
                    onChange={(e) => setReqForm({ ...reqForm, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">Instagram</label>
                  <input
                    className={inp}
                    placeholder="@bseu_kulup"
                    value={reqForm.instagram}
                    onChange={(e) => setReqForm({ ...reqForm, instagram: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Kulüp Hedefleri (her satır bir hedef)</label>
                <textarea
                  className={inp}
                  rows={3}
                  value={reqForm.goalsText}
                  onChange={(e) => setReqForm({ ...reqForm, goalsText: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">İlgi Alanları</label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {INTERESTS.map((i) => {
                    const active = reqForm.interests.includes(i.id);
                    return (
                      <button
                        type="button"
                        key={i.id}
                        onClick={() =>
                          setReqForm({
                            ...reqForm,
                            interests: active
                              ? reqForm.interests.filter((x) => x !== i.id)
                              : [...reqForm.interests, i.id],
                          })
                        }
                        className={cx(
                          'rounded-full px-3 py-1 text-xs font-semibold',
                          active ? 'bg-navy-700 text-white' : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        {i.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <B type="submit" disabled={reqBusy}>
                {reqBusy ? 'Gönderiliyor...' : 'Danışman Hoca Onayına Gönder'}
              </B>
            </form>
          </Box>

          <Box>
            <h4 className="mb-2 text-sm font-extrabold text-slate-800">
              Kulüp Açma Taleplerim ({myClubRequests.length})
            </h4>
            {!myClubRequests.length ? (
              <p className="text-xs text-slate-500">Henüz yeni kulüp açma talebi oluşturmadınız.</p>
            ) : (
              <div className="space-y-2">
                {myClubRequests.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{r.name}</div>
                      <div className="text-xs text-slate-500">
                        Danışman: <b>{r.advisorName}</b> · {fmtStamp(r.createdAt)}
                      </div>
                      {r.advisorNote && <div className="mt-1 text-xs italic text-slate-600">Danışman notu: "{r.advisorNote}"</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={cx(
                          'flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold',
                          r.status === 'pending_advisor' && 'bg-amber-100 text-amber-800',
                          r.status === 'approved' && 'bg-emerald-100 text-emerald-700',
                          r.status === 'rejected' && 'bg-red-100 text-red-700'
                        )}
                      >
                        {r.status === 'pending_advisor' && (
                          <>
                            <Clock size={12} /> Danışman Onayı Bekleniyor
                          </>
                        )}
                        {r.status === 'approved' && (
                          <>
                            <Check size={12} /> Onaylandı · Kulüp Açıldı
                          </>
                        )}
                        {r.status === 'rejected' && (
                          <>
                            <X size={12} /> Reddedildi
                          </>
                        )}
                      </span>
                      {r.status === 'approved' && r.createdClubId && (
                        <B
                          tone="light"
                          onClick={() => {
                            setClubId(r.createdClubId!);
                            setTab('basvurular');
                          }}
                        >
                          Kulübü Yönet
                        </B>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Box>
        </div>
      )}
    </div>
  );
}

/* ---------- Üniversite Yöneticisi ---------- */
function UniAdmin() {
  const { s, reviewPost, approveSponsor, verifyClub, reviewClubRequest } = useStore();
  const [tab, setTab] = useState<'icerik' | 'sponsor' | 'kulupler' | 'talepler' | 'cozum'>('icerik');
  const pendingPosts = s.posts.filter((p) => !p.sponsored && p.status === 'pending');
  const sponsors = s.posts.filter((p) => p.sponsored && p.sponsorStatus === 'pending');
  const requests = s.clubRequests || [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Aktif Kulüp', s.clubs.length],
          ['Etkinlik', s.events.length],
          ['Kulüp Talebi', requests.filter((r) => r.status === 'pending_advisor').length],
          ['Açık Çözüm Başvurusu', s.tickets.filter((t) => !['Çözüldü', 'Reddedildi'].includes(t.status)).length],
        ].map(([a, b]) => (
          <Box key={a as string}>
            <div className="text-xs text-slate-400">{a}</div>
            <div className="text-2xl font-extrabold text-slate-900">{b}</div>
          </Box>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['icerik', `İçerik onayları (${pendingPosts.length})`],
            ['sponsor', `Sponsorlu (${sponsors.length})`],
            ['kulupler', `Kulüp doğrulama (${s.clubs.length})`],
            ['talepler', `Kulüp açma talepleri (${requests.length})`],
            ['cozum', `Çözüm Merkezi (${s.tickets.length})`],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={cx(
              'rounded-xl px-4 py-2 text-xs font-bold',
              tab === k ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            )}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === 'icerik' && (
        <div className="space-y-2">
          {pendingPosts.map((p) => (
            <Box key={p.id}>
              <div className="font-extrabold">{p.title}</div>
              <div className="text-xs text-slate-500">
                {p.authorName} · {p.kind}
              </div>
              <p className="mt-2 text-sm text-slate-600">{p.body}</p>
              <div className="mt-3 flex gap-2">
                <B tone="green" onClick={() => reviewPost(p.id, 'approved')}>
                  Onayla
                </B>
                <B tone="red" onClick={() => reviewPost(p.id, 'rejected')}>
                  Reddet
                </B>
              </div>
            </Box>
          ))}
          {!pendingPosts.length && (
            <Box>
              <div className="py-4 text-sm text-slate-500">Onay bekleyen içerik yok. Tüm güncel paylaşımlar onaylandı.</div>
            </Box>
          )}
        </div>
      )}

      {tab === 'sponsor' && (
        <div className="space-y-2">
          {sponsors.map((p) => (
            <Box key={p.id}>
              <div className="font-extrabold">{p.title}</div>
              <div className="text-xs text-slate-500">{p.sponsorName}</div>
              <p className="mt-1 text-sm text-slate-600">{p.body}</p>
              <div className="mt-2 flex gap-2">
                <B tone="green" onClick={() => approveSponsor(p.id, true)}>
                  Sponsorlu tanıtımı onayla
                </B>
                <B tone="red" onClick={() => approveSponsor(p.id, false)}>
                  Reddet
                </B>
              </div>
            </Box>
          ))}
          {!sponsors.length && (
            <Box>
              <div className="py-4 text-sm text-slate-500">Onay bekleyen sponsorlu tanıtım başvurusu bulunmuyor.</div>
            </Box>
          )}
        </div>
      )}

      {tab === 'kulupler' && (
        <div className="space-y-2">
          {s.clubs.map((c) => (
            <Box key={c.id} className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-extrabold">
                  {c.name}{' '}
                  {c.verified && <span className="text-xs font-bold text-emerald-600">· Doğrulandı</span>}
                </div>
                <div className="text-xs text-slate-500">
                  {c.category} · {c.members} üye {c.advisorName ? `· Danışman: ${c.advisorName}` : ''}
                </div>
              </div>
              <B tone={c.verified ? 'light' : 'green'} onClick={() => verifyClub(c.id, !c.verified)}>
                {c.verified ? 'Doğrulamayı kaldır' : 'Kulübü doğrula'}
              </B>
            </Box>
          ))}
        </div>
      )}

      {tab === 'talepler' && (
        <div className="space-y-2">
          {requests.map((r) => (
            <Box key={r.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-extrabold">{r.name}</div>
                <div className="text-xs text-slate-500">
                  Başvuran: <b>{r.requesterName}</b> · Danışman: <b>{r.advisorName}</b>
                </div>
                <p className="mt-1 text-xs text-slate-600">{r.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={cx(
                    'rounded-full px-2.5 py-1 text-xs font-bold',
                    r.status === 'pending_advisor' && 'bg-amber-100 text-amber-800',
                    r.status === 'approved' && 'bg-emerald-100 text-emerald-700',
                    r.status === 'rejected' && 'bg-red-100 text-red-700'
                  )}
                >
                  {r.status === 'pending_advisor' ? 'Danışman Onayı Bekleniyor' : r.status === 'approved' ? 'Onaylandı' : 'Reddedildi'}
                </span>
                {r.status === 'pending_advisor' && (
                  <B tone="green" onClick={() => reviewClubRequest(r.id, true, 'Üniversite yönetimi tarafından onaylandı')}>
                    Rektörlük Onayı Ver
                  </B>
                )}
              </div>
            </Box>
          ))}
        </div>
      )}

      {tab === 'cozum' && <TicketsAdmin />}
    </div>
  );
}

/* ---------- Top-Level Authenticated Admin Portal ---------- */
export default function Admin() {
  const { user, s, logout } = useStore();
  const nav = useNavigate();

  if (!user) return null;

  const RoleIcon =
    user.role === 'kulüp'
      ? Users
      : user.role === 'danışman'
      ? UserCheck
      : user.role === 'üniversite'
      ? Building2
      : ShieldCheck;

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="bg-navy-800 px-6 py-4 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Logo light />
            <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold">Yönetim Paneli</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs">
              <RoleIcon size={14} className="text-turq-300" />
              <div>
                <div className="font-bold">{user.name}</div>
                <div className="text-[10px] text-white/75">{ROLE_LABELS[user.role]}</div>
              </div>
            </div>
            {user.role === 'kulüp' && (
              <button
                onClick={() => nav('/')}
                className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
              >
                <GraduationCap size={14} /> Öğrenci Görünümü
              </button>
            )}
            <button
              onClick={async () => {
                await logout();
                nav('/');
              }}
              className="flex items-center gap-1.5 rounded-xl bg-red-500/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500"
            >
              <LogOut size={14} /> Çıkış Yap
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm">
          <div>
            Oturum: <b>{user.email}</b> · Yetki: <b>{ROLE_LABELS[user.role]}</b>
            {s.staffUnit && (
              <>
                {' '}· Birim: <b>{s.staffUnit}</b>
              </>
            )}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold">
            ● Gerçek sunucu oturumu & SQLite veritabanı aktif
          </div>
        </div>

        {user.role === 'kulüp' && <ClubAdmin />}
        {user.role === 'danışman' && <AdvisorAdmin />}
        {user.role === 'üniversite' && <UniAdmin />}
        {user.role === 'personel' && <TicketsAdmin staffOnly staffUnit={s.staffUnit} />}
      </div>
    </div>
  );
}
