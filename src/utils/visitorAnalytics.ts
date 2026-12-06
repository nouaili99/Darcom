import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { Language } from '../types/marketplace';

export type VisitSource =
  | 'facebook'
  | 'whatsapp'
  | 'telegram'
  | 'instagram'
  | 'tiktok'
  | 'x'
  | 'google'
  | 'bitly'
  | 'direct'
  | 'other';

export type VisitPage = 'home' | 'promo' | 'customer' | 'provider' | 'admin';
export type VisitDeviceType = 'mobile' | 'tablet' | 'desktop';

export interface VisitRecordItem {
  id: string;
  visitorId: string;
  source: VisitSource;
  page: VisitPage;
  deviceType: VisitDeviceType;
  language: Language;
  dateKey: string;
  createdAtMs: number;
}

export interface VisitorAnalyticsSummary {
  totalVisits: number;
  todayVisits: number;
  uniqueVisitorsRecent: number;
  promoOrSocialVisitsRecent: number;
  bySource: Record<VisitSource, number>;
  byDevice: Record<VisitDeviceType, number>;
  byPage: Record<VisitPage, number>;
  byLanguage: Record<Language, number>;
  last7Days: Array<{ dateKey: string; label: string; count: number }>;
  recentVisits: VisitRecordItem[];
}

export const AUTHORIZED_ADMIN_EMAIL = 'nouailikamel99@gmail.com';
const VISITOR_ID_STORAGE_KEY = 'darcom_anon_visitor_v1';
const COLLECTION_NAME = 'platform_visits';

const VALID_SOURCES: VisitSource[] = [
  'facebook',
  'whatsapp',
  'telegram',
  'instagram',
  'tiktok',
  'x',
  'google',
  'bitly',
  'direct',
  'other',
];

function formatDateKey(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateKey(): string {
  return formatDateKey(new Date());
}

function getOrCreateAnonymousVisitorId(): string {
  const fallback = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const existing = window.localStorage.getItem(VISITOR_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) {
      return existing;
    }
    window.localStorage.setItem(VISITOR_ID_STORAGE_KEY, fallback);
    return fallback;
  } catch {
    return fallback;
  }
}

export function detectVisitSource(): VisitSource {
  if (typeof window === 'undefined') return 'direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const utm = (params.get('utm_source') || params.get('src') || params.get('source') || '')
      .trim()
      .toLowerCase();

    if (params.has('fbclid') || utm.includes('facebook') || utm === 'fb') return 'facebook';
    if (utm.includes('whatsapp') || utm === 'wa') return 'whatsapp';
    if (utm.includes('telegram') || utm === 'tg') return 'telegram';
    if (utm.includes('instagram') || utm === 'ig') return 'instagram';
    if (utm.includes('tiktok')) return 'tiktok';
    if (utm === 'x' || utm.includes('twitter')) return 'x';
    if (utm.includes('google')) return 'google';
    if (utm.includes('short') || utm.includes('is.gd') || utm.includes('tinyurl')) return 'bitly';

    const ref = (document.referrer || '').toLowerCase();
    if (!ref) {
      return params.has('promo') ? 'bitly' : 'direct';
    }
    if (ref.includes('facebook.com') || ref.includes('fb.com') || ref.includes('fb.me')) {
      return 'facebook';
    }
    if (ref.includes('whatsapp.com') || ref.includes('wa.me')) {
      return 'whatsapp';
    }
    if (ref.includes('t.me') || ref.includes('telegram.')) {
      return 'telegram';
    }
    if (ref.includes('instagram.com')) {
      return 'instagram';
    }
    if (ref.includes('tiktok.com')) {
      return 'tiktok';
    }
    if (ref.includes('twitter.com') || ref.includes('x.com') || ref.includes('t.co')) {
      return 'x';
    }
    if (ref.includes('google.')) {
      return 'google';
    }
    if (ref.includes('is.gd') || ref.includes('tinyurl.com')) {
      return 'bitly';
    }
    return 'other';
  } catch {
    return 'direct';
  }
}

export function detectDeviceType(): VisitDeviceType {
  if (typeof window === 'undefined') return 'desktop';
  const ua = (navigator.userAgent || '').toLowerCase();
  const width = window.innerWidth || 1024;
  if (/ipad|tablet/.test(ua) || (width >= 640 && width < 1024 && /android|touch/.test(ua))) {
    return 'tablet';
  }
  if (/mobile|iphone|ipod|android.*mobile|windows phone/.test(ua) || width < 640) {
    return 'mobile';
  }
  return 'desktop';
}

