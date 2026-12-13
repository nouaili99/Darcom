import { replaceLegacyPlatformUrls } from './platformSettings';

export interface PromoMediaItem {
  id: string;
  type: 'image' | 'video' | 'audio' | 'flyer';
  url: string;
  storageKey?: string;
  title: string;
  fileSizeLabel?: string;
  createdAt: string;
}

export interface ComprehensivePromoState {
  isPublished: boolean;
  headline: { ar: string; fr: string };
  description: { ar: string; fr: string };
  voiceScript: { ar: string; fr: string };
  mediaItems: PromoMediaItem[];
}

const STORAGE_KEY_V3 = 'darcom_comprehensive_promo_v3';
const LEGACY_KEYS = ['darcom_comprehensive_promo_v2', 'darcom_comprehensive_promo_v1'];
const IDB_NAME = 'darcom_promo_media_db';
const IDB_STORE = 'media_blobs';
export const PROMO_UPDATED_EVENT = 'darcom-promo-updated';

export const LOCAL_PROMO_ASSETS = {
  adPoster: '/darcom-ad-poster.jpg',
  adVisualBg: '/src/assets/images/darcom_ad_poster_bg_1796406120413.jpg',
  hero: '/src/assets/images/darcom_promo_hero_1796147106796.jpg',
  services: '/src/assets/images/darcom_promo_services_1796147105736.jpg',
  construction: '/src/assets/images/darcom_promo_construction_1796147106120.jpg',
  plumbing: '/src/assets/images/darcom_work_plumbing_1796147107393.jpg',
  waterproofing: '/src/assets/images/darcom_work_waterproofing_1796147108456.jpg',
  avatar: '/src/assets/images/darcom_pro_avatar_1796147107625.jpg',
  icon3d: '/darcom-icon-3d.jpg',
  video: '/darcom-promo.mp4?v=2',
};

export const DEFAULT_PROMO_STATE: ComprehensivePromoState = {
  isPublished: true,
  headline: {
    ar: 'منصة داركم DARCOM — بوابتك الأولى لخدمات المنازل والمقاولات في تونس',
    fr: 'DARCOM Tunisie — Votre portail de référence pour l’habitat et le bâtiment',
  },
  description: {
    ar: 'اكتشف أفضل الحرفيين والمقاولين المعتمدين في جميع ولايات تونس. صيانة سريعة، تشطيبات، عزل ومقاولات كبرى مع ضمان الجودة والدفع الآمن.',
    fr: 'Découvrez les meilleurs artisans et entrepreneurs vérifiés dans tous les gouvernorats tunisiens. Maintenance rapide et grands chantiers.',
  },
  voiceScript: {
    ar: 'مرحباً بكم في منصة داركم، الحل التونسي المتكامل لخدمات المنازل ومقاولات البناء. عبر داركم يمكنك طلب سباك، كهربائي، فني تكييف، دهان أو مقاول بناء معتمد في ولايتك خلال ثوانٍ وبأسعار تقديرية واضحة. بالنسبة للحرفيين والمقاولين، توفر المنصة رصيداً ترحيبياً فورياً لقبول طلبات حقيقية في ولايتك، مع حماية متبادلة وضمان داركم للدفع الآمن عبر D17 والتحويل البنكي. حمّل تطبيق داركم الآن على هاتفك وابدأ بكل ثقة.',
    fr: 'Bienvenue sur DARCOM Tunisie, votre plateforme complète pour l’entretien de la maison et les travaux du bâtiment. En quelques secondes, commandez un plombier, électricien, frigoriste ou entrepreneur vérifié dans votre gouvernorat avec devis transparent et garantie DARCOM. Artisans et pros profitent d’un bonus de bienvenue immédiat et de paiements sécurisés via D17 ou virement. Installez l’application DARCOM dès maintenant.',
  },
  mediaItems: [
    {
      id: 'm-default-ad-poster',
      type: 'flyer',
      url: LOCAL_PROMO_ASSETS.adPoster,
      title: 'ملصق الإعلان التحفيزي الرسمي - داركم DARCOM',
      createdAt: '2026-03-01',
    },
    {
      id: 'm-default-icon3d',
      type: 'image',
      url: LOCAL_PROMO_ASSETS.icon3d,
      title: 'أيقونة وشعار داركم الرسمي (3D) للإعلانات',
      createdAt: '2026-03-01',
    },
    {
      id: 'm-default-hero',
      type: 'image',
      url: LOCAL_PROMO_ASSETS.hero,
      title: 'صورة إشهارية رئيسية - داركم تونس',
      createdAt: '2026-03-01',
    },
    {
      id: 'm-default-video',
      type: 'video',
      url: LOCAL_PROMO_ASSETS.video,
      title: 'فيديو ملخص المنصة (دقيقة واحدة)',
      createdAt: '2026-03-01',
    },
    {
      id: 'm-default-services',
      type: 'image',
      url: LOCAL_PROMO_ASSETS.services,
      title: 'خدمات الكهرباء والتكييف السريعة - داركم',
      createdAt: '2026-03-01',
    },
    {
      id: 'm-default-construction',
      type: 'flyer',
      url: LOCAL_PROMO_ASSETS.construction,
      title: 'ملصق مقاولات البناء والترميم في تونس',
      createdAt: '2026-03-01',
    },
  ],
};

