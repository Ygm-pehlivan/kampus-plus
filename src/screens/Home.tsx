import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Search, Sparkles, MessageSquareHeart, ChevronRight, Calendar, MapPin, Users, Award, Check, Plus, Star } from 'lucide-react';
import { useStore, relevance } from '../store';
import { INTERESTS } from '../data';
import { Badge, BellButton, Btn, Card, Chip, ClubLogo, DemoTag, EventCard, Logo, Poster, Section, Sheet, TopBar, Empty, cx } from '../ui';
import { diffDays, fmtDate, fmtDateLong, startOfWeek, addDays, todayISO, DAYS } from '../lib/dates';
import type { InterestId } from '../types';

export function Onboarding() {
  const { finishOnboarding, s } = useStore();
  const [sel, setSel] = useState<InterestId[]>(s.interests);
  return (
    <div className="flex min-h-full flex-col bg-gradient-to-b from-navy-700 to-navy-600 text-white">
      <div className="px-6 pt-12"><Logo light /><h1 className="mt-6 text-3xl font-extrabold leading-tight">Üniversitede hiçbir fırsatı kaçırma!</h1>
        <p className="mt-2 text-sm text-white/70">BŞEÜ Kampüs+ ile etkinlikler, kulüpler ve kariyer fırsatları tek yerde. İlgi alanlarını seç, sana özel akış hazırlansın.</p></div>
      <div className="mt-6 flex-1 rounded-t-3xl bg-white p-6 text-navy-700">
        <h2 className="font-extrabold">İlgi alanların</h2>
        <p className="mb-3 text-xs text-navy-400">Profilinden sonra değiştirebilirsin.</p>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((i) => <Chip key={i.id} active={sel.includes(i.id)} onClick={() => setSel((p) => (p.includes(i.id) ? p.filter((x) => x !== i.id) : [...p, i.id]))}>{i.label}</Chip>)}
        </div>
        <Btn full className="mt-6" disabled={!sel.length} onClick={() => finishOnboarding(sel)}>Kampüs+'a Başla</Btn>
        <p className="mt-3 text-center text-[11px] text-navy-300">Prototip · Tüm veriler demo amaçlıdır</p>
      </div>
    </div>
  );
}

