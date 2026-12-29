import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect, useRef } from 'react';
import { StoreProvider, useStore } from './store';
import { BottomNav, Logo, cx } from './ui';
import HomeScreen, { EventDetail, EventsScreen, Onboarding } from './screens/Home';
import Discover from './screens/Discover';
import Clubs, { ClubDetail } from './screens/Clubs';
import Agenda from './screens/Agenda';
import Rewards from './screens/Rewards';
import { Assistant, Notifications, Profile, SolutionHome, TicketDetail, TicketForm, TicketList } from './screens/More';
import Admin from './admin/Admin';
import ClubChat from './screens/ClubChat';
import Login from './screens/Login';

const MAIN = ['/', '/kesfet', '/kulupler', '/ajandam', '/oduller', '/profil'];

function Shell() {
  const { s, user, authLoading, toast } = useStore();
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [pathname]);

  if (authLoading) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-navy-800 text-white">
        <Logo light />
        <p className="mt-3 text-xs text-white/70">Oturum kontrol ediliyor...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-full overflow-y-auto">
        <Login />
        {toast && (
          <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-navy-900 px-4 py-3 text-center text-sm font-semibold text-white shadow-pop">
            {toast}
          </div>
        )}
      </div>
    );
  }

  const staffOnlyRole = user.role === 'danışman' || user.role === 'üniversite' || user.role === 'personel';

  if (pathname.startsWith('/yonetim')) {
    if (user.role === 'öğrenci') {
      return <Navigate to="/" replace />;
    }
    return (
      <div className="h-full overflow-y-auto">
        <Routes>
          <Route path="/yonetim/*" element={<Admin />} />
        </Routes>
        {toast && (
          <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-navy-900 px-4 py-3 text-center text-sm font-semibold text-white shadow-pop">
            {toast}
          </div>
        )}
      </div>
    );
  }

  if (staffOnlyRole) {
    return <Navigate to="/yonetim" replace />;
  }

  const isChat = /^\/kulup\/[^/]+\/sohbet/.test(pathname);
  const showNav =
    !isChat &&
    (MAIN.includes(pathname) ||
      pathname === '/etkinlikler' ||
      pathname.startsWith('/etkinlik/') ||
      pathname.startsWith('/kulup/'));

  return (
    <div className="flex h-full items-center justify-center md:p-4">
      <div className="relative h-full w-full max-w-[430px] overflow-hidden bg-slate-50 md:h-[min(900px,100%)] md:rounded-[36px] md:shadow-pop md:ring-8 md:ring-navy-800">
        <div ref={ref} className={cx('h-full overflow-y-auto bg-slate-50', showNav && 'pb-[64px]', isChat && 'overflow-hidden')}>
          {!s.onboarded ? (
            <Onboarding />
          ) : (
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
              <Route path="/kulup/:id/sohbet" element={<ClubChat />} />
              <Route path="*" element={<HomeScreen />} />
            </Routes>
          )}
        </div>
        {s.onboarded && showNav && <BottomNav />}
        {toast && (
          <div className="pointer-events-none absolute inset-x-4 bottom-20 z-[60] animate-pop rounded-xl bg-navy-800 px-4 py-3 text-center text-sm font-semibold text-white shadow-pop">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </StoreProvider>
  );
}