// Runtime in-memory cache of hydrated blob object URLs keyed by storageKey
const objectUrlCache = new Map<string, string>();

function isBrokenExternalUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('blob:')) return true; // Ephemeral across full page reloads unless rehydrated
  return (
    url.includes('mixkit.co') ||
    url.includes('photo-1541888946425-d0fbb18f107d') ||
    url.includes('images.unsplash.com')
  );
}

function getFallbackAssetForType(type: PromoMediaItem['type']): string {
  if (type === 'video') return LOCAL_PROMO_ASSETS.video;
  if (type === 'flyer') return LOCAL_PROMO_ASSETS.construction;
  return LOCAL_PROMO_ASSETS.hero;
}

function sanitizePromoState(parsed: Partial<ComprehensivePromoState>): ComprehensivePromoState {
  const rawItems = Array.isArray(parsed.mediaItems) ? parsed.mediaItems : DEFAULT_PROMO_STATE.mediaItems;

  const cleanedItems: PromoMediaItem[] = rawItems
    .map((item): PromoMediaItem | null => {
      if (!item || !item.id) return null;
      // Preserve IndexedDB stored blobs (fall back safely if unresolved)
      if (item.storageKey) {
        const cachedUrl = objectUrlCache.get(item.storageKey) || item.url;
        return {
          ...item,
          url: cachedUrl || (item.type === 'audio' ? '' : getFallbackAssetForType(item.type)),
        };
      }
      // Upgrade unversioned default promo video URL so browsers fetch the latest encoded MP4
      if (item.url === '/darcom-promo.mp4') {
        return { ...item, url: LOCAL_PROMO_ASSETS.video };
      }
      // Replace broken legacy URLs with working local equivalents
      if (isBrokenExternalUrl(item.url)) {
        if (item.type === 'audio') {
          return null;
        }
        return { ...item, url: getFallbackAssetForType(item.type) };
      }
      return {
        ...item,
        title: replaceLegacyPlatformUrls(item.title),
        url: replaceLegacyPlatformUrls(item.url),
      };
    })
    .filter((item): item is PromoMediaItem => item !== null);

  const hasOfficialAdPoster = cleanedItems.some((item) => item.id === 'm-default-ad-poster');
  const finalItems =
    hasOfficialAdPoster || cleanedItems.length === 0
      ? cleanedItems
      : [DEFAULT_PROMO_STATE.mediaItems[0], ...cleanedItems];

  return {
    isPublished: typeof parsed.isPublished === 'boolean' ? parsed.isPublished : DEFAULT_PROMO_STATE.isPublished,
    headline:
      parsed.headline?.ar && parsed.headline?.fr
        ? {
            ar: replaceLegacyPlatformUrls(parsed.headline.ar),
            fr: replaceLegacyPlatformUrls(parsed.headline.fr),
          }
        : DEFAULT_PROMO_STATE.headline,
    description:
      parsed.description?.ar && parsed.description?.fr
        ? {
            ar: replaceLegacyPlatformUrls(parsed.description.ar),
            fr: replaceLegacyPlatformUrls(parsed.description.fr),
          }
        : DEFAULT_PROMO_STATE.description,
    voiceScript:
      parsed.voiceScript?.ar && parsed.voiceScript?.fr
        ? {
            ar: replaceLegacyPlatformUrls(parsed.voiceScript.ar),
            fr: replaceLegacyPlatformUrls(parsed.voiceScript.fr),
          }
        : DEFAULT_PROMO_STATE.voiceScript,
    mediaItems: finalItems.length > 0 ? finalItems : DEFAULT_PROMO_STATE.mediaItems,
  };
}

function openPromoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMediaBlob(key: string, blob: Blob): Promise<string> {
  const objectUrl = URL.createObjectURL(blob);
  objectUrlCache.set(key, objectUrl);

  try {
    const db = await openPromoDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback gracefully to in-memory objectUrl for current session
  }
  return objectUrl;
}

export async function getMediaBlobUrl(key: string): Promise<string | null> {
  const cached = objectUrlCache.get(key);
  if (cached) return cached;

  try {
    const db = await openPromoDB();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (blob) {
      const url = URL.createObjectURL(blob);
      objectUrlCache.set(key, url);
      return url;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function deleteMediaBlob(key: string): Promise<void> {
  const cached = objectUrlCache.get(key);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(key);
  }
  try {
    const db = await openPromoDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export function loadComprehensivePromo(): ComprehensivePromoState {
  try {
    const rawV3 = localStorage.getItem(STORAGE_KEY_V3);
    if (rawV3) {
      const migrated = sanitizePromoState(JSON.parse(rawV3));
      if (rawV3.includes('ais-dev-') || rawV3.includes('ais-pre-') || rawV3.includes('bTL84n')) {
        saveComprehensivePromo(migrated);
      }
      return migrated;
    }
    for (const legacyKey of LEGACY_KEYS) {
      const rawLegacy = localStorage.getItem(legacyKey);
      if (rawLegacy) {
        const migrated = sanitizePromoState(JSON.parse(rawLegacy));
        saveComprehensivePromo(migrated);
        return migrated;
      }
    }
  } catch {
    // fallback
  }
  return DEFAULT_PROMO_STATE;
}

export async function hydratePromoMedia(state: ComprehensivePromoState): Promise<ComprehensivePromoState> {
  const hydratedItems = (
    await Promise.all(
      state.mediaItems.map(async (item): Promise<PromoMediaItem | null> => {
        if (item.storageKey) {
          const resolvedUrl = await getMediaBlobUrl(item.storageKey);
          if (resolvedUrl) {
            return { ...item, url: resolvedUrl };
          }
          if (item.type === 'audio') {
            return null;
          }
          return { ...item, url: getFallbackAssetForType(item.type) };
        }
        return item;
      })
    )
  ).filter((item): item is PromoMediaItem => item !== null);
  return {
    ...state,
    mediaItems: hydratedItems.length > 0 ? hydratedItems : DEFAULT_PROMO_STATE.mediaItems,
  };
}

export function saveComprehensivePromo(state: ComprehensivePromoState): void {
  try {
    // Strip large blob URLs from localStorage when backed by IndexedDB storageKey
    const serializable: ComprehensivePromoState = {
      ...state,
      mediaItems: state.mediaItems.map((item) =>
        item.storageKey ? { ...item, url: '' } : item
      ),
    };
    localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(serializable));
    window.dispatchEvent(new CustomEvent(PROMO_UPDATED_EVENT));
  } catch {
    // ignore storage limits
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
