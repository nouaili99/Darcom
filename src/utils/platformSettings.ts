export interface Icon3DOption {
  id: string;
  number: number;
  url: string;
  title: { ar: string; fr: string };
  description: { ar: string; fr: string };
}

export const DEFAULT_BRAND_ICON_URL = '/src/assets/images/darcom_icon_minimal_1796403229334.jpg';
export const DEFAULT_AD_POSTER_URL = '/assets/aistudio/darcom-ad-poster__1__841e62e1.jpg';
const LEGACY_BRAND_ICON_URL = '/assets/aistudio/1796036349463_55f65ae0.jpg';

export const ICON_3D_CANDIDATES: Icon3DOption[] = [
  {
    id: 'medina',
    number: 1,
    url: '/src/assets/images/darcom_icon_medina_1796403226969.jpg',
    title: {
      ar: '1. الأصالة التونسية (بوابة المدينة)',
      fr: '1. Authenticité Tunisienne (Médina 3D)',
    },
    description: {
      ar: 'تصميم 3D يجمع بين القوس التونسي الأزرق السماوي وسقف برتقالي مع شعار المفتاح الذهبي.',
      fr: 'Arche tunisienne bleu ciel et toit terracotta avec emblème clé-outil doré.',
    },
  },
  {
    id: 'glass',
    number: 2,
    url: '/src/assets/images/darcom_icon_glass_1796403226989.jpg',
    title: {
      ar: '2. الزجاج الشفاف الفاخر (Glass 3D)',
      fr: '2. Verre Givré Premium (Glass 3D)',
    },
    description: {
      ar: 'أيقونة زجاجية عصرية ثلاثية الأبعاد بقلب برتقالي متوهج وبركار هندسي ومفتاح كروم.',
      fr: 'Maison en verre dépoli 3D sur cœur ambre lumineux et compas d’architecte.',
    },
  },
  {
    id: 'shield',
    number: 3,
    url: '/src/assets/images/darcom_icon_shield_1796403228426.jpg',
    title: {
      ar: '3. الدرع الذهبي وضمان داركم',
      fr: '3. Bouclier Doré & Garantie Pro',
    },
    description: {
      ar: 'درع ثلاثي الأبعاد بشكل منزل معدني برتقالي-ذهبي مع مفتاح صيانة كروم يرمز للأمان.',
      fr: 'Bouclier maison doré 3D avec clé chromée symbolisant la garantie DARCOM.',
    },
  },
  {
    id: 'isometric',
    number: 4,
    url: '/src/assets/images/darcom_icon_isometric_1796403229221.jpg',
    title: {
      ar: '4. الفيلا المتوسطية المجسمة',
      fr: '4. Villa Méditerranéenne Isométrique',
    },
    description: {
      ar: 'مجسم 3D متكامل لمنزل متوسطي عصري مع شارة الجودة الحرفية الذهبية في الأعلى.',
      fr: 'Maquette 3D de villa moderne avec écusson artisanal doré.',
    },
  },
  {
    id: 'minimal',
    number: 5,
    url: '/src/assets/images/darcom_icon_minimal_1796403229334.jpg',
    title: {
      ar: '5. الشعار العصري المنحوت (الأساسية)',
      fr: '5. Ruban Sculpté Moderne (Principale)',
    },
    description: {
      ar: 'شريط ثلاثي الأبعاد أنيق بشكل سقف منزل بلوني داركم الأزرق والبرتقالي على خلفية لؤلؤية.',
      fr: 'Ruban 3D minimaliste bleu et orange sur socle blanc perle.',
    },
  },
];

export interface PlatformSettings {
  beneficiaryName: string;
  bankRIB: string;
  d17Number: string;
  supportPhone: string;
  whatsappPhone: string;
  whatsappShortUrl?: string;
  whatsappWelcomeMessage?: string;
  promoShareUrl?: string;
  customAdImageUrl?: string;
  customAdText?: string;
  autoDailyAdEnabled?: boolean;
  lastAutoDailyAdDate?: string;
  adminEmail: string;
  brandIconUrl?: string;
}

const SETTINGS_STORAGE_KEY = 'darcom_platform_settings_v1';

export const OFFICIAL_PROMO_SHARE_URL = 'https://is.gd/DND7jv';
export const SHARED_PLATFORM_APP_URL =
  'https://tuniservice-pro-home-services-construction-market.ai.studio';
export const PUBLIC_SHARE_APP_URL = OFFICIAL_PROMO_SHARE_URL;

