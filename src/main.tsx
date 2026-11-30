import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter } from 'react-router';
import { IS_ARTIFACT } from './lib/target';
import { App } from './App';
import { listenForInstallPrompt } from './pwa/install';
import './index.css';

if (!IS_ARTIFACT) listenForInstallPrompt();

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
