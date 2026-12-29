import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, Heart, MessageCircle, Share2, Flag, Image as Img, BadgeCheck, Megaphone, Clock, XCircle, Send } from 'lucide-react';
import { useStore, relevance } from '../store';
import { Badge, BellButton, Btn, Card, Chip, ClubLogo, Field, Sheet, TopBar, Empty, cx } from '../ui';
import { relTime, fmtDate } from '../lib/dates';
import type { FeedCategory, Post, PostKind } from '../types';

const CATS = ['Tümü', 'Etkinlikler', 'Kulüpler', 'Eğitimler', 'Kariyer', 'Kampüs'] as const;
const KINDS: PostKind[] = ['Etkinlik duyurusu', 'Kulüp duyurusu', 'Üyelik çağrısı', 'Eğitim / atölye duyurusu', 'Kampüs paylaşımı'];

function PostCard({ p }: { p: Post }) {
  const { s, toggleLike, addComment, sharePost, reportPost, register, say } = useStore();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [rep, setRep] = useState(false);
  const [txt, setTxt] = useState('');
  const club = s.clubs.find((c) => c.id === p.clubId);
  const ev = s.events.find((e) => e.id === p.eventId);
  const reg = ev && s.registrations.includes(ev.id);
  return (
    <Card className={cx('!p-0 overflow-hidden', p.sponsored && 'ring-2 ring-amber-200')}>
      {p.sponsored && <div className="flex items-center gap-1.5 bg-amber-50 px-4 py-1.5 text-[11px] font-bold text-amber-700"><Megaphone size={12} /> SPONSORLU · TANITIM{p.sponsorName ? ` — ${p.sponsorName}` : ''}</div>}
      {p.status !== 'approved' && (
        <div className={cx('flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-bold', p.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600')}>
          {p.status === 'pending' ? <><Clock size={12} /> Onay bekliyor — yalnızca sen görüyorsun</> : <><XCircle size={12} /> Reddedildi: {p.rejectReason}</>}
        </div>)}
      <div className="p-4">
        <div className="flex items-center gap-3">
          {club ? <ClubLogo club={club} size={40} /> : <div className="grid h-10 w-10 place-items-center rounded-2xl bg-navy-100 text-xs font-extrabold text-navy-600">{p.authorName.slice(0, 2).toUpperCase()}</div>}
          <div className="min-w-0 flex-1">
            <button onClick={() => club && nav(`/kulup/${club.id}`)} className="flex items-center gap-1 text-sm font-bold">{p.authorName}{club?.verified && <BadgeCheck size={14} className="text-turq-500" />}</button>
            <div className="text-[11px] text-navy-300">{p.kind} · {relTime(p.createdAt)}</div>
          </div>
          <button aria-label="Gönderiyi şikâyet et" onClick={() => setRep(true)} className="text-navy-200 hover:text-red-500"><Flag size={16} /></button>
        </div>
        <h3 className="mt-3 text-base font-extrabold leading-snug">{p.title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-navy-500">{p.body}</p>
        {(p.date || p.location) && <div className="mt-2 text-xs text-navy-400">{p.date && `📅 ${fmtDate(p.date)} ${p.time ?? ''}`} {p.location && `· 📍 ${p.location}`}</div>}
        {p.imageName && <div className="mt-2 flex items-center gap-2 rounded-xl bg-navy-50 p-2 text-xs text-navy-500"><Img size={14} />{p.imageName}</div>}
        {p.tags.length > 0 && <div className="mt-2 text-xs font-semibold text-turq-600">{p.tags.join(' ')}</div>}
        {p.status === 'approved' && (
          <div className="mt-3 flex flex-wrap gap-2">
            {ev && <Btn v="soft" className="!px-3 !py-1.5 !text-xs" onClick={() => nav(`/etkinlik/${ev.id}`)}>Etkinlik detayını gör</Btn>}
            {ev && <Btn className="!px-3 !py-1.5 !text-xs" disabled={!!reg} onClick={() => { register(ev.id); say('Kayıt başarılı · Ajandam\'a eklendi'); }}>{reg ? 'Kayıtlısın' : 'Kayıt ol'}</Btn>}
            {!ev && club && (p.kind === 'Üyelik çağrısı' || p.kind === 'Kulüp duyurusu') && <>
              <Btn v="soft" className="!px-3 !py-1.5 !text-xs" onClick={() => nav(`/kulup/${club.id}`)}>Kulübü incele</Btn>
              <Btn className="!px-3 !py-1.5 !text-xs" onClick={() => nav(`/kulup/${club.id}?basvur=1`)}>Üyelik başvurusu</Btn></>}
            {p.sponsored && p.link === undefined && <Btn v="outline" className="!px-3 !py-1.5 !text-xs" onClick={() => say(`${p.sponsorName ?? 'Sponsor'} tanıtım detayları yakında eklenecek`)}>Detaylar</Btn>}
          </div>)}
      </div>
      {p.status === 'approved' && (
        <div className="flex items-center gap-5 border-t border-navy-50 px-4 py-2.5 text-sm text-navy-400">
          <button aria-label="Beğen" onClick={() => toggleLike(p.id)} className={cx('flex items-center gap-1.5 font-semibold', p.liked && 'text-red-500')}><Heart size={18} fill={p.liked ? 'currentColor' : 'none'} />{p.likes}</button>
          <button aria-label="Yorumlar" onClick={() => setOpen((o) => !o)} className="flex items-center gap-1.5 font-semibold"><MessageCircle size={18} />{p.comments.length}</button>
          <button aria-label="Paylaş" onClick={() => sharePost(p.id)} className="flex items-center gap-1.5 font-semibold"><Share2 size={18} />{p.shares || ''}</button>
        </div>)}
      {open && (
        <div className="space-y-2 border-t border-navy-50 bg-navy-50/50 p-3">
          {p.comments.map((c) => <div key={c.id} className="text-xs"><b>{c.author}</b> <span className="text-navy-500">{c.text}</span></div>)}
          {!p.comments.length && <div className="text-xs text-navy-300">İlk yorumu sen yap.</div>}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (txt.trim()) { addComment(p.id, txt.trim()); setTxt(''); } }}>
            <input className="field !py-2" placeholder="Yorum yaz…" value={txt} onChange={(e) => setTxt(e.target.value)} />
            <button aria-label="Yorumu gönder" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-600 text-white"><Send size={16} /></button>
          </form>
        </div>)}
      <Sheet open={rep} onClose={() => setRep(false)} title="Gönderiyi şikâyet et">
        <div className="space-y-2">{['Yanıltıcı bilgi', 'Uygunsuz içerik', 'Reklam / spam', 'Diğer'].map((r) => <Btn key={r} v="outline" full onClick={() => { reportPost(p.id, r); setRep(false); }}>{r}</Btn>)}</div>
      </Sheet>
    </Card>
  );
}

export function Composer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s, createPost, say } = useStore();
  const myClubs = s.clubs.filter((c) => s.memberOf.includes(c.id));
  const [f, setF] = useState({ author: 'me', kind: KINDS[0] as PostKind, title: '', body: '', img: '', date: '', time: '', loc: '', cat: 'Etkinlikler' as FeedCategory, link: '' });
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const submit = () => {
    if (!f.title.trim() || !f.body.trim()) { say('Başlık ve açıklama zorunlu'); return; }
    const club = s.clubs.find((c) => c.id === f.author);
    createPost({ authorName: club ? club.name : s.profile.name, clubId: club?.id, kind: f.kind, category: f.cat, title: f.title, body: f.body, date: f.date || undefined, time: f.time || undefined, location: f.loc || undefined, imageName: f.img || undefined, link: f.link || undefined, tags: [], interests: s.interests });
    setF({ ...f, title: '', body: '', img: '', date: '', time: '', loc: '', link: '' });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Paylaşım oluştur">
      <Field label="Paylaşımı yapan hesap"><select className="field" value={f.author} onChange={(e) => set('author', e.target.value)}><option value="me">{s.profile.name} (kişisel)</option>{myClubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field label="Paylaşım türü"><select className="field" value={f.kind} onChange={(e) => set('kind', e.target.value)}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></Field>
      <Field label="Kategori"><select className="field" value={f.cat} onChange={(e) => set('cat', e.target.value)}>{CATS.slice(1).map((k) => <option key={k}>{k}</option>)}</select></Field>
      <Field label="Başlık"><input className="field" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Başlık" /></Field>
      <Field label="Açıklama"><textarea className="field min-h-[80px]" value={f.body} onChange={(e) => set('body', e.target.value)} placeholder="Neler paylaşmak istersin?" /></Field>
      <Field label="Fotoğraf / afiş"><label className="field flex cursor-pointer items-center gap-2 text-navy-400"><Img size={16} />{f.img || 'Dosya seç'}<input type="file" accept="image/*" className="hidden" onChange={(e) => set('img', e.target.files?.[0]?.name ?? '')} /></label></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Etkinlik tarihi"><input type="date" className="field" value={f.date} onChange={(e) => set('date', e.target.value)} /></Field><Field label="Saat"><input type="time" className="field" value={f.time} onChange={(e) => set('time', e.target.value)} /></Field></div>
      <Field label="Konum"><input className="field" value={f.loc} onChange={(e) => set('loc', e.target.value)} /></Field>
      <Field label="Kayıt bağlantısı"><input className="field" value={f.link} onChange={(e) => set('link', e.target.value)} placeholder="https://" /></Field>
      <p className="mb-3 text-[11px] text-navy-400">Paylaşımın yönetici onayından sonra herkese açık akışta yayınlanır.</p>
      <Btn full onClick={submit}>Paylaşımı Gönder</Btn>
    </Sheet>
  );
}

