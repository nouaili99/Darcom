import React, { useState, useEffect } from 'react';
import { ContactMethod, Language, TunisianGovernorate } from '../types/marketplace';
import { translations } from '../i18n/translations';
import {
  CustomerProfile,
  authenticateLocalCustomer,
  registerLocalCustomer,
} from '../utils/customerAuth';
import { saveSelfRegisteredCustomerToCloud } from '../utils/adminDirectory';
import { SafeImage } from './SafeImage';
import { BackButton } from './BackButton';
import {
  X,
  Phone,
  Lock,
  User,
  MapPin,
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
} from 'lucide-react';

import { DEFAULT_BRAND_ICON_URL } from '../utils/platformSettings';

interface CustomerAuthModalProps {
  language: Language;
  onClose: () => void;
  onLoginSuccess: (customer: CustomerProfile) => void;
  initialMode?: 'login' | 'signup';
  brandIconUrl?: string;
  prefillName?: string;
  prefillGovernorate?: TunisianGovernorate;
}

export const CustomerAuthModal: React.FC<CustomerAuthModalProps> = ({
  language,
  onClose,
  onLoginSuccess,
  initialMode = 'login',
  brandIconUrl = DEFAULT_BRAND_ICON_URL,
  prefillName = '',
  prefillGovernorate = 'Tunis',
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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
  }, [initialMode, prefillName, prefillGovernorate]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handlePhoneChange = (val: string) => {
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
      if (isSignup) {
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

        const profile: CustomerProfile = {
          id: `cust_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          name: fullName.trim() || cleanHandle || (isRtl ? 'حريف داركم' : 'Client DARCOM'),
          phone: formattedFullPhone,
          governorate,
          username: authIdentifierMode === 'handle' ? cleanHandle : undefined,
          contactMethod: resolvedContactMethod,
          contactHandle: resolvedHandle || undefined,
        };
        const reg = await registerLocalCustomer(authIdentifier, password, profile);
        if (!reg.ok) {
          setErrorMsg(
            isRtl
              ? 'هذا الحساب مسجل بالفعل، يرجى تسجيل الدخول.'
              : 'Ce compte existe déjà. Veuillez vous connecter.'
          );
          return;
        }
        await saveSelfRegisteredCustomerToCloud(reg.customer, authIdentifier);
        onLoginSuccess(reg.customer);
      } else {
        const auth = await authenticateLocalCustomer(authIdentifier, password);
        if (!auth.ok) {
          setErrorMsg(
            auth.reason === 'not_found'
              ? isRtl
                ? 'لا يوجد حساب حريف مسجل بهذه البيانات. أنشئ حساباً جديداً أولاً.'
                : 'Aucun compte client trouvé. Veuillez créer un compte.'
              : isRtl
                ? 'كلمة السر غير صحيحة.'
                : 'Mot de passe incorrect.'
          );
          return;
        }
        onLoginSuccess(auth.customer);
      }
    } catch {
      setErrorMsg(isRtl ? 'تعذّر إتمام الدخول، يرجى التثبت من المعطيات.' : 'Erreur de connexion.');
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
        <div className="relative bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#0EA5E9] text-white px-6 pt-6 pb-5 overflow-hidden">
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#F59E0B_1px,transparent_1px)] [background-size:16px_16px]" />

          <div className="relative z-10 flex items-center justify-between mb-4">
            <div className="inline-flex items-center gap-2.5 bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-2xl border border-white/25">
              <SafeImage
                src={brandIconUrl}
                alt="DARCOM"
                className="w-7 h-7 rounded-lg object-cover bg-white"
              />
              <span className="font-extrabold text-xs tracking-wide text-white">
                {isRtl ? 'DARCOM | فضاء الحرفاء' : 'DARCOM | Espace Client'}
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
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="relative z-10 space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">
              {isSignup
                ? isRtl
                  ? 'إنشاء حساب حريف جديد'
                  : 'Créer un compte client'
                : isRtl
                  ? 'تسجيل دخول الحريف'
                  : 'Connexion Espace Client'}
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 leading-relaxed">
              {isRtl
                ? 'اطلب خدمات الصيانة والمقاولات وتابع طلباتك تحت ضمان داركم (بدون لوحة المهنيين).'
                : 'Commandez vos services et suivez vos chantiers sous garantie DARCOM.'}
            </p>
          </div>
        </div>

        <div className="px-6 pt-4 pb-2 bg-slate-50/70 border-b border-slate-200">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/80 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setIsSignup(false);
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-xl font-extrabold text-xs sm:text-sm transition-all cursor-pointer ${
                !isSignup
                  ? 'bg-white text-[#0284C7] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isRtl ? 'دخول الحريف' : 'Connexion'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSignup(true);
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-xl font-extrabold text-xs sm:text-sm transition-all cursor-pointer ${
                isSignup
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isRtl ? 'حساب حريف جديد' : 'Nouveau client'}
            </button>
          </div>
        </div>

        <form onSubmit={handleAuthSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isSignup && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-orange-600" />
                  <span>{isRtl ? 'الاسم الكامل' : 'Nom complet'}</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isRtl ? 'مثال: سليم الماجري' : 'Ex: Slim Mejri'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0284C7] text-sm text-slate-900 bg-slate-50/50 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-orange-600" />
                  <span>{t.selectGovernorate}</span>
                </label>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value as TunisianGovernorate)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0284C7] text-sm font-medium bg-slate-50/50 focus:bg-white text-slate-900"
                >
                  {governorates.map((gov) => (
                    <option key={gov} value={gov}>
                      {t.governorates[gov]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Privacy Reassurance + Identifier Mode Switcher */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>
                  {isRtl ? 'التسجيل والدخول بخصوصية (بدون رقم هاتف)' : 'Connexion confidentielle (sans n° requis)'}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setAuthIdentifierMode('handle');
                  setErrorMsg(null);
                }}
                className={`py-2 px-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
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
                className={`py-2 px-2.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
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
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <AtSign className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>
                  {isRtl ? 'اسم المستخدم أو البريد الإلكتروني' : 'Nom d’utilisateur ou E-mail'}
                </span>
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={accountHandle}
                onChange={(e) => setAccountHandle(e.target.value)}
                placeholder="salim_tn / salim@mail.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0284C7] text-sm text-slate-900 bg-slate-50/50 focus:bg-white"
              />
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-orange-600" />
                  <span>{t.phoneLabel}</span>
                </label>
                <span className="text-[11px] font-bold text-slate-400 font-tabular" dir="ltr">
                  +216 XX XXX XXX
                </span>
              </div>
              <div
                dir="ltr"
                className="flex items-center rounded-xl border border-slate-300 bg-slate-50/50 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0284C7] overflow-hidden"
              >
                <span className="px-3.5 py-2.5 bg-slate-100 border-r border-slate-300 text-xs font-extrabold text-slate-700 font-tabular flex items-center gap-1.5 select-none">
                  🇹🇳 +216
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phoneDigits}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="98 123 456"
                  className="flex-1 px-3.5 py-2.5 bg-transparent focus:outline-none text-sm font-tabular tracking-wide text-slate-900"
                />
                {phoneDigits.length === 8 && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 mr-3 flex-shrink-0" />
                )}
              </div>
            </div>
          )}

          {isSignup && (
            <div className="bg-sky-50/80 border border-sky-200 rounded-2xl p-3 space-y-2">
              <label className="block text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>{isRtl ? 'وسيلة التواصل المفضلة مع الحرفي:' : 'Canal de contact préféré :'}</span>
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
                    placeholder={contactMethod === 'telegram' ? '@username' : 'name@email.com'}
                    className={`w-full py-2 ${isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'} rounded-xl border border-sky-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0284C7]`}
                  />
                </div>
              )}
            </div>
          )}

          <div className={`grid grid-cols-1 ${isSignup ? 'sm:grid-cols-2' : ''} gap-3.5`}>
            <div>
              <label className="block text-xs font-extrabold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-orange-600" />
                <span>{t.passwordLabel}</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0284C7] text-sm bg-slate-50/50 focus:bg-white text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute top-1/2 -translate-y-1/2 ${
                    isRtl ? 'left-3' : 'right-3'
                  } text-slate-400 hover:text-slate-700 cursor-pointer`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSignup && (
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t.confirmPasswordLabel}</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0284C7] text-sm bg-slate-50/50 focus:bg-white text-slate-900"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl font-extrabold text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 min-h-[48px] bg-gradient-to-r from-[#0284C7] to-[#0369A1] hover:from-[#0369A1] hover:to-[#075985]"
          >
            <span>
              {isLoading
                ? '...'
                : isSignup
                  ? isRtl
                    ? 'إنشاء حساب الحريف والدخول'
                    : 'Créer mon compte client'
                  : isRtl
                    ? 'دخول إلى لوحة الحرفاء'
                    : 'Entrer dans l’Espace Client'}
            </span>
            {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
};
