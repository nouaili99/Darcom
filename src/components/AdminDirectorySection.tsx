import React, { useState, useEffect, useCallback } from 'react';
import {
  CategoryId,
  ContactMethod,
  Language,
  Provider,
  TunisianGovernorate,
} from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_CATEGORIES, MOCK_PROVIDERS } from '../data/mockData';
import {
  auth,
  onAuthStateChanged,
  signInWithGoogleResilient,
  User,
} from '../firebase';
import { AUTHORIZED_ADMIN_EMAIL, isAuthorizedAdminUser } from '../utils/visitorAnalytics';
import { shortenExternalUrl } from '../utils/platformSettings';
import { copyTextSafe } from '../utils/iosCompat';
import {
  ALLOWED_GOVERNORATES,
  AdminCustomerRecord,
  AdminProviderRecord,
  adminDeleteCustomer,
  adminDeleteProvider,
  adminRegisterCustomer,
  adminRegisterProvider,
  adminToggleProviderAvailability,
  buildDirectRegistrationUrl,
  buildWhatsAppInviteHref,
  fetchAdminDirectory,
  fetchPublicAndLocalDirectoryProviders,
  generateSimpleNumericPin,
  mapRecordToMarketplaceProvider,
  normalizeTunisianDigits,
  syncLocalRecordsToCloud,
} from '../utils/adminDirectory';
import {
  Users,
  Wrench,
  UserPlus,
  Search,
  Copy,
  Check,
  Scissors,
  MessageCircle,
  Link2,
  Trash2,
  RefreshCw,
  ShieldCheck,
  LogIn,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  X,
  CloudUpload,
  Cloud,
  Smartphone,
} from 'lucide-react';

interface AdminDirectorySectionProps {
  language: Language;
  defaultWelcomeBonus: number;
  onProvidersChanged?: (publicProviders: Provider[]) => void;
}