const LEGACY_APP_LINK_REGEX =
  /https?:\/\/(?:(?:ais-dev|ais-pre)-[a-z0-9-]+\.[a-z0-9.-]+|bit\.ly\/[a-z0-9_-]+|is\.gd\/bTL84n)(?:\/(?:\?[^\s]*)?)?/gi;

export function replaceLegacyPlatformUrls(text: string, targetUrl?: string): string {
  if (!text) return text;
  const replacement = targetUrl?.trim() || getPublicShareOrigin();
  return text.replace(LEGACY_APP_LINK_REGEX, replacement);
}

function isLegacyPlatformOrigin(url?: string): boolean {
  if (!url || !url.trim()) return true;
  const normalized = url.trim().toLowerCase();
  return (
    normalized.includes('ais-dev-') ||
    normalized.includes('ais-pre-') ||
    normalized.includes('bit.ly') ||
    normalized.includes('is.gd/btl84n') ||
    normalized === 'https://darcom.tn' ||
    normalized === 'https://darcom.tn/'
  );
}

export const DEFAULT_WHATSAPP_WELCOME_AR =
  'مرحباً بكم في منصة داركم DARCOM 🏠✨ أهلاً وسهلاً بك، يسعدنا تواصلك معنا واستضافتك لخدمات المنازل والمقاولات في تونس.';

export const DEFAULT_WHATSAPP_WELCOME_FR =
  'Bonjour et bienvenue sur DARCOM Tunisie 🏠✨ Nous sommes ravis de vous accueillir et de vous accompagner pour vos travaux et services à domicile.';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  beneficiaryName: 'DARCOM SARL (داركم)',
  bankRIB: '14 050 0000000000123 45',
  d17Number: '+216 98 000 123',
  supportPhone: '+216 98 000 123',
  whatsappPhone: '+216 23 647 512',
  whatsappShortUrl: '',
  whatsappWelcomeMessage: DEFAULT_WHATSAPP_WELCOME_AR,
  promoShareUrl: OFFICIAL_PROMO_SHARE_URL,
  customAdImageUrl: DEFAULT_AD_POSTER_URL,
  customAdText: '',
  autoDailyAdEnabled: true,
  lastAutoDailyAdDate: '',
  adminEmail: 'contact@darcom.tn',
  brandIconUrl: DEFAULT_BRAND_ICON_URL,
};

let memorySettings: PlatformSettings = { ...DEFAULT_PLATFORM_SETTINGS };

export function getActiveAdImageUrl(): string {
  return memorySettings.customAdImageUrl?.trim() || DEFAULT_AD_POSTER_URL;
}

export function getPublicShareOrigin(): string {
  const configured = memorySettings.promoShareUrl;
  if (configured && configured.trim() && !isLegacyPlatformOrigin(configured)) {
    return configured.trim().replace(/\/+$/, '');
  }
  return OFFICIAL_PROMO_SHARE_URL;
}

export function getPublicShareUrl(pathOrQuery = ''): string {
  const base = getPublicShareOrigin();
  if (!pathOrQuery) return base;

  const trimmed = pathOrQuery.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return isLegacyPlatformOrigin(trimmed) ? base : trimmed;
  }

  // Keep short links (like is.gd, tinyurl.com) clean without appending subpaths or query strings
  if (
    base.includes('is.gd/') ||
    base.includes('tinyurl.com/') ||
    base === OFFICIAL_PROMO_SHARE_URL
  ) {
    return base;
  }

  if (trimmed === '/' || trimmed.startsWith('/?') || trimmed.startsWith('?')) {
    return trimmed === '/' ? base : `${base}${trimmed.startsWith('?') ? `/${trimmed}` : trimmed}`;
  }
  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${base}${normalized}`;
}

export function normalizeWhatsAppDigits(phone: string): string {
  let digits = (phone || '').replace(/[^\d]/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 8) {
    digits = `216${digits}`;
  }
  return digits || '21623647512';
}

export function buildShortWhatsAppHref(phone: string): string {
  return `https://wa.me/${normalizeWhatsAppDigits(phone)}`;
}

export function getAdDisplayWhatsAppUrl(settings?: Partial<PlatformSettings>): string {
  const customShort = settings?.whatsappShortUrl?.trim();
  if (customShort) {
    return /^https?:\/\//i.test(customShort) ? customShort : `https://${customShort}`;
  }
  return buildShortWhatsAppHref(settings?.whatsappPhone || memorySettings.whatsappPhone);
}

