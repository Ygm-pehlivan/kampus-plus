import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Bell, Calendar, Users, Star, MessageSquareHeart, GraduationCap, Send, Sparkles, AlertTriangle, ThumbsUp, Lightbulb, FileText, ListChecks, ChevronRight, Paperclip, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import { useStore } from '../store';
import { INTERESTS, REWARDS, TICKET_CATEGORIES, OBS_EXAMS } from '../data';
import { Badge, Btn, Card, Chip, DemoTag, Field, Toggle, TopBar, Empty, cx, ClubLogo } from '../ui';
import { fmtStamp, relTime, todayISO, addDays, fmtDate, offsetISO } from '../lib/dates';
import { relevance } from '../store';
import type { NotifType, TicketStatus, TicketType } from '../types';

/* ---------- Bildirimler ---------- */
const NI: Record<NotifType, typeof Bell> = { event: Calendar, club: Users, reminder: Bell, points: Star, solution: MessageSquareHeart, academic: GraduationCap };
const NL: Record<NotifType, string> = { event: 'Etkinlik önerileri ve duyurular', club: 'Kulüp duyuruları ve başvurular', reminder: 'Etkinlik hatırlatmaları (1 gün / 1 saat önce)', points: 'Puan ve ödül bildirimleri', solution: 'Çözüm Merkezi başvuru durumu', academic: 'Akademik takvim hatırlatmaları' };

export function Notifications() {
  const { s, readNotif, readAll, setPref } = useStore();
  const nav = useNavigate();
  const [tab, setTab] = useState<'liste' | 'tercih'>('liste');
  const unread = s.notifs.filter((n) => !n.read).length;
  return (
    <div className="pb-6">
      <TopBar title={`Bildirimler${unread ? ` (${unread})` : ''}`} right={unread > 0 && tab === 'liste' ? <button onClick={readAll} className="text-xs font-semibold text-turq-600">Tümünü okundu yap</button> : undefined} />
      <div className="px-4">
        <div className="mb-3 flex gap-2"><Chip active={tab === 'liste'} onClick={() => setTab('liste')}>Bildirimler</Chip><Chip active={tab === 'tercih'} onClick={() => setTab('tercih')}>Tercihler</Chip></div>
        {tab === 'liste' ? <div className="space-y-2">{s.notifs.length ? s.notifs.map((n) => { const I = NI[n.type]; return (
          <Card key={n.id} onClick={() => { readNotif(n.id); if (n.link) nav(n.link); }} className={cx('flex items-start gap-3 !p-3', !n.read && 'ring-1 ring-turq-200')}>
            <div className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', n.read ? 'bg-navy-50 text-navy-300' : 'bg-turq-50 text-turq-600')}><I size={18} /></div>
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2 text-sm font-bold">{n.title}{!n.read && <i className="h-2 w-2 rounded-full bg-turq-500" />}</div><div className="text-xs text-navy-500">{n.body}</div><div className="mt-0.5 text-[10px] text-navy-300">{relTime(n.at)}</div></div>
          </Card>); }) : <Empty text="Bildirimin yok" />}</div>
          : <Card className="space-y-4">{(Object.keys(NL) as NotifType[]).map((k) => <div key={k} className="flex items-center justify-between gap-3"><span className="text-sm text-navy-600">{NL[k]}</span><Toggle on={s.notifPrefs[k]} onChange={(v) => setPref(k, v)} label={NL[k]} /></div>)}</Card>}
      </div>
    </div>
  );
}

