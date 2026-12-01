import { useEffect, useRef } from 'react';
import { create } from 'zustand';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useCelebrations } from '../state/celebrations';
import { useLogSheet } from '../state/ui';

/** Whether a newer version is downloaded and waiting, and how to switch to it now. Shown in Me. */
export const useAppUpdate = create<{ ready: boolean; apply: () => void }>(() => ({ ready: false, apply: () => {} }));

const HOUR = 60 * 60 * 1000;

/**
 * Keeps installed copies current without asking. The offline copy used to wait for a tap on
 * "Reload", which was easy to miss, so phones could stay on an old version for weeks. Now:
 * - the app looks for a new version every time it comes back to the foreground, and hourly;
 * - a new version applies straight away if you haven't touched the app yet since opening it;
 * - otherwise it applies the moment you switch away, so you never lose what you were doing.
 */
export function UpdatePrompt() {
  const touched = useRef(false);
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => {
        if (navigator.onLine) void registration.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
      setInterval(check, HOUR);
    },
  });

  useEffect(() => {
    const mark = () => (touched.current = true);
    window.addEventListener('pointerdown', mark, { capture: true, once: true });
    window.addEventListener('keydown', mark, { capture: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', mark, { capture: true });
      window.removeEventListener('keydown', mark, { capture: true });
    };
  }, []);

  // The new version activates by itself (skipWaiting) and takes control of this page; reload into
  // it now if you haven't started using the app, otherwise when you next switch away.
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const hadController = !!navigator.serviceWorker.controller;
    const busy = () => useLogSheet.getState().open || useCelebrations.getState().queue.length > 0;
    let pending: (() => void) | undefined;
    const onChange = () => {
      if (!hadController) return; // first install: this page is already the newest version
      const reload = () => window.location.reload();
      useAppUpdate.setState({ ready: true, apply: reload });
      if (!touched.current && !busy()) return reload();
      pending = () => document.visibilityState === 'hidden' && !busy() && reload();
      document.addEventListener('visibilitychange', pending);
    };
    navigator.serviceWorker.addEventListener('controllerchange', onChange);
    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onChange);
      if (pending) document.removeEventListener('visibilitychange', pending);
    };
  }, []);

  useEffect(() => {
    if (!needRefresh) return;
    const busy = () => useLogSheet.getState().open || useCelebrations.getState().queue.length > 0;
    const apply = () => void updateServiceWorker(true);
    useAppUpdate.setState({ ready: true, apply });
    if (!touched.current && !busy()) {
      apply();
      return;
    }
    const onHide = () => {
      if (document.visibilityState === 'hidden' && !busy()) apply();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [needRefresh, updateServiceWorker]);

  return null;
}
