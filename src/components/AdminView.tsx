import React, { useState, useEffect } from 'react';
import { Language, Provider, ServiceOrder, TunisianGovernorate } from '../types/marketplace';
import { translations } from '../i18n/translations';
import {
  LayoutDashboard,
  TrendingUp,
  Users,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  DollarSign,
  Award,
  Sparkles,
  Lock,
  Copy,
  Check,
  KeyRound,
  Eye,
  EyeOff,
  Megaphone,
  Send,
  Trash2,
  Building,
  Phone,
  Mail,
  MessageCircle,
  Globe,
  Image as ImageIcon,
  Upload,
  Download,
  RotateCcw,
  Link2,
  QrCode,
  Save,
  Eraser,
  PlusCircle,
  BookOpen,
  Calendar,
  RefreshCw,
  Share2,
  ExternalLink,
  Scissors,
} from 'lucide-react';
import {
  normalizeAdminPassword,
  hasAdminPassword,
  verifyAdminPassword,
  saveAdminPassword,
  clearAdminPassword,
} from '../utils/adminAuth';
import { AUTHORIZED_ADMIN_EMAIL } from '../utils/visitorAnalytics';
import {
  PlatformSettings,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_BRAND_ICON_URL,
  DEFAULT_AD_POSTER_URL,
  DEFAULT_WHATSAPP_WELCOME_AR,
  OFFICIAL_PROMO_SHARE_URL,
  SHARED_PLATFORM_APP_URL,
  buildWhatsAppHref,
  buildShortWhatsAppHref,
  buildDefaultWhatsAppWelcome,
  compressAdImageToDataUrl,
  getActiveAdImageUrl,
  getAdDisplayWhatsAppUrl,
  getPublicShareUrl,
  replaceLegacyPlatformUrls,
  replaceLongWhatsAppUrls,
  shortenExternalUrl,
} from '../utils/platformSettings';
import { AdminPromoManager } from './AdminPromoManager';
import { SafeImage } from './SafeImage';
import { SocialPublishBar } from './SocialPublishBar';
import { AdminVisitorStatsSection } from './AdminVisitorStatsSection';
import { AdminDirectorySection } from './AdminDirectorySection';
import { AdminAlertsCard } from './AdminAlertsCard';
import { AdminAdGuideModal } from './AdminAdGuideModal';
import { BackButton } from './BackButton';
import { getDailyAdForToday } from '../utils/dailyAdEngine';
import { copyTextSafe } from '../utils/iosCompat';
import { fetchPublicDirectoryProviders } from '../utils/adminDirectory';

interface AdminViewProps {
  language: Language;
  orders: ServiceOrder[];
  defaultWelcomeBonus: number;
  setDefaultWelcomeBonus: (val: number) => void;
  onLockAdmin?: () => void;
  onGoBack?: () => void;
  platformAnnouncement?: string | null;
  onPublishAnnouncement?: (msg: string | null) => void;
  onOpenShareQR?: () => void;
  platformSettings?: PlatformSettings;
  onUpdatePlatformSettings?: (next: PlatformSettings) => void;
  onOpenPublicPromo?: () => void;
  onOpenIconSelector?: () => void;
  onPublicProvidersUpdated?: (publicProviders: Provider[]) => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  language,
  orders,
  defaultWelcomeBonus,
  setDefaultWelcomeBonus,
  onLockAdmin,
  onGoBack,
  platformAnnouncement,
  onPublishAnnouncement,
  onOpenShareQR,
  platformSettings = DEFAULT_PLATFORM_SETTINGS,
  onUpdatePlatformSettings,
  onOpenPublicPromo,
  onOpenIconSelector,
  onPublicProvidersUpdated,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [directoryCounts, setDirectoryCounts] = useState<{ providers: number; customers: number }>({
    providers: 0,
    customers: 0,
  });
  const [verifications, setVerifications] = useState<
    Array<{ id: string; name: string; category: string; governorate: TunisianGovernorate; phone: string }>
  >([]);

  const [pendingTopups, setPendingTopups] = useState<
    Array<{ id: string; providerName: string; amount: number; reference: string; channel: string; date: string }>
  >([]);