/* ---------- Asistan ---------- */
function answer(q: string, st: ReturnType<typeof useStore>['s']): string {
  const t = q.toLowerCase();
  const today = todayISO();
  const evs = st.events.filter((e) => e.date >= today);
  const line = (e: (typeof evs)[number]) => `• ${e.title} — ${fmtDate(e.date)} ${e.time}${e.certificate ? ' (sertifikalı)' : ''}`;
  if (t.includes('hafta')) { const l = evs.filter((e) => e.date <= addDays(today, 6)); return l.length ? `Bu hafta ${l.length} etkinlik var:\n${l.map(line).join('\n')}` : 'Bu hafta etkinlik görünmüyor.'; }
  if (t.includes('uygun') || t.includes('öner') && !t.includes('kulüp')) { const l = evs.filter((e) => relevance(st.interests, e.interests) > 0).slice(0, 5); return `İlgi alanlarına göre öneriler:\n${l.map(line).join('\n')}`; }
  if (t.includes('sertifika') || t.includes('eğitim')) { const l = evs.filter((e) => e.certificate); return `Sertifikalı etkinlikler:\n${l.map(line).join('\n')}`; }
  if (t.includes('sınav')) return `Yaklaşan sınavların (demo OBS verisi):\n${OBS_EXAMS.map((x) => `• ${x.name} — ${fmtDate(offsetISO(x.off))} ${x.time}`).join('\n')}`;
  if (t.includes('kulüp')) { const l = st.clubs.filter((c) => !st.memberOf.includes(c.id)).sort((a, b) => relevance(st.interests, b.interests) - relevance(st.interests, a.interests)).slice(0, 3); return `Sana uygun kulüpler:\n${l.map((c) => `• ${c.name} — ${c.description}`).join('\n')}`; }
  if (t.includes('puan') && (t.includes('ödül') || t.includes('hangi'))) { const l = REWARDS.filter((r) => r.cost <= st.points); return l.length ? `${st.points} puanınla alabileceğin ödüller:\n${l.map((r) => `• ${r.title} (${r.cost} puan)`).join('\n')}` : 'Henüz yeterli puanın yok.'; }
  if (t.includes('puan')) return `Şu an ${st.points} puanın var.`;
  if (t.includes('ödül')) return `Ödüller: ${REWARDS.map((r) => `${r.title} (${r.cost})`).join(', ')}.`;
  return 'Bu demo asistan şu konularda yardımcı olabilir: haftalık etkinlikler, sana uygun etkinlikler, sertifikalı eğitimler, sınavlar, kulüp önerileri, puan ve ödüller.';
}
const QUICK = ['Bu haftaki etkinlikler', 'Bana uygun etkinlikler', 'Sertifikalı eğitimler', 'Yaklaşan sınavlarım', 'Kulüp önerileri', 'Kaç puanım var?'];

export function Assistant() {
  const { s, sendChat } = useStore();
  const [txt, setTxt] = useState('');
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [s.chat.length]);
  const ask = (q: string) => { if (q.trim()) { sendChat(q, answer(q, s)); setTxt(''); } };
  return (
    <div className="flex h-full flex-col">
      <TopBar title="Kampüs Asistanı" />
      <div className="mx-4 mb-2 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-700"><DemoTag text="Demo" /> Gerçek yapay zekâ bağlantısı yoktur; hazır kurallarla yanıt verir.</div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-3">
        <div className="flex gap-2"><div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-turq-400 to-navy-500 text-white"><Sparkles size={15} /></div><div className="rounded-2xl rounded-tl-sm bg-white p-3 text-sm shadow-card">Merhaba {s.profile.name.split(' ')[0]}! Kampüs hayatıyla ilgili ne öğrenmek istersin?</div></div>
        {s.chat.map((m, i) => <div key={i} className={cx('flex', m.from === 'ben' && 'justify-end')}><div className={cx('max-w-[82%] whitespace-pre-line rounded-2xl p-3 text-sm', m.from === 'ben' ? 'rounded-tr-sm bg-navy-600 text-white' : 'rounded-tl-sm bg-white shadow-card')}>{m.text}</div></div>)}
        <div ref={end} />
      </div>
      <div className="border-t border-navy-50 bg-white p-3">
        <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto">{QUICK.map((q) => <Chip key={q} onClick={() => ask(q)}>{q}</Chip>)}</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(txt); }}><input className="field" placeholder="Bir şey sor…" value={txt} onChange={(e) => setTxt(e.target.value)} /><button aria-label="Gönder" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy-600 text-white"><Send size={17} /></button></form>
      </div>
    </div>
  );
}

/* ---------- Çözüm Merkezi ---------- */
const SC: Record<TicketStatus, 'gray' | 'amber' | 'navy' | 'turq' | 'green' | 'red'> = { Alındı: 'gray', İnceleniyor: 'amber', 'İlgili birime iletildi': 'navy', Yanıtlandı: 'turq', Çözüldü: 'green', Reddedildi: 'red' };
export const TicketBadge = ({ s }: { s: TicketStatus }) => <Badge tone={SC[s]}>{s}</Badge>;