export async function recordPlatformVisit(
  page: VisitPage,
  language: Language
): Promise<void> {
  if (typeof window === 'undefined') return;
  if (page === 'admin') return;

  const dateKey = getTodayDateKey();
  const sessionGuardKey = `darcom_visit_logged_${page}_${dateKey}`;

  try {
    if (window.sessionStorage?.getItem(sessionGuardKey) === '1') {
      return;
    }
    window.sessionStorage?.setItem(sessionGuardKey, '1');
  } catch {
    // Continue even if sessionStorage is restricted
  }

  const visitorId = getOrCreateAnonymousVisitorId().slice(0, 64);
  const detectedSource = detectVisitSource();
  const source: VisitSource = VALID_SOURCES.includes(detectedSource) ? detectedSource : 'direct';
  const deviceType = detectDeviceType();
  const safeLang: Language = language === 'fr' ? 'fr' : 'ar';
  const visitId = `vis_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  try {
    await setDoc(doc(db, COLLECTION_NAME, visitId), {
      visitorId,
      source,
      page,
      deviceType,
      language: safeLang,
      dateKey,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Allow retry if initial offline write failed
    try {
      window.sessionStorage?.removeItem(sessionGuardKey);
    } catch {
      // ignore
    }
  }
}

export function isAuthorizedAdminUser(email?: string | null, emailVerified?: boolean): boolean {
  return Boolean(
    email &&
      emailVerified &&
      email.toLowerCase() === AUTHORIZED_ADMIN_EMAIL.toLowerCase()
  );
}

export async function fetchAdminVisitorAnalytics(): Promise<VisitorAnalyticsSummary> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Admin authentication required');
  }

  const todayKey = getTodayDateKey();
  const visitsCol = collection(db, COLLECTION_NAME);

  try {
    const [totalSnap, todaySnap, recentSnap] = await Promise.all([
      getCountFromServer(visitsCol),
      getCountFromServer(query(visitsCol, where('dateKey', '==', todayKey))),
      getDocs(query(visitsCol, orderBy('createdAt', 'desc'), limit(200))),
    ]);

    const bySource: Record<VisitSource, number> = {
      facebook: 0,
      whatsapp: 0,
      telegram: 0,
      instagram: 0,
      tiktok: 0,
      x: 0,
      google: 0,
      bitly: 0,
      direct: 0,
      other: 0,
    };
    const byDevice: Record<VisitDeviceType, number> = {
      mobile: 0,
      tablet: 0,
      desktop: 0,
    };
    const byPage: Record<VisitPage, number> = {
      home: 0,
      promo: 0,
      customer: 0,
      provider: 0,
      admin: 0,
    };
    const byLanguage: Record<Language, number> = {
      ar: 0,
      fr: 0,
    };

    const uniqueVisitors = new Set<string>();
    const dailyMap = new Map<string, number>();
    const recentVisits: VisitRecordItem[] = [];
    let promoOrSocialVisitsRecent = 0;

    recentSnap.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      const visitorId = String(data.visitorId || '');
      const rawSource = String(data.source || 'direct') as VisitSource;
      const source: VisitSource = VALID_SOURCES.includes(rawSource) ? rawSource : 'other';
      const page = (['home', 'promo', 'customer', 'provider', 'admin'].includes(String(data.page))
        ? String(data.page)
        : 'home') as VisitPage;
      const deviceType = (['mobile', 'tablet', 'desktop'].includes(String(data.deviceType))
        ? String(data.deviceType)
        : 'desktop') as VisitDeviceType;
      const lang: Language = data.language === 'fr' ? 'fr' : 'ar';
      const dateKey = String(data.dateKey || todayKey);
      const createdAtField = data.createdAt;
      const createdAtMs =
        createdAtField instanceof Timestamp
          ? createdAtField.toMillis()
          : Date.now();

      if (visitorId) uniqueVisitors.add(visitorId);
      bySource[source] = (bySource[source] || 0) + 1;
      byDevice[deviceType] = (byDevice[deviceType] || 0) + 1;
      byPage[page] = (byPage[page] || 0) + 1;
      byLanguage[lang] = (byLanguage[lang] || 0) + 1;
      dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + 1);

      if (page === 'promo' || source !== 'direct') {
        promoOrSocialVisitsRecent += 1;
      }

      recentVisits.push({
        id: docSnap.id,
        visitorId,
        source,
        page,
        deviceType,
        language: lang,
        dateKey,
        createdAtMs,
      });
    });

    const last7Days: Array<{ dateKey: string; label: string; count: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = formatDateKey(d);
      last7Days.push({
        dateKey: key,
        label: key.slice(5),
        count: dailyMap.get(key) || 0,
      });
    }

    return {
      totalVisits: totalSnap.data().count,
      todayVisits: todaySnap.data().count,
      uniqueVisitorsRecent: uniqueVisitors.size,
      promoOrSocialVisitsRecent,
      bySource,
      byDevice,
      byPage,
      byLanguage,
      last7Days,
      recentVisits,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
  }
}
