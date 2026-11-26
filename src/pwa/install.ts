import { create } from 'zustand';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallState {
  deferred: BeforeInstallPromptEvent | null;
  installed: boolean;
  install: () => Promise<boolean>;
}

export const useInstall = create<InstallState>((set, get) => ({
  deferred: null,
  installed: typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches,
  install: async () => {
    const e = get().deferred;
    if (!e) return false;
    await e.prompt();
    const { outcome } = await e.userChoice;
    set({ deferred: null, installed: outcome === 'accepted' });
    return outcome === 'accepted';
  },
}));

export function listenForInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    useInstall.setState({ deferred: e as BeforeInstallPromptEvent });
  });
  window.addEventListener('appinstalled', () => useInstall.setState({ installed: true, deferred: null }));
}

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