export function SolutionHome() {
  const nav = useNavigate();
  const { s } = useStore();
  const mine = s.tickets.filter((t) => t.mine);
  const cards: { t: TicketType | null; icon: typeof Bell; title: string; sub: string; to: string }[] = [
    { t: 'Şikâyet', icon: AlertTriangle, title: 'Şikâyet oluştur', sub: 'Yaşadığın sorunu ilet', to: '/cozum/yeni?tur=Şikâyet' },
    { t: 'Öneri', icon: Lightbulb, title: 'Öneri gönder', sub: 'Kampüsü birlikte geliştirelim', to: '/cozum/yeni?tur=Öneri' },
    { t: 'Talep', icon: FileText, title: 'Talep oluştur', sub: 'Bir istekte bulun', to: '/cozum/yeni?tur=Talep' },
    { t: 'Teşekkür / Memnuniyet', icon: ThumbsUp, title: 'Teşekkür / memnuniyet', sub: 'Güzel deneyimini paylaş', to: '/cozum/yeni?tur=Teşekkür / Memnuniyet' },
  ];
  return (
    <div className="pb-6"><TopBar title="Çözüm Merkezi" />
      <div className="space-y-3 px-4">
        <Card className="!bg-navy-600 text-white"><div className="text-sm font-extrabold">Sesin duyulsun</div><p className="mt-1 text-xs text-white/70">Şikâyet, öneri ve taleplerini ilet; sürecini baştan sona takip et.</p></Card>
        <div className="grid grid-cols-2 gap-3">{cards.map((c) => <Card key={c.title} onClick={() => nav(c.to)} className="!p-3.5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-turq-50 text-turq-600"><c.icon size={20} /></div><div className="mt-2 text-sm font-extrabold">{c.title}</div><div className="text-[11px] text-navy-400">{c.sub}</div></Card>)}</div>
        <Card onClick={() => nav('/cozum/basvurular')} className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-navy-50 text-navy-600"><ListChecks size={20} /></div><div className="flex-1"><div className="text-sm font-extrabold">Başvurularımı takip et</div><div className="text-xs text-navy-400">{mine.length} başvuru</div></div><ChevronRight size={16} className="text-navy-200" /></Card>
        <p className="text-[11px] text-navy-300">Prototip: Gerçek üniversite birimlerine yönlendirme için yetkili üniversite entegrasyonu gerekir.</p>
      </div>
    </div>
  );
}