export default function Discover() {
  const { s } = useStore();
  const [cat, setCat] = useState<(typeof CATS)[number]>('Tümü');
  const [q, setQ] = useState('');
  const [comp, setComp] = useState(false);
  const { id } = useParams();
  void id;
  const mine = s.posts.filter((p) => p.mine && p.status !== 'approved');
  const list = s.posts
    .filter((p) => p.status === 'approved')
    .filter((p) => cat === 'Tümü' || p.category === cat)
    .filter((p) => !q || `${p.title} ${p.body} ${p.authorName} ${p.tags.join(' ')}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (b.sponsored ? 0 : 0) - (a.sponsored ? 0 : 0) || relevance(s.interests, b.interests) * 1e12 + new Date(b.createdAt).getTime() / 1e3 - (relevance(s.interests, a.interests) * 1e12 + new Date(a.createdAt).getTime() / 1e3));
  return (
    <div className="pb-6">
      <div className="sticky top-0 z-20 bg-white/90 px-4 pb-2 pt-4 backdrop-blur">
        <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Keşfet</h1><BellButton /></div>
        <div className="relative mt-3"><Search size={16} className="absolute left-3 top-3 text-navy-300" /><input className="field !pl-9" placeholder="Paylaşım, kulüp, etiket ara…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">{CATS.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div>
      </div>
      <div className="space-y-3 px-4 pt-3">
        <Card onClick={() => setComp(true)} className="flex items-center gap-3 !p-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-turq-400 to-navy-500 text-sm font-extrabold text-white">{s.profile.name[0]}</div>
          <div className="flex-1 rounded-full bg-navy-50 px-4 py-2.5 text-sm text-navy-300">Bugün kampüste neler paylaşmak istersin?</div>
        </Card>
        {mine.map((p) => <PostCard key={p.id} p={p} />)}
        {list.map((p) => <PostCard key={p.id} p={p} />)}
        {!list.length && <Empty text="Bu kategoride paylaşım yok" />}
        <p className="text-center text-[11px] text-navy-300">Prototip içerikleri demo verisidir; gerçek BŞEÜ etkinliği değildir.</p>
      </div>
      <Composer open={comp} onClose={() => setComp(false)} />
    </div>
  );
}
void TopBar;
