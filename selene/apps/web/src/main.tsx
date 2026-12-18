import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { StoreProvider } from './store';
import './styles.css';

const host = document.getElementById('selene-root');
if (host) {
  createRoot(host).render(
    <StrictMode>
      <StoreProvider>
        <App />
      </StoreProvider>
    </StrictMode>,
  );
}

// Offline cache for the home-screen install. Only meaningful when served from
// a real site over HTTPS (GitHub Pages); anywhere else — opened from disk, or
// embedded in a sandboxed viewer — registration simply fails and is ignored.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
