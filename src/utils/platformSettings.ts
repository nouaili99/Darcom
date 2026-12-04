export interface Icon3DOption {
  id: string;
  number: number;
  url: string;
  title: { ar: string; fr: string };
  description: { ar: string; fr: string };
}

export const DEFAULT_BRAND_ICON_URL = '/src/assets/images/darcom_icon_minimal_1796403229334.jpg';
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
  whatsappWelcomeMessage?: string;
  adminEmail: string;
  brandIconUrl?: string;
}

const SETTINGS_STORAGE_KEY = 'darcom_platform_settings_v1';

export const DEFAULT_WHATSAPP_WELCOME_AR =
  'مرحباً بكم في منصة داركم DARCOM 🏠✨ أهلاً وسهلاً بك، يسعدنا تواصلك معنا واستضافتك لخدمات المنازل والمقاولات في تونس.';

export const DEFAULT_WHATSAPP_WELCOME_FR =
  'Bonjour et bienvenue sur DARCOM Tunisie 🏠✨ Nous sommes ravis de vous accueillir et de vous accompagner pour vos travaux et services à domicile.';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  beneficiaryName: 'DARCOM SARL (داركم)',
  bankRIB: '14 050 0000000000123 45',
  d17Number: '+216 98 000 123',
  supportPhone: '+216 98 000 123',
  whatsappPhone: '+216 98 000 123',
  whatsappWelcomeMessage: DEFAULT_WHATSAPP_WELCOME_AR,
  adminEmail: 'contact@darcom.tn',
  brandIconUrl: DEFAULT_BRAND_ICON_URL,
};

export const PUBLIC_SHARE_APP_URL =
  'https://ais-pre-jubrbme5kfup2mfb7xhgly-214489662090.europe-west1.run.app';

export function getPublicShareOrigin(): string {
  if (typeof window === 'undefined') return PUBLIC_SHARE_APP_URL;
  const origin = window.location.origin;
  if (origin.includes('://ais-dev-')) {
    return origin.replace('://ais-dev-', '://ais-pre-');
  }
  return origin;
}

export function getPublicShareUrl(pathOrQuery = ''): string {
  const base = getPublicShareOrigin();
  if (!pathOrQuery) return `${base}/`;
  if (pathOrQuery.startsWith('http://') || pathOrQuery.startsWith('https://')) {
    return pathOrQuery.includes('://ais-dev-')
      ? pathOrQuery.replace('://ais-dev-', '://ais-pre-')
      : pathOrQuery;
  }
  if (pathOrQuery.startsWith('?')) {
    return `${base}/${pathOrQuery}`;
  }
  const normalized = pathOrQuery.startsWith('/') ? pathOrQuery : `/${pathOrQuery}`;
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
  return digits || '21698000123';
}

export function buildDefaultWhatsAppWelcome(
  language: 'ar' | 'fr' = 'ar',
  customWelcome?: string
): string {
  const platformUrl = getPublicShareUrl();
  const greeting =
    customWelcome && customWelcome.trim()
      ? customWelcome.trim()
      : language === 'fr'
        ? DEFAULT_WHATSAPP_WELCOME_FR
        : DEFAULT_WHATSAPP_WELCOME_AR;

  if (greeting.includes(platformUrl)) {
    return greeting;
  }

  return language === 'fr'
    ? `${greeting}\n🔗 Lien de la plateforme DARCOM :\n${platformUrl}`
    : `${greeting}\n🔗 رابط المنصة:\n${platformUrl}`;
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
    const trimmed = prefillMessage.trim();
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

let memorySettings: PlatformSettings = { ...DEFAULT_PLATFORM_SETTINGS };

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
        memorySettings = {
          ...DEFAULT_PLATFORM_SETTINGS,
          ...parsed,
          whatsappWelcomeMessage:
            parsed.whatsappWelcomeMessage?.trim() || DEFAULT_WHATSAPP_WELCOME_AR,
          brandIconUrl: resolvedIcon,
        };
        return memorySettings;
      }
    }
  } catch {
    // Fallback to memory settings
  }
  return memorySettings;
}

export function savePlatformSettings(settings: PlatformSettings): PlatformSettings {
  const sanitized: PlatformSettings = {
    beneficiaryName: settings.beneficiaryName.trim() || DEFAULT_PLATFORM_SETTINGS.beneficiaryName,
    bankRIB: settings.bankRIB.trim() || DEFAULT_PLATFORM_SETTINGS.bankRIB,
    d17Number: settings.d17Number.trim() || DEFAULT_PLATFORM_SETTINGS.d17Number,
    supportPhone: settings.supportPhone.trim() || DEFAULT_PLATFORM_SETTINGS.supportPhone,
    whatsappPhone: settings.whatsappPhone.trim() || DEFAULT_PLATFORM_SETTINGS.whatsappPhone,
    whatsappWelcomeMessage:
      settings.whatsappWelcomeMessage?.trim() || DEFAULT_WHATSAPP_WELCOME_AR,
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
