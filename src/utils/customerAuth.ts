import { ContactMethod, TunisianGovernorate } from '../types/marketplace';

export interface CustomerProfile {
  id: string;
  name: string;
  phone: string;
  governorate: TunisianGovernorate;
  username?: string;
  contactMethod?: ContactMethod;
  contactHandle?: string;
}

const CUSTOMER_ACCOUNTS_KEY = 'darcom_customer_accounts_v1';

interface StoredCustomerAccount {
  phoneDigits: string;
  salt: string;
  passwordHash: string;
  customer: CustomerProfile;
}

const memoryCustomerAccounts = new Map<string, StoredCustomerAccount>();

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

async function computeCustomerPasswordHash(password: string, salt: string): Promise<string> {
  const payload = `${salt}:${password}:darcom_cust_v1`;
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

function loadCustomerAccounts(): Record<string, StoredCustomerAccount> {
  const merged: Record<string, StoredCustomerAccount> = {};
  memoryCustomerAccounts.forEach((acc, key) => {
    merged[key] = acc;
  });
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(CUSTOMER_ACCOUNTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, StoredCustomerAccount>;
        return { ...parsed, ...merged };
      }
    }
  } catch {
    // ignore storage errors
  }
  return merged;
}

function saveCustomerAccount(acc: StoredCustomerAccount): void {
  memoryCustomerAccounts.set(acc.phoneDigits, acc);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const existing = loadCustomerAccounts();
      existing[acc.phoneDigits] = acc;
      window.localStorage.setItem(CUSTOMER_ACCOUNTS_KEY, JSON.stringify(existing));
    }
  } catch {
    // ignore storage errors
  }
}

export function normalizeCustomerAuthKey(rawIdentifier: string): string {
  const trimmed = (rawIdentifier || '').trim();
  const digits = trimmed.replace(/\D/g, '');
  if (/^\d{8}$/.test(digits) && !trimmed.includes('@') && !/[a-zA-Z]/.test(trimmed)) {
    return digits;
  }
  return `id:${trimmed.toLowerCase()}`;
}

export async function registerLocalCustomer(
  identifier: string,
  password: string,
  customer: CustomerProfile
): Promise<{ ok: true; customer: CustomerProfile } | { ok: false; reason: 'already_exists' }> {
  const key = normalizeCustomerAuthKey(identifier);
  const accounts = loadCustomerAccounts();
  if (accounts[key]) {
    return { ok: false, reason: 'already_exists' };
  }
  const salt = generateSaltHex();
  const passwordHash = await computeCustomerPasswordHash(password, salt);
  saveCustomerAccount({
    phoneDigits: key,
    salt,
    passwordHash,
    customer,
  });
  return { ok: true, customer };
}

export async function authenticateLocalCustomer(
  identifier: string,
  password: string
): Promise<{ ok: true; customer: CustomerProfile } | { ok: false; reason: 'not_found' | 'invalid_password' }> {
  const key = normalizeCustomerAuthKey(identifier);
  const accounts = loadCustomerAccounts();
  const record = accounts[key];
  if (!record) {
    return { ok: false, reason: 'not_found' };
  }
  const candidate = await computeCustomerPasswordHash(password, record.salt);
  if (!constantTimeEqual(candidate, record.passwordHash)) {
    return { ok: false, reason: 'invalid_password' };
  }
  return { ok: true, customer: record.customer };
}

export function getAllLocalCustomers(): Array<{
  key: string;
  customer: CustomerProfile;
}> {
  const accounts = loadCustomerAccounts();
  return Object.entries(accounts)
    .filter(([, entry]) => Boolean(entry?.customer?.id && entry?.customer?.name))
    .map(([key, entry]) => ({
      key,
      customer: entry.customer,
    }));
}
