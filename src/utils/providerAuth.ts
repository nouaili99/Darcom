import { Provider } from '../types/marketplace';

const PROVIDER_ACCOUNTS_KEY = 'darcom_provider_accounts_v1';

interface StoredProviderAccount {
  phoneDigits: string;
  salt: string;
  passwordHash: string;
  provider: Omit<Provider, 'password'>;
}

const memoryAccounts = new Map<string, StoredProviderAccount>();

export function maskPhoneNumber(_phone?: string): string {
  return '+216 •• ••• •••';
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

async function computePasswordHash(password: string, salt: string): Promise<string> {
  const payload = `${salt}:${password}:darcom_pro_v1`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return bytesToHex(new Uint8Array(digest));
  }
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

function loadAccounts(): Record<string, StoredProviderAccount> {
  const merged: Record<string, StoredProviderAccount> = {};
  memoryAccounts.forEach((acc, key) => {
    merged[key] = acc;
  });
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(PROVIDER_ACCOUNTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, StoredProviderAccount>;
        return { ...parsed, ...merged };
      }
    }
  } catch {
    // ignore storage errors
  }
  return merged;
}

function saveAccount(acc: StoredProviderAccount): void {
  memoryAccounts.set(acc.phoneDigits, acc);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const existing = loadAccounts();
      existing[acc.phoneDigits] = acc;
      window.localStorage.setItem(PROVIDER_ACCOUNTS_KEY, JSON.stringify(existing));
    }
  } catch {
    // ignore storage errors
  }
}

export function normalizeProviderAuthKey(rawIdentifier: string): string {
  const trimmed = (rawIdentifier || '').trim();
  const digits = trimmed.replace(/\D/g, '');
  if (/^\d{8}$/.test(digits) && !trimmed.includes('@') && !/[a-zA-Z]/.test(trimmed)) {
    return digits;
  }
  return `id:${trimmed.toLowerCase()}`;
}

export async function registerLocalProvider(
  identifier: string,
  password: string,
  provider: Provider
): Promise<{ ok: true; provider: Provider } | { ok: false; reason: 'already_exists' }> {
  const key = normalizeProviderAuthKey(identifier);
  const accounts = loadAccounts();
  if (accounts[key]) {
    return { ok: false, reason: 'already_exists' };
  }
  const salt = generateSaltHex();
  const passwordHash = await computePasswordHash(password, salt);
  const { password: _omitted, ...safeProfile } = provider;
  saveAccount({
    phoneDigits: key,
    salt,
    passwordHash,
    provider: safeProfile,
  });
  return { ok: true, provider: safeProfile };
}

export async function authenticateLocalProvider(
  identifier: string,
  password: string
): Promise<{ ok: true; provider: Provider } | { ok: false; reason: 'not_found' | 'invalid_password' }> {
  const key = normalizeProviderAuthKey(identifier);
  const accounts = loadAccounts();
  const record = accounts[key];
  if (!record) {
    return { ok: false, reason: 'not_found' };
  }
  const candidate = await computePasswordHash(password, record.salt);
  if (!constantTimeEqual(candidate, record.passwordHash)) {
    return { ok: false, reason: 'invalid_password' };
  }
  return { ok: true, provider: record.provider };
}

export function getAllLocalProviders(): Array<{
  key: string;
  provider: Omit<Provider, 'password'>;
}> {
  const accounts = loadAccounts();
  return Object.entries(accounts)
    .filter(([, entry]) => Boolean(entry?.provider?.id && entry?.provider?.name))
    .map(([key, entry]) => ({
      key,
      provider: entry.provider,
    }));
}

export function updateLocalProviderAvatar(providerId: string, avatarUrl: string): void {
  const accounts = loadAccounts();
  for (const [, entry] of Object.entries(accounts)) {
    if (entry?.provider?.id === providerId) {
      saveAccount({
        ...entry,
        provider: {
          ...entry.provider,
          avatar: avatarUrl,
        },
      });
      break;
    }
  }
}
