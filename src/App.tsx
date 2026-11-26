import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { setCustomFruits } from './catalog';
import { db } from './db/db';
import { Atlas } from './features/atlas/Atlas';
import { CelebrationLayer } from './features/celebrate/CelebrationLayer';
import { FruitDetail } from './features/fruit/FruitDetail';
import { History } from './features/history/History';
import { LogSheet } from './features/log/LogSheet';
import { Me } from './features/me/Me';
import { Onboarding } from './features/onboarding/Onboarding';
import { Today } from './features/today/Today';
import { setHapticsEnabled } from './lib/haptics';
import { setSoundEnabled } from './lib/sound';
import { UpdatePrompt } from './pwa/UpdatePrompt';
import { useProfile, useSettings } from './state/hooks';
import { BottomNav } from './ui/BottomNav';
import { Toaster } from './ui/Toaster';

function useApplySettings() {
  const settings = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#1b1524' : '#f7f1e6'));
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [settings.theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.reducedMotion === 'on') root.dataset.motion = 'reduced';
    else delete root.dataset.motion;
    setHapticsEnabled(settings.haptics);
    setSoundEnabled(Boolean(settings.sound));
  }, [settings.reducedMotion, settings.haptics, settings.sound]);

  return settings;
}

function Shell() {
  return (
    <>
      <main className="relative z-10 mx-auto min-h-dvh max-w-lg px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-28">
        <Outlet />
      </main>
      <BottomNav />
      <LogSheet />
    </>
  );
}

function RequireProfile({ children }: { children: React.ReactNode }) {
  const profile = useProfile();
  if (profile === undefined) return <Splash />;
  if (profile === null) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

function Splash() {
  return <div className="grid min-h-dvh place-items-center font-display text-2xl text-ink-2">Fruits Atlas</div>;
}

/** Keeps the in-memory custom fruit registry in sync with IndexedDB. Returns true once loaded. */
function useCustomFruitsSync(): boolean {
  const list = useLiveQuery(() => db.customFruits.toArray(), []);
  if (list) setCustomFruits(list);
  return list !== undefined;
}

export function App() {
  const settings = useApplySettings();
  const customsReady = useCustomFruitsSync();
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (!customsReady) return <Splash />;

  return (
    <MotionConfig reducedMotion={settings.reducedMotion === 'on' ? 'always' : settings.reducedMotion === 'off' ? 'never' : 'user'}>
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route
          element={
            <RequireProfile>
              <Shell />
            </RequireProfile>
          }
        >
          <Route index element={<Today />} />
          <Route path="atlas" element={<Atlas />} />
          <Route path="atlas/:fruitId" element={<FruitDetail />} />
          <Route path="history" element={<History />} />
          <Route path="me" element={<Me />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <Toaster />
      <CelebrationLayer />
      <UpdatePrompt />
    </MotionConfig>
  );
}
