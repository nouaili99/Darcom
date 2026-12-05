import React, { useState } from 'react';
import { Language, AdminStats, ServiceOrder, TunisianGovernorate } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_ADMIN_STATS } from '../data/mockData';
import { LayoutDashboard, TrendingUp, Users, ShieldCheck, AlertTriangle, CheckCircle2, XCircle, DollarSign, Award, Sparkles, Lock, Copy, Check, KeyRound, Eye, EyeOff, Megaphone, Send, Trash2, Building, Phone, Mail, MessageCircle, Globe } from 'lucide-react';
import {
  normalizeAdminPassword,
  hasAdminPassword,
  hasAdminRecoveryKey,
  generateRecoveryKey,
  verifyAdminPassword,
  saveAdminPassword,
  saveAdminRecoveryKey,
} from '../utils/adminAuth';
import { SocialPublishBar } from './SocialPublishBar';
import {
  PlatformSettings,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_WHATSAPP_WELCOME_AR,
  OFFICIAL_PROMO_SHARE_URL,
  buildWhatsAppHref,
  buildDefaultWhatsAppWelcome,
  getPublicShareUrl,
  replaceLegacyPlatformUrls,
} from '../utils/platformSettings';
import { AdminPromoManager } from './AdminPromoManager';

interface AdminViewProps {
  language: Language;
  orders: ServiceOrder[];
  defaultWelcomeBonus: number;
  setDefaultWelcomeBonus: (val: number) => void;
  onLockAdmin?: () => void;
  platformAnnouncement?: string | null;
  onPublishAnnouncement?: (msg: string | null) => void;
  onOpenShareQR?: () => void;
  platformSettings?: PlatformSettings;
  onUpdatePlatformSettings?: (next: PlatformSettings) => void;
  onOpenPublicPromo?: () => void;
  onOpenIconSelector?: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  language,
  orders,
  defaultWelcomeBonus,
  setDefaultWelcomeBonus,
  onLockAdmin,
  platformAnnouncement,
  onPublishAnnouncement,
  onOpenShareQR,
  platformSettings = DEFAULT_PLATFORM_SETTINGS,
  onUpdatePlatformSettings,
  onOpenPublicPromo,
  onOpenIconSelector,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [stats, setStats] = useState<AdminStats>(MOCK_ADMIN_STATS);
  const [verifications, setVerifications] = useState([
    { id: 'ver-1', name: 'سامي الطرابلسي', category: 'سباكة وصحي', governorate: 'Sfax' as TunisianGovernorate, phone: '+216 98 777 888' },
    { id: 'ver-2', name: 'شركة البناء الراقي', category: 'مقاولات وبناء', governorate: 'Tunis' as TunisianGovernorate, phone: '+216 71 444 555' }
  ]);

  const [pendingTopups, setPendingTopups] = useState([
    { id: 'top-1', providerName: 'صبري بن علي', amount: 50.00, reference: 'D17-99881', channel: 'D17 / Poste', date: '2026-02-28 11:00' },
    { id: 'top-2', providerName: 'مؤسسة البناء الحديث', amount: 100.00, reference: 'ATB-BIAT-4432', channel: 'Virement', date: '2026-02-28 12:30' }
  ]);

  const [disputedOrders, setDisputedOrders] = useState([
    { id: 'ord-901', providerName: 'أيمن الزغيدي', customerName: 'كمال النايلي', fee: 3.00, reason: 'Client injoignable après acceptation' }
  ]);

  const [bonusInput, setBonusInput] = useState(defaultWelcomeBonus);
  const [adminToast, setAdminToast] = useState<{ type: 'success' | 'warning'; text: string } | null>(null);

  const showToast = (type: 'success' | 'warning', text: string) => {
    setAdminToast({ type, text });
    setTimeout(() => setAdminToast(null), 4000);
  };

  const handleVerificationAction = (id: string, approved: boolean) => {
    setVerifications(prev => prev.filter(v => v.id !== id));
    setStats(prev => ({
      ...prev,
      pendingVerificationsCount: Math.max(0, prev.pendingVerificationsCount - 1),
      registeredProvidersCount: approved ? prev.registeredProvidersCount + 1 : prev.registeredProvidersCount,
    }));
    showToast(
      approved ? 'success' : 'warning',
      approved
        ? (language === 'ar' ? 'تم اعتماد الحساب المهني بنجاح!' : 'Professionnel approuvé avec succès !')
        : (language === 'ar' ? 'تم رفض طلب الاعتماد.' : 'Demande de vérification rejetée.')
    );
  };