  const [disputedOrders, setDisputedOrders] = useState<
    Array<{ id: string; providerName: string; customerName: string; fee: number; reason: string }>
  >([]);

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled'
  ).length;
  const totalGMVTND = orders
    .filter((o) => o.status === 'completed' || o.escrowPaid)
    .reduce((sum, o) => sum + (o.aiDiagnosis?.estimatedRangeTND?.max ?? o.acceptanceFeeTND ?? 0), 0);
  const ratedOrders = orders.filter((o) => typeof o.rating === 'number' && o.rating > 0);
  const satisfactionRate =
    ratedOrders.length > 0
      ? Number(
          (
            (ratedOrders.reduce((sum, o) => sum + (o.rating || 0), 0) /
              (ratedOrders.length * 5)) *
            100
          ).toFixed(1)
        )
      : 0;

  const [bonusInput, setBonusInput] = useState(defaultWelcomeBonus);
  const [adminToast, setAdminToast] = useState<{ type: 'success' | 'warning'; text: string } | null>(null);

  const showToast = (type: 'success' | 'warning', text: string) => {
    setAdminToast({ type, text });
    setTimeout(() => setAdminToast(null), 4000);
  };

  const handleVerificationAction = (id: string, approved: boolean) => {
    setVerifications(prev => prev.filter(v => v.id !== id));
    showToast(
      approved ? 'success' : 'warning',
      approved
        ? (language === 'ar' ? 'تم اعتماد الحساب المهني بنجاح!' : 'Professionnel approuvé avec succès !')
        : (language === 'ar' ? 'تم رفض طلب الاعتماد.' : 'Demande de vérification rejetée.')
    );
  };

  const handleTopupAction = (id: string, approved: boolean) => {
    setPendingTopups(prev => prev.filter(p => p.id !== id));
    showToast(
      approved ? 'success' : 'warning',
      approved
        ? (language === 'ar' ? 'تمت الموافقة على شحن المحفظة بنجاح!' : 'Recharge approuvée avec succès !')
        : (language === 'ar' ? 'تم رفض طلب الشحن.' : 'Demande de recharge rejetée.')
    );
  };

  const handleResolveDispute = (id: string, action: 'refund' | 'flag') => {
    setDisputedOrders(prev => prev.filter(d => d.id !== id));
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
    showToast(
      'success',
      language === 'ar' ? `تم تحديث قيمة الرصيد الترحيبي إلى ${bonusInput} د.ت بنجاح!` : `Bonus de bienvenue mis à jour (${bonusInput} TND) !`
    );
  };

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [hasLocalPin, setHasLocalPin] = useState<boolean>(() => hasAdminPassword());
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmNewPinInput, setConfirmNewPinInput] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [pinFeedback, setPinFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const initialShareLink = platformSettings.promoShareUrl?.trim() || getPublicShareUrl();
  const [autoDailyEnabled, setAutoDailyEnabled] = useState<boolean>(
    () => platformSettings.autoDailyAdEnabled ?? true
  );
  const [dailyPreviewOffset, setDailyPreviewOffset] = useState<number>(0);
  const [isPublishingDaily, setIsPublishingDaily] = useState<boolean>(false);
  const [isShorteningPlatformUrl, setIsShorteningPlatformUrl] = useState<boolean>(false);
  const [isShorteningWhatsappUrl, setIsShorteningWhatsappUrl] = useState<boolean>(false);

  const initialDailyAd = getDailyAdForToday(language, platformSettings, 0);

  const [adImageDraft, setAdImageDraft] = useState<string>(
    (platformSettings.autoDailyAdEnabled ?? true)
      ? initialDailyAd.imageUrl
      : platformSettings.customAdImageUrl?.trim() || getActiveAdImageUrl()
  );
  const [adUrlDraft, setAdUrlDraft] = useState<string>(initialShareLink);
  const [adTextDraft, setAdTextDraft] = useState<string>(() => {
    if (platformSettings.autoDailyAdEnabled ?? true) {
      return initialDailyAd.adText;
    }
    if (platformSettings.customAdText && platformSettings.customAdText.trim() !== '') {
      const cleaned = replaceLegacyPlatformUrls(platformSettings.customAdText, initialShareLink);
      return replaceLongWhatsAppUrls(cleaned, getAdDisplayWhatsAppUrl(platformSettings));
    }
    return initialDailyAd.adText;
  });
  const [isCompressingAdImage, setIsCompressingAdImage] = useState(false);
  const [activeAdTab, setActiveAdTab] = useState<'studio' | 'promoPage' | 'banner'>('studio');
  const [isAdGuideOpen, setIsAdGuideOpen] = useState(false);

  const [announcementDraft, setAnnouncementDraft] = useState(
    replaceLegacyPlatformUrls(platformAnnouncement || '')
  );
  const [publishedLogs, setPublishedLogs] = useState<Array<{ id: string; text: string; date: string }>>([]);
  const [settingsDraft, setSettingsDraft] = useState<PlatformSettings>(platformSettings);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const currentDailyAd = getDailyAdForToday(language, settingsDraft, dailyPreviewOffset);

  useEffect(() => {
    setSettingsDraft(platformSettings);
    const nextAuto = platformSettings.autoDailyAdEnabled ?? true;
    setAutoDailyEnabled(nextAuto);
    setAdUrlDraft(platformSettings.promoShareUrl?.trim() || OFFICIAL_PROMO_SHARE_URL);
    if (!nextAuto) {
      setAdImageDraft(platformSettings.customAdImageUrl?.trim() || DEFAULT_AD_POSTER_URL);
    }
  }, [platformSettings]);

  // Automatically sync today's image & ad copy whenever Auto-Daily is enabled, day changes, or language switches
  useEffect(() => {
    if (!autoDailyEnabled && dailyPreviewOffset === 0) return;
    const generated = getDailyAdForToday(language, settingsDraft, dailyPreviewOffset);
    setAdImageDraft(generated.imageUrl);
    setAdTextDraft(generated.adText);
    if (
      dailyPreviewOffset === 0 &&
      onUpdatePlatformSettings &&
      platformSettings.lastAutoDailyAdDate !== generated.dateKey
    ) {
      onUpdatePlatformSettings({
        ...settingsDraft,
        autoDailyAdEnabled: true,
        lastAutoDailyAdDate: generated.dateKey,
        customAdImageUrl: generated.imageUrl,
        customAdText: generated.adText,
      });
    }
  }, [autoDailyEnabled, dailyPreviewOffset, language, settingsDraft.promoShareUrl, settingsDraft.whatsappPhone, settingsDraft.whatsappShortUrl]);

  const AD_IMAGE_PRESETS: Array<{ url: string; labelAr: string; labelFr: string }> = [
    { url: '/darcom-ad-poster.jpg', labelAr: 'البوستر الدعائي الرسمي', labelFr: 'Affiche Promo' },
    { url: '/darcom-icon-3d.jpg', labelAr: 'أيقونة داركم 3D', labelFr: 'Icône 3D' },
    { url: '/src/assets/images/darcom_ad_poster_bg_1796406120413.jpg', labelAr: 'الخلفية المعمارية', labelFr: 'Fond Architectural' },
    { url: '/src/assets/images/darcom_promo_hero_1796147106796.jpg', labelAr: 'صورة عرض المنصة', labelFr: 'Visuel Plateforme' },
  ];

  const normalizeAdUrl = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return OFFICIAL_PROMO_SHARE_URL;
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  const applyStudioChanges = (overrides?: {
    imageUrl?: string;
    shareUrl?: string;
    adText?: string;
    autoDaily?: boolean;
    toastText?: string;
  }) => {
    const nextImage = overrides?.imageUrl ?? (adImageDraft.trim() || DEFAULT_AD_POSTER_URL);
    const nextUrl = normalizeAdUrl(overrides?.shareUrl ?? adUrlDraft);
    const nextText = overrides?.adText !== undefined ? overrides.adText : adTextDraft;
    const nextAuto = overrides?.autoDaily !== undefined ? overrides.autoDaily : autoDailyEnabled;

    setAdImageDraft(nextImage);
    setAdUrlDraft(nextUrl);
    if (overrides?.adText !== undefined) {
      setAdTextDraft(overrides.adText);
    }
    if (overrides?.autoDaily !== undefined) {
      setAutoDailyEnabled(overrides.autoDaily);
    }

    const updatedSettings: PlatformSettings = {
      ...settingsDraft,
      customAdImageUrl: nextImage,
      promoShareUrl: nextUrl,
      customAdText: nextText,
      autoDailyAdEnabled: nextAuto,
    };
    setSettingsDraft(updatedSettings);
    if (onUpdatePlatformSettings) {
      onUpdatePlatformSettings(updatedSettings);
    }

    if (overrides?.toastText) {
      showToast('success', overrides.toastText);
    }
  };

  const handleToggleAutoDaily = () => {
    const nextVal = !autoDailyEnabled;
    if (nextVal) {
      setDailyPreviewOffset(0);
      const fresh = getDailyAdForToday(language, settingsDraft, 0);
      applyStudioChanges({
        imageUrl: fresh.imageUrl,
        adText: fresh.adText,
        autoDaily: true,
        toastText:
          language === 'ar'
            ? 'تم تفعيل التجديد التلقائي اليومي للنص والصورة!'
            : 'Renouvellement automatique quotidien activé !',
      });
    } else {
      applyStudioChanges({
        autoDaily: false,
        toastText:
          language === 'ar'
            ? 'تم التحويل إلى الوضع اليدوي لتعديل النص والصورة كما تشاء.'
            : 'Mode manuel activé pour personnaliser votre annonce.',
      });
    }
  };

  const handleOneClickPublishDailyAd = async () => {
    setIsPublishingDaily(true);
    try {
      const targetText = adTextDraft.trim() || currentDailyAd.adText;
      const targetUrl = normalizeAdUrl(adUrlDraft || currentDailyAd.interactiveUrl);
      const targetImage = adImageDraft || currentDailyAd.imageUrl;

      // Save latest active ad & update top banner announcement optionally
      applyStudioChanges({
        imageUrl: targetImage,
        shareUrl: targetUrl,
        adText: targetText,
      });

      // Copy ready-to-paste ad + interactive link immediately
      handleCopyText('daily-oneclick', targetText);

      // Attempt 1-click Web Share with image file when supported by browser/device
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          let sharedWithFile = false;
          if (targetImage && typeof navigator.canShare === 'function') {
            const resp = await fetch(targetImage);
            const blob = await resp.blob();
            const mime = blob.type || 'image/jpeg';
            const ext = mime.includes('png') ? 'png' : 'jpg';
            const imageFile = new File([blob], `darcom-daily-${currentDailyAd.dateKey}.${ext}`, {
              type: mime,
            });
            const sharePayload: ShareData = {
              title: currentDailyAd.template.headline[language],
              text: targetText,
              url: targetUrl,
              files: [imageFile],
            };
            if (navigator.canShare(sharePayload)) {
              await navigator.share(sharePayload);
              sharedWithFile = true;
            }
          }
          if (!sharedWithFile) {
            await navigator.share({
              title: currentDailyAd.template.headline[language],
              text: targetText,
              url: targetUrl,
            });
          }
          showToast(
            'success',
            language === 'ar'
              ? 'تم إرسال إعلان اليوم مع الصورة والرابط التفاعلي للنشر بنجاح!'
              : 'Annonce du jour partagée avec image et lien interactif !'
          );
          return;
        } catch {
          // User closed share sheet or desktop fallback
        }
      }

      // Publish live announcement headline on platform banner as instant internal boost too
      if (onPublishAnnouncement) {
        onPublishAnnouncement(`${currentDailyAd.template.headline[language]} — ${targetUrl}`);
      }

      showToast(
        'success',
        language === 'ar'
          ? 'تم نسخ نص إعلان اليوم مع الرابط التفاعلي وتحديث شريط المنصة! اختر شبكتك بالأسفل للنشر فوراً.'
          : 'Texte & lien interactif copiés et bandeau mis à jour ! Cliquez sur le réseau souhaité.'
      );
    } finally {
      setIsPublishingDaily(false);
    }
  };

  const handleUploadCustomAdImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingAdImage(true);
    try {
      const dataUrl = await compressAdImageToDataUrl(file, 1280);
      applyStudioChanges({
        imageUrl: dataUrl,
        toastText:
          language === 'ar'
            ? 'تم تغيير وحفظ صورة الإعلان الخاصة بك بنجاح!'
            : 'Image publicitaire mise à jour et enregistrée !',
      });
    } catch {
      showToast(
        'warning',
        language === 'ar'
          ? 'تعذر قراءة الصورة المختارة، يرجى اختيار ملف صورة صالح.'
          : 'Impossible de charger cette image.'
      );
    } finally {
      setIsCompressingAdImage(false);
      e.target.value = '';
    }
  };

  const handleApplyNewAdUrl = (overrideUrl?: string) => {
    const prevUrl = (platformSettings.promoShareUrl || OFFICIAL_PROMO_SHARE_URL).trim();
    const nextUrl = normalizeAdUrl(overrideUrl ?? adUrlDraft);
    let updatedText = replaceLegacyPlatformUrls(adTextDraft, nextUrl);
    if (prevUrl && prevUrl !== nextUrl && updatedText.includes(prevUrl)) {
      updatedText = updatedText.split(prevUrl).join(nextUrl);
    } else if (updatedText.trim() && !updatedText.includes(nextUrl)) {
      updatedText = `${updatedText.trim()}\n🔗 ${nextUrl}`;
    }
    applyStudioChanges({
      shareUrl: nextUrl,
      adText: updatedText,
      toastText:
        language === 'ar'
          ? 'تم حفظ وتطبيق عنوان الرابط الجديد في المنصة والإعلان!'
          : 'Nouveau lien enregistré et appliqué partout !',
    });
  };

  const handleShortenPlatformUrl = async () => {
    setIsShorteningPlatformUrl(true);
    try {
      const candidate = adUrlDraft.trim();
      const alreadyShort =
        /^https?:\/\/(?:is\.gd|tinyurl\.com|v\.gd)\//i.test(candidate);
      const urlToShorten =
        candidate && !alreadyShort ? normalizeAdUrl(candidate) : SHARED_PLATFORM_APP_URL;

      const shortened = await shortenExternalUrl(urlToShorten);
      handleApplyNewAdUrl(shortened);
      showToast(
        'success',
        language === 'ar'
          ? `تم تقصير رابط المنصة بنجاح وتطبيقه (${shortened})!`
          : `Lien raccourci et appliqué (${shortened}) !`
      );
    } catch {
      showToast(
        'warning',
        language === 'ar'
          ? 'تعذر تقصير الرابط الآن، يرجى التحقق من صحة الرابط أو المحاولة لاحقاً.'
          : 'Impossible de raccourcir le lien pour le moment.'
      );
    } finally {
      setIsShorteningPlatformUrl(false);
    }
  };

  const handleShortenWhatsappWelcomeUrl = async () => {
    setIsShorteningWhatsappUrl(true);
    try {
      const fullWelcomeHref = buildWhatsAppHref(
        settingsDraft.whatsappPhone,
        buildDefaultWhatsAppWelcome(
          language,
          settingsDraft.whatsappWelcomeMessage || DEFAULT_WHATSAPP_WELCOME_AR
        ),
        language
      );
      const shortened = await shortenExternalUrl(fullWelcomeHref);
      const updated: PlatformSettings = {
        ...settingsDraft,
        whatsappShortUrl: shortened,
      };
      setSettingsDraft(updated);
      if (onUpdatePlatformSettings) {
        onUpdatePlatformSettings(updated);
      }
      showToast(
        'success',
        language === 'ar'
          ? `تم تقصير رابط واتساب الترحيبي وحفظه تلقائياً (${shortened})!`
          : `Lien WhatsApp raccourci et enregistré (${shortened}) !`
      );
    } catch {
      showToast(
        'warning',
        language === 'ar'
          ? 'تعذر تقصير رابط واتساب الآن، يمكنك استعمال الرابط المباشر القصير أو المحاولة مجدداً.'
          : 'Impossible de raccourcir le lien WhatsApp actuellement.'
      );
    } finally {
      setIsShorteningWhatsappUrl(false);
    }
  };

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
    void copyTextSafe(text);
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
    setHasLocalPin(true);
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmNewPinInput('');
    setPinFeedback({
      type: 'success',
      text: language === 'ar' ? 'تم تشفير وحفظ كلمة السر السريعة لهذا المتصفح بنجاح.' : 'Mot de passe local enregistré et chiffré avec succès !',
    });
  };

  const handleClearLocalAdminPin = () => {
    clearAdminPassword();
    setHasLocalPin(false);
    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmNewPinInput('');
    setPinFeedback({
      type: 'success',
      text:
        language === 'ar'
          ? 'تم مسح كلمة السر المحلية بنجاح — سيعتمد الدخول على حساب Google المعتمد فقط.'
          : 'Mot de passe local supprimé : connexion uniquement via Google Admin.',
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

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {onGoBack && (
            <BackButton
              language={language}
              onClick={onGoBack}
            />
          )}
          {onLockAdmin && (
            <button
              onClick={onLockAdmin}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-red-600/20 transition-all cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>{t.adminLockBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Grid (Live Real Metrics Only) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">{t.totalGMV}</span>
            <span className="text-2xl font-extrabold text-slate-900 font-tabular mt-1 block">
              {totalGMVTND.toLocaleString()} {t.tndCurrency}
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
              {activeOrdersCount}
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
              {directoryCounts.providers}
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5 block font-tabular">
              {language === 'ar'
                ? `+ ${directoryCounts.customers} حريف مسجّل`
                : `+ ${directoryCounts.customers} client(s)`}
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
              {satisfactionRate}%
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Automatic Mobile & Browser Alerts (24/7) */}
      <AdminAlertsCard
        language={language}
        onLiveRegistrationDetected={() => {
          void fetchPublicDirectoryProviders().then((list) => {
            onPublicProvidersUpdated?.(list);
          });
        }}
      />

      {/* Real Registered Providers & Customers Directory (Prominent Top Workspace) */}
      <AdminDirectorySection
        language={language}
        defaultWelcomeBonus={defaultWelcomeBonus}
        onProvidersChanged={onPublicProvidersUpdated}
        onDirectoryCountsChanged={setDirectoryCounts}
      />

      {/* Real Platform Visitor Statistics Space (Admin Only) */}
      <AdminVisitorStatsSection language={language} />

      {/* Unified & Easy Admin Advertising Hub */}
      <section className="bg-white rounded-3xl p-5 sm:p-8 border border-sky-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284C7] to-orange-500 text-white flex items-center justify-center shadow-md shadow-sky-600/20 flex-shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-slate-900">
                {language === 'ar'
                  ? 'مركز الإشهارات والنشر الموحّد (مساحة سهلة للإدارة)'
                  : 'Espace Publicité & Publication Simplifié'}
              </h3>
              <p className="text-xs text-slate-600">
                {language === 'ar'
                  ? 'كل أدوات الإعلان في مكان واحد مرتّب: اختر التبويب المناسب لما تريد القيام به الآن.'
                  : 'Tous vos outils publicitaires réunis dans un seul espace organisé.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setIsAdGuideOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-md"
            >
              <BookOpen className="w-4 h-4" />
              <span>
                {language === 'ar' ? 'وثيقة دليل الإشهار الناجح' : 'Guide Publicitaire Efficace'}
              </span>
            </button>
            {onOpenShareQR && (
              <button
                type="button"
                onClick={onOpenShareQR}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <QrCode className="w-4 h-4 text-amber-400" />
                <span>{language === 'ar' ? 'رمز QR للرابط' : 'Code QR du lien'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean 3-Tab Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-100 p-2 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveAdTab('studio')}
            className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer text-center ${
              activeAdTab === 'studio'
                ? 'bg-[#0284C7] text-white shadow-md'
                : 'bg-white text-slate-700 hover:bg-sky-50'
            }`}
          >
            {language === 'ar'
              ? '1. إعلان سريع ونشر على الشبكات'
              : '1. Annonce rapide & Réseaux'}
          </button>
          <button
            type="button"
            onClick={() => setActiveAdTab('promoPage')}
            className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer text-center ${
              activeAdTab === 'promoPage'
                ? 'bg-[#0284C7] text-white shadow-md'
                : 'bg-white text-slate-700 hover:bg-sky-50'
            }`}
          >
            {language === 'ar'
              ? '2. صفحة العروض (صور، فيديو، صوت)'
              : '2. Page Promo (Images, Vidéo, Audio)'}
          </button>
          <button
            type="button"
            onClick={() => setActiveAdTab('banner')}
            className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer text-center ${
              activeAdTab === 'banner'
                ? 'bg-[#0284C7] text-white shadow-md'
                : 'bg-white text-slate-700 hover:bg-sky-50'
            }`}
          >
            {language === 'ar'
              ? '3. شريط التنبيه داخل المنصة'
              : '3. Bandeau d’annonce sur le site'}
          </button>
        </div>

        {activeAdTab === 'studio' && (
          <div className="space-y-6">
            {/* Auto-Rotating Daily Ad Campaign Card + 1-Click Publish */}
            <div className="bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#0EA5E9] rounded-3xl p-5 sm:p-6 text-white shadow-xl border border-sky-300/40 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 border border-white/30 text-amber-200 text-xs font-extrabold">
                      <Calendar className="w-3.5 h-3.5 text-amber-300" />
                      <span>
                        {language === 'ar'
                          ? `حملة اليوم التلقائية (${currentDailyAd.dateLabel})`
                          : `Campagne Auto du Jour (${currentDailyAd.dateLabel})`}
                      </span>
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/25 border border-emerald-300/40 text-emerald-100 text-[11px] font-extrabold">
                      {language === 'ar'
                        ? `التصميم ${currentDailyAd.daySlotNumber} / ${currentDailyAd.totalSlots} — يتغيّر كل يوم`
                        : `Thème ${currentDailyAd.daySlotNumber}/${currentDailyAd.totalSlots} — Rotation 24h`}
                    </span>
                  </div>
                  <h4 className="text-lg sm:text-xl font-extrabold text-white">
                    {currentDailyAd.template.headline[language]}
                  </h4>
                  <p className="text-xs text-sky-50 leading-relaxed">
                    {language === 'ar'
                      ? `الموضوع اليومي: ${currentDailyAd.template.theme.ar} — يحتوي تلقائياً على صورة اليوم، النص الإشهاري، والرابط التفاعلي للمنصة (${currentDailyAd.interactiveUrl}).`
                      : `Thème du jour : ${currentDailyAd.template.theme.fr} — inclut l’image, le texte et votre lien interactif (${currentDailyAd.interactiveUrl}).`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleAutoDaily}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                      autoDailyEnabled
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-300/40 shadow-sm'
                        : 'bg-white/15 hover:bg-white/25 text-white border-white/30'
                    }`}
                  >
                    {autoDailyEnabled
                      ? language === 'ar'
                        ? '✓ التغيير اليومي التلقائي مفعّل'
                        : '✓ Rotation auto active'
                      : language === 'ar'
                        ? 'تفعيل التغيير اليومي التلقائي'
                        : 'Activer rotation auto'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDailyPreviewOffset((prev) => (prev + 1) % 7)}
                    className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {language === 'ar' ? 'معاينة حملة يوم آخر' : 'Tester un autre jour'}
                    </span>
                  </button>

                  {dailyPreviewOffset !== 0 && (
                    <button
                      type="button"
                      onClick={() => setDailyPreviewOffset(0)}
                      className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      {language === 'ar' ? 'العودة لإعلان اليوم' : 'Revenir à aujourd’hui'}
                    </button>
                  )}
                </div>
              </div>

              {/* Preview Strip: Today's Auto Image + Interactive Link + 1-Click Publish Buttons */}
              <div className="bg-slate-950/35 border border-white/20 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-4">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 border-amber-300/80 bg-white flex-shrink-0 shadow-lg">
                  <SafeImage
                    src={adImageDraft}
                    alt={currentDailyAd.template.imageLabel[language]}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 w-full space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-white/15 text-amber-200 font-bold">
                      {currentDailyAd.template.badge[language]}
                    </span>
                    <a
                      href={normalizeAdUrl(adUrlDraft)}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-sky-200 hover:text-white font-mono text-xs font-bold border border-sky-300/30 transition-colors"
                    >
                      <Link2 className="w-3.5 h-3.5 text-amber-300" />
                      <span>{normalizeAdUrl(adUrlDraft)}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <p className="text-xs text-sky-50 line-clamp-3 whitespace-pre-line leading-relaxed bg-white/10 rounded-xl p-3 border border-white/15">
                    {adTextDraft}
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isPublishingDaily}
                      onClick={() => void handleOneClickPublishDailyAd()}
                      className="px-5 py-3 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-extrabold text-xs sm:text-sm shadow-lg shadow-orange-600/30 flex items-center gap-2 cursor-pointer transition-all disabled:opacity-60"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>
                        {isPublishingDaily
                          ? language === 'ar'
                            ? 'جاري تجهيز النشر...'
                            : 'Préparation...'
                          : language === 'ar'
                            ? 'نشر إعلان اليوم بضغطة زر الآن'
                            : 'Publier l’annonce du jour en 1 clic'}
                      </span>
                    </button>

                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                        normalizeAdUrl(adUrlDraft)
                      )}&quote=${encodeURIComponent(adTextDraft)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-colors"
                    >
                      <span>{language === 'ar' ? 'نشر فوري في فيسبوك' : 'Publier Facebook'}</span>
                    </a>

                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(adTextDraft)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{language === 'ar' ? 'نشر فوري في واتساب' : 'Publier WhatsApp'}</span>
                    </a>

                    <a
                      href={adImageDraft}
                      download={`darcom-daily-${currentDailyAd.dateKey}.jpg`}
                      className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-sky-50 text-slate-900 font-extrabold text-xs flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      <Download className="w-4 h-4 text-[#0284C7]" />
                      <span>{language === 'ar' ? 'تنزيل صورة اليوم' : 'Image du jour'}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Column 1: Ad Image Switcher & Uploader */}
          <div className="lg:col-span-5 bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#0284C7]" />
                <span>{language === 'ar' ? '1. صورة الإعلان الحالية' : '1. Image de l’annonce'}</span>
              </h4>
              <button
                type="button"
                onClick={() =>
                  applyStudioChanges({
                    imageUrl: DEFAULT_AD_POSTER_URL,
                    toastText:
                      language === 'ar'
                        ? 'تمت استعادة صورة الإعلان الافتراضية.'
                        : 'Image par défaut restaurée.',
                  })
                }
                className="text-xs font-bold text-[#0284C7] hover:text-[#0369A1] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'استعادة الافتراضي' : 'Par défaut'}</span>
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white aspect-square max-h-64 w-full flex items-center justify-center shadow-inner">
              <SafeImage
                src={adImageDraft}
                alt={language === 'ar' ? 'صورة إعلان داركم' : 'Visuel annonce DARCOM'}
                fallbackLabel="DARCOM"
                className="w-full h-full object-contain bg-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold cursor-pointer shadow-sm transition-colors text-center">
                <Upload className="w-4 h-4 flex-shrink-0" />
                <span>
                  {isCompressingAdImage
                    ? language === 'ar'
                      ? 'جاري التحميل...'
                      : 'Chargement...'
                    : language === 'ar'
                      ? 'رفع صورة من جهازي'
                      : 'Importer image'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadCustomAdImage}
                  className="hidden"
                />
              </label>

              <a
                href={adImageDraft}
                download="darcom-ad-image.jpg"
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition-colors text-center"
              >
                <Download className="w-4 h-4 flex-shrink-0" />
                <span>{language === 'ar' ? 'تنزيل الصورة على جهازي' : 'Télécharger image'}</span>
              </a>
            </div>

            <div className="space-y-2 pt-1">
              <span className="block text-[11px] font-bold text-slate-600">
                {language === 'ar' ? 'أو اختر صورة جاهزة من مكتبة داركم:' : 'Ou choisir un visuel prêt :'}
              </span>
              <div className="grid grid-cols-4 gap-2">
                {AD_IMAGE_PRESETS.map((preset) => {
                  const isActive = adImageDraft === preset.url;
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() =>
                        applyStudioChanges({
                          imageUrl: preset.url,
                          toastText:
                            language === 'ar'
                              ? `تم اختيار "${preset.labelAr}" وحفظها كصورة الإعلان.`
                              : `Visuel "${preset.labelFr}" sélectionné.`,
                        })
                      }
                      title={language === 'ar' ? preset.labelAr : preset.labelFr}
                      className={`rounded-xl overflow-hidden border-2 aspect-square transition-all cursor-pointer bg-white ${
                        isActive
                          ? 'border-orange-500 ring-2 ring-orange-400/50 scale-[1.03]'
                          : 'border-slate-200 hover:border-sky-400'
                      }`}
                    >
                      <SafeImage
                        src={preset.url}
                        alt={language === 'ar' ? preset.labelAr : preset.labelFr}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column 2: Custom URL + Free-form Ad Text Studio */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            {/* Step 2: Editable Redirect / Platform URL */}
            <div className="bg-sky-50/70 rounded-2xl p-4 sm:p-5 border border-sky-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-[#0284C7]" />
                  <span>
                    {language === 'ar'
                      ? '2. عنوان الرابط المباشر للإعلان والمنصة'
                      : '2. Lien URL direct de l’annonce et plateforme'}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => handleCopyText('studio-url-only', normalizeAdUrl(adUrlDraft))}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-sky-100 text-[#0284C7] border border-sky-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
                >
                  {copiedKey === 'studio-url-only' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === 'studio-url-only'
                      ? language === 'ar'
                        ? 'تم نسخ الرابط!'
                        : 'Lien copié !'
                      : language === 'ar'
                        ? 'نسخ الرابط فقط'
                        : 'Copier le lien seul'}
                  </span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  dir="ltr"
                  value={adUrlDraft}
                  onChange={(e) => setAdUrlDraft(e.target.value)}
                  placeholder={OFFICIAL_PROMO_SHARE_URL}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-sky-300 text-slate-900 font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
                />
                <button
                  type="button"
                  disabled={isShorteningPlatformUrl}
                  onClick={() => void handleShortenPlatformUrl()}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm whitespace-nowrap disabled:opacity-60"
                  title={
                    language === 'ar'
                      ? 'تقصير الرابط الطويل للمنصة تلقائياً بضغطة زر'
                      : 'Raccourcir automatiquement le lien de la plateforme'
                  }
                >
                  <Scissors className="w-4 h-4" />
                  <span>
                    {isShorteningPlatformUrl
                      ? language === 'ar'
                        ? 'جاري التقصير...'
                        : 'Raccourcissement...'
                      : language === 'ar'
                        ? 'تقصير تلقائي'
                        : 'Raccourcir'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyNewAdUrl()}
                  className="px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {language === 'ar' ? 'حفظ وتطبيق الرابط الجديد' : 'Enregistrer & appliquer'}
                  </span>
                </button>
              </div>
              <p className="text-[11px] text-slate-600">
                {language === 'ar'
                  ? 'الرابط القصير النشط حالياً جاهز، ويمكنك لصق أي رابط طويل والضغط على "تقصير تلقائي" ثم "حفظ وتطبيق" لتحديث الإعلان ورمز QR فوراً.'
                  : 'Votre lien court actif est prêt. Vous pouvez coller un lien long et cliquer sur "Raccourcir" pour mettre à jour le QR et les annonces.'}
              </p>
            </div>

            {/* Step 3: Free-form Manual Ad Text */}
            <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3 flex-1 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-sm font-extrabold text-slate-900">
                  {language === 'ar'
                    ? '3. نص الإعلان الحر (اكتب ما تريد وانشره وحدك)'
                    : '3. Texte libre de l’annonce (à publier vous-même)'}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cleanUrl = normalizeAdUrl(adUrlDraft);
                      setAdTextDraft((prev) =>
                        prev.includes(cleanUrl)
                          ? prev
                          : prev.trim()
                            ? `${prev.trim()}\n🔗 ${cleanUrl}`
                            : cleanUrl
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'إدراج الرابط الحالي' : 'Insérer le lien'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const shortWa = getAdDisplayWhatsAppUrl(settingsDraft);
                      setAdTextDraft((prev) => {
                        const shortened = replaceLongWhatsAppUrls(prev, shortWa);
                        if (shortened.includes(shortWa)) return shortened;
                        return shortened.trim()
                          ? `${shortened.trim()}\n💬 ${shortWa}`
                          : shortWa;
                      });
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                    <span>{language === 'ar' ? 'إدراج/تقصير رابط واتساب' : 'Lien WhatsApp court'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdTextDraft('')}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-red-50 text-slate-600 hover:text-red-700 border border-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'تفريغ النص لأكتب من الصفر' : 'Effacer pour rédiger'}</span>
                  </button>
                </div>
              </div>

              <textarea
                rows={5}
                value={adTextDraft}
                onChange={(e) => setAdTextDraft(e.target.value)}
                placeholder={
                  language === 'ar'
                    ? 'اكتب هنا نص إعلانك بالطريقة التي تريدها...'
                    : 'Écrivez votre annonce librement ici...'
                }
                className="w-full flex-1 px-4 py-3 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    applyStudioChanges({
                      toastText:
                        language === 'ar'
                          ? 'تم حفظ الصورة والرابط والنص بنجاح!'
                          : 'Image, lien et texte enregistrés !',
                    })
                  }
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Save className="w-4 h-4 text-amber-400" />
                  <span>{language === 'ar' ? 'حفظ الصورة والرابط والنص' : 'Enregistrer tout'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyText('studio-full-ad', adTextDraft)}
                  className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  {copiedKey === 'studio-full-ad' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>
                    {copiedKey === 'studio-full-ad'
                      ? language === 'ar'
                        ? 'تم نسخ النص والرابط!'
                        : 'Texte & lien copiés !'
                      : language === 'ar'
                        ? 'نسخ النص والرابط للنشر اليدوي'
                        : 'Copier texte & lien (manuel)'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Step 4: Admin-Only Social Media & Advertising Buttons */}
        <div className="bg-gradient-to-br from-slate-50 to-sky-50/70 rounded-2xl p-4 sm:p-5 border border-sky-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-orange-600" />
                <span>
                  {language === 'ar'
                    ? '4. أزرار النشر على وسائل التواصل الاجتماعي والإعلان (حصرية للإدارة)'
                    : '4. Boutons Réseaux Sociaux & Publicité (Admin uniquement)'}
                </span>
              </h4>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {language === 'ar'
                  ? 'تستخدم هذه الأزرار الصورة المختارة وعنوان الرابط والنص أعلاه مباشرة، وهي مخفية عن باقي المستخدمين.'
                  : 'Ces boutons utilisent l’image, le lien et le texte configurés ci-dessus (masqués pour les utilisateurs).'}
              </p>
            </div>
          </div>
              <SocialPublishBar
                language={language}
                shareText={adTextDraft}
                shareUrl={adUrlDraft}
                customImageUrl={adImageDraft}
                onOpenQR={onOpenShareQR}
              />
            </div>
          </div>
        )}

        {activeAdTab === 'promoPage' && (
          <AdminPromoManager
            language={language}
            onOpenPublicPromo={onOpenPublicPromo || (() => {})}
            embedded
          />
        )}

        {activeAdTab === 'banner' && onPublishAnnouncement && (
          <div className="bg-gradient-to-r from-[#0369A1] to-[#0284C7] rounded-2xl p-5 sm:p-6 text-white space-y-4 border border-sky-300/40">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
                  <Send className="w-4 h-4 text-amber-400" />
                  <span>
                    {language === 'ar'
                      ? 'شريط الإعلان أو التنبيه الرسمي أعلى المنصة'
                      : 'Bandeau d’annonce officielle en haut du site'}
                  </span>
                </h4>
                <p className="text-xs text-sky-100 mt-0.5">
                  {language === 'ar'
                    ? 'يظهر هذا النص كشريط تنبيه واضح أعلى الصفحة الرئيسية لجميع زوار المنصة.'
                    : 'Ce message s’affiche tout en haut de la plateforme pour tous les visiteurs.'}
                </p>
              </div>
              {platformAnnouncement && (
                <button
                  type="button"
                  onClick={() => {
                    onPublishAnnouncement(null);
                    setAnnouncementDraft('');
                    showToast('warning', language === 'ar' ? 'تم إيقاف الإعلان المنشور.' : 'Annonce retirée.');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-red-200 hover:text-white cursor-pointer self-start sm:self-auto"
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
                className="flex-1 px-4 py-3 rounded-xl bg-slate-900/70 border border-sky-300/40 text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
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
                className="px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-xs whitespace-nowrap shadow-md disabled:opacity-50 cursor-pointer"
              >
                {language === 'ar' ? 'نشر على المنصة الآن' : 'Publier maintenant'}
              </button>
            </div>
            {publishedLogs.length > 0 && (
              <div className="pt-2 border-t border-white/15 space-y-1">
                <span className="text-[11px] text-sky-100 font-semibold block">
                  {language === 'ar' ? 'آخر الإعلانات المنشورة:' : 'Dernières publications :'}
                </span>
                {publishedLogs.slice(0, 3).map(log => (
                  <div key={log.id} className="text-xs text-white flex items-center justify-between gap-2 bg-white/10 px-3 py-1.5 rounded-lg">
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
                {buildShortWhatsAppHref(settingsDraft.whatsappPhone)}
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

            <div className="sm:col-span-2 lg:col-span-3 bg-emerald-950/50 border border-[#25D366]/40 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  <span>
                    {language === 'ar'
                      ? 'رابط واتساب القصير ورسالة الترحيب التلقائية'
                      : 'Lien WhatsApp court & message d’accueil'}
                  </span>
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        'wa-short-link',
                        getAdDisplayWhatsAppUrl(settingsDraft)
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    {copiedKey === 'wa-short-link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>
                      {copiedKey === 'wa-short-link'
                        ? language === 'ar'
                          ? 'تم نسخ الرابط القصير!'
                          : 'Lien court copié !'
                        : language === 'ar'
                          ? 'نسخ رابط واتساب القصير'
                          : 'Copier lien court'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={isShorteningWhatsappUrl}
                    onClick={() => void handleShortenWhatsappWelcomeUrl()}
                    className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-60"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>
                      {isShorteningWhatsappUrl
                        ? language === 'ar'
                          ? 'جاري التقصير...'
                          : 'Raccourcissement...'
                        : language === 'ar'
                          ? 'تقصير رابط الترحيب تلقائياً'
                          : 'Raccourcir le lien d’accueil'}
                    </span>
                  </button>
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
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-200 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'wa-welcome-link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>
                      {copiedKey === 'wa-welcome-link'
                        ? language === 'ar'
                          ? 'تم نسخ رابط الترحيب!'
                          : 'Lien copié !'
                        : language === 'ar'
                          ? 'نسخ رابط الترحيب الكامل'
                          : 'Copier lien complet'}
                    </span>
                  </button>
                  <a
                    href={settingsDraft.brandIconUrl || DEFAULT_BRAND_ICON_URL}
                    download="DARCOM-WhatsApp-Profile.jpg"
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-slate-900 border border-emerald-400/50 text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5 text-[#25D366]" />
                    <span>
                      {language === 'ar'
                        ? 'تنزيل صورة البروفايل DARCOM'
                        : 'Télécharger photo profil'}
                    </span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-emerald-200 mb-1">
                    {language === 'ar'
                      ? 'رابط واتساب المختصر المخصص (اختياري — مثلاً is.gd)'
                      : 'Lien court WhatsApp personnalisé (optionnel, ex: is.gd)'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={settingsDraft.whatsappShortUrl ?? ''}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        whatsappShortUrl: e.target.value,
                      }))
                    }
                    placeholder={buildShortWhatsAppHref(settingsDraft.whatsappPhone)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-emerald-500/40 text-emerald-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#25D366]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-emerald-200 mb-1">
                    {language === 'ar'
                      ? 'رسالة الترحيب التلقائية داخل الأزرار'
                      : 'Message d’accueil automatique des boutons'}
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.whatsappWelcomeMessage ?? DEFAULT_WHATSAPP_WELCOME_AR}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        whatsappWelcomeMessage: e.target.value,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-emerald-500/40 text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#25D366]"
                  />
                </div>
              </div>
              <p className="text-[11px] text-emerald-200/85">
                {language === 'ar'
                  ? `الرابط القصير الافتراضي في النصوص هو (${buildShortWhatsAppHref(settingsDraft.whatsappPhone)}). وإذا أردت تضمين رسالة الترحيب داخل رابط قصير، اضغط على زر «تقصير رابط الترحيب تلقائياً» أعلاه ليتم إنشاؤه وحفظه مباشرة.`
                  : `Le lien court par défaut est (${buildShortWhatsAppHref(settingsDraft.whatsappPhone)}). Pour inclure le message d'accueil dans un lien court, cliquez sur « Raccourcir le lien d’accueil » ci-dessus.`}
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

        {/* Admin Password & Cross-Browser Google Security Section */}
        <div className="pt-5 border-t border-indigo-500/30 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-amber-400" />
              <h4 className="text-sm font-bold text-white">
                {language === 'ar'
                  ? 'حماية الدخول وكلمة سر هذا المتصفح (اختياري)'
                  : 'Sécurité d’accès & mot de passe local (optionnel)'}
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

          <div className="bg-sky-950/35 border border-sky-300/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                <span>
                  {language === 'ar'
                    ? 'الدخول الموحد عبر حساب Google المعتمد'
                    : 'Accès unifié par compte Google officiel'}
                </span>
              </p>
              <p className="text-[11px] text-sky-100 leading-relaxed">
                {language === 'ar'
                  ? `عند فتح المنصة من أي متصفح أو هاتف جديد، يُفتح حساب الإدارة حصرياً عبر (${AUTHORIZED_ADMIN_EMAIL}) دون طلب تغيير كلمة السر ودون رموز استرداد.`
                  : `Sur tout autre navigateur, l’accès passe exclusivement par (${AUTHORIZED_ADMIN_EMAIL}), sans réinitialisation ni codes de récupération.`}
              </p>
            </div>
            {hasLocalPin && (
              <button
                type="button"
                onClick={handleClearLocalAdminPin}
                className="px-3.5 py-2 rounded-xl bg-red-600/90 hover:bg-red-500 text-white font-bold text-xs whitespace-nowrap cursor-pointer shadow-sm"
              >
                {language === 'ar' ? 'إلغاء كلمة سر هذا المتصفح' : 'Supprimer mot de passe local'}
              </button>
            )}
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

          <form onSubmit={handleChangeAdminPin} className={`grid grid-cols-1 ${hasLocalPin ? 'sm:grid-cols-4' : 'sm:grid-cols-3'} gap-3 items-end bg-slate-800/80 p-4 rounded-2xl border border-indigo-500/25`}>
            {hasLocalPin && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {language === 'ar' ? 'كلمة السر الحالية' : 'Mot de passe actuel'}
                </label>
                <input
                  dir="ltr"
                  type={showPins ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  placeholder="••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            )}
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
              {hasLocalPin
                ? language === 'ar'
                  ? 'تحديث كلمة سر هذا المتصفح'
                  : 'Mettre à jour'
                : language === 'ar'
                  ? 'حفظ كلمة سر سريعة هنا'
                  : 'Enregistrer sur ce navigateur'}
            </button>
          </form>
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

      {isAdGuideOpen && (
        <AdminAdGuideModal
          language={language}
          platformUrl={normalizeAdUrl(adUrlDraft)}
          onClose={() => setIsAdGuideOpen(false)}
          onUseTemplate={(tplText) => {
            setActiveAdTab('studio');
            applyStudioChanges({
              adText: tplText,
              toastText:
                language === 'ar'
                  ? 'تم إدراج نموذج الإعلان في الاستوديو وجاهز للنشر!'
                  : 'Modèle appliqué dans le studio !',
            });
          }}
        />
      )}

    </div>
  );
};
