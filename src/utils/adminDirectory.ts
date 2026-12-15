import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  deleteDoc,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  CategoryId,
  ContactMethod,
  Language,
  Provider,
  ServiceTrack,
  TunisianGovernorate,
} from '../types/marketplace';
import { MOCK_CATEGORIES } from '../data/mockData';
import { LOCAL_PROMO_ASSETS } from './promoStorage';
import { SHARED_PLATFORM_APP_URL } from './platformSettings';
import { getAllLocalProviders, registerLocalProvider } from './providerAuth';
import { CustomerProfile, getAllLocalCustomers, registerLocalCustomer } from './customerAuth';
import { AUTHORIZED_ADMIN_EMAIL, isAuthorizedAdminUser } from './visitorAnalytics';
import { notifyAdminPushEvent } from './adminAlerts';

export const ALLOWED_GOVERNORATES: TunisianGovernorate[] = [
  'Tunis',
  'Ariana',
  'Ben Arous',
  'Manouba',
  'Nabeul',
  'Sousse',
  'Sfax',
  'Bizerte',
  'Monastir',
  'Mahdia',
  'Gabes',
];

export const ALLOWED_CATEGORIES: CategoryId[] = [
  'plumbing',
  'electricity',
  'hvac',
  'tiling_painting',
  'waterproofing',
  'carpentry',
  'metalwork',
  'landscaping',
  'gros_oeuvre',
  'finition',
  'renovation_complete',
  'interior_design',
];

export interface AdminProviderRecord {
  id: string;
  name: string;
  phone: string;
  contactMethod?: ContactMethod;
  contactHandle?: string;
  governorate: TunisianGovernorate;
  categoryId: CategoryId;
  track: ServiceTrack;
  isVerified: boolean;
  isAvailableNow: boolean;
  welcomeBonusTND: number;
  notes: string;
  registeredByAdminEmail: string;
  createdAtMs: number;
  avatarUrl?: string;
  source?: 'admin' | 'self' | 'local';
  syncedToCloud?: boolean;
}

export interface AdminCustomerRecord {
  id: string;
  name: string;
  phone: string;
  contactMethod?: ContactMethod;
  contactHandle?: string;
  governorate: TunisianGovernorate;
  notes: string;
  registeredByAdminEmail: string;
  createdAtMs: number;
  source?: 'admin' | 'self' | 'local';
  syncedToCloud?: boolean;
}

const LOCAL_ADMIN_PROVIDERS_KEY = 'darcom_admin_directory_providers_v1';
const LOCAL_ADMIN_CUSTOMERS_KEY = 'darcom_admin_directory_customers_v1';

export function sanitizeGovernorate(val?: string | null): TunisianGovernorate {
  if (val && ALLOWED_GOVERNORATES.includes(val as TunisianGovernorate)) {
    return val as TunisianGovernorate;
  }
  return 'Tunis';
}

export function sanitizeCategory(val?: string | null): CategoryId {
  if (val && ALLOWED_CATEGORIES.includes(val as CategoryId)) {
    return val as CategoryId;
  }
  return 'plumbing';
}

export function sanitizeContactMethod(val?: unknown): ContactMethod {
  if (
    val === 'in_app_chat' ||
    val === 'telegram' ||
    val === 'email' ||
    val === 'phone'
  ) {
    return val;
  }
  return 'in_app_chat';
}

export function sanitizeAvatarUrl(val?: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed || trimmed === LOCAL_PROMO_ASSETS.avatar || trimmed.length > 78000) {
    return undefined;
  }
  if (
    /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) ||
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return undefined;
}

export function normalizeTunisianDigits(rawPhone: string): string {
  let digits = (rawPhone || '').replace(/\D/g, '');
  if (digits.startsWith('00216')) digits = digits.slice(5);
  else if (digits.startsWith('216') && digits.length > 8) digits = digits.slice(3);
  return digits.slice(0, 8);
}

export function formatTunisianPhone(digits8: string): string {
  const clean = digits8.replace(/\D/g, '').slice(0, 8);
  if (clean.length !== 8) return clean;
  return `+216 ${clean.slice(0, 2)} ${clean.slice(2, 5)} ${clean.slice(5, 8)}`;
}

export function generateSimpleNumericPin(length = 6): string {
  const digits: number[] = [];
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(length);
    crypto.getRandomValues(arr);
    for (let i = 0; i < length; i++) {
      digits.push(arr[i] % 10);
    }
  } else {
    for (let i = 0; i < length; i++) {
      digits.push(Math.floor(Math.random() * 10));
    }
  }
  return digits.join('');
}

export function buildDirectRegistrationUrl(
  role: 'provider' | 'customer',
  prefill?: {
    name?: string;
    governorate?: TunisianGovernorate;
    categoryId?: CategoryId;
  }
): string {
  let origin = SHARED_PLATFORM_APP_URL;
  try {
    if (
      typeof window !== 'undefined' &&
      window.location?.origin &&
      !window.location.origin.includes('localhost') &&
      !window.location.origin.includes('127.0.0.1') &&
      !window.location.origin.includes('ais-dev-') &&
      !window.location.origin.includes('ais-pre-')
    ) {
      origin = window.location.origin;
    }
  } catch {
    origin = SHARED_PLATFORM_APP_URL;
  }

  const url = new URL(origin);
  url.searchParams.set('register', role);
  if (prefill?.name && prefill.name.trim()) {
    url.searchParams.set('name', prefill.name.trim().slice(0, 80));
  }
  if (prefill?.governorate && ALLOWED_GOVERNORATES.includes(prefill.governorate)) {
    url.searchParams.set('gov', prefill.governorate);
  }
  if (
    role === 'provider' &&
    prefill?.categoryId &&
    ALLOWED_CATEGORIES.includes(prefill.categoryId)
  ) {
    url.searchParams.set('cat', prefill.categoryId);
  }
  return url.toString();
}