  const handleTopupAction = (id: string, approved: boolean) => {
    setPendingTopups(prev => prev.filter(p => p.id !== id));
    setStats(prev => ({ ...prev, pendingTopupsCount: Math.max(0, prev.pendingTopupsCount - 1) }));
    showToast(
      approved ? 'success' : 'warning',
      approved
        ? (language === 'ar' ? 'تمت الموافقة على شحن المحفظة بنجاح!' : 'Recharge approuvée avec succès !')
        : (language === 'ar' ? 'تم رفض طلب الشحن.' : 'Demande de recharge rejetée.')
    );
  };

  const handleResolveDispute = (id: string, action: 'refund' | 'flag') => {
    setDisputedOrders(prev => prev.filter(d => d.id !== id));
    setStats(prev => ({ ...prev, disputesCount: Math.max(0, prev.disputesCount - 1) }));
    showToast(
      action === 'refund' ? 'success' : 'warning',
      action === 'refund'
        ? (language === 'ar' ? 'تمت الموافقة على استرجاع الرصيد للمحفظة.' : 'Remboursement approuvé.')
        : t.flaggedWarning
    );
  };

  const handleSaveBonusSetting = (e: React.FormEvent) => {
    e.preventDefault();
    setDefaultWelcomeBonus(bonusInput);
    setStats(prev => ({ ...prev, defaultWelcomeBonusTND: bonusInput }));
    showToast(
      'success',
      language === 'ar' ? `تم تحديث قيمة الرصيد الترحيبي إلى ${bonusInput} د.ت بنجاح!` : `Bonus de bienvenue mis à jour (${bonusInput} TND) !`
    );
  };

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmNewPinInput, setConfirmNewPinInput] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [pinFeedback, setPinFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [newRecoveryKeyDisplay, setNewRecoveryKeyDisplay] = useState<string | null>(null);

  const officialShareLink = getPublicShareUrl();
  const whatsappAdLink = buildWhatsAppHref(platformSettings.whatsappPhone, undefined, language);
  const [socialPostText, setSocialPostText] = useState(
    language === 'ar'
      ? `منصة داركم DARCOM في تونس 🇹🇳 — احجز أفضل الحرفيين والمقاولين المعتمدين في السباكة، الكهرباء، التكييف، والبناء مع ضمان الجودة.\n🔗 رابط المنصة المباشر: ${officialShareLink}\n💬 للتواصل المباشر عبر واتساب: ${whatsappAdLink}`
      : `DARCOM Tunisie 🇹🇳 — Réservez des artisans et entrepreneurs vérifiés (plomberie, électricité, clim, bâtiment).\n🔗 Lien direct : ${officialShareLink}\n💬 Contact direct WhatsApp : ${whatsappAdLink}`
  );
  const [announcementDraft, setAnnouncementDraft] = useState(
    replaceLegacyPlatformUrls(platformAnnouncement || '')
  );
  const [publishedLogs, setPublishedLogs] = useState<Array<{ id: string; text: string; date: string }>>([]);
  const [settingsDraft, setSettingsDraft] = useState<PlatformSettings>(platformSettings);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const handleSavePlatformSettingsForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdatePlatformSettings) {
      onUpdatePlatformSettings(settingsDraft);
    }
    setSettingsSavedMsg(
      language === 'ar'
        ? 'تم حفظ وتحديث تفاصيل الحسابات وأرقام الهاتف والبريد الإلكتروني في كامل المنصة!'
        : 'Coordonnées bancaires, téléphones et e-mail mis à jour avec succès !'
    );
    showToast(
      'success',
      language === 'ar'
        ? 'تم تحديث تفاصيل الحسابات وأرقام الهاتف والبريد الإلكتروني بنجاح!'
        : 'Paramètres de contact et comptes mis à jour !'
    );
    setTimeout(() => setSettingsSavedMsg(null), 4000);
  };

  const handleCopyText = (key: string, text: string) => {
    try {
      navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleChangeAdminPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinFeedback(null);

    if (hasAdminPassword() && !(await verifyAdminPassword(currentPinInput))) {
      setPinFeedback({
        type: 'error',
        text: language === 'ar' ? 'كلمة السر الحالية غير صحيحة!' : 'Le mot de passe actuel est incorrect !',
      });
      return;
    }

    const newPinNormalized = normalizeAdminPassword(newPinInput);
    const confirmNormalized = normalizeAdminPassword(confirmNewPinInput);

    if (newPinNormalized.length < 6) {
      setPinFeedback({
        type: 'error',
        text: language === 'ar' ? 'يجب أن تتكون كلمة السر الجديدة من 6 أحرف أو أرقام على الأقل.' : 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
      });
      return;
    }

    if (newPinNormalized !== confirmNormalized) {
      setPinFeedback({
        type: 'error',
        text: language === 'ar' ? 'كلمة السر الجديدة وتأكيدها غير متطابقتين!' : 'Les deux nouveaux mots de passe ne correspondent pas !',
      });
      return;
    }

    await saveAdminPassword(newPinNormalized);
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmNewPinInput('');
    setPinFeedback({
      type: 'success',
      text: language === 'ar' ? 'تم تشفير وتحديث كلمة سر الإدارة بنجاح! سيتم اعتمادها عند الدخول القادم.' : 'Mot de passe administrateur chiffré et mis à jour avec succès !',
    });
  };

  const handleGenerateNewRecoveryKey = async () => {
    const freshKey = generateRecoveryKey();
    await saveAdminRecoveryKey(freshKey);
    setNewRecoveryKeyDisplay(freshKey);
    setPinFeedback({
      type: 'success',
      text:
        language === 'ar'
          ? 'تم توليد مفتاح استرداد سري جديد! احفظه الآن في مكان آمن ولن يظهر بعد إغلاق الجلسة.'
          : 'Nouvelle clé de récupération générée ! Sauvegardez-la en lieu sûr.',
    });
  };

  return (
    <div className="space-y-8 pb-16">
      {adminToast && (
        <div
          className={`p-4 rounded-2xl border shadow-sm flex items-center justify-between gap-3 text-xs sm:text-sm font-bold animate-fade-in ${
            adminToast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {adminToast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
            )}
            <span>{adminToast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setAdminToast(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold text-slate-900">{t.adminDashboard}</h2>
            <span className="px-2.5 py-0.5 text-xs font-bold bg-amber-500/20 text-amber-700 border border-amber-500/30 rounded-full flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Session Active
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {language === 'ar' ? 'مراقبة العمليات المركزية، النزاعات، وإعدادات الرصيد الترحيبي' : 'Supervision centrale, litiges et paramètres du bonus'}
          </p>
        </div>

        {onLockAdmin && (
          <button
            onClick={onLockAdmin}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-red-600/20 transition-all self-start sm:self-auto cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>{t.adminLockBtn}</span>
          </button>
        )}
      </div>

      {/* Admin Promotional Media & Public Page Manager */}
      <AdminPromoManager
        language={language}
        onOpenPublicPromo={onOpenPublicPromo || (() => {})}
        onOpenShareQR={onOpenShareQR}
        whatsappPhone={platformSettings.whatsappPhone}
      />

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">{t.totalGMV}</span>
            <span className="text-2xl font-extrabold text-slate-900 font-tabular mt-1 block">
              {stats.totalGMVTND.toLocaleString()} {t.tndCurrency}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">{t.activeOrders}</span>
            <span className="text-2xl font-extrabold text-slate-900 font-tabular mt-1 block">
              {stats.activeOrdersCount}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <LayoutDashboard className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">{t.registeredPros}</span>
            <span className="text-2xl font-extrabold text-slate-900 font-tabular mt-1 block">
              {stats.registeredProvidersCount}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">{t.satisfactionRate}</span>
            <span className="text-2xl font-extrabold text-emerald-600 font-tabular mt-1 block">
              {stats.satisfactionRate}%
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Admin Social Media & Platform Publishing Center */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 text-white flex items-center justify-center shadow-md shadow-orange-600/20">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">
                {language === 'ar' ? 'مركز النشر والترويج عبر أدوات التواصل الاجتماعي' : 'Centre de Publication & Réseaux Sociaux'}
              </h3>
              <p className="text-xs text-slate-500">
                {language === 'ar'
                  ? 'انشر حملات المنصة مباشرة على واتساب وفيسبوك وتيليغرام وإنستغرام، أو انشر إعلاناً رسمياً يظهر لجميع الزوار.'
                  : 'Publiez vos campagnes sur WhatsApp, Facebook, Telegram, Instagram ou publiez une annonce officielle sur la plateforme.'}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Campaign Templates */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500">
            {language === 'ar' ? 'قوالب جاهزة:' : 'Modèles rapides :'}
          </span>
          <button
            type="button"
            onClick={() =>
              setSocialPostText(
                language === 'ar'
                  ? `تحتاج سباك، كهربائي، فني تكييف أو مقاول بناء في تونس؟ اطلب خدمتك أو تواصل معنا مباشرة عبر الرابط: ${getPublicShareUrl()}\n💬 واتساب: ${buildWhatsAppHref(platformSettings.whatsappPhone, undefined, language)}`
                  : `Besoin d’un plombier, électricien, frigoriste ou maçon en Tunisie ? Accédez à DARCOM : ${getPublicShareUrl()}\n💬 WhatsApp : ${buildWhatsAppHref(platformSettings.whatsappPhone, undefined, language)}`
              )
            }
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-700 text-xs font-bold border border-slate-200 transition-colors cursor-pointer"
          >
            {language === 'ar' ? 'حملة للزبائن' : 'Campagne Clients'}
          </button>
          <button
            type="button"
            onClick={() =>
              setSocialPostText(
                language === 'ar'
                  ? `حرفي أو مقاول في تونس؟ سجّل مجاناً في داركم DARCOM واحصل فوراً على ${defaultWelcomeBonus} د.ت رصيد ترحيبي! الرابط المباشر: ${getPublicShareUrl()}\n💬 للتواصل عبر واتساب: ${buildWhatsAppHref(platformSettings.whatsappPhone, undefined, language)}`
                  : `Artisan ou entrepreneur en Tunisie ? Inscrivez-vous sur DARCOM (${defaultWelcomeBonus} TND de bonus) : ${getPublicShareUrl()}\n💬 WhatsApp : ${buildWhatsAppHref(platformSettings.whatsappPhone, undefined, language)}`
              )
            }
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-xs font-bold border border-slate-200 transition-colors cursor-pointer"
          >
            {language === 'ar' ? 'دعوة المحترفين والحرفيين' : 'Recrutement Pros'}
          </button>
          <button
            type="button"
            onClick={() =>
              setSocialPostText(
                language === 'ar'
                  ? `عرض خاص في داركم DARCOM: زيارة معاينة هندسية وعرض سعر Devis مجاني لمشاريع البناء والترميم! 🔗 ${getPublicShareUrl()}\n💬 للاستفسار عبر واتساب: ${buildWhatsAppHref(platformSettings.whatsappPhone, undefined, language)}`
                  : `Offre spéciale DARCOM : visite technique et devis gratuit ! 🔗 ${getPublicShareUrl()}\n💬 Contact WhatsApp : ${buildWhatsAppHref(platformSettings.whatsappPhone, undefined, language)}`
              )
            }
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-xs font-bold border border-slate-200 transition-colors cursor-pointer"
          >
            {language === 'ar' ? 'حملة المقاولات والبناء' : 'Campagne BTP & Devis'}
          </button>
        </div>

        {/* Social Post Composer & Share Buttons */}
        <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {language === 'ar' ? 'نص المنشور الترويجي للنشر على الشبكات الاجتماعية:' : 'Texte de publication pour les réseaux sociaux :'}
            </label>
            <textarea
              rows={3}
              value={socialPostText}
              onChange={(e) => setSocialPostText(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <SocialPublishBar
            language={language}
            shareText={socialPostText}
            onOpenQR={onOpenShareQR}
          />
        </div>

        {/* Publish Official Announcement Banner on Platform */}
        {onPublishAnnouncement && (
          <div className="bg-gradient-to-r from-[#0369A1] to-[#0284C7] rounded-2xl p-5 text-white space-y-3 border border-sky-300/40">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="text-sm font-bold flex items-center gap-2">
                <Send className="w-4 h-4 text-amber-400" />
                <span>{language === 'ar' ? 'نشر إعلان أو شريط تنبيه رسمي داخل المنصة' : 'Publier une annonce officielle sur la plateforme'}</span>
              </h4>
              {platformAnnouncement && (
                <button
                  type="button"
                  onClick={() => {
                    onPublishAnnouncement(null);
                    setAnnouncementDraft('');
                    showToast('warning', language === 'ar' ? 'تم إيقاف الإعلان المنشور.' : 'Annonce retirée.');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-red-300 hover:text-red-200 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'إزالة الإعلان الحالي' : 'Supprimer l’annonce'}</span>
                </button>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={announcementDraft}
                onChange={(e) => setAnnouncementDraft(e.target.value)}
                placeholder={
                  language === 'ar'
                    ? 'اكتب إعلاناً ليظهر أعلى المنصة (مثال: تخفيض 20% على صيانة المكيفات هذا الأسبوع!)...'
                    : 'Saisissez une annonce visible en haut du site...'
                }
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                type="button"
                disabled={!announcementDraft.trim()}
                onClick={() => {
                  const text = announcementDraft.trim();
                  if (!text) return;
                  onPublishAnnouncement(text);
                  setPublishedLogs(prev => [
                    { id: String(Date.now()), text, date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
                    ...prev,
                  ]);
                  showToast('success', language === 'ar' ? 'تم نشر الإعلان على واجهة المنصة بنجاح!' : 'Annonce publiée avec succès !');
                }}
                className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs whitespace-nowrap shadow-md disabled:opacity-50 cursor-pointer"
              >
                {language === 'ar' ? 'نشر على المنصة الآن' : 'Publier maintenant'}
              </button>
            </div>
            {publishedLogs.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-1">
                <span className="text-[11px] text-slate-300 font-semibold block">
                  {language === 'ar' ? 'آخر الإعلانات المنشورة:' : 'Dernières publications :'}
                </span>
                {publishedLogs.slice(0, 3).map(log => (
                  <div key={log.id} className="text-xs text-slate-200 flex items-center justify-between gap-2 bg-white/5 px-3 py-1.5 rounded-lg">
                    <span className="truncate">{log.text}</span>
                    <span className="text-[10px] text-amber-300 font-tabular flex-shrink-0">{log.date}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Disputed Cancellations & Refund Queue */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">{t.disputesList}</h3>
              <p className="text-xs text-slate-500">{language === 'ar' ? 'مراجعة إلغاءات الحرفيين في أول ساعتين وفحص الشكاوى' : 'Gestion des litiges et annulations'}</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-bold rounded-full">
            {disputedOrders.length}
          </span>
        </div>

        {disputedOrders.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            {language === 'ar' ? 'لا توجد نزاعات أو إلغاءات معلقة.' : 'Aucun litige en attente.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {disputedOrders.map(item => (
              <div key={item.id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">الطلب #{item.id} • الحرفي: {item.providerName}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">الزبون: {item.customerName} • رسوم الخصم: <span className="font-tabular font-bold text-orange-600">{item.fee} TND</span></p>
                  <p className="text-xs text-red-600 font-medium mt-1">{item.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleResolveDispute(item.id, 'refund')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.approveRefund}</span>
                  </button>
                  <button
                    onClick={() => handleResolveDispute(item.id, 'flag')}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{t.rejectAndFlag}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Welcome Bonus Settings */}
      <section className="bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#0369A1] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-sky-300/40 space-y-6">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5 text-indigo-300" />
          </div>
          <div>
            <h3 className="font-bold text-lg">{language === 'ar' ? 'إعدادات الرصيد الترحيبي التلقائي' : 'Paramètre du Bonus de Bienvenue'}</h3>
            <p className="text-xs text-indigo-200">{language === 'ar' ? 'حدد المبلغ الذي يحصل عليه كل حرفي ومقاول جديد فور تسجيله' : 'Définissez le montant accordé automatiquement aux nouveaux pros'}</p>
          </div>
        </div>

        <form onSubmit={handleSaveBonusSetting} className="flex flex-col sm:flex-row gap-4 items-center bg-slate-800/80 p-4 rounded-2xl border border-indigo-500/25">
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-slate-300 mb-1">{t.defaultWelcomeBonusSetting}</label>
            <input
              type="number"
              step="0.5"
              required
              value={bonusInput}
              onChange={(e) => setBonusInput(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-tabular font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-all whitespace-nowrap"
          >
            {language === 'ar' ? 'حفظ التعديل' : 'Enregistrer'}
          </button>
        </form>

        {/* Tiered Acceptance Fee Schedule Configuration */}
        <div className="pt-4 border-t border-indigo-500/30">
          <h4 className="text-sm font-bold text-slate-200 mb-3">{language === 'ar' ? 'جدول رسوم قبول الطلبات المعتمد (DARCOM Fees)' : 'Grille tarifaire des frais de lead'}</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <span className="text-slate-400 block">{language === 'ar' ? 'صيانة بسيطة' : 'Maintenance simple'}</span>
              <span className="text-base font-extrabold text-orange-400 font-tabular">3.000 د.ت</span>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <span className="text-slate-400 block">{language === 'ar' ? 'صيانة متوسطة / تركيب' : 'Pose / Moyenne'}</span>
              <span className="text-base font-extrabold text-orange-400 font-tabular">5.000 د.ت</span>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <span className="text-slate-400 block">{language === 'ar' ? 'ترميم خفيف' : 'Rénovation légère'}</span>
              <span className="text-base font-extrabold text-orange-400 font-tabular">10.000 د.ت</span>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <span className="text-slate-400 block">{language === 'ar' ? 'معاينة بناء / Devis' : 'Visite Devis BTP'}</span>
              <span className="text-base font-extrabold text-orange-400 font-tabular">15.000 د.ت</span>
            </div>
          </div>
        </div>

        {/* DARCOM Official Accounts, Phones & Email Editor */}
        <div className="pt-5 border-t border-indigo-500/30 space-y-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
            <div>
              <span className="font-bold text-white flex items-center gap-1.5 text-sm">
                <Building className="w-4 h-4 text-orange-400" />
                <span>{language === 'ar' ? 'الحسابات المالية، أرقام الهاتف والبريد الإلكتروني الرسمي' : 'Comptes officiels, téléphones & e-mail'}</span>
              </span>
              <span className="text-indigo-300 text-[11px] block mt-0.5">
                {language === 'ar'
                  ? 'أي تعديل هنا يتحدّث مباشرة في بوابات الدفع والشحن وأسفل المنصة'
                  : 'Toute modification s’applique immédiatement aux paiements, recharges et pied de page'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-900/90 px-3 py-1.5 rounded-xl border border-indigo-500/30">
                <span className="text-slate-400 font-medium">RIB:</span>
                <span className="font-mono font-bold text-orange-400" dir="ltr">{platformSettings.bankRIB}</span>
                <button
                  type="button"
                  onClick={() => handleCopyText('rib', platformSettings.bankRIB)}
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                  title={t.copy}
                >
                  {copiedKey === 'rib' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-900/90 px-3 py-1.5 rounded-xl border border-indigo-500/30">
                <span className="text-slate-400 font-medium">D17:</span>
                <span className="font-mono font-bold text-orange-400" dir="ltr">{platformSettings.d17Number}</span>
                <button
                  type="button"
                  onClick={() => handleCopyText('d17', platformSettings.d17Number)}
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                  title={t.copy}
                >
                  {copiedKey === 'd17' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {settingsSavedMsg && (
            <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{settingsSavedMsg}</span>
            </div>
          )}

          <form
            onSubmit={handleSavePlatformSettingsForm}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-800/80 p-4 rounded-2xl border border-indigo-500/25"
          >
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {language === 'ar' ? 'اسم المستفيد / الشركة' : 'Nom du bénéficiaire'}
              </label>
              <input
                type="text"
                required
                value={settingsDraft.beneficiaryName}
                onChange={(e) => setSettingsDraft(prev => ({ ...prev, beneficiaryName: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {language === 'ar' ? 'رقم الحساب البنكي (RIB)' : 'RIB Bancaire'}
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={settingsDraft.bankRIB}
                onChange={(e) => setSettingsDraft(prev => ({ ...prev, bankRIB: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {language === 'ar' ? 'رقم حساب D17 البريدي' : 'Numéro D17 Poste'}
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={settingsDraft.d17Number}
                onChange={(e) => setSettingsDraft(prev => ({ ...prev, d17Number: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-orange-400" />
                <span>{language === 'ar' ? 'هاتف الدعم / الخط الساخن' : 'Téléphone Support'}</span>
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={settingsDraft.supportPhone}
                onChange={(e) => setSettingsDraft(prev => ({ ...prev, supportPhone: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-300 mb-1.5 flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                <span>{language === 'ar' ? 'رقم الواتساب الأساسي (للتواصل، الإعلانات واستقبال الحرفاء)' : 'WhatsApp Principal (Contact, Pubs & Accueil)'}</span>
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={settingsDraft.whatsappPhone}
                onChange={(e) => setSettingsDraft(prev => ({ ...prev, whatsappPhone: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border-2 border-[#25D366]/60 text-white font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#25D366]"
              />
              <span className="text-[10px] text-emerald-300 mt-1 block truncate" dir="ltr">
                {buildWhatsAppHref(settingsDraft.whatsappPhone, undefined, language)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-indigo-400" />
                <span>{language === 'ar' ? 'البريد الإلكتروني الرسمي' : 'E-mail officiel'}</span>
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={settingsDraft.adminEmail}
                onChange={(e) => setSettingsDraft(prev => ({ ...prev, adminEmail: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 bg-sky-950/60 border border-sky-400/40 rounded-2xl p-4 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-sky-300 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-sky-400" />
                  <span>
                    {language === 'ar'
                      ? 'الرابط المباشر المعتمد للمنصة (يُستخدم في جميع الإعلانات وأزرار المشاركة وQR)'
                      : 'Lien direct officiel (utilisé dans toutes les pubs, partages & QR)'}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'official-promo-url',
                      settingsDraft.promoShareUrl?.trim() || OFFICIAL_PROMO_SHARE_URL
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shadow-sm"
                >
                  {copiedKey === 'official-promo-url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copiedKey === 'official-promo-url'
                      ? language === 'ar'
                        ? 'تم نسخ الرابط!'
                        : 'Copié !'
                      : language === 'ar'
                        ? 'نسخ الرابط المعتمد'
                        : 'Copier le lien'}
                  </span>
                </button>
              </div>
              <input
                type="url"
                dir="ltr"
                required
                value={settingsDraft.promoShareUrl ?? OFFICIAL_PROMO_SHARE_URL}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({
                    ...prev,
                    promoShareUrl: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-sky-500/40 text-sky-200 font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 bg-emerald-950/50 border border-[#25D366]/40 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  <span>
                    {language === 'ar'
                      ? 'رسالة الترحيب التلقائية عند دخول أي شخص لرابط الواتساب (يُرفق معها رابط المنصة تلقائياً)'
                      : 'Message d’accueil automatique du lien WhatsApp (lien plateforme inclus)'}
                  </span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        'wa-welcome-link',
                        buildWhatsAppHref(
                          settingsDraft.whatsappPhone,
                          buildDefaultWhatsAppWelcome(
                            language,
                            settingsDraft.whatsappWelcomeMessage || DEFAULT_WHATSAPP_WELCOME_AR
                          ),
                          language
                        )
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    {copiedKey === 'wa-welcome-link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>
                      {copiedKey === 'wa-welcome-link'
                        ? language === 'ar'
                          ? 'تم نسخ رابط الواتساب!'
                          : 'Lien copié !'
                        : language === 'ar'
                          ? 'نسخ رابط الواتساب الترحيبي'
                          : 'Copier lien WhatsApp'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        'wa-welcome-text',
                        buildDefaultWhatsAppWelcome(
                          language,
                          settingsDraft.whatsappWelcomeMessage || DEFAULT_WHATSAPP_WELCOME_AR
                        )
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-200 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'wa-welcome-text' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>
                      {copiedKey === 'wa-welcome-text'
                        ? language === 'ar'
                          ? 'تم نسخ النص!'
                          : 'Copié !'
                        : language === 'ar'
                          ? 'نسخ نص الترحيب + الرابط'
                          : 'Copier texte d’accueil'}
                    </span>
                  </button>
                </div>
              </div>

              <textarea
                rows={2}
                value={settingsDraft.whatsappWelcomeMessage ?? DEFAULT_WHATSAPP_WELCOME_AR}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({
                    ...prev,
                    whatsappWelcomeMessage: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-emerald-500/40 text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#25D366]"
              />
              <p className="text-[11px] text-emerald-200/80">
                {language === 'ar'
                  ? 'كل من يضغط رابط الواتساب الخاص بك سيجد هذه الرسالة الترحيبية مرفقة مباشرة برابط المنصة العمومي جاهزة للإرسال.'
                  : 'Toute personne ouvrant votre lien WhatsApp verra ce message d’accueil accompagné du lien de la plateforme.'}
              </p>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
              {onOpenIconSelector && (
                <button
                  type="button"
                  onClick={onOpenIconSelector}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer border border-white/15"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'معرض وتغيير أيقونة المنصة 3D' : 'Changer l’icône 3D'}</span>
                </button>
              )}
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer ms-auto"
              >
                {language === 'ar' ? 'حفظ الواتساب وتفاصيل الحسابات' : 'Enregistrer WhatsApp & Coordonnées'}
              </button>
            </div>
          </form>
        </div>

        {/* Admin Password Security Change Section */}
        <div className="pt-5 border-t border-indigo-500/30 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-400" />
              <h4 className="text-sm font-bold text-white">
                {language === 'ar' ? 'تغيير كلمة سر الإدارة' : 'Changer le mot de passe de l’Administration'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setShowPins(!showPins)}
              className="text-xs font-semibold text-indigo-300 hover:text-white flex items-center gap-1 self-start sm:self-auto cursor-pointer"
            >
              {showPins ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPins ? (language === 'ar' ? 'إخفاء كلمة السر' : 'Masquer') : (language === 'ar' ? 'إظهار كلمة السر' : 'Afficher')}</span>
            </button>
          </div>

          {pinFeedback && (
            <div
              className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                pinFeedback.type === 'success'
                  ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                  : 'bg-red-950/70 border-red-500/40 text-red-300'
              }`}
            >
              {pinFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
              )}
              <span>{pinFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleChangeAdminPin} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end bg-slate-800/80 p-4 rounded-2xl border border-indigo-500/25">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {language === 'ar' ? 'كلمة السر الحالية' : 'Mot de passe actuel'}
              </label>
              <input
                dir="ltr"
                type={showPins ? 'text' : 'password'}
                required={hasAdminPassword()}
                autoComplete="current-password"
                value={currentPinInput}
                onChange={(e) => setCurrentPinInput(e.target.value)}
                placeholder="••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {language === 'ar' ? 'كلمة السر الجديدة (6+)' : 'Nouveau mot de passe (6+)'}
              </label>
              <input
                dir="ltr"
                type={showPins ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={newPinInput}
                onChange={(e) => setNewPinInput(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                {language === 'ar' ? 'تأكيد كلمة السر' : 'Confirmer'}
              </label>
              <input
                dir="ltr"
                type={showPins ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmNewPinInput}
                onChange={(e) => setConfirmNewPinInput(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
            >
              {language === 'ar' ? 'حفظ كلمة السر الجديدة' : 'Mettre à jour'}
            </button>
          </form>

          {/* Recovery Key Management inside Authenticated Admin */}
          <div className="bg-sky-950/35 border border-sky-300/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-extrabold text-white">
                {language === 'ar' ? 'مفتاح الاسترداد السري للحساب' : 'Clé secrète de récupération'}
              </p>
              <p className="text-[11px] text-sky-100">
                {hasAdminRecoveryKey()
                  ? language === 'ar'
                    ? 'تم تفعيل مفتاح استرداد مشفر. يمكنك توليد مفتاح جديد واستبدال القديم من هنا فقط.'
                    : 'Clé de récupération active. Vous pouvez la renouveler ici.'
                  : language === 'ar'
                    ? 'لم يتم توليد مفتاح استرداد بعد — اضغط لتوليد مفتاحك السري وحفظه.'
                    : 'Aucune clé configurée — générez votre clé secrète maintenant.'}
              </p>
              {newRecoveryKeyDisplay && (
                <div className="mt-2 flex items-center gap-2">
                  <code dir="ltr" className="px-3 py-1.5 rounded-lg bg-slate-900 text-amber-300 font-mono text-xs font-extrabold select-all border border-amber-400/40">
                    {newRecoveryKeyDisplay}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyText('rec-key', newRecoveryKeyDisplay)}
                    className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'rec-key' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'rec-key' ? (language === 'ar' ? 'نُسخ' : 'Copié') : language === 'ar' ? 'نسخ' : 'Copier'}</span>
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleGenerateNewRecoveryKey}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs whitespace-nowrap cursor-pointer shadow-md"
            >
              {hasAdminRecoveryKey()
                ? language === 'ar'
                  ? 'تجديد مفتاح الاسترداد'
                  : 'Renouveler la clé'
                : language === 'ar'
                  ? 'توليد مفتاح استرداد سري'
                  : 'Générer une clé secrète'}
            </button>
          </div>
        </div>
      </section>

      {/* Pending Top-Ups Approval Queue */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">{t.pendingTopups}</h3>
              <p className="text-xs text-slate-500">{language === 'ar' ? 'مراجعة وصلات التحويل البنكي أو بريد التونس (D17) واعتماد الشحن للمحفظة' : 'Vérification des reçus de virement et D17'}</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-orange-100 text-orange-800 text-xs font-bold rounded-full">
            {pendingTopups.length}
          </span>
        </div>

        {pendingTopups.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            {language === 'ar' ? 'لا توجد طلبات شحن معلقة.' : 'Aucune recharge en attente.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingTopups.map(top => (
              <div key={top.id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{top.providerName}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {top.channel} • مرجع: <span className="font-tabular font-bold">{top.reference}</span> • المبلغ: <span className="font-tabular font-bold text-orange-600">{top.amount} {t.tndCurrency}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleTopupAction(top.id, true)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.approve}</span>
                  </button>
                  <button
                    onClick={() => handleTopupAction(top.id, false)}
                    className="px-4 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{t.reject}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Contractor Verification Queue */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">{t.pendingVerification}</h3>
              <p className="text-xs text-slate-500">{language === 'ar' ? 'فحص وثائق الهوية والاعتماد المهني للحرفيين والمقاولين الجدد' : 'Vérification des pièces d’identité'}</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-orange-100 text-orange-800 text-xs font-bold rounded-full">
            {verifications.length}
          </span>
        </div>

        {verifications.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            {language === 'ar' ? 'لا توجد طلبات اعتماد في انتظار المراجعة حالياً.' : 'Aucune demande en attente.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {verifications.map(item => (
              <div key={item.id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{item.name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{item.category} • {t.governorates[item.governorate as TunisianGovernorate]} • <span className="font-tabular">{item.phone}</span></p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleVerificationAction(item.id, true)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.approve}</span>
                  </button>
                  <button
                    onClick={() => handleVerificationAction(item.id, false)}
                    className="px-4 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{t.reject}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};
