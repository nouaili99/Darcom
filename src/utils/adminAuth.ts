const ADMIN_PASSWORD_KEY = 'darcom_admin_password';
const ADMIN_SESSION_KEY = 'darcom_admin_active';
const LEGACY_KEYS = ['darcom_admin_custom_pin', 'darcom_admin_unlocked'];

// In-memory fallbacks when iframe/privacy settings block Web Storage
let memoryPassword = '';
let memoryUnlocked = false;
let legacyCleaned = false;

function cleanupLegacyStorage(): void {
  if (legacyCleaned || typeof window === 'undefined') return;
  legacyCleaned = true;
  try {
    LEGACY_KEYS.forEach((key) => {
      window.localStorage?.removeItem(key);
      window.sessionStorage?.removeItem(key);
    });
  } catch {
    // Ignore storage errors
  }
}

export function normalizeAdminPassword(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .trim();
}

export function hasAdminPassword(): boolean {
  return getAdminPassword().length > 0;
}

export function getAdminPassword(): string {
  cleanupLegacyStorage();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(ADMIN_PASSWORD_KEY);
      if (stored && stored.trim()) {
        return stored.trim();
      }
    }
  } catch {
    // Fallback to memory
  }
  return memoryPassword;
}

export function saveAdminPassword(password: string): string {
  cleanupLegacyStorage();
  const normalized = normalizeAdminPassword(password);
  memoryPassword = normalized;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ADMIN_PASSWORD_KEY, normalized);
    }
  } catch {
    // Keep memory fallback active
  }
  return normalized;
}

export function clearAdminPassword(): void {
  cleanupLegacyStorage();
  memoryPassword = '';
  memoryUnlocked = false;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage?.removeItem(ADMIN_PASSWORD_KEY);
      window.sessionStorage?.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function verifyAdminPassword(input: string): boolean {
  const saved = getAdminPassword();
  if (!saved) return false;
  return normalizeAdminPassword(input) === saved;
}

export function isAdminSessionUnlocked(): boolean {
  cleanupLegacyStorage();
  if (memoryUnlocked) return true;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    }
  } catch {
    // Ignore storage errors
  }
  return false;
}

export function setAdminSessionUnlocked(unlocked: boolean): void {
  cleanupLegacyStorage();
  memoryUnlocked = unlocked;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (unlocked) {
        window.sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
      } else {
        window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
      }
    }
  } catch {
    // Ignore storage errors
  }
}