export function buildWhatsAppInviteHref(
  phoneDigitsOrFull: string,
  role: 'provider' | 'customer',
  personName: string,
  registrationUrl: string,
  language: Language = 'ar',
  tempPin?: string
): string {
  const digits = normalizeTunisianDigits(phoneDigitsOrFull);
  const waTarget = digits.length === 8 ? `https://wa.me/216${digits}` : 'https://wa.me/';
  const pinLineAr = tempPin ? `\n🔑 رمز الدخول المقترح: ${tempPin}` : '';
  const pinLineFr = tempPin ? `\n🔑 Code d’accès suggéré : ${tempPin}` : '';

  const text =
    language === 'ar'
      ? role === 'provider'
        ? `مرحباً ${personName} 👋\nتم تسجيلك في منصة داركم DARCOM كمهني معتمد في تونس 🛠️✨\n🔗 رابط التسجيل وتفعيل حسابك المباشر:\n${registrationUrl}${pinLineAr}\nيسعدنا انضمامك معنا!`
        : `مرحباً ${personName} 👋\nتم تسجيلك في منصة داركم DARCOM لطلب خدمات المنزل والبناء 🏠✨\n🔗 رابط حسابك والتسجيل المباشر:\n${registrationUrl}${pinLineAr}\nأهلاً وسهلاً بك في داركم!`
      : role === 'provider'
        ? `Bonjour ${personName} 👋\nVous êtes pré-inscrit sur DARCOM Tunisie en tant que professionnel 🛠️✨\n🔗 Lien direct d’inscription :\n${registrationUrl}${pinLineFr}`
        : `Bonjour ${personName} 👋\nVous êtes inscrit sur DARCOM Tunisie pour vos services à domicile 🏠✨\n🔗 Lien direct d’accès :\n${registrationUrl}${pinLineFr}`;

  return `${waTarget}?text=${encodeURIComponent(text)}`;
}

function loadLocalFallback<T>(key: string): T[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function saveLocalFallback<T>(key: string, items: T[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(items.slice(0, 300)));
  } catch {
    // ignore storage errors
  }
}

export function mapRecordToMarketplaceProvider(rec: {
  id: string;
  name: string;
  governorate: TunisianGovernorate;
  categoryId: CategoryId;
  track: ServiceTrack;
  isVerified: boolean;
  isAvailableNow: boolean;
  contactMethod?: ContactMethod;
  bioAr?: string;
  bioFr?: string;
  welcomeBonusTND?: number;
  avatarUrl?: string;
}): Provider {
  const catMeta = MOCK_CATEGORIES.find((c) => c.id === rec.categoryId);
  return {
    id: rec.id,
    name: rec.name,
    avatar: sanitizeAvatarUrl(rec.avatarUrl) || LOCAL_PROMO_ASSETS.avatar,
    phone: '+216 •• ••• •••',
    contactMethod: rec.contactMethod || 'in_app_chat',
    governorate: rec.governorate,
    categories: [rec.categoryId],
    track: rec.track,
    isVerified: rec.isVerified,
    isAvailableNow: rec.isAvailableNow,
    isBoosted: false,
    kpis: {
      avgResponseMinutes: 12,
      punctualityRate: 97,
      completedJobsCount: 0,
      rating: 5.0,
    },
    bio: {
      ar:
        rec.bioAr ||
        `مهني معتمد في اختصاص ${catMeta?.name.ar || 'الخدمات المنزلية'} بولاية ${rec.governorate}.`,
      fr:
        rec.bioFr ||
        `Professionnel qualifié (${catMeta?.name.fr || 'Services'}) — ${rec.governorate}.`,
    },
    portfolio: [],
    leadCredits: 10,
    walletBalanceTND: rec.welcomeBonusTND ?? 20,
    tier: 'free',
    falseCancellationFlagsCount: 0,
  };
}

const LEGACY_DUMMY_USER_IDS = new Set(['prov-1', 'cust-1', 'cust-2']);