export function TicketForm() {
  const { createTicket, say } = useStore();
  const nav = useNavigate();
  const init = (new URLSearchParams(location.hash.split('?')[1] ?? '').get('tur') ?? 'Şikâyet') as TicketType;
  const [f, setF] = useState({ type: init, category: TICKET_CATEGORIES[0], title: '', desc: '', loc: '', file: '', anon: false });
  const [done, setDone] = useState<{ id: string; no: string } | null>(null);
  const { s } = useStore();
  if (done) return (
    <div className="px-6 pt-24 text-center"><div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-50 text-4xl">✅</div><h2 className="mt-4 text-xl font-extrabold">Başvurun alındı</h2><p className="mt-1 text-sm text-navy-400">Başvuru numaran</p><div className="mt-1 text-2xl font-extrabold tracking-wide text-turq-600">{done.no}</div>
      <Btn full className="mt-6" onClick={() => nav(`/cozum/basvuru/${done.id}`, { replace: true })}>Başvuruyu Görüntüle</Btn><Btn full v="ghost" className="mt-2" onClick={() => nav('/cozum', { replace: true })}>Çözüm Merkezi'ne dön</Btn></div>);
  const submit = () => {
    if (f.title.trim().length < 3 || f.desc.trim().length < 5) return say('Başlık ve açıklama gerekli');
    const id = createTicket({ type: f.type, category: f.category, title: f.title, desc: f.desc, location: f.loc, attachments: f.file ? [f.file] : [], anonymous: f.anon });
    setDone({ id, no: `KMP-${new Date().getFullYear()}-${String(s.ticketSeq + 1).padStart(5, '0')}` });
  };
  return (
    <div className="pb-8"><TopBar title="Başvuru oluştur" />
      <div className="px-4">
        <Field label="Başvuru türü"><div className="flex flex-wrap gap-2">{(['Şikâyet', 'Öneri', 'Talep', 'Teşekkür / Memnuniyet'] as TicketType[]).map((t) => <Chip key={t} active={f.type === t} onClick={() => setF({ ...f, type: t })}>{t}</Chip>)}</div></Field>
        <Field label="Konu kategorisi"><select className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Başlık"><input className="field" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Açıklama"><textarea className="field min-h-[110px]" value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} /></Field>
        <Field label="Fotoğraf veya belge"><label className="field flex cursor-pointer items-center gap-2 text-navy-400"><Paperclip size={16} />{f.file || 'Dosya ekle (isteğe bağlı)'}<input type="file" className="hidden" onChange={(e) => setF({ ...f, file: e.target.files?.[0]?.name ?? '' })} /></label></Field>
        <Field label="İlgili kampüs alanı / konum"><input className="field" value={f.loc} onChange={(e) => setF({ ...f, loc: e.target.value })} placeholder="Örn. Merkez Kütüphane, 2. kat" /></Field>
        <Field label="Gizlilik tercihi">
          <div className="space-y-2">{[[false, 'Kimlik bilgilerimle başvur'], [true, 'Gizli başvuru yap']].map(([v, l]) => <button key={String(v)} onClick={() => setF({ ...f, anon: v as boolean })} className={cx('flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm', f.anon === v ? 'border-turq-400 bg-turq-50' : 'border-navy-100')}><i className={cx('h-4 w-4 rounded-full border-2', f.anon === v ? 'border-turq-500 bg-turq-500' : 'border-navy-200')} />{l as string}</button>)}</div>
          <p className="mt-2 flex gap-2 rounded-xl bg-amber-50 p-3 text-[11px] text-amber-700"><ShieldCheck size={14} className="shrink-0" />Gizli başvuruda kimliğin yetkililere gösterilmez; ancak gerçek anonimlik ve gizlilik arka uç sistem, yetkilendirme ve üniversite politikalarıyla sağlanır. Bu prototipte tam anonimlik garanti edilmez.</p></Field>
        <Btn full onClick={submit}>Başvuruyu Gönder</Btn>
      </div></div>
  );
}

export function TicketList() {
  const { s } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState<'Tümü' | 'Açık' | 'Kapalı'>('Tümü');
  const list = s.tickets.filter((t) => t.mine).filter((t) => (f === 'Tümü' ? true : f === 'Açık' ? !['Çözüldü', 'Reddedildi'].includes(t.status) : ['Çözüldü', 'Reddedildi'].includes(t.status)));
  return (
    <div className="pb-6"><TopBar title="Başvurularım" />
      <div className="px-4"><div className="mb-3 flex gap-2">{(['Tümü', 'Açık', 'Kapalı'] as const).map((x) => <Chip key={x} active={f === x} onClick={() => setF(x)}>{x}</Chip>)}</div>
        <div className="space-y-2">{list.length ? list.map((t) => (
          <Card key={t.id} onClick={() => nav(`/cozum/basvuru/${t.id}`)}><div className="flex items-center justify-between"><span className="text-[11px] font-bold text-turq-600">{t.no}</span><TicketBadge s={t.status} /></div><div className="mt-1 text-sm font-extrabold">{t.title}</div><div className="mt-0.5 text-xs text-navy-400">{t.type} · {t.category} · {fmtStamp(t.createdAt)}</div></Card>)) : <Empty text="Başvuru yok" />}</div></div></div>
  );
}

