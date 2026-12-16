import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, FileCheck, Megaphone, Users, Inbox, BadgeCheck, CalendarPlus, LogOut, Building2, ClipboardList, UserCog, PenSquare } from 'lucide-react';
import { useStore } from '../store';
import { TICKET_CATEGORIES, UNITS, EVENT_TYPES, INTERESTS } from '../data';
import { Logo, cx } from '../ui';
import { fmtStamp, fmtDate, todayISO } from '../lib/dates';
import type { Role, Ticket, TicketStatus, EventType, InterestId } from '../types';
import { Composer } from '../screens/Discover';

const ROLES: { r: Role; label: string; icon: typeof Users; desc: string }[] = [
  { r: 'kulüp', label: 'Kulüp yöneticisi', icon: UserCog, desc: 'Etkinlik, paylaşım, üyelik başvuruları' },
  { r: 'üniversite', label: 'Üniversite yöneticisi', icon: Building2, desc: 'Onaylar, denetim, istatistikler' },
  { r: 'personel', label: 'Yetkili personel', icon: ClipboardList, desc: 'Yönlendirilen başvurular' },
];
const STATUSES: TicketStatus[] = ['Alındı', 'İnceleniyor', 'İlgili birime iletildi', 'Yanıtlandı', 'Çözüldü', 'Reddedildi'];