function mergeProviderRecords(lists: AdminProviderRecord[][]): AdminProviderRecord[] {
  const byId = new Map<string, AdminProviderRecord>();
  for (const list of lists) {
    for (const item of list) {
      if (!item?.id || !item?.name?.trim() || LEGACY_DUMMY_USER_IDS.has(item.id)) continue;
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, item);
      } else {
        byId.set(item.id, {
          ...existing,
          ...item,
          phone: item.phone || existing.phone || '',
          contactHandle: item.contactHandle || existing.contactHandle,
          contactMethod: item.contactMethod || existing.contactMethod,
          avatarUrl: sanitizeAvatarUrl(item.avatarUrl) || sanitizeAvatarUrl(existing.avatarUrl),
          notes: item.notes || existing.notes || '',
          syncedToCloud: Boolean(existing.syncedToCloud || item.syncedToCloud),
          isVerified: Boolean(existing.isVerified || item.isVerified),
        });
      }
    }
  }
  return Array.from(byId.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

function mergeCustomerRecords(lists: AdminCustomerRecord[][]): AdminCustomerRecord[] {
  const byId = new Map<string, AdminCustomerRecord>();
  for (const list of lists) {
    for (const item of list) {
      if (!item?.id || !item?.name?.trim() || LEGACY_DUMMY_USER_IDS.has(item.id)) continue;
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, item);
      } else {
        byId.set(item.id, {
          ...existing,
          ...item,
          phone: item.phone || existing.phone || '',
          contactHandle: item.contactHandle || existing.contactHandle,
          contactMethod: item.contactMethod || existing.contactMethod,
          notes: item.notes || existing.notes || '',
          syncedToCloud: Boolean(existing.syncedToCloud || item.syncedToCloud),
        });
      }
    }
  }
  return Array.from(byId.values()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

export function getLocalDirectorySnapshot(): {
  providers: AdminProviderRecord[];
  customers: AdminCustomerRecord[];
} {
  const cachedProviders = loadLocalFallback<AdminProviderRecord>(LOCAL_ADMIN_PROVIDERS_KEY).map(
    (p) => ({
      ...p,
      source: p.source || (p.syncedToCloud === false ? 'local' : 'admin'),
    })
  );

  const localAccountProviders: AdminProviderRecord[] = getAllLocalProviders().map(
    ({ key, provider }) => {
      const catId = sanitizeCategory(provider.categories?.[0]);
      const gov = sanitizeGovernorate(provider.governorate);
      const handle =
        provider.contactHandle ||
        (key.startsWith('id:') ? key.slice(3) : '') ||
        undefined;
      return {
        id: provider.id,
        name: provider.name,
        phone: provider.phone || '',
        contactMethod: provider.contactMethod || 'in_app_chat',
        contactHandle: handle,
        governorate: gov,
        categoryId: catId,
        track: provider.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range',
        isVerified: Boolean(provider.isVerified),
        isAvailableNow: provider.isAvailableNow !== false,
        welcomeBonusTND: Number(provider.walletBalanceTND ?? 20),
        notes: 'تسجيل عبر التطبيق على هذا الجهاز',
        registeredByAdminEmail: '',
        createdAtMs: Date.now(),
        avatarUrl: sanitizeAvatarUrl(provider.avatar),
        source: 'local',
        syncedToCloud: false,
      };
    }
  );

  const cachedCustomers = loadLocalFallback<AdminCustomerRecord>(LOCAL_ADMIN_CUSTOMERS_KEY).map(
    (c) => ({
      ...c,
      source: c.source || (c.syncedToCloud === false ? 'local' : 'admin'),
    })
  );

  const localAccountCustomers: AdminCustomerRecord[] = getAllLocalCustomers().map(
    ({ key, customer }) => ({
      id: customer.id,
      name: customer.name,
      phone: customer.phone || '',
      contactMethod: customer.contactMethod || 'in_app_chat',
      contactHandle:
        customer.contactHandle ||
        customer.username ||
        (key.startsWith('id:') ? key.slice(3) : '') ||
        undefined,
      governorate: sanitizeGovernorate(customer.governorate),
      notes: 'تسجيل عبر التطبيق على هذا الجهاز',
      registeredByAdminEmail: '',
      createdAtMs: Date.now(),
      source: 'local',
      syncedToCloud: false,
    })
  );

  return {
    providers: mergeProviderRecords([localAccountProviders, cachedProviders]),
    customers: mergeCustomerRecords([localAccountCustomers, cachedCustomers]),
  };
}

export async function saveSelfRegisteredProviderToCloud(
  provider: Provider,
  authIdentifier: string
): Promise<boolean> {
  const safeId = /^[a-zA-Z0-9_-]{4,64}$/.test(provider.id)
    ? provider.id
    : `prov_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanName = (provider.name || '').trim().slice(0, 80);
  if (cleanName.length < 2) return false;

  const governorate = sanitizeGovernorate(provider.governorate);
  const categoryId = sanitizeCategory(provider.categories?.[0]);
  const catMeta = MOCK_CATEGORIES.find((c) => c.id === categoryId);
  const track: ServiceTrack =
    provider.track === 'inspection_quote'
      ? 'inspection_quote'
      : catMeta?.track || 'estimated_range';
  const contactMethod = sanitizeContactMethod(provider.contactMethod);
  const contactInfo = (
    provider.phone ||
    provider.contactHandle ||
    authIdentifier ||
    'مراسلة داخلية'
  )
    .trim()
    .slice(0, 120);

  const bioAr = `مهني مسجّل في اختصاص ${catMeta?.name.ar || 'الخدمات المنزلية'} بولاية ${governorate}.`.slice(
    0,
    240
  );
  const bioFr = `Professionnel inscrit (${catMeta?.name.fr || 'Services'}) — ${governorate}.`.slice(
    0,
    240
  );

  const cleanAvatarUrl = sanitizeAvatarUrl(provider.avatar);

  let savedToCloud = false;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'public_providers', safeId), {
      id: safeId,
      name: cleanName,
      governorate,
      categoryId,
      track,
      isVerified: false,
      isAvailableNow: true,
      bioAr,
      bioFr,
      contactMethod,
      source: 'self',
      ...(cleanAvatarUrl ? { avatarUrl: cleanAvatarUrl } : {}),
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'self_registrations', safeId), {
      id: safeId,
      role: 'provider',
      name: cleanName,
      governorate,
      categoryId,
      track,
      contactMethod,
      contactInfo,
      welcomeBonusTND: Math.min(10000, Math.max(0, Number(provider.walletBalanceTND) || 20)),
      ...(cleanAvatarUrl ? { avatarUrl: cleanAvatarUrl } : {}),
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    savedToCloud = true;
  } catch {
    savedToCloud = false;
  }

  const localRecord: AdminProviderRecord = {
    id: safeId,
    name: cleanName,
    phone: provider.phone || '',
    contactMethod,
    contactHandle: contactInfo,
    governorate,
    categoryId,
    track,
    isVerified: false,
    isAvailableNow: true,
    welcomeBonusTND: Number(provider.walletBalanceTND ?? 20),
    notes: savedToCloud
      ? 'تسجيل ذاتي مباشر · محفوظ في السحابة'
      : 'تسجيل ذاتي · محفوظ محلياً',
    registeredByAdminEmail: '',
    createdAtMs: Date.now(),
    avatarUrl: cleanAvatarUrl,
    source: 'self',
    syncedToCloud: savedToCloud,
  };
  const prevLocal = loadLocalFallback<AdminProviderRecord>(LOCAL_ADMIN_PROVIDERS_KEY);
  saveLocalFallback(
    LOCAL_ADMIN_PROVIDERS_KEY,
    mergeProviderRecords([prevLocal, [localRecord]])
  );
  void notifyAdminPushEvent({
    kind: 'new_provider',
    headline: `👷 حرفي جديد سجّل في داركم: ${cleanName}`,
    details: `الاختصاص: ${catMeta?.name.ar || categoryId} · الولاية: ${governorate}`,
  });
  return savedToCloud;
}

export async function saveSelfRegisteredCustomerToCloud(
  customer: CustomerProfile,
  authIdentifier: string
): Promise<boolean> {
  const safeId = /^[a-zA-Z0-9_-]{4,64}$/.test(customer.id)
    ? customer.id
    : `cust_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanName = (customer.name || '').trim().slice(0, 80);
  if (cleanName.length < 2) return false;

  const governorate = sanitizeGovernorate(customer.governorate);
  const contactMethod = sanitizeContactMethod(customer.contactMethod);
  const contactInfo = (
    customer.phone ||
    customer.contactHandle ||
    customer.username ||
    authIdentifier ||
    'مراسلة داخلية'
  )
    .trim()
    .slice(0, 120);

  let savedToCloud = false;
  try {
    await setDoc(doc(db, 'self_registrations', safeId), {
      id: safeId,
      role: 'customer',
      name: cleanName,
      governorate,
      contactMethod,
      contactInfo,
      createdAt: serverTimestamp(),
    });
    savedToCloud = true;
  } catch {
    savedToCloud = false;
  }

  const localRecord: AdminCustomerRecord = {
    id: safeId,
    name: cleanName,
    phone: customer.phone || '',
    contactMethod,
    contactHandle: contactInfo,
    governorate,
    notes: savedToCloud
      ? 'تسجيل ذاتي مباشر · محفوظ في السحابة'
      : 'تسجيل ذاتي · محفوظ محلياً',
    registeredByAdminEmail: '',
    createdAtMs: Date.now(),
    source: 'self',
    syncedToCloud: savedToCloud,
  };
  const prevLocal = loadLocalFallback<AdminCustomerRecord>(LOCAL_ADMIN_CUSTOMERS_KEY);
  saveLocalFallback(
    LOCAL_ADMIN_CUSTOMERS_KEY,
    mergeCustomerRecords([prevLocal, [localRecord]])
  );
  void notifyAdminPushEvent({
    kind: 'new_customer',
    headline: `🏠 حريف جديد سجّل في داركم: ${cleanName}`,
    details: `الولاية: ${governorate}`,
  });
  return savedToCloud;
}

export async function fetchPublicDirectoryProviders(): Promise<Provider[]> {
  try {
    const q = query(
      collection(db, 'public_providers'),
      where('isAvailableNow', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    const results: Provider[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      const id = String(data.id || docSnap.id);
      const name = String(data.name || '').trim();
      if (!name) return;
      const governorate = sanitizeGovernorate(String(data.governorate || ''));
      const categoryId = sanitizeCategory(String(data.categoryId || ''));
      const track: ServiceTrack =
        data.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range';
      results.push(
        mapRecordToMarketplaceProvider({
          id,
          name,
          governorate,
          categoryId,
          track,
          isVerified: Boolean(data.isVerified),
          isAvailableNow: Boolean(data.isAvailableNow),
          contactMethod: sanitizeContactMethod(data.contactMethod),
          bioAr: typeof data.bioAr === 'string' ? data.bioAr : undefined,
          bioFr: typeof data.bioFr === 'string' ? data.bioFr : undefined,
          avatarUrl: sanitizeAvatarUrl(data.avatarUrl),
        })
      );
    });
    return results;
  } catch {
    const localSnapshot = getLocalDirectorySnapshot();
    return localSnapshot.providers
      .filter((p) => p.isAvailableNow)
      .map(mapRecordToMarketplaceProvider);
  }
}

export async function fetchPublicAndLocalDirectoryProviders(): Promise<{
  providers: AdminProviderRecord[];
  customers: AdminCustomerRecord[];
}> {
  const localSnapshot = getLocalDirectorySnapshot();
  const cloudPublic: AdminProviderRecord[] = [];
  try {
    const q = query(
      collection(db, 'public_providers'),
      where('isAvailableNow', 'in', [true, false]),
      limit(150)
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const createdField = data.createdAt;
      const name = String(data.name || '').trim();
      if (!name) return;
      cloudPublic.push({
        id: String(data.id || d.id),
        name,
        phone: '',
        contactMethod: sanitizeContactMethod(data.contactMethod),
        governorate: sanitizeGovernorate(String(data.governorate || '')),
        categoryId: sanitizeCategory(String(data.categoryId || '')),
        track: data.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range',
        isVerified: Boolean(data.isVerified),
        isAvailableNow: Boolean(data.isAvailableNow),
        welcomeBonusTND: 20,
        notes: data.source === 'self' ? 'مسجل ذاتياً في السحابة' : 'مسجل في السحابة',
        registeredByAdminEmail: '',
        createdAtMs: createdField instanceof Timestamp ? createdField.toMillis() : Date.now(),
        avatarUrl: sanitizeAvatarUrl(data.avatarUrl),
        source: data.source === 'self' ? 'self' : 'admin',
        syncedToCloud: true,
      });
    });
  } catch {
    // fallback gracefully to local snapshot
  }

  return {
    providers: mergeProviderRecords([localSnapshot.providers, cloudPublic]),
    customers: localSnapshot.customers,
  };
}

export async function fetchAdminDirectory(): Promise<{
  providers: AdminProviderRecord[];
  customers: AdminCustomerRecord[];
}> {
  if (!auth.currentUser) {
    throw new Error('Admin authentication required');
  }

  try {
    const [adminProvSnap, adminCustSnap, selfRegSettled, pubProvSettled] =
      await Promise.all([
        getDocs(query(collection(db, 'admin_providers'), orderBy('createdAt', 'desc'), limit(150))),
        getDocs(query(collection(db, 'admin_customers'), orderBy('createdAt', 'desc'), limit(150))),
        getDocs(query(collection(db, 'self_registrations'), orderBy('createdAt', 'desc'), limit(200))).catch(() => null),
        getDocs(query(collection(db, 'public_providers'), where('isAvailableNow', 'in', [true, false]), limit(150))).catch(() => null),
      ]);

    const adminProviders: AdminProviderRecord[] = [];
    adminProvSnap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const createdField = data.createdAt;
      adminProviders.push({
        id: String(data.id || d.id),
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        contactMethod: data.contactMethod ? sanitizeContactMethod(data.contactMethod) : undefined,
        contactHandle: typeof data.contactHandle === 'string' ? data.contactHandle : undefined,
        governorate: sanitizeGovernorate(String(data.governorate || '')),
        categoryId: sanitizeCategory(String(data.categoryId || '')),
        track: data.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range',
        isVerified: Boolean(data.isVerified),
        isAvailableNow: Boolean(data.isAvailableNow),
        welcomeBonusTND: Number(data.welcomeBonusTND ?? 20),
        notes: String(data.notes || ''),
        registeredByAdminEmail: String(data.registeredByAdminEmail || AUTHORIZED_ADMIN_EMAIL),
        createdAtMs: createdField instanceof Timestamp ? createdField.toMillis() : Date.now(),
        avatarUrl: sanitizeAvatarUrl(data.avatarUrl),
        source: 'admin',
        syncedToCloud: true,
      });
    });

    const selfProviders: AdminProviderRecord[] = [];
    const selfCustomers: AdminCustomerRecord[] = [];
    selfRegSettled?.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const createdField = data.createdAt;
      const contactInfo = String(data.contactInfo || '');
      const digits = normalizeTunisianDigits(contactInfo);
      if (data.role === 'customer') {
        selfCustomers.push({
          id: String(data.id || d.id),
          name: String(data.name || ''),
          phone: digits.length === 8 ? formatTunisianPhone(digits) : '',
          contactMethod: sanitizeContactMethod(data.contactMethod),
          contactHandle: contactInfo,
          governorate: sanitizeGovernorate(String(data.governorate || '')),
          notes: 'تسجيل ذاتي عبر المنصة',
          registeredByAdminEmail: '',
          createdAtMs: createdField instanceof Timestamp ? createdField.toMillis() : Date.now(),
          source: 'self',
          syncedToCloud: true,
        });
      } else {
        selfProviders.push({
          id: String(data.id || d.id),
          name: String(data.name || ''),
          phone: digits.length === 8 ? formatTunisianPhone(digits) : '',
          contactMethod: sanitizeContactMethod(data.contactMethod),
          contactHandle: contactInfo,
          governorate: sanitizeGovernorate(String(data.governorate || '')),
          categoryId: sanitizeCategory(String(data.categoryId || '')),
          track: data.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range',
          isVerified: false,
          isAvailableNow: true,
          welcomeBonusTND: Number(data.welcomeBonusTND ?? 20),
          notes: 'تسجيل ذاتي عبر المنصة',
          registeredByAdminEmail: '',
          createdAtMs: createdField instanceof Timestamp ? createdField.toMillis() : Date.now(),
          avatarUrl: sanitizeAvatarUrl(data.avatarUrl),
          source: 'self',
          syncedToCloud: true,
        });
      }
    });

    const publicFallbackProviders: AdminProviderRecord[] = [];
    pubProvSettled?.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const createdField = data.createdAt;
      publicFallbackProviders.push({
        id: String(data.id || d.id),
        name: String(data.name || ''),
        phone: '',
        contactMethod: data.contactMethod ? sanitizeContactMethod(data.contactMethod) : undefined,
        governorate: sanitizeGovernorate(String(data.governorate || '')),
        categoryId: sanitizeCategory(String(data.categoryId || '')),
        track: data.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range',
        isVerified: Boolean(data.isVerified),
        isAvailableNow: Boolean(data.isAvailableNow),
        welcomeBonusTND: 20,
        notes: data.source === 'self' ? 'مسجل ذاتياً في السوق' : 'دليل السوق العام',
        registeredByAdminEmail: '',
        createdAtMs: createdField instanceof Timestamp ? createdField.toMillis() : Date.now(),
        avatarUrl: sanitizeAvatarUrl(data.avatarUrl),
        source: data.source === 'self' ? 'self' : 'admin',
        syncedToCloud: true,
      });
    });

    const adminCustomers: AdminCustomerRecord[] = [];
    adminCustSnap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const createdField = data.createdAt;
      adminCustomers.push({
        id: String(data.id || d.id),
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        contactMethod: data.contactMethod ? sanitizeContactMethod(data.contactMethod) : undefined,
        contactHandle: typeof data.contactHandle === 'string' ? data.contactHandle : undefined,
        governorate: sanitizeGovernorate(String(data.governorate || '')),
        notes: String(data.notes || ''),
        registeredByAdminEmail: String(data.registeredByAdminEmail || AUTHORIZED_ADMIN_EMAIL),
        createdAtMs: createdField instanceof Timestamp ? createdField.toMillis() : Date.now(),
        source: 'admin',
        syncedToCloud: true,
      });
    });

    const localSnapshot = getLocalDirectorySnapshot();

    const mergedProviders = mergeProviderRecords([
      localSnapshot.providers,
      publicFallbackProviders,
      selfProviders,
      adminProviders,
    ]);
    const mergedCustomers = mergeCustomerRecords([
      localSnapshot.customers,
      selfCustomers,
      adminCustomers,
    ]);

    saveLocalFallback(LOCAL_ADMIN_PROVIDERS_KEY, mergedProviders);
    saveLocalFallback(LOCAL_ADMIN_CUSTOMERS_KEY, mergedCustomers);
    return { providers: mergedProviders, customers: mergedCustomers };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_providers');
  }
}

