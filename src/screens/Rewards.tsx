import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Coffee, Star, ScanLine, CheckCircle2 } from 'lucide-react';
import { useStore } from '../store';
import { REWARDS } from '../data';
import { Badge, BellButton, Btn, Card, Chip, DemoTag, Sheet, Empty, cx } from '../ui';
import { fmtStamp, fmtDate } from '../lib/dates';

export default function Rewards() {
  const { s, reserved, createVoucher, redeemVoucher, attend, say } = useStore();
  const nav = useNavigate();
  const [tab, setTab] = useState<'oduller' | 'gecmis' | 'kuponlar'>('oduller');
  const [vid, setVid] = useState<string | null>(null);
  const [att, setAtt] = useState(false);
  const free = s.points - reserved;
  const voucher = s.vouchers.find((v) => v.id === vid);
  const vr = voucher && REWARDS.find((r) => r.id === voucher.rewardId);
  const pending = s.events.filter((e) => s.registrations.includes(e.id) && !s.attended.includes(e.id));
  return (
    <div className="pb-6">
      <div className="rounded-b-3xl bg-gradient-to-br from-navy-700 to-turq-600 px-4 pb-6 pt-4 text-white">
        <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold">Ödüller</h1><BellButton light /></div>
        <div className="mt-4 flex items-center gap-4"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/20"><Star size={28} /></div>
          <div><div className="text-xs text-white/70">Toplam puan</div><div className="text-4xl font-extrabold leading-none">{s.points}</div>{reserved > 0 && <div className="mt-1 text-[11px] text-white/70">{reserved} puan aktif kuponlarda ayrıldı · kullanılabilir {free}</div>}</div></div>
        <Btn v="soft" className="mt-4 !bg-white/15 !text-white" onClick={() => setAtt(true)}><ScanLine size={16} /> Etkinlik katılımı doğrula (simülasyon)</Btn>
      </div>
      <div className="px-4 pt-4">
        <div className="mb-3 flex gap-2"><Chip active={tab === 'oduller'} onClick={() => setTab('oduller')}>Ödül seçenekleri</Chip><Chip active={tab === 'kuponlar'} onClick={() => setTab('kuponlar')}>Kuponlarım ({s.vouchers.length})</Chip><Chip active={tab === 'gecmis'} onClick={() => setTab('gecmis')}>Puan geçmişi</Chip></div>
        {tab === 'oduller' && <div className="space-y-3">
          <div className="text-[11px] text-navy-300"><DemoTag text="Prototip kampanya" /> Gerçek kampanyalar kafeteryalarla yapılacak anlaşmalara bağlıdır.</div>
          {REWARDS.map((r) => { const ok = free >= r.cost; return (
            <Card key={r.id} className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-turq-50 text-turq-600"><Coffee size={22} /></div>
              <div className="min-w-0 flex-1"><div className="text-sm font-extrabold">{r.title}</div><div className="text-xs text-navy-400">{r.desc}</div><div className="mt-1 text-xs font-bold text-turq-700">{r.cost} puan</div></div>
              <Btn className="!px-3 !py-2 !text-xs" disabled={!ok} onClick={() => { const id = createVoucher(r.id); if (id) { setVid(id); setTab('kuponlar'); } }}>{ok ? 'Seç' : `${r.cost - free} eksik`}</Btn>
            </Card>); })}
          <h3 className="pt-2 text-sm font-extrabold">Puan nasıl kazanılır?</h3>
          <Card className="space-y-1 text-xs text-navy-500">{[['Seminer', 20], ['Workshop', 30], ['Sertifikalı eğitim', 50], ['Sosyal sorumluluk etkinliği', 40]].map(([a, b]) => <div key={a} className="flex justify-between"><span>{a}</span><b>{b} puan</b></div>)}<p className="pt-1 text-[11px] text-navy-300">Puan yalnızca QR ile doğrulanmış katılımdan sonra verilir; aynı etkinlikten tekrar verilmez.</p></Card>
        </div>}
        {tab === 'kuponlar' && <div className="space-y-3">{s.vouchers.length ? s.vouchers.map((v) => { const r = REWARDS.find((x) => x.id === v.rewardId)!; return (
          <Card key={v.id} onClick={() => setVid(v.id)} className="flex items-center justify-between"><div><div className="text-sm font-extrabold">{r.title}</div><div className="text-xs text-navy-400">{v.code} · {v.status === 'aktif' ? fmtStamp(v.createdAt) : `Kullanıldı ${fmtStamp(v.usedAt!)}`}</div></div><Badge tone={v.status === 'aktif' ? 'turq' : 'gray'}>{v.status === 'aktif' ? 'Kullanılabilir' : 'Kullanıldı'}</Badge></Card>); }) : <Empty text="Henüz kuponun yok" />}</div>}
        {tab === 'gecmis' && <div className="space-y-2">{s.pointHistory.map((h) => <Card key={h.id} className="flex items-center justify-between !p-3"><div><div className="text-sm font-semibold">{h.text}</div><div className="text-[11px] text-navy-300">{fmtStamp(h.at)}</div></div><span className={cx('text-sm font-extrabold', h.delta > 0 ? 'text-emerald-600' : 'text-red-500')}>{h.delta > 0 ? '+' : ''}{h.delta}</span></Card>)}</div>}
      </div>

      <Sheet open={!!voucher} onClose={() => setVid(null)} title={vr?.title ?? ''}>
        {voucher && vr && <div className="flex flex-col items-center">
          {voucher.status === 'aktif' ? <>
            <div className="rounded-2xl border border-navy-100 p-4"><QRCodeSVG value={`KAMPUSPLUS|RWD|${voucher.id}|${voucher.code}`} size={190} fgColor="#0E1F4A" /></div>
            <div className="mt-2 font-mono text-sm font-bold tracking-widest">{voucher.code}</div>
            <p className="mt-2 text-center text-xs text-navy-400">Tek kullanımlık kod. Kafeterya çalışanı okuttuğunda {vr.cost} puan düşer.</p>
            <Btn full className="mt-4" onClick={() => { redeemVoucher(voucher.id); say('Kafeterya çalışanı QR kodu doğruladı · puan düştü'); }}>Kafeterya çalışanı okuttu (simülasyon)</Btn>
            <p className="mt-3 text-center text-[11px] text-amber-700">⚠ Gerçek sistemde tek kullanımlılık ve puan düşümü sunucu tarafında doğrulanmalıdır.</p></>
            : <><CheckCircle2 size={56} className="text-emerald-500" /><div className="mt-2 font-bold">Bu ödül kullanıldı</div><p className="text-xs text-navy-400">QR kod tekrar kullanılamaz · {fmtStamp(voucher.usedAt!)}</p><Btn v="outline" className="mt-4" onClick={() => { setVid(null); setTab('gecmis'); }}>Puan geçmişine git</Btn></>}
        </div>}
      </Sheet>

      <Sheet open={att} onClose={() => setAtt(false)} title="Etkinlik katılımını doğrula">
        <p className="mb-3 text-xs text-navy-400">Kayıtlı olduğun etkinlikte görevli QR kodunu okuttuğunda puan kazanırsın (simülasyon).</p>
        {pending.length ? pending.map((e) => <div key={e.id} className="mb-2 flex items-center justify-between rounded-xl bg-navy-50 p-3"><div><div className="text-sm font-bold">{e.title}</div><div className="text-xs text-navy-400">{fmtDate(e.date)} · +{e.points} puan</div></div><Btn className="!px-3 !py-1.5 !text-xs" onClick={() => { if (attend(e.id)) say(`+${e.points} puan kazandın`); }}>Doğrula</Btn></div>)
          : <Empty text="Doğrulanacak etkinlik yok. Önce bir etkinliğe kayıt ol." />}
        {s.attended.length > 0 && <p className="mt-2 text-[11px] text-navy-300">Doğrulanmış katılımlar: {s.attended.length}</p>}
        <Btn full v="outline" className="mt-3" onClick={() => { setAtt(false); nav('/etkinlikler'); }}>Etkinliklere göz at</Btn>
      </Sheet>
    </div>
  );
}
