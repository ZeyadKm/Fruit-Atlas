import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useLogSheet } from '../state/ui';
import { toast } from '../ui/toast';

/** Shows "Update available" when a new service worker is waiting. Never reloads while the log sheet is open. */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (!needRefresh) return;
    toast({
      title: 'Update available',
      body: 'A fresher version of Fruits Atlas is ready.',
      duration: 0,
      action: {
        label: 'Reload',
        run: () => {
          if (useLogSheet.getState().open) return;
          void updateServiceWorker(true);
        },
      },
    });
  }, [needRefresh, updateServiceWorker]);

  return null;
}
