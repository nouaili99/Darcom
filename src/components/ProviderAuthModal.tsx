import React, { useState, useEffect } from 'react';
import { ContactMethod, Language, Provider, TunisianGovernorate, CategoryId } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_CATEGORIES } from '../data/mockData';
import { supabase } from '../services/supabaseClient';
import { authenticateLocalProvider, registerLocalProvider } from '../utils/providerAuth';
import { saveSelfRegisteredProviderToCloud } from '../utils/adminDirectory';
import { LOCAL_PROMO_ASSETS } from '../utils/promoStorage';
import { SafeImage } from './SafeImage';
import { BackButton } from './BackButton';
import {
  X,
  Phone,
  Lock,
  User,
  MapPin,
  Wrench,
  Sparkles,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  MessageSquare,
  AtSign,
  Mail,
  Camera,
  Trash2,
} from 'lucide-react';

import { compressAvatarToDataUrl, DEFAULT_BRAND_ICON_URL } from '../utils/platformSettings';

interface ProviderAuthModalProps {
  language: Language;
  onClose: () => void;
  onLoginSuccess: (provider: Provider) => void;
  defaultWelcomeBonus: number;
  initialMode?: 'login' | 'signup';
  brandIconUrl?: string;
  prefillName?: string;
  prefillGovernorate?: TunisianGovernorate;
  prefillCategoryId?: CategoryId;
}

