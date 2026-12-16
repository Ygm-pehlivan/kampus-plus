import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Trash2, RefreshCw, GraduationCap } from 'lucide-react';
import { useStore } from '../store';
import { OBS_ASSIGNMENTS, OBS_COURSES, OBS_EXAMS, OBS_GRADES, ACADEMIC_CAL } from '../data';
import { Badge, BellButton, Btn, Card, Chip, DemoTag, Field, Sheet, Toggle, Empty, cx } from '../ui';
import { DAYS_SHORT, MONTHS, addDays, fromISO, mondayIndex, offsetISO, pad, startOfWeek, todayISO, toISO, fmtDateLong } from '../lib/dates';

interface Item { id: string; day: string; time: string; title: string; kind: 'etkinlik' | 'ders' | 'sınav' | 'ödev' | 'akademik' | 'hatırlatma'; link?: string; reminderId?: string; sub?: string }
const COLORS: Record<Item['kind'], string> = { etkinlik: 'bg-turq-500', ders: 'bg-navy-400', sınav: 'bg-red-500', ödev: 'bg-amber-500', akademik: 'bg-indigo-400', hatırlatma: 'bg-emerald-500' };

export default function Agenda() {
  const { s, addReminder, delReminder, toggleSync, say } = useStore();
  const nav = useNavigate();
  const [mode, setMode] = useState<'ay' | 'hafta' | 'obs'>('ay');
  const [sel, setSel] = useState(todayISO());
  const [cur, setCur] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [add, setAdd] = useState(false);
  const [r, setR] = useState({ title: '', date: todayISO(), time: '09:00', note: '' });

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    s.events.filter((e) => s.registrations.includes(e.id)).forEach((e) => out.push({ id: 'e' + e.id, day: e.date, time: e.time, title: e.title, kind: 'etkinlik', link: `/etkinlik/${e.id}`, sub: e.online ? 'Online' : e.location }));
    if (s.calendarSync.obs) {
      for (let i = -35; i <= 70; i++) { const d = offsetISO(i); OBS_COURSES.filter((c) => c.day === mondayIndex(d)).forEach((c) => out.push({ id: `c${c.name}${d}`, day: d, time: c.time.slice(0, 5), title: c.name, kind: 'ders', sub: `${c.time} · ${c.room}` })); }
      OBS_EXAMS.forEach((x) => out.push({ id: 'x' + x.name, day: offsetISO(x.off), time: x.time, title: x.name, kind: 'sınav', sub: x.room }));
      OBS_ASSIGNMENTS.forEach((x) => out.push({ id: 'a' + x.name, day: offsetISO(x.off), time: '23:59', title: x.name, kind: 'ödev' }));
      ACADEMIC_CAL.forEach((x) => out.push({ id: 'k' + x.name, day: offsetISO(x.off), time: '00:00', title: x.name, kind: 'akademik' }));
    }
    s.reminders.forEach((x) => out.push({ id: x.id, day: x.date, time: x.time, title: x.title, kind: 'hatırlatma', sub: x.note, reminderId: x.id }));
    return out.sort((a, b) => a.time.localeCompare(b.time));
  }, [s]);
  const on = (d: string) => items.filter((i) => i.day === d);

  const first = new Date(cur.y, cur.m, 1);
  const lead = (first.getDay() + 6) % 7;
  const dim = new Date(cur.y, cur.m + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, i) => toISO(new Date(cur.y, cur.m, i + 1)))];
  const wk = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(sel), i));
  const go = (n: number) => setCur((c) => { const d = new Date(c.y, c.m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  void fromISO; void pad;

  return (
    <div className="pb-6">
      <div className="sticky top-0 z-20 bg-white/90 px-4 pb-2 pt-4 backdrop-blur">
        <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Ajandam</h1><div className="flex items-center gap-2"><button aria-label="Hatırlatma ekle" onClick={() => { setR({ ...r, date: sel }); setAdd(true); }} className="grid h-10 w-10 place-items-center rounded-full bg-navy-600 text-white"><Plus size={18} /></button><BellButton /></div></div>
        <div className="mt-3 flex gap-2"><Chip active={mode === 'ay'} onClick={() => setMode('ay')}>Aylık</Chip><Chip active={mode === 'hafta'} onClick={() => setMode('hafta')}>Haftalık</Chip><Chip active={mode === 'obs'} onClick={() => setMode('obs')}>OBS & Takvimler</Chip></div>
      </div>
      <div className="px-4 pt-2">
        {mode !== 'obs' && (<>
          {mode === 'ay' ? (
            <Card>
              <div className="mb-2 flex items-center justify-between"><button aria-label="Önceki ay" onClick={() => go(-1)}><ChevronLeft size={20} /></button><div className="text-sm font-extrabold">{MONTHS[cur.m]} {cur.y}</div><button aria-label="Sonraki ay" onClick={() => go(1)}><ChevronRight size={20} /></button></div>
              <div className="grid grid-cols-7 text-center text-[10px] font-bold text-navy-300">{DAYS_SHORT.map((d) => <div key={d}>{d}</div>)}</div>
              <div className="mt-1 grid grid-cols-7 gap-y-1">{cells.map((d, i) => d ? (
                <button key={d} onClick={() => setSel(d)} className={cx('flex h-11 flex-col items-center justify-center rounded-xl text-sm font-semibold', d === sel ? 'bg-navy-600 text-white' : d === todayISO() ? 'bg-turq-50 text-turq-700' : 'text-navy-600')}>
                  {Number(d.slice(8))}<span className="mt-0.5 flex h-1.5 gap-0.5">{[...new Set(on(d).map((x) => x.kind))].slice(0, 3).map((k) => <i key={k} className={cx('h-1.5 w-1.5 rounded-full', COLORS[k])} />)}</span>
                </button>) : <div key={i} />)}</div>
            </Card>
          ) : (
            <Card>
              <div className="mb-2 flex items-center justify-between"><button aria-label="Önceki hafta" onClick={() => setSel(addDays(sel, -7))}><ChevronLeft size={20} /></button><div className="text-sm font-extrabold">{fmtDateLong(wk[0]).split(',')[0]} – {fmtDateLong(wk[6]).split(',')[0]}</div><button aria-label="Sonraki hafta" onClick={() => setSel(addDays(sel, 7))}><ChevronRight size={20} /></button></div>
              <div className="grid grid-cols-7 gap-1">{wk.map((d, i) => (
                <button key={d} onClick={() => setSel(d)} className={cx('rounded-xl py-2 text-center', d === sel ? 'bg-navy-600 text-white' : d === todayISO() ? 'bg-turq-50 text-turq-700' : 'bg-navy-50/60')}>
                  <div className="text-[10px] font-bold opacity-70">{DAYS_SHORT[i]}</div><div className="text-sm font-extrabold">{Number(d.slice(8))}</div><div className="text-[10px]">{on(d).length || '·'}</div></button>))}</div>
            </Card>)}
          <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-navy-400">{(Object.keys(COLORS) as Item['kind'][]).map((k) => <span key={k} className="flex items-center gap-1"><i className={cx('h-2 w-2 rounded-full', COLORS[k])} />{k}</span>)}</div>
          <h2 className="mb-2 mt-4 text-sm font-extrabold">{fmtDateLong(sel)}</h2>
          <div className="space-y-2">{on(sel).length ? on(sel).map((i) => (
            <Card key={i.id} onClick={i.link ? () => nav(i.link!) : undefined} className="flex items-center gap-3 !p-3">
              <i className={cx('h-10 w-1.5 rounded-full', COLORS[i.kind])} />
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{i.title}</div><div className="text-xs text-navy-400">{i.time !== '00:00' && `${i.time} · `}{i.sub}</div></div>
              <Badge tone={i.kind === 'sınav' ? 'red' : i.kind === 'etkinlik' ? 'turq' : 'gray'}>{i.kind}</Badge>
              {i.reminderId && <button aria-label="Hatırlatmayı sil" onClick={() => delReminder(i.reminderId!)} className="text-navy-200 hover:text-red-500"><Trash2 size={16} /></button>}
            </Card>)) : <Empty text="Bu gün için kayıt yok" />}</div>
          <p className="mt-3 text-[11px] text-navy-300">Kayıt olduğun etkinlikler otomatik eklenir. Ders/sınav verileri demo OBS verisidir.</p>
        </>)}
        {mode === 'obs' && (
          <div className="space-y-3">
            <Card><div className="flex items-start gap-3"><GraduationCap className="text-navy-500" /><div className="flex-1"><div className="flex items-center gap-2 text-sm font-extrabold">OBS Entegrasyonu <DemoTag text="Demo" /></div><p className="mt-1 text-xs text-navy-400">Gerçek OBS bağlantısı yoktur; örnek veriler gösterilir. Gerçek entegrasyon üniversitenin onaylı API ve kimlik doğrulamasıyla yapılmalıdır. OBS şifren istenmez ve saklanmaz.</p></div><Toggle on={s.calendarSync.obs} onChange={() => toggleSync('obs')} label="OBS" /></div></Card>
            <Card><div className="flex items-center justify-between"><div className="text-sm font-extrabold">Takvim senkronizasyonu <DemoTag text="Demo" /></div></div>
              {(['google', 'apple'] as const).map((k) => <div key={k} className="mt-3 flex items-center justify-between"><div className="flex items-center gap-2 text-sm"><RefreshCw size={15} className="text-navy-400" />{k === 'google' ? 'Google Calendar' : 'Apple Calendar'}</div><Toggle on={s.calendarSync[k]} onChange={() => { toggleSync(k); say(s.calendarSync[k] ? 'Senkronizasyon kapatıldı (demo)' : 'Senkronizasyon açıldı (demo — gerçek bağlantı yok)'); }} label={k} /></div>)}</Card>
            {s.calendarSync.obs && <>
              <Card><h3 className="text-sm font-extrabold">Haftalık ders programı</h3><div className="mt-2 space-y-1.5">{OBS_COURSES.map((c) => <div key={c.name} className="flex justify-between text-xs"><span className="font-semibold">{DAYS_SHORT[c.day]} · {c.name}</span><span className="text-navy-400">{c.time} · {c.room}</span></div>)}</div></Card>
              <Card><h3 className="text-sm font-extrabold">Sınav programı</h3><div className="mt-2 space-y-1.5">{OBS_EXAMS.map((x) => <div key={x.name} className="flex justify-between text-xs"><span className="font-semibold">{x.name}</span><span className="text-navy-400">{addDays(todayISO(), x.off).split('-').reverse().slice(0, 2).join('.')} {x.time}</span></div>)}</div></Card>
              <Card><h3 className="text-sm font-extrabold">Notlar ve devam durumu</h3><div className="mt-2 space-y-1.5">{OBS_GRADES.map((g) => <div key={g.course} className="flex justify-between text-xs"><span className="font-semibold">{g.course}</span><span className="text-navy-400">{g.note} · Devam {g.attendance}</span></div>)}</div></Card></>}
          </div>)}
      </div>
      <Sheet open={add} onClose={() => setAdd(false)} title="Kişisel hatırlatma">
        <Field label="Başlık"><input className="field" value={r.title} onChange={(e) => setR({ ...r, title: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Tarih"><input type="date" className="field" value={r.date} onChange={(e) => setR({ ...r, date: e.target.value })} /></Field><Field label="Saat"><input type="time" className="field" value={r.time} onChange={(e) => setR({ ...r, time: e.target.value })} /></Field></div>
        <Field label="Not"><input className="field" value={r.note} onChange={(e) => setR({ ...r, note: e.target.value })} /></Field>
        <Btn full onClick={() => { if (!r.title.trim()) return say('Başlık gerekli'); addReminder(r); setSel(r.date); setAdd(false); setR({ ...r, title: '', note: '' }); }}>Kaydet</Btn>
      </Sheet>
    </div>
  );
}