export function TicketDetail() {
  const { id } = useParams();
  const { s, studentMessage } = useStore();
  const [txt, setTxt] = useState('');
  const t = s.tickets.find((x) => x.id === id);
  if (!t) return <><TopBar title="Başvuru" /><Empty text="Başvuru bulunamadı" /></>;
  return (
    <div className="pb-8"><TopBar title="Başvuru Detayı" />
      <div className="space-y-3 px-4">
        <Card><div className="flex items-center justify-between"><span className="text-xs font-bold text-turq-600">{t.no}</span><TicketBadge s={t.status} /></div><h2 className="mt-1 text-lg font-extrabold">{t.title}</h2><div className="mt-1 flex flex-wrap gap-1.5"><Badge>{t.type}</Badge><Badge tone="gray">{t.category}</Badge>{t.anonymous && <Badge tone="amber">Gizli başvuru</Badge>}</div><p className="mt-3 text-sm text-navy-500">{t.desc}</p>
          <div className="mt-3 space-y-0.5 text-xs text-navy-400">{t.location && <div>📍 {t.location}</div>}{t.attachments.map((a) => <div key={a}>📎 {a}</div>)}<div>🏢 İlgili birim: {t.unit || 'Henüz atanmadı'}</div><div>Son güncelleme: {fmtStamp(t.updatedAt)}</div></div></Card>
        <Card><h3 className="text-sm font-extrabold">Durum geçmişi</h3><div className="mt-3 space-y-3">{t.history.map((h, i) => <div key={i} className="flex gap-3"><div className="flex flex-col items-center"><i className={cx('h-3 w-3 rounded-full', i === t.history.length - 1 ? 'bg-turq-500' : 'bg-navy-200')} />{i < t.history.length - 1 && <i className="mt-1 w-px flex-1 bg-navy-100" />}</div><div className="pb-1"><div className="text-sm font-bold">{h.status}</div><div className="text-[11px] text-navy-300">{fmtStamp(h.at)}</div>{h.note && <div className="text-xs text-navy-500">{h.note}</div>}</div></div>)}</div></Card>
        <Card><h3 className="text-sm font-extrabold">Yazışmalar</h3><div className="mt-2 space-y-2">{t.messages.map((m, i) => <div key={i} className={cx('rounded-xl p-3 text-sm', m.from === 'yetkili' ? 'bg-turq-50' : 'ml-6 bg-navy-50')}><div className="text-[10px] font-bold uppercase text-navy-400">{m.from === 'yetkili' ? 'Yetkili cevabı' : 'Sen'} · {fmtStamp(m.at)}</div>{m.text}</div>)}{!t.messages.length && <div className="text-xs text-navy-300">Henüz yazışma yok.</div>}</div>
          {t.mine && t.status !== 'Çözüldü' && <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (txt.trim()) { studentMessage(t.id, txt.trim()); setTxt(''); } }}><input className="field" placeholder="Ek açıklama yaz…" value={txt} onChange={(e) => setTxt(e.target.value)} /><button aria-label="Ek açıklama gönder" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy-600 text-white"><Send size={16} /></button></form>}</Card>
      </div></div>
  );
}

