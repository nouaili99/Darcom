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
  Language,
  Provider,
  ServiceTrack,
  TunisianGovernorate,
} from '../types/marketplace';
import { MOCK_CATEGORIES } from '../data/mockData';
import { LOCAL_PROMO_ASSETS } from './promoStorage';
import { SHARED_PLATFORM_APP_URL } from './platformSettings';
import { registerLocalProvider } from './providerAuth';
import { registerLocalCustomer } from './customerAuth';
import { AUTHORIZED_ADMIN_EMAIL } from './visitorAnalytics';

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
  governorate: TunisianGovernorate;
  categoryId: CategoryId;
  track: ServiceTrack;
  isVerified: boolean;
  isAvailableNow: boolean;
  welcomeBonusTND: number;
  notes: string;
  registeredByAdminEmail: string;
  createdAtMs: number;
}

export interface AdminCustomerRecord {
  id: string;
  name: string;
  phone: string;
  governorate: TunisianGovernorate;
  notes: string;
  registeredByAdminEmail: string;
  createdAtMs: number;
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
      !window.location.origin.includes('ais-dev-')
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
    window.localStorage.setItem(key, JSON.stringify(items.slice(0, 200)));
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
  bioAr?: string;
  bioFr?: string;
  welcomeBonusTND?: number;
}): Provider {
  const catMeta = MOCK_CATEGORIES.find((c) => c.id === rec.categoryId);
  return {
    id: rec.id,
    name: rec.name,
    avatar: LOCAL_PROMO_ASSETS.avatar,
    phone: '+216 •• ••• •••',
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

export async function fetchPublicDirectoryProviders(): Promise<Provider[]> {
  try {
    const q = query(
      collection(db, 'public_providers'),
      where('isAvailableNow', '==', true),
      limit(50)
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
          bioAr: typeof data.bioAr === 'string' ? data.bioAr : undefined,
          bioFr: typeof data.bioFr === 'string' ? data.bioFr : undefined,
        })
      );
    });
    return results;
  } catch {
    const localProviders = loadLocalFallback<AdminProviderRecord>(LOCAL_ADMIN_PROVIDERS_KEY);
    return localProviders.filter((p) => p.isAvailableNow).map(mapRecordToMarketplaceProvider);
  }
}

export async function fetchAdminDirectory(): Promise<{
  providers: AdminProviderRecord[];
  customers: AdminCustomerRecord[];
}> {
  if (!auth.currentUser) {
    throw new Error('Admin authentication required');
  }

  try {
    const [provSnap, custSnap] = await Promise.all([
      getDocs(query(collection(db, 'admin_providers'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'admin_customers'), orderBy('createdAt', 'desc'), limit(100))),
    ]);

    const providers: AdminProviderRecord[] = [];
    provSnap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const createdField = data.createdAt;
      providers.push({
        id: String(data.id || d.id),
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        governorate: sanitizeGovernorate(String(data.governorate || '')),
        categoryId: sanitizeCategory(String(data.categoryId || '')),
        track: data.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range',
        isVerified: Boolean(data.isVerified),
        isAvailableNow: Boolean(data.isAvailableNow),
        welcomeBonusTND: Number(data.welcomeBonusTND ?? 20),
        notes: String(data.notes || ''),
        registeredByAdminEmail: String(data.registeredByAdminEmail || AUTHORIZED_ADMIN_EMAIL),
        createdAtMs: createdField instanceof Timestamp ? createdField.toMillis() : Date.now(),
      });
    });

    const customers: AdminCustomerRecord[] = [];
    custSnap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const createdField = data.createdAt;
      customers.push({
        id: String(data.id || d.id),
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        governorate: sanitizeGovernorate(String(data.governorate || '')),
        notes: String(data.notes || ''),
        registeredByAdminEmail: String(data.registeredByAdminEmail || AUTHORIZED_ADMIN_EMAIL),
        createdAtMs: createdField instanceof Timestamp ? createdField.toMillis() : Date.now(),
      });
    });

    saveLocalFallback(LOCAL_ADMIN_PROVIDERS_KEY, providers);
    saveLocalFallback(LOCAL_ADMIN_CUSTOMERS_KEY, customers);
    return { providers, customers };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_providers');
  }
}

