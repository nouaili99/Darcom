export interface PlatformSettings {
  beneficiaryName: string;
  bankRIB: string;
  d17Number: string;
  supportPhone: string;
  whatsappPhone: string;
  adminEmail: string;
}

const SETTINGS_STORAGE_KEY = 'darcom_platform_settings_v1';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  beneficiaryName: 'DARCOM SARL (داركم)',
  bankRIB: '14 050 0000000000123 45',
  d17Number: '+216 98 000 123',
  supportPhone: '71 000 123',
  whatsappPhone: '+216 98 000 123',
  adminEmail: 'contact@darcom.tn',
};

let memorySettings: PlatformSettings = { ...DEFAULT_PLATFORM_SETTINGS };

export function loadPlatformSettings(): PlatformSettings {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PlatformSettings>;
        memorySettings = {
          ...DEFAULT_PLATFORM_SETTINGS,
          ...parsed,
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
    adminEmail: settings.adminEmail.trim() || DEFAULT_PLATFORM_SETTINGS.adminEmail,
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
