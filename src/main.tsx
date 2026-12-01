import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router';
import { IS_ARTIFACT } from './lib/target';
import { App } from './App';
import { listenForInstallPrompt } from './pwa/install';
import './index.css';

if (!IS_ARTIFACT) listenForInstallPrompt();

// After an update, an old page can ask for a code chunk that no longer exists: reload into the new version.
window.addEventListener('vite:preloadError', () => {
  if (!sessionStorage.getItem('fa:reloaded')) {
    sessionStorage.setItem('fa:reloaded', '1');
    window.location.reload();
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {IS_ARTIFACT ? (
      <MemoryRouter>
        <App />
      </MemoryRouter>
    ) : (
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
        <App />
      </BrowserRouter>
    )}
  </StrictMode>,
);