/* ---------- Profil ---------- */
export function Profile() {
  const { s, setInterests, setPref, updateProfile, setPrivacy, reset, setRole, say } = useStore();
  const nav = useNavigate();
  const [edit, setEdit] = useState(false);
  const [p, setP] = useState(s.profile);
  const myClubs = s.clubs.filter((c) => s.memberOf.includes(c.id));
  const apps = s.memberships.filter((m) => m.student === s.profile.name);
  return (
    <div className="pb-8">
      <div className="rounded-b-3xl bg-gradient-to-br from-navy-700 to-navy-500 px-4 pb-6 pt-8 text-center text-white">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-turq-300 to-turq-600 text-3xl font-extrabold ring-4 ring-white/20">{s.profile.name[0]}</div>
        <h1 className="mt-3 text-xl font-extrabold">{s.profile.name}</h1><p className="text-xs text-white/70">Bilecik Şeyh Edebali Üniversitesi</p><p className="text-xs text-white/70">{s.profile.faculty} · {s.profile.department} · {s.profile.grade}</p>
        <div className="mt-1"><DemoTag text={`Öğrenci no: ${s.profile.studentNo}`} /></div>
        <div className="mt-4 grid grid-cols-3 gap-2">{[['Puan', s.points], ['Etkinlik', s.attended.length], ['Kulüp', myClubs.length]].map(([a, b]) => <div key={a as string} className="rounded-xl bg-white/10 py-2"><div className="text-lg font-extrabold">{b}</div><div className="text-[10px] text-white/70">{a}</div></div>)}</div>
      </div>
      <div className="space-y-3 px-4 pt-4">
        <Card><div className="flex items-center justify-between"><h3 className="text-sm font-extrabold">İlgi alanlarım</h3><span className="text-[11px] text-navy-300">{s.interests.length} seçili</span></div><div className="mt-3 flex flex-wrap gap-2">{INTERESTS.map((i) => <Chip key={i.id} active={s.interests.includes(i.id)} onClick={() => setInterests(s.interests.includes(i.id) ? s.interests.filter((x) => x !== i.id) : [...s.interests, i.id])}>{i.label}</Chip>)}</div></Card>
        <Card><h3 className="text-sm font-extrabold">Üyesi olduğum kulüpler</h3><div className="mt-2 space-y-2">{myClubs.map((c) => <button key={c.id} onClick={() => nav(`/kulup/${c.id}`)} className="flex w-full items-center gap-3 text-left"><ClubLogo club={c} size={36} /><span className="text-sm font-semibold">{c.name}</span></button>)}{!myClubs.length && <div className="text-xs text-navy-300">Henüz üyeliğin yok.</div>}</div></Card>
        <Card><h3 className="text-sm font-extrabold">Kulüp başvurularım</h3><div className="mt-2 space-y-1.5">{apps.map((m) => <div key={m.id} className="flex items-center justify-between text-sm"><span>{s.clubs.find((c) => c.id === m.clubId)?.name}</span><Badge tone={m.status === 'Onaylandı' ? 'green' : m.status === 'Beklemede' ? 'amber' : 'red'}>{m.status}</Badge></div>)}{!apps.length && <div className="text-xs text-navy-300">Başvuru yok.</div>}</div></Card>
        <Card><h3 className="text-sm font-extrabold">Katıldığım etkinlikler</h3><div className="mt-2 space-y-1.5">{s.events.filter((e) => s.attended.includes(e.id)).map((e) => <div key={e.id} className="flex justify-between text-sm"><span>{e.title}</span><b className="text-emerald-600">+{e.points}</b></div>)}{!s.attended.length && <div className="text-xs text-navy-300">Henüz doğrulanmış katılımın yok.</div>}</div></Card>
        <Card><h3 className="text-sm font-extrabold">Bildirim ayarları</h3><div className="mt-3 space-y-3">{(['event', 'club', 'reminder', 'points', 'solution', 'academic'] as NotifType[]).map((k) => <div key={k} className="flex items-center justify-between gap-3 text-sm"><span>{NL[k]}</span><Toggle on={s.notifPrefs[k]} onChange={(v) => setPref(k, v)} label={NL[k]} /></div>)}</div></Card>
        <Card><h3 className="text-sm font-extrabold">Takvim ayarları</h3><p className="mt-1 text-xs text-navy-400">Google/Apple Calendar ve OBS senkronizasyonu Ajandam &gt; OBS & Takvimler bölümünden yönetilir (demo).</p><Btn v="soft" className="mt-2" onClick={() => nav('/ajandam')}>Ajandam'a git</Btn></Card>
        <Card><h3 className="text-sm font-extrabold">Gizlilik ayarları</h3><div className="mt-3 space-y-3 text-sm">{([['showProfile', 'Profilim kulüp yöneticilerine görünsün'], ['shareAttendance', 'Katılım geçmişim paylaşılsın']] as const).map(([k, l]) => <div key={k} className="flex items-center justify-between gap-3"><span>{l}</span><Toggle on={s.privacy[k]} onChange={(v) => setPrivacy({ [k]: v })} label={l} /></div>)}</div></Card>
        <Card><h3 className="text-sm font-extrabold">Hesap ayarları</h3>
          {edit ? <div className="mt-3"><Field label="Ad soyad"><input className="field" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field><Field label="E-posta"><input className="field" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} /></Field><Btn full onClick={() => { updateProfile(p); setEdit(false); say('Profil güncellendi'); }}>Kaydet</Btn></div>
            : <div className="mt-2 text-sm text-navy-500"><div>{s.profile.email}</div><Btn v="outline" className="mt-2" onClick={() => { setP(s.profile); setEdit(true); }}>Profil bilgilerini düzenle</Btn></div>}</Card>
        <Card><h3 className="text-sm font-extrabold">Yönetim paneli (demo rol seçimi)</h3><p className="mt-1 text-xs text-navy-400">Öğrenci uygulamasından ayrı yönetim arayüzünü rol seçerek aç.</p><Btn v="soft" className="mt-2" onClick={() => { setRole('kulüp'); nav('/yonetim'); }}>Yönetim paneline geç</Btn></Card>
        <div className="flex gap-2"><Btn full v="outline" onClick={() => { reset(); nav('/'); }}><RotateCcw size={15} />Demoyu sıfırla</Btn><Btn full v="danger" onClick={() => say('Demo: çıkış yapıldı sayılır (oturum sistemi yok)')}><LogOut size={15} />Çıkış yap</Btn></div>
      </div>
    </div>
  );
}

