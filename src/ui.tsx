import { type ReactNode, useEffect } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { ArrowLeft, Bell, Compass, Home, Users, CalendarDays, Gift, User, X, Sparkles } from 'lucide-react';
import { useStore } from './store';
import type { CampusEvent, Club } from './types';
import { fmtDate } from './lib/dates';

export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ');

export function Logo({ light }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-turq-400 to-navy-500 text-white shadow-card"><Sparkles size={16} /></div>
      <span className={cx('text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-navy-700')}>Kampüs<span className="text-turq-400">+</span></span>
    </div>
  );
}

export function Btn({ children, onClick, v = 'primary', className, disabled, type = 'button', full }: { children: ReactNode; onClick?: () => void; v?: 'primary' | 'ghost' | 'soft' | 'danger' | 'outline'; className?: string; disabled?: boolean; type?: 'button' | 'submit'; full?: boolean }) {
  const m = {
    primary: 'bg-navy-600 text-white hover:bg-navy-500 shadow-card',
    soft: 'bg-turq-50 text-turq-700 hover:bg-turq-100',
    ghost: 'text-navy-500 hover:bg-navy-50',
    outline: 'border border-navy-100 bg-white text-navy-600 hover:bg-navy-50',
    danger: 'bg-red-50 text-red-600 hover:bg-red-100',
  }[v];
  return <button type={type} disabled={disabled} onClick={onClick} className={cx('inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[.97] disabled:opacity-40', m, full && 'w-full', className)}>{children}</button>;
}

export const Card = ({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) => (
  <div onClick={onClick} className={cx('rounded-2xl bg-white p-4 shadow-card animate-up', onClick && 'cursor-pointer active:scale-[.99] transition', className)}>{children}</div>
);

export function Badge({ children, tone = 'navy' }: { children: ReactNode; tone?: 'navy' | 'turq' | 'green' | 'amber' | 'red' | 'gray' }) {
  const t = { navy: 'bg-navy-50 text-navy-600', turq: 'bg-turq-50 text-turq-700', green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-600', gray: 'bg-slate-100 text-slate-600' }[tone];
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold', t)}>{children}</span>;
}

export const DemoTag = ({ text = 'Demo veri' }: { text?: string }) => <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">{text}</span>;

export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) {
  return <button onClick={onClick} className={cx('shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition', active ? 'border-navy-600 bg-navy-600 text-white' : 'border-navy-100 bg-white text-navy-500 hover:bg-navy-50')}>{children}</button>;
}

export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between px-4">
        <h2 className="text-base font-extrabold text-navy-700">{title}</h2>
        {action && <button onClick={onAction} className="text-xs font-semibold text-turq-600">{action}</button>}
      </div>
      {children}
    </section>
  );
}

export function BellButton({ light }: { light?: boolean }) {
  const { s } = useStore();
  const nav = useNavigate();
  const n = s.notifs.filter((x) => !x.read).length;
  return (
    <button aria-label="Bildirimler" onClick={() => nav('/bildirimler')} className={cx('relative grid h-10 w-10 place-items-center rounded-full', light ? 'bg-white/15 text-white' : 'bg-white text-navy-600 shadow-card')}>
      <Bell size={19} />
      {n > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{n}</span>}
    </button>
  );
}

export function TopBar({ title, back = true, right }: { title: string; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="sticky top-0 z-20 flex items-center gap-3 bg-white/90 px-4 py-3 backdrop-blur">
      {back && <button aria-label="Geri" onClick={() => nav(-1)} className="grid h-9 w-9 place-items-center rounded-full bg-navy-50 text-navy-600"><ArrowLeft size={18} /></button>}
      <h1 className="flex-1 truncate text-base font-extrabold text-navy-700">{title}</h1>
      {right}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => { /* kilit yok; basit */ }, [open]);
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-end bg-navy-900/50" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[88%] w-full animate-sheet overflow-y-auto rounded-t-3xl bg-white p-5 pb-8">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-navy-700">{title}</h3>
          <button aria-label="Kapat" onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-navy-50 text-navy-500"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const Field = ({ label, children }: { label: string; children: ReactNode }) => <div className="mb-3"><label className="label">{label}</label>{children}</div>;

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative h-6 w-11 shrink-0 rounded-full transition', on ? 'bg-turq-500' : 'bg-navy-200')}>
      <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
    </button>
  );
}