const Box = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cx('rounded-xl border border-slate-200 bg-white p-4', className)}>{children}</div>;
const Stat = ({ l, v, sub }: { l: string; v: string | number; sub?: string }) => <Box><div className="text-xs font-medium text-slate-500">{l}</div><div className="mt-1 text-2xl font-extrabold text-slate-900">{v}</div>{sub && <div className="text-[11px] text-slate-400">{sub}</div>}</Box>;
const B = ({ children, onClick, tone = 'dark', disabled }: { children: React.ReactNode; onClick?: () => void; tone?: 'dark' | 'green' | 'red' | 'light'; disabled?: boolean }) => <button disabled={disabled} onClick={onClick} className={cx('rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40', { dark: 'bg-slate-900 text-white hover:bg-slate-700', green: 'bg-emerald-600 text-white hover:bg-emerald-500', red: 'bg-red-600 text-white hover:bg-red-500', light: 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50' }[tone])}>{children}</button>;
const inp = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400';

/* ---- Başvuru yönetimi (üniversite + personel) ---- */
function TicketsAdmin({ staffOnly }: { staffOnly?: boolean }) {
  const { s, staffUpdate, say } = useStore();
  const [cat, setCat] = useState('Tümü');
  const [sel, setSel] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const base = s.tickets.filter((t) => (staffOnly ? !!t.unit : true));
  const list = base.filter((t) => cat === 'Tümü' || t.category === cat);
  const t = s.tickets.find((x) => x.id === sel);
  const open = s.tickets.filter((x) => !['Çözüldü', 'Reddedildi'].includes(x.status));
  const solved = s.tickets.filter((x) => x.resolvedAt);
  const avg = solved.length ? (solved.reduce((a, x) => a + (new Date(x.resolvedAt!).getTime() - new Date(x.createdAt).getTime()), 0) / solved.length / 86400000).toFixed(1) : '—';
  const topCats = Object.entries(s.tickets.reduce<Record<string, number>>((a, x) => ({ ...a, [x.category]: (a[x.category] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5"><Stat l="Toplam başvuru" v={s.tickets.length} /><Stat l="Bekleyen" v={s.tickets.filter((x) => x.status === 'Alındı').length} /><Stat l="İncelenen" v={s.tickets.filter((x) => ['İnceleniyor', 'İlgili birime iletildi', 'Yanıtlandı'].includes(x.status)).length} /><Stat l="Çözülen" v={solved.length} /><Stat l="Ort. çözüm süresi" v={avg === '—' ? avg : `${avg} gün`} /></div>
      <Box className="mt-3"><div className="text-xs font-semibold text-slate-500">En çok şikâyet gelen kategoriler</div><div className="mt-1 flex flex-wrap gap-2">{topCats.map(([c, n]) => <span key={c} className="rounded-full bg-slate-100 px-3 py-1 text-xs">{c} · {n}</span>)}</div></Box>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div>
          <select className={inp} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori filtresi"><option>Tümü</option>{TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <div className="mt-3 space-y-2">{list.map((x) => <button key={x.id} onClick={() => { setSel(x.id); setReply(''); }} className={cx('w-full rounded-xl border bg-white p-3 text-left', sel === x.id ? 'border-slate-900' : 'border-slate-200')}><div className="flex items-center justify-between text-xs"><b>{x.no}</b><span className="rounded-full bg-slate-100 px-2 py-0.5">{x.status}</span></div><div className="mt-1 text-sm font-semibold">{x.title}</div><div className="text-xs text-slate-500">{x.type} · {x.category} · Öncelik: {x.priority}</div></button>)}{!list.length && <div className="p-6 text-center text-sm text-slate-400">Başvuru yok</div>}</div>
        </div>
        <div>{t ? (
          <Box>
            <div className="text-xs font-bold text-slate-500">{t.no}</div><h3 className="text-lg font-extrabold">{t.title}</h3><p className="mt-1 text-sm text-slate-600">{t.desc}</p>
            <div className="mt-2 text-xs text-slate-500">Gönderen: {t.anonymous ? 'Gizli başvuru (kimlik gösterilmiyor)' : t.student} · {fmtStamp(t.createdAt)}</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div><label className="text-[11px] font-semibold text-slate-500">Durum</label><select className={inp} value={t.status} onChange={(e) => { staffUpdate(t.id, { status: e.target.value as TicketStatus }); say('Durum güncellendi · öğrenciye bildirim gitti'); }}>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select></div>
              <div><label className="text-[11px] font-semibold text-slate-500">Öncelik</label><select className={inp} value={t.priority} onChange={(e) => staffUpdate(t.id, { priority: e.target.value as Ticket['priority'] })}>{['Düşük', 'Normal', 'Yüksek', 'Acil'].map((x) => <option key={x}>{x}</option>)}</select></div>
              {!staffOnly && <div className="col-span-2"><label className="text-[11px] font-semibold text-slate-500">İlgili birime yönlendir</label><select className={inp} value={t.unit} onChange={(e) => { staffUpdate(t.id, { unit: e.target.value, status: t.status === 'Alındı' ? 'İlgili birime iletildi' : t.status }); say('Birime yönlendirildi (demo — gerçek entegrasyon yok)'); }}><option value="">Seçiniz</option>{UNITS.map((x) => <option key={x}>{x}</option>)}</select></div>}
            </div>
            <div className="mt-3 space-y-1.5">{t.messages.map((m, i) => <div key={i} className={cx('rounded-lg p-2 text-xs', m.from === 'yetkili' ? 'bg-emerald-50' : 'bg-slate-100')}><b>{m.from === 'yetkili' ? 'Yetkili' : 'Öğrenci'}</b> · {m.text}</div>)}</div>
            <textarea className={cx(inp, 'mt-3 min-h-[70px]')} placeholder="Öğrenciye cevap yaz…" value={reply} onChange={(e) => setReply(e.target.value)} />
            <div className="mt-2 flex flex-wrap gap-2"><B onClick={() => { if (!reply.trim()) return say('Cevap yazın'); staffUpdate(t.id, { reply: reply.trim() }); setReply(''); say('Cevap gönderildi'); }}>Cevabı gönder</B><B tone="green" onClick={() => { staffUpdate(t.id, { status: 'Çözüldü', reply: reply.trim() || undefined }); setReply(''); say('Başvuru çözüldü olarak kapatıldı'); }}>Çözüldü olarak kapat</B></div>
          </Box>) : <Box><div className="py-10 text-center text-sm text-slate-400">Detay için bir başvuru seç</div></Box>}</div>
      </div>
    </div>
  );
}

/* ---- Kulüp yöneticisi ---- */
function ClubAdmin() {
  const { s, createEvent, createPost, reviewMembership, say } = useStore();
  const clubs = s.clubs.filter((c) => s.memberOf.includes(c.id));
  const club = clubs[0] ?? s.clubs[1];
  const [v, setV] = useState({ title: '', type: 'Workshop' as EventType, date: todayISO(), time: '14:00', location: '', cap: 50, pts: 20, cert: false, int: 'software' as InterestId, desc: '' });
  const [ann, setAnn] = useState({ title: '', body: '' });
  const [comp, setComp] = useState(false);
  const apps = s.memberships.filter((m) => m.clubId === club.id);
  const evs = s.events.filter((e) => e.clubId === club.id);
  return (
    <div className="space-y-4">
      <div className="text-sm text-slate-500">Kulüp: <b className="text-slate-900">{club.name}</b> <span className="text-xs">(demo hesap)</span></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat l="Etkinlik" v={evs.length} /><Stat l="Üyelik başvurusu" v={apps.length} sub={`${apps.filter((a) => a.status === 'Beklemede').length} beklemede`} /><Stat l="Kayıtlı öğrenci (örnek)" v={evs.reduce((a, e) => a + e.registered + (s.registrations.includes(e.id) ? 1 : 0), 0)} /><Stat l="Doğrulanmış katılım" v={evs.filter((e) => s.attended.includes(e.id)).length} /></div>
      <div className="grid gap-4 md:grid-cols-2">
        <Box><h3 className="mb-3 font-extrabold">Yeni etkinlik oluştur</h3><div className="space-y-2">
          <input className={inp} placeholder="Etkinlik adı" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-2"><select className={inp} value={v.type} onChange={(e) => setV({ ...v, type: e.target.value as EventType })}>{EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select><select className={inp} value={v.int} onChange={(e) => setV({ ...v, int: e.target.value as InterestId })}>{INTERESTS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-2"><input type="date" className={inp} value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} /><input type="time" className={inp} value={v.time} onChange={(e) => setV({ ...v, time: e.target.value })} /></div>
          <input className={inp} placeholder="Konum" value={v.location} onChange={(e) => setV({ ...v, location: e.target.value })} />
          <div className="grid grid-cols-2 gap-2"><input type="number" className={inp} value={v.cap} onChange={(e) => setV({ ...v, cap: +e.target.value })} aria-label="Kontenjan" /><input type="number" className={inp} value={v.pts} onChange={(e) => setV({ ...v, pts: +e.target.value })} aria-label="Puan" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.cert} onChange={(e) => setV({ ...v, cert: e.target.checked })} /> Sertifikalı</label>
          <label className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 p-2 text-xs text-slate-500">Afiş yükle <input type="file" accept="image/*" /></label>
          <textarea className={inp} placeholder="Açıklama" value={v.desc} onChange={(e) => setV({ ...v, desc: e.target.value })} />
          <B onClick={() => { if (!v.title.trim()) return say('Etkinlik adı gerekli'); createEvent({ title: v.title, clubId: club.id, type: v.type, interests: [v.int], date: v.date, time: v.time, location: v.location || 'Belirlenecek', capacity: v.cap, points: v.pts, certificate: v.cert, description: v.desc }); setV({ ...v, title: '', desc: '' }); }}>Etkinliği yayınla</B></div></Box>
        <div className="space-y-4">
          <Box><h3 className="mb-3 font-extrabold">Kulüp duyurusu yayınla</h3><div className="space-y-2"><input className={inp} placeholder="Başlık" value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} /><textarea className={inp} placeholder="Duyuru metni" value={ann.body} onChange={(e) => setAnn({ ...ann, body: e.target.value })} />
            <div className="flex gap-2"><B onClick={() => { if (!ann.title || !ann.body) return say('Başlık ve metin gerekli'); createPost({ authorName: club.name, clubId: club.id, kind: 'Kulüp duyurusu', category: 'Kulüpler', title: ann.title, body: ann.body, interests: club.interests }); setAnn({ title: '', body: '' }); say('Duyuru onaya gönderildi'); }}>Onaya gönder</B><B tone="light" onClick={() => setComp(true)}><PenSquare size={12} className="mr-1 inline" />Detaylı paylaşım</B></div></div></Box>
          <Box><h3 className="mb-2 font-extrabold">Üyelik başvuruları</h3><div className="space-y-2">{apps.map((a) => <div key={a.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 text-sm"><div><b>{a.student}</b><div className="text-xs text-slate-500">{a.motivation}</div></div>{a.status === 'Beklemede' ? <div className="flex gap-1"><B tone="green" onClick={() => reviewMembership(a.id, true)}>Onayla</B><B tone="red" onClick={() => reviewMembership(a.id, false)}>Reddet</B></div> : <span className="text-xs font-semibold">{a.status}</span>}</div>)}{!apps.length && <div className="text-xs text-slate-400">Başvuru yok</div>}</div></Box>
        </div>
      </div>
      <Box><h3 className="mb-2 font-extrabold">Etkinlikler ve kayıtlar</h3><div className="divide-y text-sm">{evs.map((e) => <div key={e.id} className="flex justify-between py-2"><span>{e.title} <span className="text-xs text-slate-400">({fmtDate(e.date)})</span></span><span className="text-xs text-slate-500">Kayıt {e.registered + (s.registrations.includes(e.id) ? 1 : 0)}/{e.capacity} · Katılım {s.attended.includes(e.id) ? 1 : 0}</span></div>)}</div></Box>
      <Composer open={comp} onClose={() => setComp(false)} />
    </div>
  );
}

/* ---- Üniversite yöneticisi ---- */
function UniAdmin() {
  const { s, reviewPost, approveSponsor, verifyClub, createPost, say } = useStore();
  const [tab, setTab] = useState<'onay' | 'sponsor' | 'kulup' | 'rapor' | 'cozum'>('onay');
  const [reason, setReason] = useState<Record<string, string>>({});
  const pending = s.posts.filter((p) => p.status === 'pending');
  const sponsors = s.posts.filter((p) => p.sponsorStatus === 'pending');
  const reported = s.posts.filter((p) => p.reported);
  const tabs = [['onay', `Paylaşım onayları (${pending.length})`], ['sponsor', `Sponsorlu (${sponsors.length})`], ['kulup', 'Kulüp doğrulama'], ['rapor', `Şikâyet edilen (${reported.length})`], ['cozum', 'Çözüm Merkezi']] as const;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4"><Stat l="Yayındaki paylaşım" v={s.posts.filter((p) => p.status === 'approved').length} /><Stat l="Onay bekleyen" v={pending.length} /><Stat l="Kayıtlı kulüp" v={s.clubs.length} sub={`${s.clubs.filter((c) => c.verified).length} doğrulanmış`} /><Stat l="Etkinlik" v={s.events.length} /></div>
      <div className="mt-4 flex flex-wrap gap-2">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cx('rounded-full px-4 py-1.5 text-xs font-semibold', tab === k ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200')}>{l}</button>)}</div>
      <div className="mt-4 space-y-3">
        {tab === 'onay' && <>{pending.map((p) => <Box key={p.id}><div className="text-xs text-slate-500">{p.authorName} · {p.kind} · {fmtStamp(p.createdAt)}</div><div className="font-extrabold">{p.title}</div><p className="text-sm text-slate-600">{p.body}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2"><B tone="green" onClick={() => { reviewPost(p.id, true); say('Paylaşım onaylandı ve yayınlandı'); }}>Onayla</B><input className={cx(inp, 'max-w-xs')} placeholder="Ret nedeni" value={reason[p.id] ?? ''} onChange={(e) => setReason({ ...reason, [p.id]: e.target.value })} /><B tone="red" onClick={() => { if (!reason[p.id]?.trim()) return say('Ret nedeni yazın'); reviewPost(p.id, false, reason[p.id]); say('Paylaşım reddedildi'); }}>Reddet</B></div></Box>)}{!pending.length && <Box><div className="py-6 text-center text-sm text-slate-400">Onay bekleyen paylaşım yok</div></Box>}</>}
        {tab === 'sponsor' && <>{sponsors.map((p) => <Box key={p.id}><div className="font-extrabold">{p.title}</div><div className="text-xs text-slate-500">{p.sponsorName}</div><div className="mt-2"><B tone="green" onClick={() => approveSponsor(p.id, true)}>Sponsorlu tanıtımı onayla</B></div></Box>)}{!sponsors.length && <Box><div className="py-4 text-sm text-slate-500">Onay bekleyen sponsorlu tanıtım yok. Test için demo reklam ekleyebilirsin.</div><B tone="light" onClick={() => { createPost({ authorName: 'Demo Sponsor', kind: 'Eğitim / atölye duyurusu', category: 'Eğitimler', title: 'Sponsorlu: Ücretsiz Kod Kampı (demo)', body: 'Prototip sponsorlu içerik.', sponsored: true, sponsorName: 'Demo Sponsor' }); say('Demo sponsorlu paylaşım eklendi'); }}>Demo sponsor talebi oluştur</B></Box>}</>}
        {tab === 'kulup' && s.clubs.map((c) => <Box key={c.id}><div className="flex items-center justify-between"><div><b>{c.name}</b><div className="text-xs text-slate-500">{c.verified ? 'Doğrulanmış kulüp hesabı' : 'Doğrulanmamış'}</div></div><B tone={c.verified ? 'light' : 'green'} onClick={() => verifyClub(c.id, !c.verified)}><BadgeCheck size={12} className="mr-1 inline" />{c.verified ? 'Doğrulamayı kaldır' : 'Doğrula'}</B></div></Box>)}
        {tab === 'rapor' && <>{reported.map((p) => <Box key={p.id}><b>{p.title}</b><div className="text-xs text-red-600">Şikâyet nedeni: {p.reported}</div><div className="mt-2"><B tone="red" onClick={() => reviewPost(p.id, false, 'Topluluk şikâyeti sonrası kaldırıldı')}>İçeriği kaldır</B></div></Box>)}{!reported.length && <Box><div className="py-6 text-center text-sm text-slate-400">Şikâyet edilen içerik yok</div></Box>}</>}
        {tab === 'cozum' && <TicketsAdmin />}
      </div>
    </div>
  );
}

export default function Admin() {
  const { s, setRole } = useStore();
  const nav = useNavigate();
  const role = s.role === 'öğrenci' ? null : s.role;
  return (
    <div className="min-h-full bg-slate-100 text-slate-900">
      <header className="flex items-center justify-between bg-slate-900 px-5 py-3 text-white">
        <div className="flex items-center gap-3"><Logo light /><span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider">Yönetim Paneli</span></div>
        <button onClick={() => { setRole('öğrenci'); nav('/'); }} className="flex items-center gap-1.5 text-xs text-white/80 hover:text-white"><LogOut size={14} />Öğrenci uygulamasına dön</button>
      </header>
      <div className="mx-auto max-w-5xl p-4">
        <div className="mb-4 grid gap-2 md:grid-cols-3">{ROLES.map((r) => <button key={r.r} onClick={() => setRole(r.r)} className={cx('flex items-center gap-3 rounded-xl border p-3 text-left', role === r.r ? 'border-slate-900 bg-white shadow' : 'border-slate-200 bg-white/60 hover:bg-white')}><r.icon size={20} /><div><div className="text-sm font-bold">{r.label}</div><div className="text-[11px] text-slate-500">{r.desc}</div></div></button>)}</div>
        <p className="mb-4 text-[11px] text-slate-400">Demo rol seçimi — gerçek sistemde roller üniversite kimlik doğrulama sistemi ile yetkilendirilmelidir.</p>
        {!role && <Box><div className="py-10 text-center text-sm text-slate-500"><LayoutDashboard className="mx-auto mb-2" />Bir rol seçin</div></Box>}
        {role === 'kulüp' && <ClubAdmin />}
        {role === 'üniversite' && <UniAdmin />}
        {role === 'personel' && <div><div className="mb-3 flex items-center gap-2 text-sm text-slate-600"><Inbox size={16} />Kendinize yönlendirilen başvurular</div><TicketsAdmin staffOnly /></div>}
      </div>
    </div>
  );
}
void FileCheck; void Megaphone; void CalendarPlus;