export async function adminRegisterProvider(input: {
  name: string;
  phoneDigits?: string;
  contactMethod?: ContactMethod;
  contactHandle?: string;
  governorate: TunisianGovernorate;
  categoryId: CategoryId;
  welcomeBonusTND: number;
  isVerified: boolean;
  notes?: string;
  password: string;
}): Promise<AdminProviderRecord> {
  const cleanName = input.name.trim().slice(0, 80);
  if (cleanName.length < 2) throw new Error('Invalid provider name');

  const digits = normalizeTunisianDigits(input.phoneDigits || '');
  const cleanHandle = (input.contactHandle || '').trim().slice(0, 120);
  if (digits.length > 0 && digits.length !== 8) {
    throw new Error('Invalid 8-digit Tunisian phone number');
  }
  if (digits.length === 0 && !cleanHandle) {
    throw new Error('Phone or contact handle is required');
  }

  const formattedPhone = digits.length === 8 ? formatTunisianPhone(digits) : '';
  const contactMethod: ContactMethod =
    input.contactMethod || (digits.length === 8 ? 'phone' : 'in_app_chat');
  const governorate = sanitizeGovernorate(input.governorate);
  const categoryId = sanitizeCategory(input.categoryId);
  const catMeta = MOCK_CATEGORIES.find((c) => c.id === categoryId);
  const track: ServiceTrack = catMeta?.track || 'estimated_range';
  const welcomeBonusTND = Math.min(10000, Math.max(0, Number(input.welcomeBonusTND) || 0));
  const cleanNotes = (input.notes || '').trim().slice(0, 300);
  const providerId = `prov_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const bioAr = `مهني مسجّل في اختصاص ${catMeta?.name.ar || 'الخدمات المنزلية'} بولاية ${governorate}.`.slice(
    0,
    240
  );
  const bioFr = `Professionnel inscrit (${catMeta?.name.fr || 'Services'}) — ${governorate}.`.slice(
    0,
    240
  );

  const canWriteAdminCloud = isAuthorizedAdminUser(
    auth.currentUser?.email,
    auth.currentUser?.emailVerified
  );
  let savedToCloud = false;

  if (canWriteAdminCloud) {
    const batch = writeBatch(db);
    const adminRef = doc(db, 'admin_providers', providerId);
    const publicRef = doc(db, 'public_providers', providerId);

    batch.set(adminRef, {
      id: providerId,
      name: cleanName,
      phone: formattedPhone,
      contactMethod,
      contactHandle: cleanHandle,
      governorate,
      categoryId,
      track,
      isVerified: input.isVerified,
      isAvailableNow: true,
      welcomeBonusTND,
      notes: cleanNotes,
      registeredByAdminEmail: AUTHORIZED_ADMIN_EMAIL,
      createdAt: serverTimestamp(),
    });

    batch.set(publicRef, {
      id: providerId,
      name: cleanName,
      governorate,
      categoryId,
      track,
      isVerified: input.isVerified,
      isAvailableNow: true,
      bioAr,
      bioFr,
      contactMethod,
      source: 'admin',
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      savedToCloud = true;
    } catch {
      savedToCloud = false;
    }
  } else {
    try {
      await setDoc(doc(db, 'public_providers', providerId), {
        id: providerId,
        name: cleanName,
        governorate,
        categoryId,
        track,
        isVerified: false,
        isAvailableNow: true,
        bioAr,
        bioFr,
        contactMethod,
        source: 'self',
        createdAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'self_registrations', providerId), {
        id: providerId,
        role: 'provider',
        name: cleanName,
        governorate,
        categoryId,
        track,
        contactMethod,
        contactInfo: formattedPhone || cleanHandle,
        welcomeBonusTND,
        createdAt: serverTimestamp(),
      });
      savedToCloud = true;
    } catch {
      savedToCloud = false;
    }
  }

  const record: AdminProviderRecord = {
    id: providerId,
    name: cleanName,
    phone: formattedPhone,
    contactMethod,
    contactHandle: cleanHandle || undefined,
    governorate,
    categoryId,
    track,
    isVerified: input.isVerified,
    isAvailableNow: true,
    welcomeBonusTND,
    notes: cleanNotes,
    registeredByAdminEmail: AUTHORIZED_ADMIN_EMAIL,
    createdAtMs: Date.now(),
    source: canWriteAdminCloud ? 'admin' : 'local',
    syncedToCloud: savedToCloud,
  };

  const authKey = digits.length === 8 ? digits : cleanHandle || providerId;
  if (input.password.length >= 6) {
    await registerLocalProvider(
      authKey,
      input.password,
      mapRecordToMarketplaceProvider({
        ...record,
        bioAr,
        bioFr,
      })
    );
  }

  const prevLocal = loadLocalFallback<AdminProviderRecord>(LOCAL_ADMIN_PROVIDERS_KEY);
  saveLocalFallback(LOCAL_ADMIN_PROVIDERS_KEY, mergeProviderRecords([prevLocal, [record]]));
  return record;
}

export async function adminRegisterCustomer(input: {
  name: string;
  phoneDigits?: string;
  contactMethod?: ContactMethod;
  contactHandle?: string;
  governorate: TunisianGovernorate;
  notes?: string;
  password: string;
}): Promise<AdminCustomerRecord> {
  const cleanName = input.name.trim().slice(0, 80);
  if (cleanName.length < 2) throw new Error('Invalid customer name');

  const digits = normalizeTunisianDigits(input.phoneDigits || '');
  const cleanHandle = (input.contactHandle || '').trim().slice(0, 120);
  if (digits.length > 0 && digits.length !== 8) {
    throw new Error('Invalid 8-digit Tunisian phone number');
  }
  if (digits.length === 0 && !cleanHandle) {
    throw new Error('Phone or contact handle is required');
  }

  const formattedPhone = digits.length === 8 ? formatTunisianPhone(digits) : '';
  const contactMethod: ContactMethod =
    input.contactMethod || (digits.length === 8 ? 'phone' : 'in_app_chat');
  const governorate = sanitizeGovernorate(input.governorate);
  const cleanNotes = (input.notes || '').trim().slice(0, 300);
  const customerId = `cust_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const canWriteAdminCloud = isAuthorizedAdminUser(
    auth.currentUser?.email,
    auth.currentUser?.emailVerified
  );
  let savedToCloud = false;

  if (canWriteAdminCloud) {
    try {
      await setDoc(doc(db, 'admin_customers', customerId), {
        id: customerId,
        name: cleanName,
        phone: formattedPhone,
        contactMethod,
        contactHandle: cleanHandle,
        governorate,
        notes: cleanNotes,
        registeredByAdminEmail: AUTHORIZED_ADMIN_EMAIL,
        createdAt: serverTimestamp(),
      });
      savedToCloud = true;
    } catch {
      savedToCloud = false;
    }
  } else {
    try {
      await setDoc(doc(db, 'self_registrations', customerId), {
        id: customerId,
        role: 'customer',
        name: cleanName,
        governorate,
        contactMethod,
        contactInfo: formattedPhone || cleanHandle,
        createdAt: serverTimestamp(),
      });
      savedToCloud = true;
    } catch {
      savedToCloud = false;
    }
  }

  const record: AdminCustomerRecord = {
    id: customerId,
    name: cleanName,
    phone: formattedPhone,
    contactMethod,
    contactHandle: cleanHandle || undefined,
    governorate,
    notes: cleanNotes,
    registeredByAdminEmail: AUTHORIZED_ADMIN_EMAIL,
    createdAtMs: Date.now(),
    source: canWriteAdminCloud ? 'admin' : 'local',
    syncedToCloud: savedToCloud,
  };

  const authKey = digits.length === 8 ? digits : cleanHandle || customerId;
  if (input.password.length >= 6) {
    await registerLocalCustomer(authKey, input.password, {
      id: customerId,
      name: cleanName,
      phone: formattedPhone,
      governorate,
      contactMethod,
      contactHandle: cleanHandle || undefined,
    });
  }

  const prevLocal = loadLocalFallback<AdminCustomerRecord>(LOCAL_ADMIN_CUSTOMERS_KEY);
  saveLocalFallback(LOCAL_ADMIN_CUSTOMERS_KEY, mergeCustomerRecords([prevLocal, [record]]));
  return record;
}