export default function HomeScreen() {
  const { s } = useStore();
  const nav = useNavigate();
  const today = todayISO();
  const upcoming = useMemo(() => s.events.filter((e) => s.registrations.includes(e.id) && e.date >= today).sort((a, b) => a.date.localeCompare(b.date)), [s]);
  const recs = useMemo(() => s.events.filter((e) => e.date >= today && !s.registrations.includes(e.id)).map((e) => ({ e, r: relevance(s.interests, e.interests) })).filter((x) => x.r > 0).sort((a, b) => b.r - a.r || a.e.date.localeCompare(b.e.date)).slice(0, 5).map((x) => x.e), [s]);
  const week = s.events.filter((e) => e.date >= today && e.date <= addDays(today, 6)).sort((a, b) => a.date.localeCompare(b.date));
  const clubs = [...s.clubs].sort((a, b) => relevance(s.interests, b.interests) - relevance(s.interests, a.interests)).slice(0, 5);
  const ann = s.posts.filter((p) => p.status === 'approved' && (p.category === 'Kampüs' || p.kind === 'Kulüp duyurusu' || p.kind === 'Üyelik çağrısı'));
  const hour = new Date().getHours();
  return (
    <div className="pb-6">
      <div className="rounded-b-3xl bg-gradient-to-br from-navy-700 via-navy-600 to-turq-600 px-4 pb-6 pt-5 text-white">
        <div className="flex items-center justify-between"><Logo light /><BellButton light /></div>
        <p className="mt-5 text-sm text-white/70">{hour < 12 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar'} 👋</p>
        <h1 className="text-2xl font-extrabold">{s.profile.name}</h1>
        <p className="text-xs text-white/60">{fmtDateLong(today)}</p>
        <div className="mt-4 flex gap-3">
          <button onClick={() => nav('/oduller')} className="flex flex-1 items-center gap-3 rounded-2xl bg-white/15 p-3 text-left backdrop-blur">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/20"><Star size={20} /></div>
            <div><div className="text-[11px] text-white/70">Toplam puan</div><div className="text-xl font-extrabold">{s.points}</div></div>
          </button>
          <button onClick={() => nav('/kesfet')} className="flex flex-1 items-center gap-3 rounded-2xl bg-white/15 p-3 text-left backdrop-blur">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/20"><Calendar size={20} /></div>
            <div><div className="text-[11px] text-white/70">Kayıtlı etkinlik</div><div className="text-xl font-extrabold">{s.registrations.length}</div></div>
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 px-4">
        <Card onClick={() => nav('/asistan')} className="!p-3.5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-turq-50 text-turq-600"><Sparkles size={20} /></div><div className="mt-2 text-sm font-extrabold">Kampüs Asistanı</div><div className="text-[11px] text-navy-400">Sorularını sor (demo)</div></Card>
        <Card onClick={() => nav('/cozum')} className="!p-3.5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-navy-50 text-navy-600"><MessageSquareHeart size={20} /></div><div className="mt-2 text-sm font-extrabold">Çözüm Merkezi</div><div className="text-[11px] text-navy-400">Şikâyet · Öneri · Talep</div></Card>
      </div>

      <Section title="Yaklaşan etkinliklerin" action="Tümü" onAction={() => nav('/etkinlikler')}>
        {upcoming.length ? (
          <div className="space-y-2 px-4">{upcoming.slice(0, 3).map((e) => (
            <Card key={e.id} onClick={() => nav(`/etkinlik/${e.id}`)} className="flex items-center gap-3 !p-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-turq-50 text-center text-turq-700"><div><div className="text-base font-extrabold leading-none">{e.date.slice(8)}</div><div className="text-[9px] font-bold uppercase">{fmtDate(e.date).split(' ')[1].slice(0, 3)}</div></div></div>
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{e.title}</div><div className="text-xs text-navy-400">{diffDays(e.date, today) === 0 ? 'Bugün' : `${diffDays(e.date, today)} gün sonra`} · {e.time}</div></div>
              <ChevronRight size={16} className="text-navy-200" />
            </Card>))}</div>
        ) : <Card className="mx-4 text-center text-sm text-navy-400">Henüz kayıtlı etkinliğin yok. Aşağıdaki önerilere göz at!</Card>}
      </Section>

      <Section title="Sana özel öneriler" action="Tümü" onAction={() => nav('/etkinlikler')}>
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-2">{recs.map((e) => <EventCard key={e.id} e={e} compact />)}</div>
      </Section>

      <Section title="Öne çıkan kulüpler" action="Tümü" onAction={() => nav('/kulupler')}>
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-1">{clubs.map((c) => (
          <button key={c.id} onClick={() => nav(`/kulup/${c.id}`)} className="flex w-24 shrink-0 flex-col items-center gap-1.5 text-center"><ClubLogo club={c} size={60} /><span className="text-[11px] font-semibold leading-tight text-navy-600">{c.name}</span></button>))}</div>
      </Section>

      <Section title="Haftanın etkinlikleri">
        <div className="space-y-2 px-4">{week.length ? week.map((e) => (
          <Card key={e.id} onClick={() => nav(`/etkinlik/${e.id}`)} className="flex items-center justify-between !p-3">
            <div><div className="text-sm font-bold">{e.title}</div><div className="text-xs text-navy-400">{DAYS[new Date(e.date + 'T00:00').getDay()]} · {e.time}</div></div><Badge tone="turq">+{e.points}</Badge>
          </Card>)) : <Empty text="Bu hafta etkinlik yok" />}</div>
      </Section>

      <Section title="Kampüs duyuruları">
        <div className="space-y-2 px-4">{ann.slice(0, 3).map((p) => (
          <Card key={p.id} onClick={() => nav('/kesfet')} className="!p-3"><div className="text-[11px] font-semibold text-turq-600">{p.authorName}</div><div className="text-sm font-bold">{p.title}</div><div className="line-clamp-2 text-xs text-navy-400">{p.body}</div></Card>))}</div>
      </Section>
      <div className="mt-4 text-center"><DemoTag text="Tüm içerik prototip verisidir" /></div>
    </div>
  );
}