export const AdminDirectorySection: React.FC<AdminDirectorySectionProps> = ({
  language,
  defaultWelcomeBonus,
  onProvidersChanged,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [firebaseUser, setFirebaseUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [providers, setProviders] = useState<AdminProviderRecord[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<{
    role: 'provider' | 'customer';
    name: string;
    phone: string;
    link: string;
    pin: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<'providers' | 'customers'>('providers');
  const [searchQuery, setSearchQuery] = useState('');
  const [govFilter, setGovFilter] = useState<TunisianGovernorate | 'All'>('All');

  // Direct General Links + Shortening state
  const [providerGeneralLink, setProviderGeneralLink] = useState<string>(() =>
    buildDirectRegistrationUrl('provider')
  );
  const [customerGeneralLink, setCustomerGeneralLink] = useState<string>(() =>
    buildDirectRegistrationUrl('customer')
  );
  const [shorteningKey, setShorteningKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Admin Registration Form State
  const [formOpen, setFormOpen] = useState(false);
  const [formRole, setFormRole] = useState<'provider' | 'customer'>('provider');
  const [formName, setFormName] = useState('');
  const [formContactMode, setFormContactMode] = useState<'phone' | 'handle'>('phone');
  const [formPhoneDigits, setFormPhoneDigits] = useState('');
  const [formContactMethod, setFormContactMethod] = useState<ContactMethod>('in_app_chat');
  const [formContactHandle, setFormContactHandle] = useState('');
  const [formGov, setFormGov] = useState<TunisianGovernorate>('Tunis');
  const [formCategory, setFormCategory] = useState<CategoryId>('plumbing');
  const [formBonus, setFormBonus] = useState<number>(defaultWelcomeBonus);
  const [formVerified, setFormVerified] = useState<boolean>(true);
  const [formPin, setFormPin] = useState<string>(() => generateSimpleNumericPin(6));
  const [showFormPin, setShowFormPin] = useState(true);
  const [formNotes, setFormNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setFormBonus(defaultWelcomeBonus);
  }, [defaultWelcomeBonus]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isAuthorized = isAuthorizedAdminUser(
    firebaseUser?.email,
    firebaseUser?.emailVerified
  );

  const notifyMarketplaceProviders = useCallback(
    (adminRows: AdminProviderRecord[]) => {
      if (!onProvidersChanged) return;
      const mapped = adminRows
        .filter((p) => p.isAvailableNow)
        .map((p) => mapRecordToMarketplaceProvider(p));
      onProvidersChanged(mapped);
    },
    [onProvidersChanged]
  );

  const loadDirectory = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = isAuthorized
        ? await fetchAdminDirectory()
        : await fetchPublicAndLocalDirectoryProviders();
      setProviders(data.providers);
      setCustomers(data.customers);
      notifyMarketplaceProviders(data.providers);
    } catch {
      try {
        const fallback = await fetchPublicAndLocalDirectoryProviders();
        setProviders(fallback.providers);
        setCustomers(fallback.customers);
        notifyMarketplaceProviders(fallback.providers);
      } catch {
        setErrorMsg(
          isRtl
            ? 'تعذر تحميل سجل الحرفيين والحرفاء. تأكد من الاتصال وصلاحية حساب الإدارة.'
            : 'Impossible de charger l’annuaire pour le moment.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [isAuthorized, isRtl, notifyMarketplaceProviders]);

  useEffect(() => {
    if (authReady) {
      void loadDirectory();
    }
  }, [authReady, isAuthorized, loadDirectory]);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setErrorMsg(null);
    try {
      await signInWithGoogleResilient();
    } catch {
      setErrorMsg(
        isRtl ? 'تعذر تسجيل الدخول عبر Google.' : 'Échec de connexion Google.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    await copyTextSafe(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  const handleShortenAnyLink = async (
    key: string,
    rawUrl: string,
    onResult: (shortened: string) => void
  ) => {
    setShorteningKey(key);
    try {
      const shortened = await shortenExternalUrl(rawUrl);
      onResult(shortened);
      await handleCopy(key, shortened);
    } catch {
      setErrorMsg(
        isRtl
          ? 'تعذر تقصير الرابط الآن، يمكنك نسخ الرابط المباشر واستعماله مباشرة.'
          : 'Impossible de raccourcir le lien actuellement.'
      );
    } finally {
      setShorteningKey(null);
    }
  };

  const handleSyncLocalToCloud = async () => {
    if (!isAuthorized) return;
    setIsSyncing(true);
    setErrorMsg(null);
    setSyncNotice(null);
    try {
      const { syncedCount } = await syncLocalRecordsToCloud(providers, customers);
      await loadDirectory();
      setSyncNotice(
        syncedCount > 0
          ? isRtl
            ? `تم رفع وحفظ ${syncedCount} حساب محلي في السحابة بنجاح.`
            : `${syncedCount} compte(s) local(aux) synchronisé(s) sur le cloud.`
          : isRtl
            ? 'جميع الحسابات محفوظة ومتزامنة بالفعل مع السحابة.'
            : 'Tous les comptes sont déjà synchronisés.'
      );
    } catch {
      setErrorMsg(
        isRtl ? 'تعذر مزامنة السجلات مع السحابة الآن.' : 'Échec de synchronisation cloud.'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const openRegistrationForm = (role: 'provider' | 'customer') => {
    setFormRole(role);
    setActiveTab(role === 'provider' ? 'providers' : 'customers');
    setFormName('');
    setFormContactMode('phone');
    setFormPhoneDigits('');
    setFormContactMethod('in_app_chat');
    setFormContactHandle('');
    setFormPin(generateSimpleNumericPin(6));
    setFormNotes('');
    setErrorMsg(null);
    setFormOpen(true);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = formName.trim();
    const digits = normalizeTunisianDigits(formPhoneDigits);
    const cleanHandle = formContactHandle.trim();
    if (cleanName.length < 2) {
      setErrorMsg(isRtl ? 'يرجى إدخال الاسم الكامل.' : 'Veuillez saisir le nom complet.');
      return;
    }
    if (formContactMode === 'phone' && digits.length !== 8) {
      setErrorMsg(
        isRtl
          ? 'يرجى إدخال رقم هاتف تونسي صحيح من 8 أرقام (أو اختر التواصل بدون هاتف).'
          : 'Veuillez saisir un numéro tunisien à 8 chiffres (ou choisissez sans téléphone).'
      );
      return;
    }
    if (formContactMode === 'handle' && cleanHandle.length < 3) {
      setErrorMsg(
        isRtl
          ? 'يرجى إدخال اسم المستخدم أو البريد أو تيليغرام من 3 أحرف على الأقل.'
          : 'Veuillez saisir un identifiant ou contact d’au moins 3 caractères.'
      );
      return;
    }
    if (formPin.trim().length < 6) {
      setErrorMsg(
        isRtl
          ? 'يرجى إدخال رمز دخول لا يقل عن 6 أرقام أو أحرف.'
          : 'Le mot de passe doit contenir au moins 6 caractères.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      if (formRole === 'provider') {
        const created = await adminRegisterProvider({
          name: cleanName,
          phoneDigits: formContactMode === 'phone' ? digits : undefined,
          contactMethod: formContactMode === 'phone' ? 'phone' : formContactMethod,
          contactHandle: formContactMode === 'handle' ? cleanHandle : undefined,
          governorate: formGov,
          categoryId: formCategory,
          welcomeBonusTND: formBonus,
          isVerified: formVerified,
          notes: formNotes,
          password: formPin.trim(),
        });
        const nextProviders = [created, ...providers.filter((p) => p.id !== created.id)];
        setProviders(nextProviders);
        notifyMarketplaceProviders(nextProviders);
        setActiveTab('providers');

        const inviteUrl = buildDirectRegistrationUrl('provider', {
          name: created.name,
          governorate: created.governorate,
          categoryId: created.categoryId,
        });
        setSuccessBanner({
          role: 'provider',
          name: created.name,
          phone: created.phone,
          link: inviteUrl,
          pin: formPin.trim(),
        });
      } else {
        const created = await adminRegisterCustomer({
          name: cleanName,
          phoneDigits: formContactMode === 'phone' ? digits : undefined,
          contactMethod: formContactMode === 'phone' ? 'phone' : formContactMethod,
          contactHandle: formContactMode === 'handle' ? cleanHandle : undefined,
          governorate: formGov,
          notes: formNotes,
          password: formPin.trim(),
        });
        setCustomers((prev) => [created, ...prev.filter((c) => c.id !== created.id)]);
        setActiveTab('customers');

        const inviteUrl = buildDirectRegistrationUrl('customer', {
          name: created.name,
          governorate: created.governorate,
        });
        setSuccessBanner({
          role: 'customer',
          name: created.name,
          phone: created.phone,
          link: inviteUrl,
          pin: formPin.trim(),
        });
      }

      setFormOpen(false);
    } catch {
      setErrorMsg(
        isRtl
          ? 'تعذر حفظ التسجيل. تأكد من صحة المعطيات.'
          : 'Impossible d’enregistrer cet utilisateur.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleAvailability = async (prov: AdminProviderRecord) => {
    try {
      const nextAvailable = await adminToggleProviderAvailability(prov);
      const nextList = providers.map((p) =>
        p.id === prov.id ? { ...p, isAvailableNow: nextAvailable } : p
      );
      setProviders(nextList);
      notifyMarketplaceProviders(nextList);
    } catch {
      setErrorMsg(
        isRtl ? 'تعذر تحديث حالة الظهور.' : 'Erreur lors de la mise à jour.'
      );
    }
  };

  const handleDeleteProvider = async (id: string) => {
    try {
      await adminDeleteProvider(id);
      const nextList = providers.filter((p) => p.id !== id);
      setProviders(nextList);
      notifyMarketplaceProviders(nextList);
      setConfirmDeleteId(null);
    } catch {
      setErrorMsg(isRtl ? 'تعذر حذف الحرفي.' : 'Erreur de suppression.');
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    try {
      await adminDeleteCustomer(id);
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      setConfirmDeleteId(null);
    } catch {
      setErrorMsg(isRtl ? 'تعذر حذف الحريف.' : 'Erreur de suppression.');
    }
  };

  const filteredProviders = providers.filter((p) => {
    if (govFilter !== 'All' && p.governorate !== govFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.governorate.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredCustomers = customers.filter((c) => {
    if (govFilter !== 'All' && c.governorate !== govFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.governorate.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const starterProviders = MOCK_PROVIDERS.filter((mp) => {
    if (govFilter !== 'All' && mp.governorate !== govFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        mp.name.toLowerCase().includes(q) ||
        mp.governorate.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const formatShortDate = (ms: number) =>
    new Date(ms).toLocaleDateString(isRtl ? 'ar-TN' : 'fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

  return (
    <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#0284C7] text-white flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg sm:text-xl text-slate-900">
              {isRtl
                ? 'سجل الحرفيين والحرفاء والتسجيل بالنيابة'
                : 'Annuaire Pros & Clients — Inscription par l’Admin'}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              {isRtl
                ? 'اعرض جميع الحرفيين والحرفاء، سجّل من لم يستطع التسجيل بنفسه، وأرسل لهم رابط التسجيل المباشر.'
                : 'Consultez vos artisans et clients, inscrivez-les directement et partagez leur lien d’inscription.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openRegistrationForm('provider')}
            className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isRtl ? 'تسجيل حرفي جديد' : 'Inscrire un pro'}</span>
          </button>

          <button
            type="button"
            onClick={() => openRegistrationForm('customer')}
            className="px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isRtl ? 'تسجيل حريف جديد' : 'Inscrire un client'}</span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => void loadDirectory()}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isRtl ? 'تحديث' : 'Actualiser'}</span>
          </button>
        </div>
      </div>

      {/* Direct Registration Links Strip (Always Ready to Copy/Shorten/Send) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-orange-50/60 border border-orange-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-orange-600" />
              <span>
                {isRtl
                  ? 'رابط التسجيل المباشر للحرفيين والمقاولين'
                  : 'Lien direct d’inscription Professionnels'}
              </span>
            </span>
          </div>
          <div
            dir="ltr"
            className="bg-white border border-orange-200 rounded-xl px-3 py-2 font-mono text-[11px] text-slate-700 truncate"
          >
            {providerGeneralLink}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy('gen-prov', providerGeneralLink)}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-orange-100 text-slate-800 border border-orange-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedKey === 'gen-prov' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-orange-600" />
              )}
              <span>
                {copiedKey === 'gen-prov'
                  ? isRtl
                    ? 'تم النسخ!'
                    : 'Copié !'
                  : isRtl
                    ? 'نسخ الرابط'
                    : 'Copier'}
              </span>
            </button>
            <button
              type="button"
              disabled={shorteningKey === 'gen-prov'}
              onClick={() =>
                void handleShortenAnyLink('gen-prov', providerGeneralLink, setProviderGeneralLink)
              }
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>
                {shorteningKey === 'gen-prov'
                  ? isRtl
                    ? 'جاري التقصير...'
                    : 'En cours...'
                  : isRtl
                    ? 'تقصير ونسخ'
                    : 'Raccourcir'}
              </span>
            </button>
            <a
              href={buildWhatsAppInviteHref(
                '',
                'provider',
                isRtl ? 'زميلنا الحرفي' : 'cher professionnel',
                providerGeneralLink,
                language
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{isRtl ? 'إرسال واتساب' : 'WhatsApp'}</span>
            </a>
          </div>
        </div>

        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#0284C7]" />
              <span>
                {isRtl
                  ? 'رابط التسجيل المباشر للحرفاء والزبائن'
                  : 'Lien direct d’inscription Clients'}
              </span>
            </span>
          </div>
          <div
            dir="ltr"
            className="bg-white border border-sky-200 rounded-xl px-3 py-2 font-mono text-[11px] text-slate-700 truncate"
          >
            {customerGeneralLink}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy('gen-cust', customerGeneralLink)}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-sky-100 text-slate-800 border border-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedKey === 'gen-cust' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#0284C7]" />
              )}
              <span>
                {copiedKey === 'gen-cust'
                  ? isRtl
                    ? 'تم النسخ!'
                    : 'Copié !'
                  : isRtl
                    ? 'نسخ الرابط'
                    : 'Copier'}
              </span>
            </button>
            <button
              type="button"
              disabled={shorteningKey === 'gen-cust'}
              onClick={() =>
                void handleShortenAnyLink('gen-cust', customerGeneralLink, setCustomerGeneralLink)
              }
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>
                {shorteningKey === 'gen-cust'
                  ? isRtl
                    ? 'جاري التقصير...'
                    : 'En cours...'
                  : isRtl
                    ? 'تقصير ونسخ'
                    : 'Raccourcir'}
              </span>
            </button>
            <a
              href={buildWhatsAppInviteHref(
                '',
                'customer',
                isRtl ? 'حريفنا الكريم' : 'cher client',
                customerGeneralLink,
                language
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{isRtl ? 'إرسال واتساب' : 'WhatsApp'}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Feedback & Personalized Ready-to-Send Invite Banner */}
      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-500 hover:text-red-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successBanner && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-extrabold text-sm text-emerald-950">
                  {isRtl
                    ? `تم تسجيل ${successBanner.role === 'provider' ? 'الحرفي' : 'الحريف'} (${successBanner.name}) بنجاح!`
                    : `${successBanner.role === 'provider' ? 'Professionnel' : 'Client'} (${successBanner.name}) enregistré !`}
                </h4>
                <p className="text-xs text-emerald-800">
                  {isRtl
                    ? `الرابط التالي يفتح صفحة التسجيل معبّأة باسمه وبياناته، والرمز المقترح لدخوله هو: ${successBanner.pin}`
                    : `Lien pré-rempli prêt à envoyer. Code suggéré : ${successBanner.pin}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSuccessBanner(null)}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            dir="ltr"
            className="bg-white border border-emerald-200 rounded-xl px-3 py-2 font-mono text-xs text-slate-800 truncate"
          >
            {successBanner.link}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy('banner-link', successBanner.link)}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedKey === 'banner-link' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>
                {copiedKey === 'banner-link'
                  ? isRtl
                    ? 'تم نسخ رابطه!'
                    : 'Lien copié !'
                  : isRtl
                    ? 'نسخ رابط تسجيله الخاص'
                    : 'Copier son lien'}
              </span>
            </button>

            <button
              type="button"
              disabled={shorteningKey === 'banner-link'}
              onClick={() =>
                void handleShortenAnyLink('banner-link', successBanner.link, (shortened) =>
                  setSuccessBanner((prev) => (prev ? { ...prev, link: shortened } : null))
                )
              }
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>
                {shorteningKey === 'banner-link'
                  ? isRtl
                    ? 'جاري التقصير...'
                    : 'En cours...'
                  : isRtl
                    ? 'تقصير الرابط'
                    : 'Raccourcir'}
              </span>
            </button>

            <a
              href={buildWhatsAppInviteHref(
                successBanner.phone,
                successBanner.role,
                successBanner.name,
                successBanner.link,
                language,
                successBanner.pin
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {isRtl
                  ? `إرسال الرابط لـ ${successBanner.name} عبر واتساب`
                  : `Envoyer à ${successBanner.name} sur WhatsApp`}
              </span>
            </a>
          </div>
        </div>
      )}

      {/* Admin-Assisted Registration Form */}
      {formOpen && (
        <form
          onSubmit={(e) => void handleRegisterSubmit(e)}
          className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <h4 className="font-extrabold text-sm sm:text-base text-slate-900">
              {isRtl
                ? 'تسجيل عضو جديد من طرف الإدارة'
                : 'Enregistrer un nouveau membre'}
            </h4>
            <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl">
              <button
                type="button"
                onClick={() => setFormRole('provider')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  formRole === 'provider'
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                {isRtl ? 'حرفي / مقاول' : 'Professionnel'}
              </button>
              <button
                type="button"
                onClick={() => setFormRole('customer')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  formRole === 'customer'
                    ? 'bg-[#0284C7] text-white shadow-sm'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                {isRtl ? 'حريف / زبون' : 'Client'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {isRtl ? 'الاسم الكامل' : 'Nom complet'}
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder={
                  formRole === 'provider'
                    ? isRtl
                      ? 'مثال: صبري بن علي'
                      : 'Ex: Sabri Ben Ali'
                    : isRtl
                      ? 'مثال: أمينة الشارني'
                      : 'Ex: Amina Charni'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">
                  {formContactMode === 'phone'
                    ? isRtl
                      ? 'رقم الهاتف (8 أرقام)'
                      : 'Téléphone (8 chiffres)'
                    : isRtl
                      ? 'وسيلة التواصل (بدون هاتف)'
                      : 'Contact (sans téléphone)'}
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setFormContactMode((prev) => (prev === 'phone' ? 'handle' : 'phone'))
                  }
                  className="text-[11px] font-bold text-[#0284C7] hover:underline cursor-pointer"
                >
                  {formContactMode === 'phone'
                    ? isRtl
                      ? 'استعمال معرّف خاص بدون هاتف'
                      : 'Sans téléphone'
                    : isRtl
                      ? 'استعمال رقم الهاتف'
                      : 'Utiliser téléphone'}
                </button>
              </div>
              {formContactMode === 'phone' ? (
                <div
                  dir="ltr"
                  className="flex items-center rounded-xl bg-white border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-[#0284C7]"
                >
                  <span className="px-3 py-2.5 bg-slate-100 border-r border-slate-300 text-xs font-extrabold text-slate-700 font-tabular">
                    +216
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={formPhoneDigits}
                    onChange={(e) => setFormPhoneDigits(normalizeTunisianDigits(e.target.value))}
                    placeholder="98 123 456"
                    className="flex-1 px-3 py-2.5 text-sm font-tabular text-slate-900 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex gap-1.5">
                  <select
                    value={formContactMethod}
                    onChange={(e) => setFormContactMethod(e.target.value as ContactMethod)}
                    className="px-2.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 focus:outline-none"
                  >
                    <option value="in_app_chat">{isRtl ? 'مراسلة' : 'Chat'}</option>
                    <option value="telegram">{isRtl ? 'تيليغرام' : 'Telegram'}</option>
                    <option value="email">{isRtl ? 'بريد' : 'E-mail'}</option>
                  </select>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={formContactHandle}
                    onChange={(e) => setFormContactHandle(e.target.value)}
                    placeholder={
                      formContactMethod === 'telegram'
                        ? '@username'
                        : formContactMethod === 'email'
                          ? 'name@mail.com'
                          : 'pseudo_pro'
                    }
                    className="flex-1 px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.selectGovernorate}
              </label>
              <select
                value={formGov}
                onChange={(e) => setFormGov(e.target.value as TunisianGovernorate)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              >
                {ALLOWED_GOVERNORATES.map((gov) => (
                  <option key={gov} value={gov}>
                    {t.governorates[gov]}
                  </option>
                ))}
              </select>
            </div>

            {formRole === 'provider' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isRtl ? 'الاختصاص المهني' : 'Spécialité'}
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as CategoryId)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                  >
                    {MOCK_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name[language]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isRtl ? 'الرصيد الترحيبي (د.ت)' : 'Bonus bienvenue (TND)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={formBonus}
                    onChange={(e) => setFormBonus(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                  />
                </div>
              </>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-orange-600" />
                  <span>{isRtl ? 'رمز الدخول المقترح' : 'Code d’accès'}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setFormPin(generateSimpleNumericPin(6))}
                  className="text-[11px] font-bold text-[#0284C7] hover:underline cursor-pointer"
                >
                  {isRtl ? 'توليد رمز جديد' : 'Générer'}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showFormPin ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={formPin}
                  onChange={(e) => setFormPin(e.target.value)}
                  dir="ltr"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                />
                <button
                  type="button"
                  onClick={() => setShowFormPin(!showFormPin)}
                  className={`absolute top-1/2 -translate-y-1/2 ${
                    isRtl ? 'left-3' : 'right-3'
                  } text-slate-400 hover:text-slate-700 cursor-pointer`}
                >
                  {showFormPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className={formRole === 'provider' ? 'sm:col-span-2 lg:col-span-3' : 'sm:col-span-2'}>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {isRtl ? 'ملاحظات الإدارة (اختياري)' : 'Notes Admin (optionnel)'}
              </label>
              <input
                type="text"
                maxLength={300}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder={
                  isRtl
                    ? 'مثال: طلب التسجيل عبر الهاتف أو واتساب...'
                    : 'Ex: Inscription demandée par téléphone...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />
            </div>
          </div>

          {formRole === 'provider' && (
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={formVerified}
                onChange={(e) => setFormVerified(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              <span>
                {isRtl
                  ? 'تفعيل شارة «مهني موثّق» وعرضه فوراً في قائمة الحرفيين للزبائن'
                  : 'Activer le badge vérifié et publier immédiatement dans le catalogue'}
              </span>
            </label>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {isRtl ? 'إلغاء' : 'Annuler'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer shadow-sm disabled:opacity-50"
            >
              {isSubmitting
                ? isRtl
                  ? 'جاري الحفظ...'
                  : 'Enregistrement...'
                : isRtl
                  ? 'حفظ التسجيل وتجهيز الرابط'
                  : 'Enregistrer & générer le lien'}
            </button>
          </div>
        </form>
      )}

      {/* Non-blocking Cloud Sync / Google Auth Status Strip */}
      {!authReady ? (
        <div className="p-4 text-center text-xs text-slate-500">
          {isRtl ? 'جاري التحقق من الجلسة...' : 'Vérification en cours...'}
        </div>
      ) : !isAuthorized ? (
        <div className="bg-sky-50/80 border border-sky-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0284C7] flex-shrink-0 mt-0.5" />
            <div className="text-xs text-slate-800 space-y-0.5">
              <p className="font-extrabold">
                {isRtl
                  ? `لفتح السجل السحابي الكامل من أي جهاز ومزامنة المسجلين، أكّد دخول الإدارة (${AUTHORIZED_ADMIN_EMAIL}).`
                  : `Connectez-vous avec (${AUTHORIZED_ADMIN_EMAIL}) pour voir et synchroniser l’annuaire cloud complet.`}
              </p>
              <p className="text-slate-600">
                {isRtl
                  ? 'تظهر أدناه حالياً كل الحسابات المحفوظة على هذا الجهاز وفي دليل السحابة العام.'
                  : 'Les comptes locaux et le catalogue public restent visibles ci-dessous.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void handleGoogleSignIn()}
            className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-60 flex-shrink-0 self-start sm:self-center"
          >
            <LogIn className="w-4 h-4" />
            <span>
              {authBusy
                ? isRtl
                  ? 'جاري الفتح...'
                  : 'Connexion...'
                : isRtl
                  ? 'تأكيد الدخول بـ Google'
                  : 'Connexion Google'}
            </span>
          </button>
        </div>
      ) : (
        (providers.some((p) => !p.syncedToCloud) ||
          customers.some((c) => !c.syncedToCloud)) && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-amber-950 font-bold">
              {isRtl
                ? `يوجد ${
                    providers.filter((p) => !p.syncedToCloud).length +
                    customers.filter((c) => !c.syncedToCloud).length
                  } حسابات مسجلة محلياً على هذا الجهاز بانتظار رفعها للسحابة حتى لا تضيع عند غلق المتصفح.`
                : `Comptes locaux en attente de synchronisation cloud.`}
            </div>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void handleSyncLocalToCloud()}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer flex-shrink-0 disabled:opacity-60"
            >
              <CloudUpload className="w-4 h-4" />
              <span>
                {isSyncing
                  ? isRtl
                    ? 'جاري المزامنة...'
                    : 'Synchronisation...'
                  : isRtl
                    ? 'رفع ومزامنة الكل للسحابة'
                    : 'Synchroniser vers le cloud'}
              </span>
            </button>
          </div>
        )
      )}

      {syncNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{syncNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            className="text-emerald-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="space-y-4">
          {/* Controls Row: Tabs + Search + Gov Filter */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200 self-start">
              <button
                type="button"
                onClick={() => setActiveTab('providers')}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'providers'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isRtl
                  ? `الحرفيون والمقاولون (${filteredProviders.length + starterProviders.length})`
                  : `Professionnels (${filteredProviders.length + starterProviders.length})`}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('customers')}
                className={`px-4 py-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'customers'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isRtl
                  ? `الحرفاء والزبائن (${filteredCustomers.length})`
                  : `Clients (${filteredCustomers.length})`}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 flex-1 md:max-w-lg">
              <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isRtl ? 'بحث بالاسم أو الهاتف أو الولاية...' : 'Rechercher nom, tél, ville...'
                  }
                  className="w-full bg-transparent text-xs text-slate-800 focus:outline-none"
                />
              </div>

              <select
                value={govFilter}
                onChange={(e) => setGovFilter(e.target.value as TunisianGovernorate | 'All')}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="All">{isRtl ? 'كل الولايات' : 'Tous gouvernorats'}</option>
                {ALLOWED_GOVERNORATES.map((gov) => (
                  <option key={gov} value={gov}>
                    {t.governorates[gov]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Directory List */}
          {activeTab === 'providers' ? (
            <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-200">
              {filteredProviders.length === 0 && starterProviders.length === 0 ? (
                <div className="p-8 text-center space-y-2 bg-slate-50">
                  <p className="text-sm font-bold text-slate-700">
                    {isRtl ? 'لا يوجد حرفيون مطابقون للبحث حالياً.' : 'Aucun professionnel trouvé.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openRegistrationForm('provider')}
                    className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    {isRtl ? 'تسجيل أول حرفي الآن' : 'Inscrire un premier pro'}
                  </button>
                </div>
              ) : (
                <>
                  {filteredProviders.map((prov) => {
                    const catLabel =
                      MOCK_CATEGORIES.find((c) => c.id === prov.categoryId)?.name[language] ||
                      prov.categoryId;
                    const personalLink = buildDirectRegistrationUrl('provider', {
                      name: prov.name,
                      governorate: prov.governorate,
                      categoryId: prov.categoryId,
                    });
                    return (
                      <div
                        key={prov.id}
                        className="p-4 bg-white hover:bg-slate-50/80 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900">
                              {prov.name}
                            </span>
                            <span className="text-xs font-semibold text-emerald-700">
                              {prov.isVerified
                                ? isRtl
                                  ? 'موثق'
                                  : 'Vérifié'
                                : isRtl
                                  ? 'تسجيل جديد'
                                  : 'Nouveau'}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span
                              className={`text-xs font-semibold inline-flex items-center gap-1 ${
                                prov.syncedToCloud ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {prov.syncedToCloud ? (
                                <>
                                  <Cloud className="w-3 h-3" />
                                  <span>{isRtl ? 'محفوظ سحابياً' : 'Cloud'}</span>
                                </>
                              ) : (
                                <>
                                  <Smartphone className="w-3 h-3" />
                                  <span>{isRtl ? 'محفوظ محلياً' : 'Local'}</span>
                                </>
                              )}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                prov.isAvailableNow ? 'text-[#0284C7]' : 'text-slate-500'
                              }`}
                            >
                              {prov.isAvailableNow
                                ? isRtl
                                  ? 'ظاهر في السوق'
                                  : 'Visible'
                                : isRtl
                                  ? 'مخفي مؤقتاً'
                                  : 'Masqué'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                            <span dir="ltr" className="font-mono font-tabular text-slate-800">
                              {prov.phone ||
                                prov.contactHandle ||
                                (isRtl ? 'مراسلة داخل المنصة' : 'Chat DARCOM')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{t.governorates[prov.governorate]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{catLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-tabular">
                              {prov.welcomeBonusTND.toFixed(0)} {isRtl ? 'د.ت رصيد' : 'TND'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-tabular">{formatShortDate(prov.createdAtMs)}</span>
                          </div>

                          {prov.notes && (
                            <p className="text-[11px] text-slate-500 truncate">{prov.notes}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleCopy(`link-${prov.id}`, personalLink)}
                            className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedKey === `link-${prov.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Link2 className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {copiedKey === `link-${prov.id}`
                                ? isRtl
                                  ? 'نُسخ!'
                                  : 'Copié !'
                                : isRtl
                                  ? 'نسخ رابط تسجيله'
                                  : 'Lien d’inscription'}
                            </span>
                          </button>

                          <a
                            href={buildWhatsAppInviteHref(
                              prov.phone,
                              'provider',
                              prov.name,
                              personalLink,
                              language
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold flex items-center gap-1.5"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{isRtl ? 'واتساب' : 'WhatsApp'}</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => void handleToggleAvailability(prov)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            {prov.isAvailableNow
                              ? isRtl
                                ? 'إخفاء'
                                : 'Masquer'
                              : isRtl
                                ? 'إظهار'
                                : 'Afficher'}
                          </button>

                          {confirmDeleteId === prov.id ? (
                            <button
                              type="button"
                              onClick={() => void handleDeleteProvider(prov.id)}
                              className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer"
                            >
                              {isRtl ? 'تأكيد الحذف' : 'Confirmer'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(prov.id)}
                              className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              aria-label={isRtl ? 'حذف' : 'Supprimer'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {starterProviders.map((mp) => {
                    const catLabel =
                      MOCK_CATEGORIES.find((c) => c.id === mp.categories[0])?.name[language] ||
                      mp.categories[0];
                    const personalLink = buildDirectRegistrationUrl('provider', {
                      name: mp.name,
                      governorate: mp.governorate,
                      categoryId: mp.categories[0],
                    });
                    return (
                      <div
                        key={mp.id}
                        className="p-4 bg-slate-50/50 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900">{mp.name}</span>
                            <span className="text-xs text-slate-500">
                              {isRtl ? 'ملف تأسيسي بالمنصة' : 'Profil initial'}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                            <span dir="ltr" className="font-mono font-tabular">
                              {mp.phone}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{t.governorates[mp.governorate]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{catLabel}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopy(`link-${mp.id}`, personalLink)}
                            className="px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 text-[#0284C7] border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedKey === `link-${mp.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Link2 className="w-3.5 h-3.5" />
                            )}
                            <span>{isRtl ? 'نسخ رابط التسجيل' : 'Lien d’inscription'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-200">
              {filteredCustomers.length === 0 ? (
                <div className="p-8 text-center space-y-2 bg-slate-50">
                  <p className="text-sm font-bold text-slate-700">
                    {isRtl
                      ? 'لا يوجد حرفاء مسجلون من طرف الإدارة بعد.'
                      : 'Aucun client enregistré par l’admin pour le moment.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => openRegistrationForm('customer')}
                    className="px-4 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-extrabold cursor-pointer"
                  >
                    {isRtl ? 'تسجيل أول حريف الآن' : 'Inscrire un premier client'}
                  </button>
                </div>
              ) : (
                filteredCustomers.map((cust) => {
                  const personalLink = buildDirectRegistrationUrl('customer', {
                    name: cust.name,
                    governorate: cust.governorate,
                  });
                  return (
                    <div
                      key={cust.id}
                      className="p-4 bg-white hover:bg-slate-50/80 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold text-sm text-slate-900">{cust.name}</span>
                          <span className="text-xs font-semibold text-[#0284C7]">
                            {cust.source === 'self'
                              ? isRtl
                                ? 'تسجيل ذاتي'
                                : 'Auto-inscrit'
                              : isRtl
                                ? 'مسجل بالإدارة'
                                : 'Inscrit par Admin'}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span
                            className={`text-xs font-semibold inline-flex items-center gap-1 ${
                              cust.syncedToCloud ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {cust.syncedToCloud ? (
                              <>
                                <Cloud className="w-3 h-3" />
                                <span>{isRtl ? 'سحابي' : 'Cloud'}</span>
                              </>
                            ) : (
                              <>
                                <Smartphone className="w-3 h-3" />
                                <span>{isRtl ? 'محلي' : 'Local'}</span>
                              </>
                            )}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                          <span dir="ltr" className="font-mono font-tabular text-slate-800">
                            {cust.phone ||
                              cust.contactHandle ||
                              (isRtl ? 'مراسلة داخل المنصة' : 'Chat DARCOM')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{t.governorates[cust.governorate]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-tabular">{formatShortDate(cust.createdAtMs)}</span>
                        </div>
                        {cust.notes && (
                          <p className="text-[11px] text-slate-500 truncate">{cust.notes}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleCopy(`link-${cust.id}`, personalLink)}
                          className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedKey === `link-${cust.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Link2 className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {copiedKey === `link-${cust.id}`
                              ? isRtl
                                ? 'نُسخ!'
                                : 'Copié !'
                              : isRtl
                                ? 'نسخ رابط تسجيله'
                                : 'Lien d’inscription'}
                          </span>
                        </button>

                        <a
                          href={buildWhatsAppInviteHref(
                            cust.phone,
                            'customer',
                            cust.name,
                            personalLink,
                            language
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{isRtl ? 'واتساب' : 'WhatsApp'}</span>
                        </a>

                        {confirmDeleteId === cust.id ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteCustomer(cust.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer"
                          >
                            {isRtl ? 'تأكيد الحذف' : 'Confirmer'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(cust.id)}
                            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            aria-label={isRtl ? 'حذف' : 'Supprimer'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
    </section>
  );
};
