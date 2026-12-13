import React, { useState } from 'react';
import { Language, ServiceOrder, Provider, WalletTransaction } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { TopUpModal } from './TopUpModal';
import { ProviderAuthModal } from './ProviderAuthModal';
import { PlatformSettings, compressAvatarToDataUrl, getPublicShareUrl } from '../utils/platformSettings';
import { LOCAL_PROMO_ASSETS } from '../utils/promoStorage';
import { maskPhoneNumber, updateLocalProviderAvatar } from '../utils/providerAuth';
import { updateProviderAvatarInDirectory } from '../utils/adminDirectory';
import { ORDER_MESSAGES_UPDATED_EVENT, getContactMethodLabel, getOrderMessageCount } from '../utils/orderMessages';
import { copyTextSafe } from '../utils/iosCompat';
import { SafeImage } from './SafeImage';
import { PlatformQRBannerCard } from './PlatformQRBannerCard';
import { BackButton } from './BackButton';
import { OrderChatPanel } from './OrderChatPanel';
import { Briefcase, CheckCircle2, Clock, MapPin, Phone, FileText, Award, ShieldCheck, Upload, Wallet, CreditCard, AlertTriangle, ArrowRight, ArrowLeft, History, Plus, X, Edit3, Copy, Lock, Eye, EyeOff, MessageSquare, Camera } from 'lucide-react';

interface ProviderViewProps {
  language: Language;
  orders: ServiceOrder[];
  onAcceptOrder: (orderId: string, etaMinutes: number) => void;
  onReportNoShow: (orderId: string) => void;
  onUpdateOrderStatus: (orderId: string, status: ServiceOrder['status']) => void;
  defaultWelcomeBonus: number;
  activeProvider?: Provider;
  onProviderUpdate?: (prov: Provider) => void;
  onOpenShareQR?: () => void;
  platformSettings?: PlatformSettings;
  isProviderAuthenticated?: boolean;
  onProviderAuthenticated?: () => void;
  onLogout?: () => void;
  onGoBack?: () => void;
}

const EMPTY_PROVIDER_STATE: Provider = {
  id: 'guest-provider',
  name: '',
  avatar: LOCAL_PROMO_ASSETS.avatar,
  phone: '',
  contactMethod: 'in_app_chat',
  governorate: 'Tunis',
  categories: ['plumbing'],
  track: 'estimated_range',
  isVerified: false,
  isAvailableNow: false,
  isBoosted: false,
  kpis: {
    avgResponseMinutes: 0,
    punctualityRate: 100,
    completedJobsCount: 0,
    rating: 5.0,
  },
  bio: { ar: '', fr: '' },
  portfolio: [],
  leadCredits: 0,
  walletBalanceTND: 0,
  tier: 'free',
  falseCancellationFlagsCount: 0,
};