export async function adminRegisterProvider(input: {
  name: string;
  phoneDigits: string;
  governorate: TunisianGovernorate;
  categoryId: CategoryId;
  welcomeBonusTND: number;
  isVerified: boolean;
  notes?: string;
  password: string;
}): Promise<AdminProviderRecord> {
  if (!auth.currentUser) {
    throw new Error('Admin authentication required');
  }

  const cleanName = input.name.trim().slice(0, 80);
  if (cleanName.length < 2) throw new Error('Invalid provider name');

  const digits = normalizeTunisianDigits(input.phoneDigits);
  if (digits.length !== 8) throw new Error('Invalid 8-digit Tunisian phone number');

  const formattedPhone = formatTunisianPhone(digits);
  const governorate = sanitizeGovernorate(input.governorate);
  const categoryId = sanitizeCategory(input.categoryId);
  const catMeta = MOCK_CATEGORIES.find((c) => c.id === categoryId);
  const track: ServiceTrack = catMeta?.track || 'estimated_range';
  const welcomeBonusTND = Math.min(10000, Math.max(0, Number(input.welcomeBonusTND) || 0));
  const cleanNotes = (input.notes || '').trim().slice(0, 300);
  const providerId = `prov_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const batch = writeBatch(db);
  const adminRef = doc(db, 'admin_providers', providerId);
  const publicRef = doc(db, 'public_providers', providerId);

  const bioAr = `مهني مسجّل في اختصاص ${catMeta?.name.ar || 'الخدمات المنزلية'} بولاية ${governorate}.`.slice(
    0,
    240
  );
  const bioFr = `Professionnel inscrit (${catMeta?.name.fr || 'Services'}) — ${governorate}.`.slice(
    0,
    240
  );

  batch.set(adminRef, {
    id: providerId,
    name: cleanName,
    phone: formattedPhone,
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
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'admin_providers');
  }

  const record: AdminProviderRecord = {
    id: providerId,
    name: cleanName,
    phone: formattedPhone,
    governorate,
    categoryId,
    track,
    isVerified: input.isVerified,
    isAvailableNow: true,
    welcomeBonusTND,
    notes: cleanNotes,
    registeredByAdminEmail: AUTHORIZED_ADMIN_EMAIL,
    createdAtMs: Date.now(),
  };

  if (input.password.length >= 6) {
    await registerLocalProvider(
      digits,
      input.password,
      mapRecordToMarketplaceProvider({
        ...record,
        bioAr,
        bioFr,
      })
    );
  }

  const prevLocal = loadLocalFallback<AdminProviderRecord>(LOCAL_ADMIN_PROVIDERS_KEY);
  saveLocalFallback(LOCAL_ADMIN_PROVIDERS_KEY, [record, ...prevLocal]);
  return record;
}

export async function adminRegisterCustomer(input: {
  name: string;
  phoneDigits: string;
  governorate: TunisianGovernorate;
  notes?: string;
  password: string;
}): Promise<AdminCustomerRecord> {
  if (!auth.currentUser) {
    throw new Error('Admin authentication required');
  }

  const cleanName = input.name.trim().slice(0, 80);
  if (cleanName.length < 2) throw new Error('Invalid customer name');

  const digits = normalizeTunisianDigits(input.phoneDigits);
  if (digits.length !== 8) throw new Error('Invalid 8-digit Tunisian phone number');

  const formattedPhone = formatTunisianPhone(digits);
  const governorate = sanitizeGovernorate(input.governorate);
  const cleanNotes = (input.notes || '').trim().slice(0, 300);
  const customerId = `cust_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  try {
    await setDoc(doc(db, 'admin_customers', customerId), {
      id: customerId,
      name: cleanName,
      phone: formattedPhone,
      governorate,
      notes: cleanNotes,
      registeredByAdminEmail: AUTHORIZED_ADMIN_EMAIL,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'admin_customers');
  }

  const record: AdminCustomerRecord = {
    id: customerId,
    name: cleanName,
    phone: formattedPhone,
    governorate,
    notes: cleanNotes,
    registeredByAdminEmail: AUTHORIZED_ADMIN_EMAIL,
    createdAtMs: Date.now(),
  };

  if (input.password.length >= 6) {
    await registerLocalCustomer(digits, input.password, {
      id: customerId,
      name: cleanName,
      phone: formattedPhone,
      governorate,
    });
  }

  const prevLocal = loadLocalFallback<AdminCustomerRecord>(LOCAL_ADMIN_CUSTOMERS_KEY);
  saveLocalFallback(LOCAL_ADMIN_CUSTOMERS_KEY, [record, ...prevLocal]);
  return record;
}

export async function adminToggleProviderAvailability(
  provider: AdminProviderRecord
): Promise<boolean> {
  const nextAvailable = !provider.isAvailableNow;
  const batch = writeBatch(db);
  batch.update(doc(db, 'admin_providers', provider.id), {
    isAvailableNow: nextAvailable,
  });
  batch.update(doc(db, 'public_providers', provider.id), {
    isAvailableNow: nextAvailable,
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `admin_providers/${provider.id}`);
  }
  return nextAvailable;
}

export async function adminDeleteProvider(providerId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'admin_providers', providerId));
  batch.delete(doc(db, 'public_providers', providerId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admin_providers/${providerId}`);
  }
  const prev = loadLocalFallback<AdminProviderRecord>(LOCAL_ADMIN_PROVIDERS_KEY);
  saveLocalFallback(
    LOCAL_ADMIN_PROVIDERS_KEY,
    prev.filter((p) => p.id !== providerId)
  );
}

export async function adminDeleteCustomer(customerId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admin_customers', customerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admin_customers/${customerId}`);
  }
  const prev = loadLocalFallback<AdminCustomerRecord>(LOCAL_ADMIN_CUSTOMERS_KEY);
  saveLocalFallback(
    LOCAL_ADMIN_CUSTOMERS_KEY,
    prev.filter((c) => c.id !== customerId)
  );
}
