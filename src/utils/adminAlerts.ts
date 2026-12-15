import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { isAuthorizedAdminUser } from './visitorAnalytics';

export interface AdminAlertConfig {
  ntfyTopic: string;
  enabled: boolean;
  browserAlertsEnabled: boolean;
  soundEnabled: boolean;
}

const ALERT_CONFIG_STORAGE_KEY = 'darcom_admin_alerts_v1';
const PLATFORM_CONFIG_COLLECTION = 'platform_config';
const ALERTS_DOC_ID = 'alerts';

export function sanitizeNtfyTopic(raw: string): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (cleaned.length >= 8 && cleaned.length <= 64) {
    return cleaned;
  }
  return generateDefaultNtfyTopic();
}

export function generateDefaultNtfyTopic(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let suffix = '';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(8);
    crypto.getRandomValues(arr);
    for (let i = 0; i < arr.length; i++) {
      suffix += chars[arr[i] % chars.length];
    }
  } else {
    for (let i = 0; i < 8; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return `darcom-tn-${suffix}`;
}

export function loadLocalAlertConfig(): AdminAlertConfig {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(ALERT_CONFIG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AdminAlertConfig>;
        return {
          ntfyTopic: sanitizeNtfyTopic(parsed.ntfyTopic || ''),
          enabled: Boolean(parsed.enabled),
          browserAlertsEnabled: parsed.browserAlertsEnabled !== false,
          soundEnabled: parsed.soundEnabled !== false,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  const fresh: AdminAlertConfig = {
    ntfyTopic: generateDefaultNtfyTopic(),
    enabled: false,
    browserAlertsEnabled: true,
    soundEnabled: true,
  };
  saveLocalAlertConfig(fresh);
  return fresh;
}

export function saveLocalAlertConfig(config: AdminAlertConfig): AdminAlertConfig {
  const sanitized: AdminAlertConfig = {
    ntfyTopic: sanitizeNtfyTopic(config.ntfyTopic),
    enabled: Boolean(config.enabled),
    browserAlertsEnabled: config.browserAlertsEnabled !== false,
    soundEnabled: config.soundEnabled !== false,
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ALERT_CONFIG_STORAGE_KEY, JSON.stringify(sanitized));
    }
  } catch {
    // ignore storage errors
  }
  return sanitized;
}

export async function fetchAlertConfigFromCloud(): Promise<AdminAlertConfig> {
  const local = loadLocalAlertConfig();
  try {
    const snap = await getDoc(doc(db, PLATFORM_CONFIG_COLLECTION, ALERTS_DOC_ID));
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      const cloudTopic = typeof data.ntfyTopic === 'string' ? data.ntfyTopic.trim() : '';
      if (cloudTopic.length >= 8) {
        const merged: AdminAlertConfig = {
          ...local,
          ntfyTopic: sanitizeNtfyTopic(cloudTopic),
          enabled: Boolean(data.enabled),
        };
        saveLocalAlertConfig(merged);
        return merged;
      }
    }
  } catch {
    // fallback gracefully to local config
  }
  return local;
}

export async function saveAlertConfigToCloud(
  config: AdminAlertConfig
): Promise<{ savedToCloud: boolean; config: AdminAlertConfig }> {
  const clean = saveLocalAlertConfig(config);
  if (
    !isAuthorizedAdminUser(
      auth.currentUser?.email,
      auth.currentUser?.emailVerified
    )
  ) {
    return { savedToCloud: false, config: clean };
  }

  try {
    await setDoc(doc(db, PLATFORM_CONFIG_COLLECTION, ALERTS_DOC_ID), {
      ntfyTopic: clean.ntfyTopic,
      enabled: clean.enabled,
      updatedAt: serverTimestamp(),
    });
    return { savedToCloud: true, config: clean };
  } catch {
    return { savedToCloud: false, config: clean };
  }
}

export function playNotificationChime(): void {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.25);
    });
  } catch {
    // ignore autoplay / audio errors
  }
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function showLocalBrowserNotification(
  title: string,
  body: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: `darcom-admin-${Date.now()}`,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}

export type AdminPushEventKind =
  | 'new_provider'
  | 'new_customer'
  | 'new_order'
  | 'order_accepted'
  | 'order_dispute'
  | 'test';

export async function sendNtfyPushToTopic(
  topic: string,
  titleAscii: string,
  bodyText: string,
  priority: 'default' | 'high' = 'high'
): Promise<boolean> {
  const cleanTopic = (topic || '').trim();
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(cleanTopic)) {
    return false;
  }
  try {
    const res = await fetch(`https://ntfy.sh/${encodeURIComponent(cleanTopic)}`, {
      method: 'POST',
      headers: {
        Title: titleAscii,
        Priority: priority,
        Tags: 'bell,house',
        'Content-Type': 'text/plain; charset=utf-8',
      },
      body: bodyText,
      keepalive: true,
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Fires a lightweight non-PII push notification to the admin's configured ntfy channel.
 * Never transmits passwords, phone numbers, or emails.
 */
export async function notifyAdminPushEvent(params: {
  kind: AdminPushEventKind;
  headline: string;
  details: string;
}): Promise<boolean> {
  try {
    const cloudConfig = await fetchAlertConfigFromCloud();
    if (!cloudConfig.enabled || !cloudConfig.ntfyTopic) {
      return false;
    }
    const asciiTitleMap: Record<AdminPushEventKind, string> = {
      new_provider: 'DARCOM: New Provider Registered',
      new_customer: 'DARCOM: New Customer Registered',
      new_order: 'DARCOM: New Service Order',
      order_accepted: 'DARCOM: Order Accepted',
      order_dispute: 'DARCOM: Order Alert / Dispute',
      test: 'DARCOM: Notification Test',
    };
    return await sendNtfyPushToTopic(
      cloudConfig.ntfyTopic,
      asciiTitleMap[params.kind],
      `${params.headline}\n${params.details}`,
      params.kind === 'order_dispute' || params.kind === 'new_order' ? 'high' : 'default'
    );
  } catch {
    return false;
  }
}

export function subscribeAdminLiveRegistrations(handlers: {
  onNewRegistration: (event: {
    id: string;
    role: 'provider' | 'customer';
    name: string;
    governorate: string;
    categoryId?: string;
  }) => void;
}): () => void {
  if (
    !isAuthorizedAdminUser(
      auth.currentUser?.email,
      auth.currentUser?.emailVerified
    )
  ) {
    return () => undefined;
  }

  let initialized = false;
  const seenIds = new Set<string>();
  const q = query(
    collection(db, 'self_registrations'),
    orderBy('createdAt', 'desc'),
    limit(25)
  );

  const unsubscribe = onSnapshot(
    q,
    (snap) => {
      if (!initialized) {
        snap.docs.forEach((d) => seenIds.add(d.id));
        initialized = true;
        return;
      }

      snap.docChanges().forEach((change) => {
        if (change.type === 'added' && !seenIds.has(change.doc.id)) {
          seenIds.add(change.doc.id);
          const data = change.doc.data() as Record<string, unknown>;
          handlers.onNewRegistration({
            id: String(data.id || change.doc.id),
            role: data.role === 'customer' ? 'customer' : 'provider',
            name: String(data.name || ''),
            governorate: String(data.governorate || ''),
            categoryId: typeof data.categoryId === 'string' ? data.categoryId : undefined,
          });
        }
      });
    },
    () => {
      // ignore transient listener disconnects
    }
  );

  return unsubscribe;
}
