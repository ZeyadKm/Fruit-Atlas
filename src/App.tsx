import { LazyMotion, MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { setCustomFruits } from './catalog';
import { db } from './db/db';
import { Today } from './features/today/Today';
import { Onboarding } from './features/onboarding/Onboarding';
const Me = lazy(() => import('./features/me/Me').then((m) => ({ default: m.Me })));
const History = lazy(() => import('./features/history/History').then((m) => ({ default: m.History })));
const FruitDetail = lazy(() => import('./features/fruit/FruitDetail').then((m) => ({ default: m.FruitDetail })));
const LogSheet = lazy(() => import('./features/log/LogSheet').then((m) => ({ default: m.LogSheet })));
const CelebrationLayer = lazy(() => import('./features/celebrate/CelebrationLayer').then((m) => ({ default: m.CelebrationLayer })));
const Badges = lazy(() => import('./features/badges/Badges').then((m) => ({ default: m.Badges })));
const Progress = lazy(() => import('./features/progress/Progress').then((m) => ({ default: m.Progress })));
const Atlas = lazy(() => import('./features/atlas/Atlas').then((m) => ({ default: m.Atlas })));
import { setHapticsEnabled } from './lib/haptics';
import { setSoundEnabled } from './lib/sound';
import { IS_ARTIFACT } from './lib/target';
import { UpdatePrompt } from './pwa/UpdatePrompt';
import { useCelebrations } from './state/celebrations';
import { useSync } from './sync/cloud';
import { useProfile, useSettings } from './state/hooks';
import { useLogSheet } from './state/ui';
import { BottomNav } from './ui/BottomNav';
import { Toaster } from './ui/Toaster';
import { ConfirmHost } from './ui/confirm';

/** Animation features load after first paint, keeping the startup bundle small. */
const loadMotionFeatures = () => import('./motion-features').then((r) => r.default);

function useApplySettings() {
  const settings = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', dark ? '#1b1524' : '#f3eff6'));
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
  const logSheetOpen = useLogSheet((st) => st.open);
  return (
    <>
      <main className="relative z-10 mx-auto min-h-dvh max-w-lg px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-28">
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
      <OnFirstUse when={logSheetOpen}>
        <LogSheet />
      </OnFirstUse>
    </>
  );
}

function RequireProfile({ children }: { children: React.ReactNode }) {
  const profile = useProfile();
  const syncStatus = useSync((s) => s.status);
  if (profile === undefined) return <Splash />;
  // On claude.ai, give the synced copy a moment to arrive before treating this as a brand-new user.
  if (profile === null && syncStatus === 'connecting') return <Splash message="Loading your Atlas…" />;
  if (profile === null) {
    try {
      localStorage.removeItem('fa:onboarded');
    } catch {
      /* ignore */
    }
    return <Navigate to="/onboarding" replace />;
  }
  try {
    localStorage.setItem('fa:onboarded', '1');
  } catch {
    /* ignore */
  }
  return <>{children}</>;
}

/** Mounts its (lazy) children the first time `when` becomes true, then keeps them mounted. */
function OnFirstUse({ when, children }: { when: boolean; children: React.ReactNode }) {
  const [used, setUsed] = useState(false);
  useEffect(() => {
    if (when) setUsed(true);
  }, [when]);
  return used || when ? <Suspense fallback={null}>{children}</Suspense> : null;
}

function Splash({ message }: { message?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center text-center">
      <div>
        <p className="font-display text-2xl text-ink-2">Fruits Atlas</p>
        {message && <p className="mt-2 text-sm text-ink-2" role="status">{message}</p>}
      </div>
    </div>
  );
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
  const hasCelebrations = useCelebrations((st) => st.queue.length > 0);
  useEffect(() => {
    if (IS_ARTIFACT) void import('./sync/start').then((m) => m.startCloudSync());
  }, []);
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (!customsReady) return <Splash />;

  return (
    <LazyMotion features={loadMotionFeatures}>
    <MotionConfig reducedMotion={settings.reducedMotion === 'on' ? 'always' : settings.reducedMotion === 'off' ? 'never' : 'user'}>
      <Routes>
        <Route
          path="/onboarding"
          element={
            <Suspense fallback={<Splash />}>
              <Onboarding />
            </Suspense>
          }
        />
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
          <Route path="badges" element={<Badges />} />
          <Route path="progress" element={<Progress />} />
          <Route path="me" element={<Me />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      <Toaster />
      <OnFirstUse when={hasCelebrations}>
        <CelebrationLayer />
      </OnFirstUse>
      <ConfirmHost />
      {!IS_ARTIFACT && <UpdatePrompt />}
    </MotionConfig>
    </LazyMotion>
  );
}