export const ProviderView: React.FC<ProviderViewProps> = ({
  language,
  orders,
  onAcceptOrder,
  onReportNoShow,
  onUpdateOrderStatus,
  defaultWelcomeBonus,
  activeProvider,
  onProviderUpdate,
  onOpenShareQR,
  platformSettings,
  isProviderAuthenticated = false,
  onProviderAuthenticated,
  onLogout,
  onGoBack,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [localProvider, setLocalProvider] = useState<Provider>(EMPTY_PROVIDER_STATE);
  const currentProvider = activeProvider || localProvider;
  const setCurrentProvider = (updater: Provider | ((prev: Provider) => Provider)) => {
    const next = typeof updater === 'function' ? updater(currentProvider) : updater;
    setLocalProvider(next);
    if (onProviderUpdate) onProviderUpdate(next);
  };
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>('signup');
  const [etaSelection, setEtaSelection] = useState<Record<string, number>>({});
  const [quoteNotes, setQuoteNotes] = useState('');
  const [translatedQuote, setTranslatedQuote] = useState('');
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [isUploadFormOpen, setIsUploadFormOpen] = useState(false);
  const [newWorkTitle, setNewWorkTitle] = useState('');
  const [newWorkImage, setNewWorkImage] = useState('');
  const [providerToast, setProviderToast] = useState<string | null>(null);
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [showOwnPhone, setShowOwnPhone] = useState(false);
  const [phoneDraft, setPhoneDraft] = useState(currentProvider.phone);
  const [hasPaidRecharge, setHasPaidRecharge] = useState(false);
  const [openChatOrderId, setOpenChatOrderId] = useState<string | null>(null);
  const [msgRefreshTick, setMsgRefreshTick] = useState(0);

  React.useEffect(() => {
    const sync = () => setMsgRefreshTick((t) => t + 1);
    window.addEventListener(ORDER_MESSAGES_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ORDER_MESSAGES_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const incomingLeads = orders.filter(o => o.governorate === currentProvider.governorate && o.status === 'pending_dispatch');
  
  const myAcceptedJobs = isProviderAuthenticated
    ? orders.filter(o => 
        o.assignedProviderId === currentProvider.id || 
        (o.status !== 'pending_dispatch' && o.status !== 'cancelled' && ((Boolean(currentProvider.phone) && o.assignedProviderPhone === currentProvider.phone) || o.assignedProviderName === currentProvider.name))
      )
    : [];

  const handleFormatDevisTemplate = () => {
    if (!quoteNotes.trim()) return;
    const formatted =
      language === 'ar'
        ? `عرض سعر مبدئي (Devis DARCOM)\nالحرفي / المؤسسة: ${currentProvider.name}\nالولاية: ${t.governorates[currentProvider.governorate]}\nالتواصل والحجز: حصرياً عبر منصة داركم DARCOM\n--------------------------\nتفاصيل الأشغال المقترحة:\n• ${quoteNotes.trim()}\n--------------------------\nشروط الدفع والضمان:\n• معاينة وتنفيذ وفق معايير الجودة التونسية\n• الدفع بعد التثبت والإنجاز تحت ضمان داركم`
        : `DEVIS ESTIMATIF DARCOM\nProfessionnel : ${currentProvider.name}\nGouvernorat : ${t.governorates[currentProvider.governorate]}\nContact : Exclusivement via la plateforme DARCOM\n--------------------------\nDétails des travaux proposés :\n• ${quoteNotes.trim()}\n--------------------------\nConditions & Garantie :\n• Réalisation conforme aux normes tunisiennes\n• Suivi et paiement sécurisé sous garantie DARCOM`;
    setTranslatedQuote(formatted);
  };

  const handleAcceptLeadWithBalanceCheck = (lead: ServiceOrder, eta: number) => {
    if (!isProviderAuthenticated) {
      setWarningMsg(
        language === 'ar'
          ? 'يرجى تسجيل الدخول أو إنشاء حساب مهني أولاً لدفع رسوم القبول وكشف رقم هاتف الزبون.'
          : 'Veuillez vous connecter pour accepter ce chantier et débloquer le numéro du client.'
      );
      setAuthInitialMode('login');
      setIsAuthOpen(true);
      return;
    }

    const fee = lead.acceptanceFeeTND || 3.00;
    if (currentProvider.walletBalanceTND < fee) {
      setWarningMsg(t.insufficientBalance);
      setIsTopUpOpen(true);
      return;
    }

    setWarningMsg(null);
    setCurrentProvider(prev => ({
      ...prev,
      walletBalanceTND: prev.walletBalanceTND - fee
    }));

    // Record transaction
    const newTx: WalletTransaction = {
      id: 'tx-' + Date.now(),
      providerId: currentProvider.id,
      type: 'lead_fee',
      amountTND: fee,
      status: 'completed',
      referenceCode: `ORD-${lead.id}`,
      createdAt: new Date().toISOString()
    };
    setTransactions(prev => [newTx, ...prev]);

    onAcceptOrder(lead.id, eta);
  };

  const handleTopUpSubmitted = (amount: number, type: any, ref?: string, proofUrl?: string) => {
    setCurrentProvider(prev => ({
      ...prev,
      walletBalanceTND: prev.walletBalanceTND + amount
    }));

    const newTx: WalletTransaction = {
      id: 'tx-' + Date.now(),
      providerId: currentProvider.id,
      type: type,
      amountTND: amount,
      status: 'completed',
      referenceCode: ref,
      proofUrl,
      createdAt: new Date().toISOString()
    };
    setTransactions(prev => [newTx, ...prev]);
    setHasPaidRecharge(true);

    setIsTopUpOpen(false);
    setWarningMsg(null);
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="flex items-center justify-between gap-3">
        <BackButton
          language={language}
          onClick={() => {
            if (isUploadFormOpen) {
              setIsUploadFormOpen(false);
              return;
            }
            if (onGoBack) {
              onGoBack();
            } else if (onLogout) {
              onLogout();
            }
          }}
        />
        <span className="text-xs font-bold text-slate-500">
          {language === 'ar' ? 'لوحة المهنيين والحرفيين' : 'Tableau de bord Professionnel'}
        </span>
      </div>

      {/* Welcome Bonus Banner — Top-aligned Info + Clean Actions */}
      <div className="bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#0EA5E9] rounded-3xl p-6 text-white shadow-lg border border-sky-300/40 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/30 text-amber-200 text-xs font-extrabold">
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span>{language === 'ar' ? 'رصيد الترحيب التلقائي نشط' : 'Bonus de bienvenue actif'}</span>
            </div>
            <p className="text-xs sm:text-sm text-sky-50 leading-relaxed font-medium">{t.welcomeBonusBanner}</p>
          </div>
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {isProviderAuthenticated ? (
              <>
                <span className="px-3.5 py-2 bg-emerald-500/25 border border-emerald-300/40 text-emerald-100 rounded-xl text-xs font-extrabold whitespace-nowrap">
                  {language === 'ar' ? '✓ حساب مهني مفعل' : '✓ Compte Pro actif'}
                </span>
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="px-4 py-2.5 bg-white/15 hover:bg-red-500/80 text-white rounded-xl text-xs font-bold whitespace-nowrap border border-white/30 transition-all cursor-pointer"
                  >
                    {language === 'ar' ? 'تسجيل الخروج' : 'Déconnexion'}
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    setAuthInitialMode('signup');
                    setIsAuthOpen(true);
                  }}
                  className="px-4 py-2.5 bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white rounded-xl text-xs font-extrabold whitespace-nowrap shadow-md transition-all cursor-pointer"
                >
                  {t.authTabSignup}
                </button>
                <button
                  onClick={() => {
                    setAuthInitialMode('login');
                    setIsAuthOpen(true);
                  }}
                  className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-bold whitespace-nowrap border border-white/30 transition-all cursor-pointer"
                >
                  {t.authTabLogin}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Header Profile Summary with Wallet Card */}
      <div className="bg-gradient-to-r from-[#0284C7] to-[#0369A1] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-sky-300/40 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-4 rtl:space-x-reverse">
          <div className="relative flex-shrink-0">
            <SafeImage
              src={currentProvider.avatar}
              fallbackSrc={LOCAL_PROMO_ASSETS.avatar}
              alt={currentProvider.name}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-amber-300 shadow-md"
            />
            {isProviderAuthenticated && (
              <label
                title={language === 'ar' ? 'تغيير صورتك الشخصية' : 'Changer votre photo'}
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center shadow-md border border-white cursor-pointer transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file || !file.type.startsWith('image/')) return;
                    try {
                      const compressed = await compressAvatarToDataUrl(file, 256);
                      setCurrentProvider((prev) => ({ ...prev, avatar: compressed }));
                      updateLocalProviderAvatar(currentProvider.id, compressed);
                      void updateProviderAvatarInDirectory(currentProvider.id, compressed);
                    } catch {
                      // ignore invalid image
                    }
                  }}
                />
              </label>
            )}
          </div>
          <div>
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <h2 className="text-xl font-bold">{currentProvider.name}</h2>
              <span className="px-2.5 py-0.5 text-xs font-bold bg-emerald-500/25 text-emerald-100 border border-emerald-300/40 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> {t.verifiedPro}
              </span>
            </div>
            <p className="text-sm text-sky-100 mt-0.5">{t.governorates[currentProvider.governorate]} • {t.categories[currentProvider.categories[0]]}</p>
            {isProviderAuthenticated ? (
              isEditingPhone ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!phoneDraft.trim()) return;
                    setCurrentProvider((prev) => ({ ...prev, phone: phoneDraft.trim() }));
                    setIsEditingPhone(false);
                  }}
                  className="flex items-center gap-1.5 mt-1.5"
                >
                  <input
                    type="text"
                    dir="ltr"
                    value={phoneDraft}
                    onChange={(e) => setPhoneDraft(e.target.value)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-600 text-xs text-white font-tabular w-36 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {language === 'ar' ? 'حفظ' : 'OK'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingPhone(false)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] cursor-pointer"
                  >
                    ✕
                  </button>
                </form>
              ) : currentProvider.phone ? (
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <p className="text-xs text-amber-200 font-tabular" dir="ltr">
                    {showOwnPhone ? currentProvider.phone : maskPhoneNumber(currentProvider.phone)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowOwnPhone((prev) => !prev)}
                    className="text-[11px] text-sky-100 hover:text-white inline-flex items-center gap-1 underline cursor-pointer"
                  >
                    {showOwnPhone ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showOwnPhone ? (language === 'ar' ? 'إخفاء' : 'Masquer') : (language === 'ar' ? 'إظهار رقمي' : 'Afficher')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhoneDraft(currentProvider.phone);
                      setIsEditingPhone(true);
                    }}
                    className="text-[11px] text-sky-100 hover:text-white inline-flex items-center gap-1 underline cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{language === 'ar' ? 'تغيير الهاتف' : 'Modifier'}</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-white/15 text-emerald-200 text-xs font-bold">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{getContactMethodLabel(currentProvider.contactMethod, language)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPhoneDraft('');
                      setIsEditingPhone(true);
                    }}
                    className="text-[11px] text-sky-100 hover:text-white inline-flex items-center gap-1 underline cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{language === 'ar' ? 'إضافة هاتف (اختياري)' : 'Ajouter tél. (optionnel)'}</span>
                  </button>
                </div>
              )
            ) : (
              <div className="flex items-center gap-2 mt-1">
                <p className="text-xs text-sky-100 flex items-center gap-1 font-tabular" dir="ltr">
                  <Lock className="w-3 h-3 text-amber-300" />
                  <span>+216 •• ••• •••</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialMode('login');
                    setIsAuthOpen(true);
                  }}
                  className="text-[11px] text-amber-200 hover:text-white underline cursor-pointer font-bold"
                >
                  {language === 'ar' ? 'سجّل دخولك لعرض رقمك' : 'Se connecter'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Wallet & Top Up Card */}
        <div className="flex items-center gap-4 bg-white/15 backdrop-blur-md p-4 rounded-2xl border border-white/25">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-12 h-12 rounded-xl bg-orange-500 text-white flex items-center justify-center shadow-sm">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-sky-100 block">{t.walletBalance}</span>
              <span className="text-xl font-extrabold text-white font-tabular">{currentProvider.walletBalanceTND.toFixed(2)} {t.tndCurrency}</span>
            </div>
          </div>
          <button
            onClick={() => setIsTopUpOpen(true)}
            className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>{t.rechargeWallet}</span>
          </button>
        </div>
      </div>

      {/* Quick Provider Navigation Bar */}
      <nav
        aria-label={language === 'ar' ? 'تصفح أقسام المحترف' : 'Navigation Pro'}
        className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-2.5 shadow-sm flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={() => document.getElementById('provider-leads-section')?.scrollIntoView({ behavior: 'smooth' })}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-extrabold whitespace-nowrap cursor-pointer"
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>{t.myLeads}</span>
          <span className="px-1.5 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-tabular">
            {incomingLeads.length}
          </span>
        </button>
        {myAcceptedJobs.length > 0 && (
          <button
            type="button"
            onClick={() => document.getElementById('provider-jobs-section')?.scrollIntoView({ behavior: 'smooth' })}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-extrabold whitespace-nowrap cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'أشغالي النشطة' : 'Chantiers actifs'}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-tabular">
              {myAcceptedJobs.length}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={() => document.getElementById('provider-wallet-section')?.scrollIntoView({ behavior: 'smooth' })}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap cursor-pointer"
        >
          <History className="w-3.5 h-3.5 text-orange-600" />
          <span>{language === 'ar' ? 'سجل المحفظة' : 'Historique'}</span>
        </button>
        <button
          type="button"
          onClick={() => document.getElementById('provider-devis-guide-section')?.scrollIntoView({ behavior: 'smooth' })}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold whitespace-nowrap cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5 text-orange-600" />
          <span>{language === 'ar' ? 'قالب عرض السعر Devis' : 'Modèle Devis Pro'}</span>
        </button>
      </nav>

      {warningMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-sm font-bold flex items-center justify-between">
          <span>{warningMsg}</span>
          <button onClick={() => setIsTopUpOpen(true)} className="px-3 py-1 bg-red-600 text-white text-xs rounded-lg">
            {t.rechargeWallet}
          </button>
        </div>
      )}

      {/* MY ACCEPTED & ACTIVE JOBS SECTION (Phone Revealed + 2-Hour Report) */}
      {!isProviderAuthenticated ? (
        <section className="bg-white rounded-3xl p-6 border border-sky-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center flex-shrink-0">
              <Lock className="w-5 h-5 text-[#0284C7]" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                {language === 'ar'
                  ? 'أرقام هواتف الزبائن محمية في لوحة الحرفي'
                  : 'Numéros des clients protégés dans l’Espace Pro'}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {language === 'ar'
                  ? 'سجّل دخولك وقم بشحن محفظتك أو تأكيد الدفع لكشف أرقام الزبائن المقبولين والتواصل معهم.'
                  : 'Connectez-vous et validez le paiement pour révéler les coordonnées des clients.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setAuthInitialMode('login');
              setIsAuthOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold whitespace-nowrap cursor-pointer shadow-sm"
          >
            {language === 'ar' ? 'تسجيل الدخول كحرفي' : 'Connexion Pro'}
          </button>
        </section>
      ) : myAcceptedJobs.length > 0 && (
        <section id="provider-jobs-section" className="scroll-mt-24 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>{language === 'ar' ? 'الأشغال المقبولة وقيد التنفيذ' : 'Mes Chantiers Acceptés & En Cours'}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {language === 'ar' ? 'يُكشف رقم هاتف الزبون فقط بعد شحن المحفظة وتفعيل الدفع للطلب.' : 'Le numéro du client est débloqué uniquement après paiement confirmé.'}
              </p>
            </div>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full">
              {myAcceptedJobs.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {myAcceptedJobs.map(job => {
              const canRevealCustomerPhone =
                isProviderAuthenticated &&
                job.phoneRevealed &&
                (hasPaidRecharge || !!job.escrowPaid);
              return (
              <div key={job.id} className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-orange-600 font-tabular">#{job.id}</span>
                  <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                    job.status === 'disputed_cancellation' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {t.statuses[job.status]}
                  </span>
                </div>

                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-base">{job.customerName}</span>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenChatOrderId((prev) => (prev === job.id ? null : job.id))
                        }
                        className="px-3 py-1.5 bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>
                          {openChatOrderId === job.id
                            ? language === 'ar'
                              ? 'إخفاء المحادثة'
                              : 'Masquer le chat'
                            : language === 'ar'
                              ? 'المراسلة الآمنة مع الحريف'
                              : 'Chat sécurisé client'}
                        </span>
                        {msgRefreshTick >= 0 && getOrderMessageCount(job.id) > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-white/25 text-[10px] font-tabular">
                            {getOrderMessageCount(job.id)}
                          </span>
                        )}
                      </button>

                      {/* Optional Phone Reveal Gate if customer provided phone */}
                      {job.customerPhone ? (
                        canRevealCustomerPhone ? (
                          <a
                            href={`tel:${job.customerPhone}`}
                            className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm hover:bg-emerald-700 transition-all font-tabular"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{job.customerPhone}</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsTopUpOpen(true)}
                            className="px-3 py-1.5 bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-800 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5 text-orange-600" />
                            <span>
                              {language === 'ar'
                                ? 'رقم محمي — اشحن للكشف'
                                : 'N° masqué'}
                            </span>
                          </button>
                        )
                      ) : (
                        <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-[11px] font-bold">
                          {getContactMethodLabel(job.customerContactMethod, language)}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-slate-500 text-xs flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-orange-600" />
                    <span>
                      {canRevealCustomerPhone || !job.customerPhone
                        ? `${job.address} (${t.governorates[job.governorate]})`
                        : t.governorates[job.governorate]}
                    </span>
                  </p>
                  <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">{job.description}</p>
                </div>

                {openChatOrderId === job.id && (
                  <OrderChatPanel
                    language={language}
                    order={job}
                    currentRole="provider"
                    senderName={currentProvider.name}
                    compact
                  />
                )}

                {/* Anti-Fraud 2-Hour Report Button & Status Progression */}
                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  {job.status !== 'completed' && job.status !== 'disputed_cancellation' && (
                    <button
                      onClick={() => onReportNoShow(job.id)}
                      className="text-[11px] font-bold text-red-600 hover:text-red-700 underline flex items-center gap-1"
                      title={language === 'ar' ? 'الإبلاغ متاح فقط خلال ساعتين من القبول' : 'Disponible sous 2 heures'}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t.reportNoShow}</span>
                    </button>
                  )}

                  <div className="flex items-center gap-2">
                    {job.status === 'accepted' && (
                      <button
                        onClick={() => onUpdateOrderStatus(job.id, 'in_progress')}
                        className="px-3 py-1.5 rounded-xl bg-orange-600 text-white text-xs font-bold shadow-sm"
                      >
                        {language === 'ar' ? 'بدء العمل' : 'En cours'}
                      </button>
                    )}
                    {job.status === 'in_progress' && (
                      <button
                        onClick={() => onUpdateOrderStatus(job.id, 'completed')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm"
                      >
                        {language === 'ar' ? 'تم الإنجاز' : 'Terminé'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
            })}
          </div>
        </section>
      )}

      {/* Incoming Leads Feed */}
      <section id="provider-leads-section" className="scroll-mt-24 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">{t.myLeads}</h2>
            <p className="text-sm text-slate-500 mt-1">
              {language === 'ar' ? 'الطلبات المتاحة في ولايتك مع خصم رسوم القبول الفوري' : 'Chantiers disponibles dans votre zone'}
            </p>
          </div>
        </div>

        {incomingLeads.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 text-slate-500">
            <Briefcase className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="font-bold text-base">{language === 'ar' ? 'لا توجد طلبات جديدة في منطقتك حالياً' : 'Aucune nouvelle demande dans votre zone pour le moment'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {incomingLeads.map(lead => (
              <div key={lead.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-orange-600 font-tabular">#{lead.id}</span>
                  <span className="px-2.5 py-1 text-xs font-bold bg-amber-100 text-amber-800 rounded-full">
                    {t.categories[lead.categoryId]}
                  </span>
                </div>

                <div className="space-y-1 text-sm">
                  <p className="text-slate-800 font-bold">{lead.customerName}</p>
                  <p className="text-slate-500 text-xs flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-orange-600" />
                    <span>{t.governorates[lead.governorate]}</span>
                  </p>
                  <p className="text-slate-700 mt-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">{lead.description}</p>
                  
                  {/* Acceptance Fee & Private Messaging Notice */}
                  <div className="pt-2 flex items-center justify-between gap-2 flex-wrap text-xs font-bold text-slate-600">
                    <span>{t.acceptanceFeeLabel} <strong className="text-orange-600 font-tabular">{lead.acceptanceFeeTND || 3.00} {t.tndCurrency}</strong></span>
                    <span className="text-sky-700 font-bold flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5 text-[#0284C7]" />
                      <span>
                        {lead.customerPhone
                          ? language === 'ar'
                            ? 'مراسلة آمنة + كشف الهاتف بعد القبول'
                            : 'Chat sécurisé + n° après acceptation'
                          : language === 'ar'
                            ? 'تواصل عبر المراسلة الآمنة (بدون رقم هاتف)'
                            : 'Contact via messagerie sécurisée (sans tél.)'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* ETA Selector & Accept Button */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <select
                    value={etaSelection[lead.id] || 30}
                    onChange={(e) => setEtaSelection(prev => ({ ...prev, [lead.id]: Number(e.target.value) }))}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium"
                  >
                    <option value={15}>ETA: 15 min</option>
                    <option value={30}>ETA: 30 min</option>
                    <option value={60}>ETA: 1h</option>
                  </select>

                  <button
                    onClick={() => handleAcceptLeadWithBalanceCheck(lead, etaSelection[lead.id] || 30)}
                    className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-lg shadow-orange-600/30 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.acceptLead} ({lead.acceptanceFeeTND || 3.00} {t.tndCurrency})</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Wallet Transaction History */}
      <section id="provider-wallet-section" className="scroll-mt-24 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <History className="w-5 h-5 text-orange-600" />
          <h3 className="font-bold text-lg text-slate-900">{language === 'ar' ? 'سجل المعاملات وحركات المحفظة' : 'Historique des transactions du portefeuille'}</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {transactions.map(tx => (
            <div key={tx.id} className="py-3 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-slate-800 block text-sm">
                  {tx.type === 'welcome_bonus' && (language === 'ar' ? 'هدية رصيد ترحيبي' : 'Bonus de bienvenue')}
                  {tx.type === 'lead_fee' && (language === 'ar' ? `رسوم قبول طلب ${tx.referenceCode || ''}` : `Frais d'acceptation ${tx.referenceCode || ''}`)}
                  {tx.type === 'topup_gateway' && (language === 'ar' ? 'شحن فوري عبر بوابة دفع' : 'Recharge par carte / passerelle')}
                  {tx.type === 'topup_transfer' && (language === 'ar' ? 'شحن عبر D17 / تحويل بنكي' : 'Recharge D17 / Virement')}
                  {tx.type === 'fee_refund' && (language === 'ar' ? 'استرجاع رسوم الإلغاء' : 'Remboursement de frais')}
                </span>
                <span className="text-slate-400 font-tabular">{tx.createdAt.split('T')[0]}</span>
              </div>
              <span className={`font-bold font-tabular text-sm ${
                tx.type === 'lead_fee' ? 'text-red-600' : 'text-emerald-600'
              }`}>
                {tx.type === 'lead_fee' ? '-' : '+'}{tx.amountTND.toFixed(2)} {t.tndCurrency}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Professional Devis Template Helper */}
      <section id="provider-devis-guide-section" className="scroll-mt-24 bg-gradient-to-br from-[#0369A1] to-[#0284C7] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-sky-300/40 space-y-6">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center shadow-md">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-lg">{language === 'ar' ? 'مولّد قالب عرض السعر (Devis Pro)' : 'Générateur de Modèle Devis Pro'}</h3>
            <p className="text-xs text-sky-100">{language === 'ar' ? 'أدرج تفاصيل الأشغال لتوليد قالب عرض سعر منسق وجاهز للإرسال إلى الزبون' : 'Saisissez les détails des travaux pour générer un modèle de devis prêt à envoyer'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-sky-50 mb-2">
              {language === 'ar' ? 'بنود الأشغال والمواد والضمان' : 'Détails des travaux et fournitures'}
            </label>
            <textarea
              rows={3}
              value={quoteNotes}
              onChange={(e) => setQuoteNotes(e.target.value)}
              placeholder={language === 'ar' ? 'مثال: تركيب أنابيب معزولة وضمان سنة كاملة مع تسليم خلال يومين...' : 'Ex: Installation tuyaux isolés avec garantie 1 an, délai 48h...'}
              className="w-full px-4 py-3 rounded-xl bg-white/15 border border-white/25 text-sm text-white placeholder:text-sky-100 focus:outline-none focus:ring-2 focus:ring-amber-300"
            ></textarea>
            <button
              type="button"
              onClick={handleFormatDevisTemplate}
              disabled={!quoteNotes.trim()}
              className="mt-3 px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs shadow-md disabled:opacity-50 cursor-pointer"
            >
              {language === 'ar' ? 'توليد قالب Devis منسق' : 'Générer le modèle Devis'}
            </button>
          </div>

          <div className="bg-white/15 backdrop-blur-sm p-4 rounded-xl border border-white/25 flex flex-col justify-between gap-3">
            <div>
              <span className="text-xs text-amber-200 font-bold block mb-2">{language === 'ar' ? 'النص الجاهز للإرسال:' : 'Modèle prêt à envoyer :'}</span>
              <p className="text-xs text-white whitespace-pre-wrap leading-relaxed">{translatedQuote || (language === 'ar' ? 'سيظهر هنا قالب عرض السعر المنسق ببياناتك المهنية.' : 'Le modèle formaté avec vos coordonnées apparaîtra ici.')}</p>
            </div>
            {translatedQuote && (
              <button
                type="button"
                onClick={() => {
                  void copyTextSafe(translatedQuote);
                  setProviderToast(language === 'ar' ? 'تم نسخ نص عرض السعر!' : 'Devis copié !');
                  setTimeout(() => setProviderToast(null), 3000);
                }}
                className="self-end flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold text-white cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{t.copy}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Portfolio Gallery */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">{t.portfolioGallery}</h2>
            <p className="text-sm text-slate-500 mt-1">{language === 'ar' ? 'اعرض صور أعمالك السابقة لتعزيز ثقة الزبائن' : 'Présentez vos réalisations pour inspirer confiance'}</p>
          </div>
          <button
            type="button"
            onClick={() => setIsUploadFormOpen(!isUploadFormOpen)}
            className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            {isUploadFormOpen ? <X className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
            <span>{isUploadFormOpen ? t.close : t.uploadWork}</span>
          </button>
        </div>

        {providerToast && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{providerToast}</span>
          </div>
        )}

        {isUploadFormOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newWorkTitle.trim()) return;
              const fallbackImg = LOCAL_PROMO_ASSETS.plumbing;
              const newItem = {
                id: 'p-' + Date.now(),
                title: newWorkTitle.trim(),
                image: newWorkImage.trim() || fallbackImg,
                date: new Date().toISOString().split('T')[0],
              };
              setCurrentProvider((prev) => ({
                ...prev,
                portfolio: [newItem, ...prev.portfolio],
              }));
              setNewWorkTitle('');
              setNewWorkImage('');
              setIsUploadFormOpen(false);
              setProviderToast(language === 'ar' ? 'تم نشر العمل الجديد في معرض أعمالك بنجاح!' : 'Nouvelle réalisation publiée !');
              setTimeout(() => setProviderToast(null), 4000);
            }}
            className="bg-white rounded-2xl p-5 border border-orange-200 shadow-sm space-y-4"
          >
            <h4 className="font-bold text-sm text-slate-900">
              {language === 'ar' ? 'نشر عمل جديد في معرض الأعمال' : 'Publier une nouvelle réalisation'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {language === 'ar' ? 'عنوان العمل المنجز' : 'Titre du chantier'}
                </label>
                <input
                  type="text"
                  required
                  value={newWorkTitle}
                  onChange={(e) => setNewWorkTitle(e.target.value)}
                  placeholder={language === 'ar' ? 'مثال: تجديد حمام كامل في المرسى' : 'Ex: Rénovation salle de bain à La Marsa'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {language === 'ar' ? 'رابط الصورة أو رفع صورة من الجهاز (اختياري)' : 'Image ou lien photo (optionnel)'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={newWorkImage}
                    onChange={(e) => setNewWorkImage(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <label className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap">
                    {language === 'ar' ? 'رفع صورة' : 'Fichier'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          if (typeof reader.result === 'string') setNewWorkImage(reader.result);
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsUploadFormOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{language === 'ar' ? 'نشر العمل الآن' : 'Publier maintenant'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {currentProvider.portfolio.map(item => (
            <div key={item.id} className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm group">
              <div className="h-48 overflow-hidden relative bg-sky-50">
                <SafeImage src={item.image} alt={item.title} fallbackSrc={LOCAL_PROMO_ASSETS.plumbing} className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300" />
              </div>
              <div className="p-4">
                <h4 className="font-bold text-sm text-slate-900">{item.title}</h4>
                <span className="text-xs text-slate-400 font-tabular mt-1 block">{item.date}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Platform QR & Direct Link Card on Provider Dashboard */}
      <PlatformQRBannerCard
        language={language}
        platformUrl={getPublicShareUrl(platformSettings?.promoShareUrl)}
        variant="provider"
        onOpenShareQR={onOpenShareQR}
      />

      {/* TopUp Modal */}
      {isTopUpOpen && (
        <TopUpModal
          language={language}
          provider={currentProvider}
          onClose={() => setIsTopUpOpen(false)}
          onTopUpSubmitted={handleTopUpSubmitted}
          platformSettings={platformSettings}
        />
      )}

      {/* Auth Modal */}
      {isAuthOpen && (
        <ProviderAuthModal
          language={language}
          defaultWelcomeBonus={defaultWelcomeBonus}
          initialMode={authInitialMode}
          onClose={() => setIsAuthOpen(false)}
          onLoginSuccess={(prov) => {
            setCurrentProvider(prov);
            if (onProviderAuthenticated) onProviderAuthenticated();
            setIsAuthOpen(false);
            setWarningMsg(null);
          }}
        />
      )}

    </div>
  );
};
