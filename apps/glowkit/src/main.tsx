import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/manrope/latin-800.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '../../../src/ui/theme/tokens.css';
import './styles.css';
import { App } from './App';
import { StoreProvider } from './lib/store';
import { ToastProvider } from './components/ui';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </StoreProvider>
  </StrictMode>,
);

// Offline support. Registered after load so it never slows the first paint. Skipped in dev.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline caching unavailable; app still works online */
    });
  });
}
