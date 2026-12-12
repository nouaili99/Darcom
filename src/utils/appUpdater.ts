import { registerSW } from 'virtual:pwa-register';

declare const __APP_BUILD_ID__: string;

export const CURRENT_APP_BUILD_ID: string =
  typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : 'dev';

export const APP_UPDATE_READY_EVENT = 'darcom-app-update-ready';

const LAST_RELOAD_GUARD_KEY = 'darcom_last_auto_update_v1';
const CHUNK_RELOAD_GUARD_KEY = 'darcom_chunk_reload_once';
const UPDATE_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const MIN_RELOAD_COOLDOWN_MS = 20 * 1000;

let updateCheckStarted = false;
let reloadScheduled = false;

function isIOSInAppWebView(): boolean {
  if (typeof window === 'undefined' || !window.navigator) return false;
  const ua = window.navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isInApp = /FBAN|FBAV|Instagram|WhatsApp|Snapchat|TikTok|BytedanceWebview|Line\//i.test(
    ua
  );
  return isIOS && isInApp;
}

function isUserActivelyEditing(): boolean {
  if (typeof document === 'undefined') return false;
  const active = document.activeElement;
  if (!active) return false;
  const tag = active.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') {
    return true;
  }
  return (active as HTMLElement).isContentEditable === true;
}

function canAutoReloadNow(targetBuildId?: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return true;
    const raw = window.sessionStorage.getItem(LAST_RELOAD_GUARD_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { ts?: number; buildId?: string };
    const elapsed = Date.now() - Number(parsed.ts || 0);
    if (elapsed < MIN_RELOAD_COOLDOWN_MS) return false;
    if (targetBuildId && parsed.buildId === targetBuildId && elapsed < 10 * 60 * 1000) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

function markReloadAttempt(targetBuildId?: string): void {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(
        LAST_RELOAD_GUARD_KEY,
        JSON.stringify({ ts: Date.now(), buildId: targetBuildId || 'sw' })
      );
    }
  } catch {
    // ignore storage errors
  }
}

async function clearRuntimeCaches(): Promise<void> {
  try {
    if (typeof caches === 'undefined') return;
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
  } catch {
    // ignore cache cleanup errors
  }
}

export function reloadToLatestVersion(): void {
  if (typeof window === 'undefined') return;
  markReloadAttempt('manual');
  void clearRuntimeCaches().finally(() => {
    window.location.reload();
  });
}

function applyUpdateSafely(targetBuildId?: string): void {
  if (typeof window === 'undefined' || reloadScheduled) return;
  if (!canAutoReloadNow(targetBuildId)) return;

  if (isUserActivelyEditing()) {
    window.dispatchEvent(new CustomEvent(APP_UPDATE_READY_EVENT));
    return;
  }

  reloadScheduled = true;
  markReloadAttempt(targetBuildId);
  window.location.reload();
}

export function setupAutomaticAppUpdates(): void {
  if (typeof window === 'undefined' || updateCheckStarted) return;
  updateCheckStarted = true;

  // Recover automatically if a user clicks on a lazy-loaded chunk from an older deployment
  window.addEventListener('vite:preloadError', () => {
    try {
      const last = Number(window.sessionStorage?.getItem(CHUNK_RELOAD_GUARD_KEY) || 0);
      if (Date.now() - last > MIN_RELOAD_COOLDOWN_MS) {
        window.sessionStorage?.setItem(CHUNK_RELOAD_GUARD_KEY, String(Date.now()));
        void clearRuntimeCaches().finally(() => {
          window.location.reload();
        });
      }
    } catch {
      // ignore storage errors
    }
  });

  let swRegistration: ServiceWorkerRegistration | undefined;
  let lastVersionCheckMs = 0;

  const checkForUpdates = async (force = false) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const now = Date.now();
    if (!force && now - lastVersionCheckMs < 15_000) return;
    lastVersionCheckMs = now;

    if (swRegistration) {
      try {
        await swRegistration.update();
      } catch {
        // ignore SW update check failures while offline
      }
    }

    if (import.meta.env.PROD && CURRENT_APP_BUILD_ID !== 'dev') {
      try {
        const res = await fetch(`/app-version.json?t=${now}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!res.ok) return;
        const data = (await res.json()) as { buildId?: string };
        if (data?.buildId && data.buildId !== CURRENT_APP_BUILD_ID) {
          await clearRuntimeCaches();
          if (swRegistration) {
            await swRegistration.update().catch(() => undefined);
          }
          applyUpdateSafely(data.buildId);
        }
      } catch {
        // ignore network errors during background version poll
      }
    }
  };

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
      const hadControllerAtStart = Boolean(navigator.serviceWorker.controller);

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadControllerAtStart) {
          applyUpdateSafely('sw-controller');
        }
      });

      try {
        registerSW({
          immediate: true,
          onRegisteredSW(_swUrl, registration) {
            if (registration) {
              swRegistration = registration;
              void registration.update().catch(() => undefined);
            }
          },
          onNeedRefresh() {
            applyUpdateSafely('sw-need-refresh');
          },
          onRegisterError() {
            // Do not crash app on iOS/private-mode SW registration errors
          },
        });
      } catch {
        // ignore SW initialization errors
      }
    }
  }

  // Trigger silent background version check shortly after launch
  window.setTimeout(() => {
    void checkForUpdates(true);
  }, 2000);

  // Check whenever user returns to the installed app or regains connectivity
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForUpdates();
    }
  });
  window.addEventListener('focus', () => {
    void checkForUpdates();
  });
  window.addEventListener('online', () => {
    void checkForUpdates(true);
  });

  // Periodic background check while app stays open
  window.setInterval(() => {
    void checkForUpdates();
  }, UPDATE_CHECK_INTERVAL_MS);
}
