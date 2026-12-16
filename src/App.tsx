import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { StoreProvider, useStore } from './store';
import { BottomNav, cx } from './ui';
import HomeScreen, { EventDetail, EventsScreen, Onboarding } from './screens/Home';
import Discover from './screens/Discover';
import Clubs, { ClubDetail } from './screens/Clubs';
import Agenda from './screens/Agenda';
import Rewards from './screens/Rewards';
import { Assistant, Notifications, Profile, SolutionHome, TicketDetail, TicketForm, TicketList } from './screens/More';
import Admin from './admin/Admin';

const MAIN = ['/', '/kesfet', '/kulupler', '/ajandam', '/oduller', '/profil'];

function Shell() {
  const { s, toast } = useStore();
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollTo(0, 0); }, [pathname]);
  if (pathname.startsWith('/yonetim')) return <div className="h-full overflow-y-auto"><Routes><Route path="/yonetim/*" element={<Admin />} /></Routes></div>;
  const showNav = MAIN.includes(pathname) || pathname === '/etkinlikler' || pathname.startsWith('/etkinlik/') || pathname.startsWith('/kulup/');
  return (
    <div className="flex h-full items-center justify-center md:p-4">
      <div className="relative h-full w-full max-w-[430px] overflow-hidden bg-slate-50 md:h-[min(900px,100%)] md:rounded-[36px] md:shadow-pop md:ring-8 md:ring-navy-800">
        <div ref={ref} className={cx('h-full overflow-y-auto bg-slate-50', showNav && 'pb-[64px]')}>
          {!s.onboarded ? <Onboarding /> : (
            <Routes>
              <Route path="/" element={<HomeScreen />} />
              <Route path="/kesfet" element={<Discover />} />
              <Route path="/kulupler" element={<Clubs />} />
              <Route path="/ajandam" element={<Agenda />} />
              <Route path="/oduller" element={<Rewards />} />
              <Route path="/profil" element={<Profile />} />
              <Route path="/bildirimler" element={<Notifications />} />
              <Route path="/asistan" element={<Assistant />} />
              <Route path="/cozum" element={<SolutionHome />} />
              <Route path="/cozum/yeni" element={<TicketForm />} />
              <Route path="/cozum/basvurular" element={<TicketList />} />
              <Route path="/cozum/basvuru/:id" element={<TicketDetail />} />
              <Route path="/etkinlikler" element={<EventsScreen />} />
              <Route path="/etkinlik/:id" element={<EventDetail />} />
              <Route path="/kulup/:id" element={<ClubDetail />} />
              <Route path="*" element={<HomeScreen />} />
            </Routes>)}
        </div>
        {s.onboarded && showNav && <BottomNav />}
        {toast && <div className="pointer-events-none absolute inset-x-4 bottom-20 z-[60] animate-pop rounded-xl bg-navy-800 px-4 py-3 text-center text-sm font-semibold text-white shadow-pop">{toast}</div>}
      </div>
    </div>
  );
}

export default function App() {
  return <StoreProvider><HashRouter><Shell /></HashRouter></StoreProvider>;
}