export async function syncLocalRecordsToCloud(
  currentProviders: AdminProviderRecord[],
  currentCustomers: AdminCustomerRecord[]
): Promise<{ syncedCount: number }> {
  if (
    !isAuthorizedAdminUser(
      auth.currentUser?.email,
      auth.currentUser?.emailVerified
    )
  ) {
    throw new Error('Admin authentication required');
  }

  const unsyncedProviders = currentProviders.filter((p) => !p.syncedToCloud);
  const unsyncedCustomers = currentCustomers.filter((c) => !c.syncedToCloud);

  if (unsyncedProviders.length === 0 && unsyncedCustomers.length === 0) {
    return { syncedCount: 0 };
  }

  let syncedCount = 0;

  for (const prov of unsyncedProviders) {
    const safeId = /^[a-zA-Z0-9_-]{4,64}$/.test(prov.id)
      ? prov.id
      : `prov_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const catMeta = MOCK_CATEGORIES.find((c) => c.id === prov.categoryId);
    const bioAr = `مهني مسجّل في اختصاص ${catMeta?.name.ar || 'الخدمات المنزلية'} بولاية ${prov.governorate}.`.slice(
      0,
      240
    );
    const bioFr = `Professionnel inscrit (${catMeta?.name.fr || 'Services'}) — ${prov.governorate}.`.slice(
      0,
      240
    );
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'admin_providers', safeId), {
        id: safeId,
        name: prov.name.trim().slice(0, 80),
        phone: (prov.phone || '').slice(0, 32),
        contactMethod: sanitizeContactMethod(prov.contactMethod),
        contactHandle: (prov.contactHandle || '').slice(0, 120),
        governorate: sanitizeGovernorate(prov.governorate),
        categoryId: sanitizeCategory(prov.categoryId),
        track: prov.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range',
        isVerified: Boolean(prov.isVerified),
        isAvailableNow: Boolean(prov.isAvailableNow),
        welcomeBonusTND: Math.min(10000, Math.max(0, Number(prov.welcomeBonusTND) || 20)),
        notes: (prov.notes || '').slice(0, 300),
        registeredByAdminEmail: AUTHORIZED_ADMIN_EMAIL,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'public_providers', safeId), {
        id: safeId,
        name: prov.name.trim().slice(0, 80),
        governorate: sanitizeGovernorate(prov.governorate),
        categoryId: sanitizeCategory(prov.categoryId),
        track: prov.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range',
        isVerified: Boolean(prov.isVerified),
        isAvailableNow: Boolean(prov.isAvailableNow),
        bioAr,
        bioFr,
        contactMethod: sanitizeContactMethod(prov.contactMethod),
        source: 'admin',
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      syncedCount++;
    } catch {
      // skip individual failures and continue
    }
  }

  for (const cust of unsyncedCustomers) {
    const safeId = /^[a-zA-Z0-9_-]{4,64}$/.test(cust.id)
      ? cust.id
      : `cust_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'admin_customers', safeId), {
        id: safeId,
        name: cust.name.trim().slice(0, 80),
        phone: (cust.phone || '').slice(0, 32),
        contactMethod: sanitizeContactMethod(cust.contactMethod),
        contactHandle: (cust.contactHandle || '').slice(0, 120),
        governorate: sanitizeGovernorate(cust.governorate),
        notes: (cust.notes || '').slice(0, 300),
        registeredByAdminEmail: AUTHORIZED_ADMIN_EMAIL,
        createdAt: serverTimestamp(),
      });
      syncedCount++;
    } catch {
      // skip individual failures
    }
  }

  return { syncedCount };
}