export const ProviderAuthModal: React.FC<ProviderAuthModalProps> = ({
  language,
  onClose,
  onLoginSuccess,
  defaultWelcomeBonus,
  initialMode = 'signup',
  brandIconUrl = DEFAULT_BRAND_ICON_URL,
  prefillName = '',
  prefillGovernorate = 'Tunis',
  prefillCategoryId = 'plumbing',
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [isSignup, setIsSignup] = useState(initialMode === 'signup');
  const [authIdentifierMode, setAuthIdentifierMode] = useState<'handle' | 'phone'>('handle');
  const [accountHandle, setAccountHandle] = useState('');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [contactMethod, setContactMethod] = useState<ContactMethod>('in_app_chat');
  const [contactHandle, setContactHandle] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState(prefillName);
  const [governorate, setGovernorate] = useState<TunisianGovernorate>(prefillGovernorate);
  const [categoryId, setCategoryId] = useState<CategoryId>(prefillCategoryId);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isCompressingAvatar, setIsCompressingAvatar] = useState(false);

  const governorates: TunisianGovernorate[] = [
    'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Sousse', 'Sfax', 'Bizerte', 'Monastir', 'Mahdia', 'Gabes'
  ];

  useEffect(() => {
    setIsSignup(initialMode === 'signup');
    if (prefillName) {
      setFullName(prefillName);
    }
    if (prefillGovernorate) {
      setGovernorate(prefillGovernorate);
    }
    if (prefillCategoryId) {
      setCategoryId(prefillCategoryId);
    }
  }, [initialMode, prefillName, prefillGovernorate, prefillCategoryId]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handlePhoneChange = (val: string) => {
    // Strip non-digits and optional leading 216
    let digits = val.replace(/\D/g, '');
    if (digits.startsWith('216') && digits.length > 8) {
      digits = digits.slice(3);
    }
    setPhoneDigits(digits.slice(0, 8));
  };

  const formattedFullPhone =
    phoneDigits.length === 8
      ? `+216 ${phoneDigits.slice(0, 2)} ${phoneDigits.slice(2, 5)} ${phoneDigits.slice(5, 8)}`
      : '';
  const normalizedPhoneE164 = phoneDigits.length === 8 ? `+216${phoneDigits}` : '';

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg(
        isRtl ? 'يرجى اختيار ملف صورة صالح (JPG / PNG).' : 'Veuillez sélectionner une image valide.'
      );
      return;
    }
    setErrorMsg(null);
    setIsCompressingAvatar(true);
    try {
      const compressed = await compressAvatarToDataUrl(file, 256);
      setAvatarPreview(compressed);
    } catch {
      setErrorMsg(
        isRtl ? 'تعذّر تجهيز الصورة، جرب صورة أخرى.' : 'Impossible de traiter cette image.'
      );
    } finally {
      setIsCompressingAvatar(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanHandle = accountHandle.trim();
    if (authIdentifierMode === 'phone') {
      if (phoneDigits.length < 8) {
        setErrorMsg(t.invalidPhone);
        return;
      }
    } else if (cleanHandle.length < 3) {
      setErrorMsg(
        isRtl
          ? 'يرجى إدخال اسم مستخدم أو بريد إلكتروني من 3 أحرف على الأقل.'
          : 'Veuillez saisir un identifiant ou e-mail d’au moins 3 caractères.'
      );
      return;
    }

    if (password.length < 6) {
      setErrorMsg(t.shortPassword);
      return;
    }

    if (isSignup && password !== confirmPassword) {
      setErrorMsg(t.passwordMismatch);
      return;
    }

    const authIdentifier = authIdentifierMode === 'phone' ? phoneDigits : cleanHandle;

    setIsLoading(true);

    try {
      const selectedCategory = MOCK_CATEGORIES.find(c => c.id === categoryId);
      const selectedTrack = selectedCategory?.track || 'estimated_range';

      if (isSignup) {
        if (supabase && authIdentifierMode === 'phone') {
          const { error } = await supabase.auth.signUp({
            email: `216${phoneDigits}@darcom.tn`,
            password,
          });
          if (error) throw error;
        }

        const resolvedContactMethod: ContactMethod =
          authIdentifierMode === 'phone' && contactMethod === 'in_app_chat'
            ? 'phone'
            : contactMethod;

        const resolvedHandle =
          resolvedContactMethod === 'email'
            ? contactHandle.trim() || (cleanHandle.includes('@') ? cleanHandle : '')
            : resolvedContactMethod === 'telegram'
              ? contactHandle.trim()
              : '';

        const newProvider: Provider = {
          id: `prov_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          name: fullName.trim() || cleanHandle || (isRtl ? 'حرفي معتمد' : 'Artisan Vérifié'),
          phone: formattedFullPhone,
          contactMethod: resolvedContactMethod,
          contactHandle: resolvedHandle || undefined,
          avatar: avatarPreview || LOCAL_PROMO_ASSETS.avatar,
          governorate,
          categories: [categoryId],
          track: selectedTrack,
          isVerified: true,
          isAvailableNow: true,
          isBoosted: false,
          kpis: {
            avgResponseMinutes: 10,
            punctualityRate: 96,
            completedJobsCount: 0,
            rating: 5.0,
          },
          bio: {
            ar: 'حرفي معتمد ومسجل حديثاً في شبكة داركم — التواصل متاح عبر المراسلة الآمنة داخل المنصة.',
            fr: 'Professionnel qualifié DARCOM — Joignable via la messagerie sécurisée.',
          },
          portfolio: [],
          leadCredits: 10,
          walletBalanceTND: defaultWelcomeBonus,
          tier: 'free',
          falseCancellationFlagsCount: 0,
        };

        const regResult = await registerLocalProvider(authIdentifier, password, newProvider);
        if (!regResult.ok) {
          setErrorMsg(
            isRtl
              ? 'هذا الحساب مسجل بالفعل، يرجى تسجيل الدخول باستخدام كلمة السر الخاصة بك.'
              : 'Ce compte est déjà inscrit. Veuillez vous connecter.'
          );
          return;
        }

        await saveSelfRegisteredProviderToCloud(regResult.provider, authIdentifier);
        onLoginSuccess(regResult.provider);
      } else {
        if (supabase && authIdentifierMode === 'phone') {
          const { error } = await supabase.auth.signInWithPassword({
            email: `216${phoneDigits}@darcom.tn`,
            password,
          });
          if (error) throw error;

          const supabaseProvider: Provider = {
            id: 'prov-' + phoneDigits,
            name: isRtl ? 'حرفي معتمد' : 'Professionnel DARCOM',
            phone: formattedFullPhone || normalizedPhoneE164,
            avatar: LOCAL_PROMO_ASSETS.avatar,
            governorate: 'Tunis',
            categories: ['plumbing'],
            track: 'estimated_range',
            isVerified: true,
            isAvailableNow: true,
            isBoosted: false,
            kpis: {
              avgResponseMinutes: 10,
              punctualityRate: 96,
              completedJobsCount: 0,
              rating: 5.0,
            },
            bio: {
              ar: 'أخصائي معتمد في شبكة داركم.',
              fr: 'Professionnel qualifié DARCOM.',
            },
            portfolio: [],
            leadCredits: 10,
            walletBalanceTND: defaultWelcomeBonus,
            tier: 'free',
            falseCancellationFlagsCount: 0,
          };
          onLoginSuccess(supabaseProvider);
          return;
        }

        const authResult = await authenticateLocalProvider(authIdentifier, password);
        if (!authResult.ok) {
          setErrorMsg(
            authResult.reason === 'not_found'
              ? isRtl
                ? 'لا يوجد حساب مسجل بهذه البيانات. يرجى إنشاء حساب مهني جديد أولاً.'
                : 'Aucun compte enregistré. Veuillez créer un compte pro.'
              : isRtl
                ? 'كلمة السر غير صحيحة، يرجى المحاولة مرة أخرى.'
                : 'Mot de passe incorrect.'
          );
          return;
        }

        onLoginSuccess(authResult.provider);
      }
    } catch (err: any) {
      setErrorMsg(err.message || (isRtl ? 'تعذّر تسجيل الدخول، يرجى التثبت من المعطيات.' : 'Erreur d’authentification.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200/80 my-6 flex flex-col"
        role="dialog"
        aria-modal="true"
      >
        {/* TOP HERO HEADER */}
        <div className="relative bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#0EA5E9] text-white px-6 pt-6 pb-5 overflow-hidden">
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#F59E0B_1px,transparent_1px)] [background-size:16px_16px]" />

          {/* Top Bar: Logo + Close Button */}
          <div className="relative z-10 flex items-center justify-between mb-4">
            <div className="inline-flex items-center gap-2.5 bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-white/25">
              <SafeImage
                src={brandIconUrl}
                alt="DARCOM"
                className="w-7 h-7 rounded-lg object-cover bg-white"
              />
              <span className="font-extrabold text-xs tracking-wide text-white">
                DARCOM | داركم PRO
              </span>
            </div>

            <div className="flex items-center gap-2">
              <BackButton
                language={language}
                variant="glass"
                compact
                onClick={onClose}
              />
              <button
                onClick={onClose}
                type="button"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stacked Top Editorial Title & Description */}
          <div className="relative z-10 space-y-2 text-start">
            <h3 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">
              {isSignup ? t.providerSignup : t.providerLogin}
            </h3>
            <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
              {t.authTopSubtitle}
            </p>

            {/* Top Welcome Bonus Pill Banner (integrated cleanly at the top) */}
            <div className="mt-3 inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-xs font-bold shadow-inner">
              <Sparkles className="w-4 h-4 text-amber-300 flex-shrink-0" />
              <span>
                {isRtl
                  ? `رصيد ترحيبي فوري بقيمة ${defaultWelcomeBonus.toFixed(0)} د.ت عند التسجيل`
                  : `Bonus de bienvenue immédiat : ${defaultWelcomeBonus.toFixed(0)} TND offerts`}
              </span>
            </div>
          </div>
        </div>

        {/* Segmented Tab Switcher (من فوق النموذج) */}
        <div className="px-6 pt-5 pb-1 bg-slate-50/70 border-b border-slate-100">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/70 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setIsSignup(true);
                setErrorMsg(null);
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                isSignup
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${isSignup ? 'text-orange-600' : 'text-slate-400'}`} />
              <span>{t.authTabSignup}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSignup(false);
                setErrorMsg(null);
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                !isSignup
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200/60'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ShieldCheck className={`w-3.5 h-3.5 ${!isSignup ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span>{t.authTabLogin}</span>
            </button>
          </div>
        </div>

        {/* Form Body — All Labels & Hints Placed Cleanly ON TOP of Inputs */}
        <form onSubmit={handleAuthSubmit} className="p-6 space-y-4 bg-white">
          {errorMsg && (
            <div className="p-3.5 bg-red-50 text-red-700 rounded-2xl text-xs font-bold border border-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Profile Photo & Full Name (Signup only) */}
          {isSignup && (
            <>
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center gap-3.5">
                <div className="relative flex-shrink-0">
                  <SafeImage
                    src={avatarPreview || LOCAL_PROMO_ASSETS.avatar}
                    fallbackSrc={LOCAL_PROMO_ASSETS.avatar}
                    alt={fullName || (isRtl ? 'صورة الحرفي' : 'Photo pro')}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-[#0284C7]/40 bg-white shadow-sm"
                  />
                  {avatarPreview && (
                    <button
                      type="button"
                      onClick={() => setAvatarPreview(null)}
                      aria-label={isRtl ? 'إزالة الصورة' : 'Supprimer la photo'}
                      className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-xs font-extrabold text-slate-800">
                    {isRtl ? 'صورتك الشخصية أو شعار الورشة (اختياري)' : 'Votre photo de profil / logo (optionnel)'}
                  </p>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {isRtl
                      ? 'تظهر صورتك للحرفاء في دليل داركم وتزيد من ثقتهم بك.'
                      : 'Visible aux clients dans l’annuaire DARCOM pour inspirer confiance.'}
                  </p>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold cursor-pointer transition-colors shadow-sm">
                    <Camera className="w-3.5 h-3.5" />
                    <span>
                      {isCompressingAvatar
                        ? isRtl
                          ? 'جاري التحميل...'
                          : 'Chargement...'
                        : avatarPreview
                          ? isRtl
                            ? 'تغيير الصورة'
                            : 'Changer la photo'
                          : isRtl
                            ? 'اختر صورة من هاتفك'
                            : 'Choisir une photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <User className="w-3.5 h-3.5 text-orange-600" />
                  <span>{t.fullNameLabel}</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isRtl ? 'مثال: صبري بن علي / شركة البناء الحديث' : 'Ex: Sabri Ben Ali / Entreprise BTP'}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all"
                />
              </div>
            </>
          )}

          {/* Privacy Identifier Switcher (Username/Email without phone OR optional phone) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  {isRtl ? 'التسجيل والدخول بخصوصية (بدون رقم هاتف)' : 'Inscription confidentielle (sans n° requis)'}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setAuthIdentifierMode('handle');
                  setErrorMsg(null);
                }}
                className={`py-2 px-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  authIdentifierMode === 'handle'
                    ? 'bg-white text-[#0284C7] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <AtSign className="w-3.5 h-3.5" />
                <span>{isRtl ? 'اسم مستخدم / بريد' : 'Pseudo / E-mail'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthIdentifierMode('phone');
                  setErrorMsg(null);
                }}
                className={`py-2 px-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  authIdentifierMode === 'phone'
                    ? 'bg-white text-orange-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{isRtl ? 'رقم الهاتف (اختياري)' : 'Téléphone (optionnel)'}</span>
              </button>
            </div>
          </div>

          {authIdentifierMode === 'handle' ? (
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <AtSign className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>
                  {isRtl ? 'اسم المستخدم المهني أو البريد الإلكتروني' : 'Identifiant pro ou E-mail'}
                </span>
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={accountHandle}
                onChange={(e) => setAccountHandle(e.target.value)}
                placeholder="sabri_pro / sabri@mail.com"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7] transition-all"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-orange-600" />
                  <span>{t.phoneLabel}</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400 font-tabular">
                  +216 XX XXX XXX ({t.phoneHint})
                </span>
              </label>
              <div dir="ltr" className="flex items-center rounded-2xl border border-slate-200 bg-slate-50/70 focus-within:bg-white focus-within:ring-2 focus-within:ring-orange-500/30 focus-within:border-orange-500 overflow-hidden transition-all">
                <span className="px-3.5 py-3 bg-slate-100 text-slate-700 font-extrabold text-sm border-r border-slate-200 font-tabular select-none">
                  🇹🇳 +216
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phoneDigits}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="98 123 456"
                  className="flex-1 px-4 py-3 bg-transparent text-sm font-tabular font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none tracking-wider"
                />
                {phoneDigits.length === 8 && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mr-3 flex-shrink-0" />
                )}
              </div>
            </div>
          )}

          {isSignup && (
            <div className="bg-sky-50/80 border border-sky-200 rounded-2xl p-3.5 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <MessageSquare className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>{isRtl ? 'وسيلة التواصل المفضلة مع الحرفاء:' : 'Canal de contact préféré :'}</span>
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setContactMethod('in_app_chat')}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                    contactMethod === 'in_app_chat'
                      ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {isRtl ? 'مراسلة داخلية' : 'Chat DARCOM'}
                </button>
                <button
                  type="button"
                  onClick={() => setContactMethod('telegram')}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                    contactMethod === 'telegram'
                      ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {isRtl ? 'تيليغرام @' : 'Telegram @'}
                </button>
                <button
                  type="button"
                  onClick={() => setContactMethod('email')}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                    contactMethod === 'email'
                      ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {isRtl ? 'بريد إلكتروني' : 'E-mail'}
                </button>
              </div>
              {(contactMethod === 'telegram' || contactMethod === 'email') && (
                <div className="relative">
                  <Mail className={`w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 ${isRtl ? 'right-3' : 'left-3'}`} />
                  <input
                    type="text"
                    dir="ltr"
                    value={contactHandle}
                    onChange={(e) => setContactHandle(e.target.value)}
                    placeholder={contactMethod === 'telegram' ? '@username_pro' : 'pro@mail.com'}
                    className={`w-full py-2 ${isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'} rounded-xl border border-sky-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0284C7]`}
                  />
                </div>
              )}
            </div>
          )}

          {/* Password & Confirm Password (Labels strictly ON TOP) */}
          <div className={`grid gap-4 ${isSignup ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
            <div className="space-y-1.5">
              <label className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-orange-600" />
                  <span>{t.passwordLabel}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-orange-600 flex items-center gap-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all"
              />
            </div>

            {isSignup && (
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Lock className="w-3.5 h-3.5 text-orange-600" />
                  <span>{t.confirmPasswordLabel}</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all"
                />
              </div>
            )}
          </div>

          {/* Governorate & Specialty (Signup only, Labels strictly ON TOP) */}
          {isSignup && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <MapPin className="w-3.5 h-3.5 text-orange-600" />
                  <span>{isRtl ? 'الولاية / منطقة العمل' : 'Gouvernorat / Zone'}</span>
                </label>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value as TunisianGovernorate)}
                  className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all"
                >
                  {governorates.map((gov) => (
                    <option key={gov} value={gov}>
                      {t.governorates[gov]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Wrench className="w-3.5 h-3.5 text-orange-600" />
                  <span>{isRtl ? 'الاختصاص الأساسي' : 'Spécialité principale'}</span>
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value as CategoryId)}
                  className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all"
                >
                  {MOCK_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name[language]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Primary Submit CTA */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-extrabold text-sm shadow-lg shadow-orange-600/25 flex items-center justify-center gap-2 transition-all mt-2 cursor-pointer disabled:opacity-60"
          >
            <span>{isSignup ? t.signupButton : t.loginButton}</span>
            {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
          </button>

          {/* Footer Switch Link */}
          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setIsSignup(!isSignup);
                setErrorMsg(null);
              }}
              className="text-xs text-slate-600 hover:text-orange-600 font-bold transition-colors cursor-pointer"
            >
              {isSignup ? t.haveAccount : t.noAccount}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