export function EventsScreen() {
  const { s } = useStore();
  const [q, setQ] = useState('');
  const [f, setF] = useState<string>('Tümü');
  const [cat, setCat] = useState('Tümü');
  const today = todayISO();
  const filters = ['Tümü', 'Sertifikalı', 'Ücretsiz', 'Online', 'Bugün', 'Bu hafta', 'Bu ay'];
  const types = ['Tümü', ...new Set(s.events.map((e) => e.type))];
  const list = s.events.filter((e) => e.status === 'approved' && e.date >= today).filter((e) => {
    if (q && !`${e.title} ${e.type} ${s.clubs.find((c) => c.id === e.clubId)?.name}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (cat !== 'Tümü' && e.type !== cat) return false;
    switch (f) {
      case 'Sertifikalı': return e.certificate;
      case 'Ücretsiz': return !e.price;
      case 'Online': return e.online;
      case 'Bugün': return e.date === today;
      case 'Bu hafta': return e.date <= addDays(startOfWeek(today), 6) && e.date >= today;
      case 'Bu ay': return e.date.slice(0, 7) === today.slice(0, 7);
      default: return true;
    }
  }).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="pb-6">
      <TopBar title="Etkinlikler" />
      <div className="px-4">
        <div className="relative"><Search size={16} className="absolute left-3 top-3 text-navy-300" /><input className="field !pl-9" placeholder="Etkinlik, kulüp ara…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">{filters.map((x) => <Chip key={x} active={f === x} onClick={() => setF(x)}>{x}</Chip>)}</div>
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">{types.map((x) => <Chip key={x} active={cat === x} onClick={() => setCat(x)}>{x}</Chip>)}</div>
        <div className="mt-4 space-y-3">{list.length ? list.map((e) => <EventCard key={e.id} e={e} />) : <Empty text="Filtreye uyan etkinlik bulunamadı" />}</div>
      </div>
    </div>
  );
}

export function EventDetail() {
  const { id } = useParams();
  const { s, register, cancelReg, attend, say } = useStore();
  const nav = useNavigate();
  const [qr, setQr] = useState(false);
  const e = s.events.find((x) => x.id === id);
  if (!e) return <><TopBar title="Etkinlik" /><Empty text="Etkinlik bulunamadı" /></>;
  const club = s.clubs.find((c) => c.id === e.clubId);
  const reg = s.registrations.includes(e.id);
  const done = s.attended.includes(e.id);
  const count = e.registered + (reg ? 1 : 0);
  const full = count >= e.capacity && !reg;
  const row = (I: typeof Calendar, t: string) => <div className="flex items-center gap-3 text-sm text-navy-600"><div className="grid h-9 w-9 place-items-center rounded-xl bg-navy-50 text-navy-500"><I size={16} /></div>{t}</div>;
  return (
    <div className="pb-28">
      <TopBar title="Etkinlik Detayı" />
      <div className="px-4"><Poster e={e} club={club} h="h-44" />
        <h2 className="mt-4 text-xl font-extrabold">{e.title}</h2>
        <button onClick={() => nav(`/kulup/${e.clubId}`)} className="mt-1 text-sm font-semibold text-turq-600">{club?.name} ›</button>
        <div className="mt-3 flex flex-wrap gap-1.5"><Badge>{e.type}</Badge>{e.certificate && <Badge tone="green">Sertifikalı</Badge>}<Badge tone={e.price ? 'amber' : 'gray'}>{e.price ? `${e.price} ₺` : 'Ücretsiz'}</Badge>{e.online && <Badge tone="turq">Online</Badge>}<DemoTag /></div>
        <div className="mt-4 space-y-3">
          {row(Calendar, `${fmtDateLong(e.date)} · ${e.time}`)}
          {row(MapPin, e.online ? `Online · ${e.location}` : e.location)}
          {row(Users, `Kontenjan: ${count}/${e.capacity}${full ? ' (dolu)' : ''}`)}
          {row(Award, e.certificate ? 'Katılım sertifikası verilir' : 'Sertifika yok')}
          {row(Star, `Kazanılacak puan: ${e.points}`)}
        </div>
        <h3 className="mt-5 text-sm font-extrabold">Açıklama</h3>
        <p className="mt-1 text-sm leading-relaxed text-navy-500">{e.description}</p>
        {reg && !done && <Card className="mt-4 bg-turq-50 !shadow-none"><div className="text-sm font-bold text-turq-700">Kaydın alındı ✔</div><div className="text-xs text-turq-700/80">Etkinlik Ajandam'a eklendi. Etkinlikte QR ile katılımını doğrula ve {e.points} puan kazan.</div></Card>}
        {done && <Card className="mt-4 bg-emerald-50 !shadow-none"><div className="text-sm font-bold text-emerald-700">Katılımın doğrulandı · +{e.points} puan</div></Card>}
      </div>
      <div className="absolute inset-x-0 bottom-[58px] z-20 flex gap-2 border-t border-navy-50 bg-white p-3">
        {!reg ? <Btn full disabled={full} onClick={() => { register(e.id); say('Kayıt başarılı · Ajandam\'a eklendi'); }}>{full ? 'Kontenjan dolu' : 'Kayıt Ol'}</Btn> : <>
          {!done && <Btn full onClick={() => setQr(true)}>QR ile Katılımı Doğrula</Btn>}
          <Btn v="outline" onClick={() => nav('/ajandam')}>Ajandam</Btn>
          {!done && <Btn v="danger" onClick={() => cancelReg(e.id)}>İptal</Btn>}</>}
        {!reg && <Btn v="outline" onClick={() => { register(e.id); say('Kayıt alındı ve Ajandam\'a eklendi'); }}>Takvime Ekle</Btn>}
      </div>
      <Sheet open={qr} onClose={() => setQr(false)} title="Katılım QR Kodu">
        <div className="flex flex-col items-center">
          <div className="rounded-2xl border border-navy-100 p-4"><QRCodeSVG value={`KAMPUSPLUS|ATT|${e.id}|${s.profile.studentNo}`} size={180} fgColor="#0E1F4A" /></div>
          <p className="mt-3 text-center text-xs text-navy-400">Etkinlik görevlisi bu kodu okutur. Prototipte okutma simüle edilir.</p>
          <Btn full className="mt-4" onClick={() => { if (attend(e.id)) say(`Katılım doğrulandı · +${e.points} puan`); setQr(false); }}>Görevli okuttu (simülasyon)</Btn>
          <p className="mt-3 text-center text-[11px] text-amber-700">⚠ Gerçek sistemde QR doğrulaması ve puan işlemi sunucu tarafında yapılmalıdır.</p>
        </div>
      </Sheet>
    </div>
  );
}
void Plus; void cx; void Check;