export function ClubLogo({ club, size = 44 }: { club: Club; size?: number }) {
  const ini = club.name.split(' ').slice(0, 2).map((w) => w[0]).join('');
  return <div style={{ width: size, height: size }} className={cx('grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-sm font-extrabold text-white', club.hue)}>{ini}</div>;
}

export function Poster({ e, club, h = 'h-28' }: { e: CampusEvent; club?: Club; h?: string }) {
  return (
    <div className={cx('relative flex items-end overflow-hidden rounded-2xl bg-gradient-to-br p-3 text-white', club?.hue ?? 'from-navy-600 to-turq-500', h)}>
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
      <div className="absolute right-6 top-10 h-12 w-12 rounded-full bg-white/10" />
      <div className="relative">
        <div className="text-[10px] font-bold uppercase tracking-wider text-white/70">{e.type} · {fmtDate(e.date)}</div>
        <div className="text-sm font-extrabold leading-tight">{e.title}</div>
      </div>
    </div>
  );
}

export function EventCard({ e, compact }: { e: CampusEvent; compact?: boolean }) {
  const { s } = useStore();
  const nav = useNavigate();
  const club = s.clubs.find((c) => c.id === e.clubId);
  const reg = s.registrations.includes(e.id);
  const count = e.registered + (reg ? 1 : 0);
  return (
    <Card onClick={() => nav(`/etkinlik/${e.id}`)} className={cx(compact && 'w-64 shrink-0')}>
      <Poster e={e} club={club} />
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-extrabold text-navy-700">{e.title}</div>
          <div className="truncate text-xs text-navy-400">{club?.name}</div>
        </div>
        <Badge tone="turq">+{e.points} puan</Badge>
      </div>
      <div className="mt-2 space-y-0.5 text-xs text-navy-500">
        <div>📅 {fmtDate(e.date)} · {e.time}</div>
        <div className="truncate">📍 {e.online ? 'Online' : e.location}</div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Badge>{e.type}</Badge>
        {e.certificate && <Badge tone="green">Sertifikalı</Badge>}
        <Badge tone={e.price ? 'amber' : 'gray'}>{e.price ? `${e.price} ₺` : 'Ücretsiz'}</Badge>
        <Badge tone="gray">{count}/{e.capacity}</Badge>
        {reg && <Badge tone="turq">Kayıtlısın</Badge>}
      </div>
    </Card>
  );
}

const TABS = [
  { to: '/', icon: Home, label: 'Ana Sayfa' },
  { to: '/kesfet', icon: Compass, label: 'Keşfet' },
  { to: '/kulupler', icon: Users, label: 'Kulüpler' },
  { to: '/ajandam', icon: CalendarDays, label: 'Ajandam' },
  { to: '/oduller', icon: Gift, label: 'Ödüller' },
  { to: '/profil', icon: User, label: 'Profil' },
];
export function BottomNav() {
  return (
    <nav className="absolute inset-x-0 bottom-0 z-30 flex border-t border-navy-50 bg-white/95 px-1 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.to === '/'} className={({ isActive }) => cx('flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold transition', isActive ? 'text-turq-600' : 'text-navy-300')}>
          {({ isActive }) => (<><t.icon size={21} strokeWidth={isActive ? 2.5 : 2} /><span>{t.label}</span></>)}
        </NavLink>
      ))}
    </nav>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="px-6 py-10 text-center text-sm text-navy-300">{text}</div>;
}