export async function adminToggleProviderAvailability(
  provider: AdminProviderRecord
): Promise<boolean> {
  const nextAvailable = !provider.isAvailableNow;
  if (
    isAuthorizedAdminUser(
      auth.currentUser?.email,
      auth.currentUser?.emailVerified
    )
  ) {
    const catMeta = MOCK_CATEGORIES.find((c) => c.id === provider.categoryId);
    const bioAr = `مهني مسجّل في اختصاص ${catMeta?.name.ar || 'الخدمات المنزلية'} بولاية ${provider.governorate}.`.slice(
      0,
      240
    );
    const bioFr = `Professionnel inscrit (${catMeta?.name.fr || 'Services'}) — ${provider.governorate}.`.slice(
      0,
      240
    );

    const results = await Promise.allSettled([
      updateDoc(doc(db, 'admin_providers', provider.id), {
        isAvailableNow: nextAvailable,
      }),
      updateDoc(doc(db, 'public_providers', provider.id), {
        isAvailableNow: nextAvailable,
      }),
    ]);

    if (results[1].status === 'rejected') {
      await setDoc(doc(db, 'public_providers', provider.id), {
        id: provider.id,
        name: provider.name,
        governorate: provider.governorate,
        categoryId: provider.categoryId,
        track: provider.track,
        isVerified: provider.isVerified,
        isAvailableNow: nextAvailable,
        bioAr,
        bioFr,
        contactMethod: sanitizeContactMethod(provider.contactMethod),
        source: 'admin',
        createdAt: serverTimestamp(),
      }).catch(() => undefined);
    }
  }
  const prev = loadLocalFallback<AdminProviderRecord>(LOCAL_ADMIN_PROVIDERS_KEY);
  saveLocalFallback(
    LOCAL_ADMIN_PROVIDERS_KEY,
    prev.map((p) => (p.id === provider.id ? { ...p, isAvailableNow: nextAvailable } : p))
  );
  return nextAvailable;
}

