import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Search, BadgeCheck, Mail, AtSign, Users, MessageCircle, Lock } from 'lucide-react';
import { useStore, relevance } from '../store';
import { Badge, Btn, Card, Chip, ClubLogo, EventCard, Field, Sheet, TopBar, Empty, BellButton } from '../ui';
import { fmtStamp, relTime } from '../lib/dates';
import type { Club } from '../types';

function StatusBadge({ clubId }: { clubId: string }) {
  const { s } = useStore();
  const m = s.memberships.find((x) => x.clubId === clubId && x.student === s.profile.name);
  if (!m) return null;
  return <Badge tone={m.status === 'Onaylandı' ? 'green' : m.status === 'Beklemede' ? 'amber' : 'red'}>{m.status === 'Onaylandı' ? 'Üyesin' : m.status === 'Beklemede' ? 'Başvuru beklemede' : 'Başvuru reddedildi'}</Badge>;
}

export default function Clubs() {
  const { s } = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Tümü');
  const cats = ['Tümü', ...new Set(s.clubs.map((c) => c.category)), 'Üyesi olduklarım'];
  const list = s.clubs.filter((c) => (cat === 'Tümü' ? true : cat === 'Üyesi olduklarım' ? s.memberOf.includes(c.id) : c.category === cat)).filter((c) => !q || `${c.name} ${c.description}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => relevance(s.interests, b.interests) - relevance(s.interests, a.interests));
  return (
    <div className="pb-6">
      <div className="sticky top-0 z-20 bg-white/90 px-4 pb-2 pt-4 backdrop-blur">
        <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Kulüpler</h1><BellButton /></div>
        <div className="relative mt-3"><Search size={16} className="absolute left-3 top-3 text-navy-300" /><input className="field !pl-9" placeholder="Kulüp ara…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">{cats.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div>
      </div>
      <div className="space-y-3 px-4 pt-3">
        {list.map((c) => <ClubCard key={c.id} c={c} onOpen={() => nav(`/kulup/${c.id}`)} />)}
        {!list.length && <Empty text="Kulüp bulunamadı" />}
      </div>
    </div>
  );
}

function ClubCard({ c, onOpen }: { c: Club; onOpen: () => void }) {
  const { s } = useStore();
  const nav = useNavigate();
  const joined = s.memberships.some((m) => m.clubId === c.id && m.student === s.profile.name);
  return (
    <Card onClick={onOpen}>
      <div className="flex gap-3">
        <ClubLogo club={c} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-sm font-extrabold">{c.name}{c.verified && <BadgeCheck size={14} className="text-turq-500" />}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5"><Badge>{c.category}</Badge><span className="flex items-center gap-1 text-[11px] text-navy-400"><Users size={12} />{c.members} üye</span></div>
          <p className="mt-1.5 line-clamp-2 text-xs text-navy-500">{c.description}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <StatusBadge clubId={c.id} />
        {!joined && <Btn className="ml-auto !px-3 !py-1.5 !text-xs" onClick={() => nav(`/kulup/${c.id}?basvur=1`)}>Başvur</Btn>}
      </div>
    </Card>
  );
}

export function ClubDetail() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const { s, applyClub, cancelApplication, canAccessChat, unreadClubTotal } = useStore();
  const nav = useNavigate();
  const [open, setOpen] = useState(sp.get('basvur') === '1');
  const [why, setWhy] = useState('');
  const [tab, setTab] = useState<'hakkinda' | 'etkinlik' | 'duyuru'>('hakkinda');
  const c = s.clubs.find((x) => x.id === id);
  if (!c) return <><TopBar title="Kulüp" /><Empty text="Kulüp bulunamadı" /></>;
  const m = s.memberships.find((x) => x.clubId === c.id && x.student === s.profile.name);
  const events = s.events.filter((e) => e.clubId === c.id);
  const posts = s.posts.filter((p) => p.clubId === c.id && p.status === 'approved');
  const chatAccess = canAccessChat(c.id);
  const chatUnread = chatAccess ? unreadClubTotal(c.id) : 0;
  return (
    <div className="pb-8">
      <TopBar title="Kulüp Detayı" />
      <div className={`mx-4 rounded-3xl bg-gradient-to-br p-5 text-white ${c.hue}`}>
        <div className="flex items-center gap-3"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/20 text-lg font-extrabold">{c.name.split(' ').slice(0, 2).map((w) => w[0]).join('')}</div>
          <div><div className="flex items-center gap-1 text-lg font-extrabold">{c.name}{c.verified && <BadgeCheck size={16} />}</div><div className="text-xs text-white/70">{c.category} · {c.members} üye</div>{c.advisorName && <div className="mt-0.5 text-[11px] text-white/80">Danışman: {c.advisorName}</div>}</div></div>
        <p className="mt-3 text-sm text-white/85">{c.description}</p>
      </div>
      <div className="mt-3 px-4">
        {!c.verified && <div className="mb-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">Bu kulüp hesabı henüz üniversite yönetimi tarafından doğrulanmadı.</div>}
        {m ? (
          <Card className="flex items-center justify-between !p-3"><div><div className="text-xs text-navy-400">Üyelik durumun</div><StatusBadge clubId={c.id} /></div>
            {m.status === 'Beklemede' && <Btn v="danger" className="!py-1.5 !text-xs" onClick={() => cancelApplication(m.id)}>Başvuruyu geri çek</Btn>}
            {m.status === 'Reddedildi' && <Btn className="!py-1.5 !text-xs" onClick={() => { cancelApplication(m.id); setOpen(true); }}>Tekrar başvur</Btn>}</Card>
        ) : <Btn full onClick={() => setOpen(true)}>Üyelik Başvurusu Yap</Btn>}

        <Card className="mt-3 !p-3" onClick={() => nav(`/kulup/${c.id}/sohbet`)}>
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-navy-50 text-navy-600"><MessageCircle size={18} /></div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-extrabold text-navy-700">Kulüp Sohbet Alanı {chatUnread > 0 && <span className="grid min-w-[20px] place-items-center rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{chatUnread}</span>}</div>
              <div className="text-[11px] text-navy-400">{chatAccess ? 'Kanallara katıl, duyuruları ve mesajları takip et.' : 'Yalnızca onaylı üyeler erişebilir.'}</div>
            </div>
            {!chatAccess ? <Lock size={16} className="text-navy-300" /> : <span className="text-xs font-semibold text-turq-600">Aç</span>}
          </div>
        </Card>
        <div className="mt-4 flex gap-2">{(['hakkinda', 'etkinlik', 'duyuru'] as const).map((t) => <Chip key={t} active={tab === t} onClick={() => setTab(t)}>{{ hakkinda: 'Hakkında', etkinlik: `Etkinlikler (${events.length})`, duyuru: `Duyurular (${posts.length})` }[t]}</Chip>)}</div>
        {tab === 'hakkinda' && (
          <div className="mt-3 space-y-3">
            <Card><h3 className="text-sm font-extrabold">Kulüp hakkında</h3><p className="mt-1 text-sm text-navy-500">{c.about}</p></Card>
            <Card><h3 className="text-sm font-extrabold">Amaç ve faaliyetler</h3><ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-navy-500">{c.goals.map((g) => <li key={g}>{g}</li>)}</ul></Card>
            <Card><h3 className="text-sm font-extrabold">İletişim</h3><div className="mt-2 space-y-1.5 text-sm text-navy-500"><div className="flex items-center gap-2"><Mail size={14} />{c.email}</div><div className="flex items-center gap-2"><AtSign size={14} />{c.instagram}</div></div></Card>
            {m && m.status !== 'Beklemede' && null}
            {s.memberships.filter((x) => x.clubId === c.id && x.student === s.profile.name).map((x) => <Card key={x.id}><h3 className="text-sm font-extrabold">Başvuru geçmişin</h3><div className="mt-1 text-xs text-navy-500">{fmtStamp(x.at)} · {x.status}</div><div className="mt-1 text-xs italic text-navy-400">"{x.motivation}"</div></Card>)}
          </div>)}
        {tab === 'etkinlik' && <div className="mt-3 space-y-3">{events.map((e) => <EventCard key={e.id} e={e} />)}{!events.length && <Empty text="Etkinlik yok" />}</div>}
        {tab === 'duyuru' && <div className="mt-3 space-y-3">{posts.map((p) => <Card key={p.id} onClick={() => nav('/kesfet')}><div className="text-[11px] text-navy-300">{relTime(p.createdAt)}</div><div className="text-sm font-bold">{p.title}</div><div className="text-xs text-navy-500">{p.body}</div></Card>)}{!posts.length && <Empty text="Duyuru yok" />}</div>}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={`${c.name} · Üyelik başvurusu`}>
        <Field label="Neden katılmak istiyorsun?"><textarea className="field min-h-[90px]" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Kısaca anlat…" /></Field>
        <p className="mb-3 text-[11px] text-navy-400">Başvurun kulüp yöneticisine iletilir. Durumunu bu sayfadan ve bildirimlerden takip edebilirsin.</p>
        <Btn full onClick={() => { applyClub(c.id, why.trim() || 'Katılmak istiyorum.'); setOpen(false); setWhy(''); }}>Başvuruyu Gönder</Btn>
      </Sheet>
    </div>
  );
}
