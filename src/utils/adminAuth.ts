const ADMIN_HASH_KEY = 'darcom_admin_hash_v2';
const ADMIN_RECOVERY_KEY = 'darcom_admin_recovery_v2';
const ADMIN_LOCKOUT_KEY = 'darcom_admin_lockout_v2';
const ADMIN_SESSION_KEY = 'darcom_admin_active';
const LEGACY_KEYS = ['darcom_admin_password', 'darcom_admin_custom_pin', 'darcom_admin_unlocked'];

interface SaltedHashRecord {
  salt: string;
  hash: string;
}

interface LockoutRecord {
  attempts: number;
  until: number;
}

// In-memory fallbacks when iframe/privacy settings restrict Web Storage
let memoryHashRecord: SaltedHashRecord | null = null;
let memoryRecoveryRecord: SaltedHashRecord | null = null;
let memoryUnlocked = false;
let memoryLockout: LockoutRecord = { attempts: 0, until: 0 };

export function normalizeAdminPassword(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .trim();
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSaltHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(bytes);
}

async function computeSaltedHash(secret: string, salt: string): Promise<string> {
  const normalized = normalizeAdminPassword(secret);
  const payload = `${salt}:${normalized}:darcom_admin_v2`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(new Uint8Array(digest));
  }
  // Fallback deterministic mixing if SubtleCrypto is unavailable in insecure non-HTTPS test context
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 2654435761);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function readJsonFromStorage<T>(key: string): T | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    }
  } catch {
    // Ignore storage parse error
  }
  return null;
}

function writeJsonToStorage(key: string, value: unknown): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Keep memory fallback active
  }
}

function getLegacyPlaintextPassword(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const legacy = window.localStorage.getItem('darcom_admin_password');
      if (legacy && legacy.trim()) {
        return legacy.trim();
      }
    }
  } catch {
    // Ignore storage error
  }
  return null;
}

function removeLegacyStorage(): void {
  try {
    if (typeof window !== 'undefined') {
      LEGACY_KEYS.forEach((k) => {
        window.localStorage?.removeItem(k);
        window.sessionStorage?.removeItem(k);
      });
    }
  } catch {
    // Ignore storage error
  }
}

function getPasswordRecord(): SaltedHashRecord | null {
  const stored = readJsonFromStorage<SaltedHashRecord>(ADMIN_HASH_KEY);
  if (stored?.salt && stored?.hash) {
    memoryHashRecord = stored;
    return stored;
  }
  return memoryHashRecord;
}

function getRecoveryRecord(): SaltedHashRecord | null {
  const stored = readJsonFromStorage<SaltedHashRecord>(ADMIN_RECOVERY_KEY);
  if (stored?.salt && stored?.hash) {
    memoryRecoveryRecord = stored;
    return stored;
  }
  return memoryRecoveryRecord;
}

export function generateRecoveryKey(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const chars = Array.from(bytes).map((b) => alphabet[b % alphabet.length]);
  return `DARCOM-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

export function hasAdminPassword(): boolean {
  return !!getPasswordRecord() || !!getLegacyPlaintextPassword();
}

export function hasAdminRecoveryKey(): boolean {
  return !!getRecoveryRecord();
}

export async function saveAdminPassword(password: string): Promise<void> {
  const normalized = normalizeAdminPassword(password);
  const salt = generateSaltHex();
  const hash = await computeSaltedHash(normalized, salt);
  const record: SaltedHashRecord = { salt, hash };
  memoryHashRecord = record;
  writeJsonToStorage(ADMIN_HASH_KEY, record);
  removeLegacyStorage();
}

export async function saveAdminRecoveryKey(recoveryKey: string): Promise<void> {
  const normalized = recoveryKey.trim().toUpperCase();
  const salt = generateSaltHex();
  const hash = await computeSaltedHash(normalized, salt);
  const record: SaltedHashRecord = { salt, hash };
  memoryRecoveryRecord = record;
  writeJsonToStorage(ADMIN_RECOVERY_KEY, record);
}

export async function saveAdminCredentials(password: string, recoveryKey?: string): Promise<void> {
  await saveAdminPassword(password);
  if (recoveryKey && recoveryKey.trim()) {
    await saveAdminRecoveryKey(recoveryKey);
  }
}

export async function verifyAdminPassword(input: string): Promise<boolean> {
  const normalized = normalizeAdminPassword(input);
  if (!normalized) return false;

  const record = getPasswordRecord();
  if (record) {
    const candidate = await computeSaltedHash(normalized, record.salt);
    return constantTimeEqual(candidate, record.hash);
  }

  // Transparent one-time migration for legacy plaintext admin password
  const legacy = getLegacyPlaintextPassword();
  if (legacy && constantTimeEqual(normalized, normalizeAdminPassword(legacy))) {
    await saveAdminPassword(normalized);
    return true;
  }

  return false;
}

export async function verifyAdminRecoveryKey(input: string): Promise<boolean> {
  const normalized = input.trim().toUpperCase();
  const record = getRecoveryRecord();
  if (!normalized || !record) return false;
  const candidate = await computeSaltedHash(normalized, record.salt);
  return constantTimeEqual(candidate, record.hash);
}

export function getAdminLockoutRemainingSeconds(): number {
  const stored = readJsonFromStorage<LockoutRecord>(ADMIN_LOCKOUT_KEY) || memoryLockout;
  memoryLockout = stored;
  const diffMs = stored.until - Date.now();
  return diffMs > 0 ? Math.ceil(diffMs / 1000) : 0;
}

export function recordAdminFailedAttempt(): { remainingAttempts: number; lockoutSeconds: number } {
  const current = readJsonFromStorage<LockoutRecord>(ADMIN_LOCKOUT_KEY) || memoryLockout;
  if (current.until > Date.now()) {
    return {
      remainingAttempts: 0,
      lockoutSeconds: Math.ceil((current.until - Date.now()) / 1000),
    };
  }

  const nextAttempts = (current.attempts || 0) + 1;
  if (nextAttempts >= 3) {
    const next: LockoutRecord = { attempts: 0, until: Date.now() + 60_000 };
    memoryLockout = next;
    writeJsonToStorage(ADMIN_LOCKOUT_KEY, next);
    return { remainingAttempts: 0, lockoutSeconds: 60 };
  }

  const next: LockoutRecord = { attempts: nextAttempts, until: 0 };
  memoryLockout = next;
  writeJsonToStorage(ADMIN_LOCKOUT_KEY, next);
  return { remainingAttempts: 3 - nextAttempts, lockoutSeconds: 0 };
}

export function resetAdminFailedAttempts(): void {
  memoryLockout = { attempts: 0, until: 0 };
  writeJsonToStorage(ADMIN_LOCKOUT_KEY, memoryLockout);
}

export function isAdminSessionUnlocked(): boolean {
  if (memoryUnlocked) return true;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
    }
  } catch {
    // Ignore storage error
  }
  return false;
}

export function setAdminSessionUnlocked(unlocked: boolean): void {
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
    // Ignore storage error
  }
}