export async function adminDeleteProvider(providerId: string): Promise<void> {
  if (
    isAuthorizedAdminUser(
      auth.currentUser?.email,
      auth.currentUser?.emailVerified
    )
  ) {
    await Promise.allSettled([
      deleteDoc(doc(db, 'admin_providers', providerId)),
      deleteDoc(doc(db, 'public_providers', providerId)),
      deleteDoc(doc(db, 'self_registrations', providerId)),
    ]);
  }
  const prev = loadLocalFallback<AdminProviderRecord>(LOCAL_ADMIN_PROVIDERS_KEY);
  saveLocalFallback(
    LOCAL_ADMIN_PROVIDERS_KEY,
    prev.filter((p) => p.id !== providerId)
  );
}

export async function adminDeleteCustomer(customerId: string): Promise<void> {
  if (
    isAuthorizedAdminUser(
      auth.currentUser?.email,
      auth.currentUser?.emailVerified
    )
  ) {
    await Promise.allSettled([
      deleteDoc(doc(db, 'admin_customers', customerId)),
      deleteDoc(doc(db, 'self_registrations', customerId)),
    ]);
  }
  const prev = loadLocalFallback<AdminCustomerRecord>(LOCAL_ADMIN_CUSTOMERS_KEY);
  saveLocalFallback(
    LOCAL_ADMIN_CUSTOMERS_KEY,
    prev.filter((c) => c.id !== customerId)
  );
}

export async function updateProviderAvatarInDirectory(
  providerId: string,
  avatarUrl: string
): Promise<void> {
  const cleanAvatarUrl = sanitizeAvatarUrl(avatarUrl);
  const prev = loadLocalFallback<AdminProviderRecord>(LOCAL_ADMIN_PROVIDERS_KEY);
  if (prev.length > 0) {
    saveLocalFallback(
      LOCAL_ADMIN_PROVIDERS_KEY,
      prev.map((p) => (p.id === providerId ? { ...p, avatarUrl: cleanAvatarUrl } : p))
    );
  }
  if (
    cleanAvatarUrl &&
    isAuthorizedAdminUser(
      auth.currentUser?.email,
      auth.currentUser?.emailVerified
    )
  ) {
    await Promise.allSettled([
      updateDoc(doc(db, 'public_providers', providerId), { avatarUrl: cleanAvatarUrl }),
      updateDoc(doc(db, 'admin_providers', providerId), { avatarUrl: cleanAvatarUrl }),
    ]);
  }
}
