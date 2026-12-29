import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Hash, Lock, Megaphone, Menu, Send, Trash2, Users, X } from 'lucide-react';
import { useStore } from '../store';
import { canDeleteAnyMessage, canPostToChannel, localChatRepo } from '../lib/chatRepo';
import { Btn, Card, ClubLogo, Empty, cx } from '../ui';
import type { ClubChannel } from '../types';

const fmtMsgTime = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();
  const time = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return time;
  if (isYesterday) return `Dün ${time}`;
  return `${d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })} ${time}`;
};

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Bugün';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Dün';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
};

function ChannelIcon({ channel }: { channel: ClubChannel }) {
  if (channel.type === 'announcement') return <Megaphone size={15} className="shrink-0" />;
  return <Hash size={15} className="shrink-0" />;
}

export default function ClubChat() {
  const { id } = useParams();
  const nav = useNavigate();
  const { s, chatActor, canAccessChat, myClubRole, unreadChatCount, sendClubMessage, deleteClubMessage, markClubChannelRead } = useStore();
  const club = s.clubs.find((c) => c.id === id);
  const [openNav, setOpenNav] = useState(false);
  const [text, setText] = useState('');
  const [mobileChannels, setMobileChannels] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const channels = useMemo(() => localChatRepo.getChannels(s, id ?? ''), [s, id]);
  const [channelId, setChannelId] = useState<string>('');

  useEffect(() => {
    if (!channels.length) { setChannelId(''); return; }
    if (!channelId || !channels.some((c) => c.id === channelId)) {
      const general = channels.find((c) => c.name === 'genel') ?? channels[0];
      setChannelId(general.id);
    }
  }, [channels, channelId]);

  const channel = channels.find((c) => c.id === channelId) ?? channels[0];
  const messages = useMemo(() => (id && channel ? localChatRepo.getMessages(s, id, channel.id) : []), [s, id, channel]);
  const role = id ? myClubRole(id) : null;
  const canAccess = id ? canAccessChat(id) : false;
  const canPost = channel ? canPostToChannel(role, channel) : false;
  const canDeleteAny = canDeleteAnyMessage(role);

  // Mark read when channel opens / messages change while visible.
  useEffect(() => {
    if (!id || !channel || !canAccess) return;
    markClubChannelRead(id, channel.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, channel?.id, canAccess, messages.length]);

  // Auto-scroll to bottom on channel change / new messages.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [channel?.id, messages.length]);

  // textarea auto height
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = Math.min(el.scrollHeight, 140) + 'px';
  }, [text]);

  if (!club) return <div className="p-4"><button onClick={() => nav('/kulupler')} className="text-sm text-navy-500">← Geri</button><Empty text="Kulüp bulunamadı" /></div>;

  if (!canAccess) {
    return (
      <div className="flex h-full flex-col bg-slate-50">
        <div className="flex items-center gap-3 border-b border-navy-50 bg-white px-4 py-3">
          <button aria-label="Geri" onClick={() => nav(`/kulup/${club.id}`)} className="grid h-9 w-9 place-items-center rounded-full bg-navy-50 text-navy-600"><ArrowLeft size={18} /></button>
          <ClubLogo club={club} size={36} />
          <div className="min-w-0 flex-1"><div className="truncate text-sm font-extrabold text-navy-700">{club.name}</div><div className="text-[11px] text-navy-400">Kulüp Sohbet Alanı</div></div>
        </div>
        <div className="flex flex-1 items-center justify-center p-6">
          <Card className="max-w-sm text-center">
            <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-600"><Lock size={24} /></div>
            <h2 className="text-base font-extrabold text-navy-700">Sohbet alanına erişim kısıtlı</h2>
            <p className="mt-2 text-sm text-navy-500">Bu sohbet alanını yalnızca <b>onaylı kulüp üyeleri</b> görebilir ve mesaj gönderebilir. Üyelik başvurunun onaylanmasını bekle veya kulübe katıl.</p>
            <div className="mt-4 flex gap-2"><Btn full v="outline" onClick={() => nav(`/kulup/${club.id}`)}>Kulüp sayfasına dön</Btn></div>
          </Card>
        </div>
      </div>
    );
  }

  const submit = () => {
    if (!id || !channel) return;
    const ok = sendClubMessage(id, channel.id, text);
    if (ok) {
      setText('');
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }));
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  let lastDay = '';

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-navy-50 bg-white px-3 py-2.5">
        <button aria-label="Geri" onClick={() => nav(`/kulup/${club.id}`)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-50 text-navy-600"><ArrowLeft size={18} /></button>
        <button aria-label="Kanalları aç" onClick={() => setMobileChannels(true)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-50 text-navy-600"><Menu size={18} /></button>
        <ClubLogo club={club} size={36} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-extrabold text-navy-700">{club.name}</div>
          <div className="flex items-center gap-1 truncate text-[11px] text-navy-400">
            {channel ? <><ChannelIcon channel={channel} /><span className="truncate">{channel.name}</span></> : 'Kanal seç'}
            {role && <span className="ml-1 rounded bg-turq-50 px-1.5 py-0.5 text-[10px] font-bold text-turq-700">{role === 'baskan' ? 'Başkan' : role === 'yonetici' ? 'Yönetici' : 'Üye'}</span>}
          </div>
        </div>
        <button aria-label="Üye bilgisi" onClick={() => setOpenNav((v) => !v)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-50 text-navy-600"><Users size={17} /></button>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Desktop-ish sidebar inside narrow frame: hidden on very small, shown as narrow rail on md - but frame is 430px so md won't apply. Use a static left panel only on >=sm inside? Actually just use drawer on all for this frame. */}
        <aside className="hidden w-[170px] shrink-0 border-r border-navy-50 bg-white/80 md:flex md:flex-col">
          <div className="px-3 pb-2 pt-3 text-[10px] font-bold uppercase tracking-wider text-navy-300">Kanallar</div>
          <div className="flex-1 overflow-y-auto px-2 pb-3">
            {channels.map((c) => {
              const unread = unreadChatCount(club.id, c.id);
              const active = c.id === channel?.id;
              const locked = !canPostToChannel(role, c);
              return (
                <button key={c.id} onClick={() => setChannelId(c.id)} className={cx('mb-1 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition', active ? 'bg-navy-600 text-white' : 'text-navy-500 hover:bg-navy-50')}>
                  <ChannelIcon channel={c} />
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  {locked && <Lock size={12} className={active ? 'text-white/70' : 'text-navy-300'} />}
                  {unread > 0 && <span className={cx('grid min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold', active ? 'bg-white/20 text-white' : 'bg-red-500 text-white')}>{unread}</span>}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Messages */}
        <main className="flex min-w-0 flex-1 flex-col">
          {channel?.description && (
            <div className="border-b border-navy-50 bg-navy-50/60 px-4 py-2 text-[11px] text-navy-500">
              <span className="font-semibold">#{channel.name}</span> · {channel.description}
              {channel.type === 'announcement' && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-700">Duyuru kanalı</span>}
            </div>
          )}
          <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-3">
            {!messages.length && <div className="py-10 text-center text-sm text-navy-300">Bu kanalda henüz mesaj yok. İlk mesajı sen yaz.</div>}
            {messages.map((m) => {
              const d = dayLabel(m.createdAt);
              const showDay = d !== lastDay;
              lastDay = d;
              const mine = m.senderId === chatActor.userId;
              const canDelete = mine || canDeleteAny;
              return (
                <div key={m.id}>
                  {showDay && <div className="my-3 flex items-center gap-3"><div className="h-px flex-1 bg-navy-100" /><span className="text-[10px] font-semibold text-navy-300">{d}</span><div className="h-px flex-1 bg-navy-100" /></div>}
                  <div className={cx('group mb-2 flex gap-2.5', mine && 'flex-row-reverse')}>
                    <div className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-[10px] font-extrabold text-white', mine ? 'bg-gradient-to-br from-turq-400 to-navy-500' : 'bg-gradient-to-br from-navy-400 to-navy-600')}>
                      {m.senderName.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                    </div>
                    <div className={cx('max-w-[78%]', mine && 'items-end')}>
                      <div className={cx('mb-0.5 flex items-center gap-2 text-[10px] text-navy-400', mine && 'justify-end')}>
                        <span className="font-semibold text-navy-600">{mine ? 'Sen' : m.senderName}</span>
                        <span>{fmtMsgTime(m.createdAt)}</span>
                      </div>
                      <div className={cx('relative rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm', mine ? 'rounded-tr-md bg-navy-600 text-white' : 'rounded-tl-md bg-white text-navy-700')}>
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                        {canDelete && (
                          <button aria-label="Mesajı sil" onClick={() => { if (window.confirm('Bu mesaj silinsin mi?')) deleteClubMessage(club.id, m.id); }} className={cx('absolute -right-2 -top-2 hidden h-7 w-7 place-items-center rounded-full shadow group-hover:grid', mine ? 'bg-white text-red-500' : 'bg-red-50 text-red-500')}>
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                      {/* Mobile delete affordance (always visible on touch via small button) */}
                      {canDelete && <button onClick={() => { if (window.confirm('Bu mesaj silinsin mi?')) deleteClubMessage(club.id, m.id); }} className={cx('mt-0.5 text-[10px] text-red-400 underline md:hidden', mine ? 'text-right' : 'text-left')}>Sil</button>}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-navy-50 bg-white px-3 py-2">
            {!canPost ? (
              <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-700">
                <Lock size={14} />
                <span>{channel?.type === 'announcement' ? 'Duyuru kanalına yalnızca başkan ve yöneticiler mesaj gönderebilir.' : 'Bu kanala mesaj gönderme yetkin yok.'}</span>
              </div>
            ) : (
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  className="field max-h-[140px] min-h-[42px] flex-1 resize-none !py-2.5"
                  placeholder={`#${channel?.name ?? 'kanal'} kanalına mesaj yaz…`}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={onKeyDown}
                  rows={1}
                />
                <button aria-label="Gönder" onClick={submit} disabled={!text.trim()} className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl bg-navy-600 text-white transition hover:bg-navy-500 disabled:opacity-40"><Send size={17} /></button>
              </div>
            )}
            <div className="mt-1 text-[10px] text-navy-300">Enter ile gönder · Shift+Enter ile alt satır</div>
          </div>
        </main>
      </div>

      {/* Mobile channel drawer */}
      {mobileChannels && (
        <div className="absolute inset-0 z-40 flex bg-navy-900/40" onClick={() => setMobileChannels(false)}>
          <div className="flex h-full w-[280px] max-w-[85%] flex-col bg-white shadow-pop" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-navy-50 px-4 py-3">
              <div className="flex items-center gap-2"><ClubLogo club={club} size={34} /><div><div className="text-sm font-extrabold text-navy-700">{club.name}</div><div className="text-[10px] text-navy-400">Kanallar</div></div></div>
              <button aria-label="Kapat" onClick={() => setMobileChannels(false)} className="grid h-8 w-8 place-items-center rounded-full bg-navy-50 text-navy-500"><X size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <div className="mb-2 px-1 text-[10px] font-bold uppercase tracking-wider text-navy-300">Metin kanalları</div>
              {channels.map((c) => {
                const unread = unreadChatCount(club.id, c.id);
                const active = c.id === channel?.id;
                const locked = !canPostToChannel(role, c);
                return (
                  <button key={c.id} onClick={() => { setChannelId(c.id); setMobileChannels(false); }} className={cx('mb-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition', active ? 'bg-navy-600 text-white' : 'text-navy-600 hover:bg-navy-50')}>
                    <ChannelIcon channel={c} />
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                    {c.type === 'announcement' && <span className={cx('rounded px-1.5 py-0.5 text-[9px] font-bold', active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700')}>duyuru</span>}
                    {locked && c.type !== 'announcement' && <Lock size={13} className={active ? 'text-white/70' : 'text-navy-300'} />}
                    {unread > 0 && <span className="grid min-w-[20px] place-items-center rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{unread}</span>}
                  </button>
                );
              })}
            </div>
            <div className="border-t border-navy-50 p-3 text-[11px] text-navy-400">
              <div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-full bg-turq-100 text-[10px] font-bold text-turq-700">{chatActor.name.split(' ').slice(0, 2).map((w) => w[0]).join('')}</span><div><div className="font-semibold text-navy-600">{chatActor.name}</div><div>{role === 'baskan' ? 'Başkan' : role === 'yonetici' ? 'Yönetici' : 'Üye'}</div></div></div>
            </div>
          </div>
          <button className="flex-1" aria-label="Kapat" onClick={() => setMobileChannels(false)} />
        </div>
      )}

      {/* Small member info panel */}
      {openNav && (
        <div className="absolute right-3 top-14 z-30 w-56 rounded-2xl border border-navy-100 bg-white p-3 shadow-pop">
          <div className="text-xs font-bold text-navy-700">Sohbet bilgisi</div>
          <div className="mt-2 space-y-1 text-[11px] text-navy-500">
            <div>Rolün: <b>{role === 'baskan' ? 'Başkan' : role === 'yonetici' ? 'Yönetici' : 'Üye'}</b></div>
            <div>Kanal: <b>#{channel?.name}</b></div>
            <div>Mesajlar: <b>{messages.length}</b></div>
          </div>
          <div className="mt-2 text-[10px] text-emerald-700">Mesajlar veritabanında saklanır.</div>
        </div>
      )}
    </div>
  );
}