export function replaceLongWhatsAppUrls(text: string, shortUrl: string): string {
  if (!text) return text;
  return text.replace(/https?:\/\/(?:wa\.me|api\.whatsapp\.com\/send)\S+/gi, shortUrl);
}

export async function shortenExternalUrl(rawUrl: string): Promise<string> {
  const normalized = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
  const parsed = new URL(normalized);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Invalid URL protocol');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const endpoint = `https://is.gd/create.php?format=json&url=${encodeURIComponent(parsed.toString())}`;
    const response = await fetch(endpoint, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Shortener failed with status ${response.status}`);
    }
    const data = (await response.json()) as { shorturl?: string; errormessage?: string };
    if (!data.shorturl) {
      throw new Error(data.errormessage || 'No short URL returned');
    }
    const shortParsed = new URL(data.shorturl);
    if (shortParsed.protocol !== 'https:' && shortParsed.protocol !== 'http:') {
      throw new Error('Invalid short URL protocol');
    }
    return shortParsed.toString();
  } finally {
    clearTimeout(timeoutId);
  }
}

export function buildDefaultWhatsAppWelcome(
  language: 'ar' | 'fr' = 'ar',
  customWelcome?: string
): string {
  const platformUrl = getPublicShareUrl();
  const rawGreeting =
    customWelcome && customWelcome.trim()
      ? replaceLegacyPlatformUrls(customWelcome.trim())
      : language === 'fr'
        ? DEFAULT_WHATSAPP_WELCOME_FR
        : DEFAULT_WHATSAPP_WELCOME_AR;

  if (rawGreeting.includes(platformUrl)) {
    return rawGreeting;
  }

  return language === 'fr'
    ? `${rawGreeting}\n🔗 Lien de la plateforme DARCOM :\n${platformUrl}`
    : `${rawGreeting}\n🔗 رابط المنصة:\n${platformUrl}`;
}

export function buildWhatsAppHref(
  phone: string,
  prefillMessage?: string,
  language: 'ar' | 'fr' = 'ar'
): string {
  const digits = normalizeWhatsAppDigits(phone);
  const platformUrl = getPublicShareUrl();

  let message: string;
  if (prefillMessage && prefillMessage.trim()) {
    const trimmed = replaceLegacyPlatformUrls(prefillMessage.trim());
    if (trimmed.includes(platformUrl)) {
      message = trimmed;
    } else {
      message =
        language === 'fr'
          ? `${trimmed}\n🔗 Lien de la plateforme : ${platformUrl}`
          : `${trimmed}\n🔗 رابط المنصة: ${platformUrl}`;
    }
  } else {
    const savedWelcome = loadPlatformSettings().whatsappWelcomeMessage;
    const effectiveWelcome =
      language === 'fr' && (!savedWelcome || savedWelcome === DEFAULT_WHATSAPP_WELCOME_AR)
        ? DEFAULT_WHATSAPP_WELCOME_FR
        : savedWelcome;
    message = buildDefaultWhatsAppWelcome(language, effectiveWelcome);
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function loadPlatformSettings(): PlatformSettings {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PlatformSettings>;
        const resolvedIcon =
          !parsed.brandIconUrl || parsed.brandIconUrl === LEGACY_BRAND_ICON_URL
            ? DEFAULT_BRAND_ICON_URL
            : parsed.brandIconUrl;
        const resolvedShareUrl = isLegacyPlatformOrigin(parsed.promoShareUrl)
          ? OFFICIAL_PROMO_SHARE_URL
          : parsed.promoShareUrl!.trim();
        const resolvedWelcome = replaceLegacyPlatformUrls(
          parsed.whatsappWelcomeMessage?.trim() || DEFAULT_WHATSAPP_WELCOME_AR
        );
        const legacyWhatsappDigits = normalizeWhatsAppDigits(parsed.whatsappPhone || '');
        const resolvedWhatsappPhone =
          !parsed.whatsappPhone?.trim() || legacyWhatsappDigits === '21698000123'
            ? DEFAULT_PLATFORM_SETTINGS.whatsappPhone
            : parsed.whatsappPhone.trim();
        const resolvedAdImage = parsed.customAdImageUrl?.trim() || DEFAULT_AD_POSTER_URL;
        const rawAdText = parsed.customAdText
          ? replaceLegacyPlatformUrls(parsed.customAdText, resolvedShareUrl)
          : '';
        const resolvedAdText = rawAdText.replace(/wa\.me\/21698000123/gi, 'wa.me/21623647512');
        const resolvedWhatsappShortUrl =
          parsed.whatsappShortUrl && parsed.whatsappShortUrl.toLowerCase().includes('bit.ly')
            ? ''
            : parsed.whatsappShortUrl?.trim() || '';
        const migrated: PlatformSettings = {
          ...DEFAULT_PLATFORM_SETTINGS,
          ...parsed,
          whatsappPhone: resolvedWhatsappPhone,
          whatsappShortUrl: resolvedWhatsappShortUrl,
          whatsappWelcomeMessage: resolvedWelcome,
          promoShareUrl: resolvedShareUrl,
          customAdImageUrl: resolvedAdImage,
          customAdText: resolvedAdText,
          brandIconUrl: resolvedIcon,
        };
        memorySettings = migrated;
        if (
          parsed.whatsappPhone !== resolvedWhatsappPhone ||
          parsed.promoShareUrl !== resolvedShareUrl ||
          parsed.whatsappWelcomeMessage !== resolvedWelcome ||
          parsed.whatsappShortUrl !== resolvedWhatsappShortUrl ||
          parsed.brandIconUrl !== resolvedIcon ||
          parsed.customAdText !== resolvedAdText
        ) {
          window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(migrated));
        }
        return memorySettings;
      }
    }
  } catch {
    // Fallback to memory settings
  }
  return memorySettings;
}

export function savePlatformSettings(settings: PlatformSettings): PlatformSettings {
  const rawShareUrl = settings.promoShareUrl?.trim();
  const normalizedShareUrl =
    rawShareUrl && !/^https?:\/\//i.test(rawShareUrl) ? `https://${rawShareUrl}` : rawShareUrl;
  const resolvedShareUrl = isLegacyPlatformOrigin(normalizedShareUrl)
    ? OFFICIAL_PROMO_SHARE_URL
    : normalizedShareUrl!;
  const sanitized: PlatformSettings = {
    beneficiaryName: settings.beneficiaryName.trim() || DEFAULT_PLATFORM_SETTINGS.beneficiaryName,
    bankRIB: settings.bankRIB.trim() || DEFAULT_PLATFORM_SETTINGS.bankRIB,
    d17Number: settings.d17Number.trim() || DEFAULT_PLATFORM_SETTINGS.d17Number,
    supportPhone: settings.supportPhone.trim() || DEFAULT_PLATFORM_SETTINGS.supportPhone,
    whatsappPhone: settings.whatsappPhone.trim() || DEFAULT_PLATFORM_SETTINGS.whatsappPhone,
    whatsappShortUrl:
      settings.whatsappShortUrl && settings.whatsappShortUrl.toLowerCase().includes('bit.ly')
        ? ''
        : settings.whatsappShortUrl?.trim() || '',
    whatsappWelcomeMessage: replaceLegacyPlatformUrls(
      settings.whatsappWelcomeMessage?.trim() || DEFAULT_WHATSAPP_WELCOME_AR,
      resolvedShareUrl
    ),
    promoShareUrl: resolvedShareUrl,
    customAdImageUrl: settings.customAdImageUrl?.trim() || DEFAULT_AD_POSTER_URL,
    customAdText: settings.customAdText !== undefined ? settings.customAdText : memorySettings.customAdText || '',
    autoDailyAdEnabled: settings.autoDailyAdEnabled !== undefined ? settings.autoDailyAdEnabled : (memorySettings.autoDailyAdEnabled ?? true),
    lastAutoDailyAdDate: settings.lastAutoDailyAdDate !== undefined ? settings.lastAutoDailyAdDate : (memorySettings.lastAutoDailyAdDate ?? ''),
    adminEmail: settings.adminEmail.trim() || DEFAULT_PLATFORM_SETTINGS.adminEmail,
    brandIconUrl: settings.brandIconUrl?.trim() || DEFAULT_BRAND_ICON_URL,
  };
  memorySettings = sanitized;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
    }
  } catch {
    // Keep memory fallback
  }
  return sanitized;
}

export function compressAdImageToDataUrl(file: File, maxDimension = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image result'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.88);
          resolve(compressed || result);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function compressAvatarToDataUrl(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read avatar file'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty avatar result'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        try {
          const minSide = Math.max(1, Math.min(img.width, img.height));
          const sx = Math.floor((img.width - minSide) / 2);
          const sy = Math.floor((img.height - minSide) / 2);
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          let compressed = canvas.toDataURL('image/jpeg', 0.78);
          if (compressed.length > 72000) {
            compressed = canvas.toDataURL('image/jpeg', 0.6);
          }
          resolve(compressed || result);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}
