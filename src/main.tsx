import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

function isIOSInAppWebView(): boolean {
  if (typeof window === 'undefined' || !window.navigator) return false;
  const ua = window.navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isInApp = /FBAN|FBAV|Instagram|WhatsApp|Snapchat|TikTok|BytedanceWebview|Line\//i.test(ua);
  return isIOS && isInApp;
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', () => {
    try {
      const key = 'darcom_chunk_reload_once';
      if (!window.sessionStorage?.getItem(key)) {
        window.sessionStorage?.setItem(key, '1');
        window.location.reload();
      }
    } catch {
      // ignore storage errors
    }
  });

  if ('serviceWorker' in navigator) {
    if (isIOSInAppWebView()) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          regs.forEach((reg) => {
            void reg.unregister();
          });
        })
        .catch(() => {
          // ignore WebView SW cleanup failures
        });
    } else {
      try {
        registerSW({
          immediate: true,
          onRegisterError: () => {
            // Do not crash app on iOS/private-mode SW registration errors
          },
        });
      } catch {
        // ignore SW initialization errors
      }
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
