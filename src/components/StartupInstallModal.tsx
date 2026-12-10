import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Language } from '../types/marketplace';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { copyTextSafe } from '../utils/iosCompat';
import { SafeImage } from './SafeImage';
import {
  Smartphone,
  Share,
  PlusSquare,
  ExternalLink,
  X,
  Zap,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  ArrowRight,
  CheckCircle2,
  Compass,
} from 'lucide-react';

interface StartupInstallModalProps {
  language: Language;
  brandIconUrl?: string;
  onDismiss: () => void;
  onInstallAccepted?: () => void;
}

export const StartupInstallModal: React.FC<StartupInstallModalProps> = ({
  language,
  brandIconUrl,
  onDismiss,
  onInstallAccepted,
}) => {
  const isRtl = language === 'ar';
  const { isInstallable, isInstalled, isIOS, isInIframe, isInAppBrowser, install } = usePWAInstall();
  const [isInstalling, setIsInstalling] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onDismiss]);

  if (isInstalled || typeof document === 'undefined') {
    return null;
  }

  const appUrl = typeof window !== 'undefined' ? window.location.href : '/';

  const handleInstallClick = async () => {
    if (!isInstallable || isInstalling) return;
    setIsInstalling(true);
    try {
      const accepted = await install();
      if (accepted) {
        onInstallAccepted?.();
        onDismiss();
      }
    } finally {
      setIsInstalling(false);
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyTextSafe(appUrl);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    }
  };

  return createPortal(
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="startup-install-title"
      className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onDismiss();
        }
      }}
    >
      <div className="relative bg-white text-slate-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-sky-100 my-auto">
        {/* Hero Header */}
        <div className="relative bg-gradient-to-br from-[#0284C7] via-blue-600 to-sky-700 text-white px-5 pt-5 pb-6 overflow-hidden">
          <div className="absolute -top-10 -right-10 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-orange-400/20 rounded-full blur-2xl pointer-events-none" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-white p-1 shadow-xl border-2 border-white/60 flex-shrink-0 overflow-hidden">
                <SafeImage
                  src={brandIconUrl || '/pwa-192x192.png'}
                  alt="DARCOM"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/20 text-[11px] font-bold text-amber-200 mb-1.5 backdrop-blur-sm">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>{isRtl ? 'تثبيت اختياري لتطبيق داركم' : 'Installation optionnelle'}</span>
                </div>
                <h2 id="startup-install-title" className="text-lg font-extrabold leading-snug">
                  {isRtl ? 'ثبّت تطبيق داركم على هاتفك' : 'Installez DARCOM sur votre appareil'}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label={isRtl ? 'إغلاق' : 'Fermer'}
              className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/35 flex items-center justify-center text-white transition-colors cursor-pointer flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="relative mt-3 text-xs text-sky-50/95 leading-relaxed">
            {isRtl
              ? 'احصل على أيقونة داركم مباشرة على شاشة هاتفك لوصول أسرع لحجز الحرفيين أو متابعة طلباتك — أو تصفّح المنصة مباشرة بدون تثبيت.'
              : 'Ajoutez DARCOM à votre écran d’accueil pour un accès rapide aux artisans et au suivi des demandes, ou continuez simplement sur votre navigateur.'}
          </p>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Quick Benefits */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-sky-50 border border-sky-100 rounded-2xl p-2.5">
              <Zap className="w-4 h-4 text-orange-500 mx-auto mb-1" />
              <span className="block text-[11px] font-bold text-slate-800 leading-tight">
                {isRtl ? 'فتح أسرع' : 'Accès rapide'}
              </span>
            </div>
            <div className="bg-sky-50 border border-sky-100 rounded-2xl p-2.5">
              <Smartphone className="w-4 h-4 text-sky-600 mx-auto mb-1" />
              <span className="block text-[11px] font-bold text-slate-800 leading-tight">
                {isRtl ? 'أيقونة مباشرة' : 'Icône directe'}
              </span>
            </div>
            <div className="bg-sky-50 border border-sky-100 rounded-2xl p-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
              <span className="block text-[11px] font-bold text-slate-800 leading-tight">
                {isRtl ? 'خفيف وآمن' : 'Léger & sûr'}
              </span>
            </div>
          </div>

          {/* Platform-Specific Install Action */}
          {isInstallable ? (
            <button
              type="button"
              onClick={handleInstallClick}
              disabled={isInstalling}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-sky-500 via-blue-600 to-orange-500 hover:brightness-105 text-white font-extrabold text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-sky-500/30 transition-all cursor-pointer disabled:opacity-70"
            >
              <Smartphone className="w-5 h-5" />
              <span>
                {isInstalling
                  ? isRtl
                    ? 'جاري فتح نافذة التثبيت...'
                    : 'Ouverture de l’installation...'
                  : isRtl
                    ? 'تثبيت التطبيق الآن (بضغطة واحدة)'
                    : 'Installer l’application maintenant'}
              </span>
            </button>
          ) : isIOS ? (
            <div className="space-y-2.5 bg-sky-50/80 border border-sky-200/80 rounded-2xl p-3.5">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-sky-600 flex-shrink-0" />
                <span>
                  {isInAppBrowser
                    ? isRtl
                      ? 'لتثبيت التطبيق على الآيفون، افتحه في Safari:'
                      : 'Pour installer sur iPhone, ouvrez dans Safari :'
                    : isRtl
                      ? 'خطوات التثبيت السريعة على الآيفون (Safari):'
                      : 'Installation rapide sur iPhone (Safari) :'}
                </span>
              </p>

              {isInAppBrowser && (
                <div className="flex flex-wrap gap-2 pb-1">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>
                      {copiedUrl
                        ? isRtl
                          ? 'تم نسخ الرابط! الصقه في Safari'
                          : 'Lien copié ! Collez dans Safari'
                        : isRtl
                          ? 'نسخ الرابط لفتحه في Safari'
                          : 'Copier le lien pour Safari'}
                    </span>
                  </button>
                </div>
              )}

              <div className="flex items-start gap-2.5 text-xs text-slate-700">
                <Share className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                <span>
                  {isRtl
                    ? '1. اضغط على زر المشاركة (Share) أسفل شاشة Safari.'
                    : '1. Touchez le bouton Partager en bas de Safari.'}
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-700">
                <PlusSquare className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                <span>
                  {isRtl
                    ? '2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                    : '2. Choisissez « Sur l’écran d’accueil ».'}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 bg-sky-50/80 border border-sky-200/80 rounded-2xl p-3.5">
              <p className="text-xs font-extrabold text-slate-900">
                {isRtl ? 'طريقة تثبيت التطبيق:' : 'Comment installer l’application :'}
              </p>
              {(isInIframe || isInAppBrowser) ? (
                <div className="flex flex-col sm:flex-row gap-2">
                  <a
                    href={appUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'فتح في المتصفح للتثبيت' : 'Ouvrir dans le navigateur'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUrl ? (isRtl ? 'نُسخ' : 'Copié') : isRtl ? 'نسخ الرابط' : 'Copier'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5 text-xs text-slate-700">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                    <span>
                      {isRtl
                        ? 'اضغط قائمة المتصفح (⋮) ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'
                        : 'Ouvrez le menu du navigateur (⋮) puis sélectionnez « Installer l’application ».'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Optional Skip / Continue in Browser CTA */}
          <button
            type="button"
            onClick={onDismiss}
            className="w-full py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer border border-slate-200"
          >
            <span>
              {isRtl ? 'تخطّي الآن — المتابعة في المتصفح' : 'Continuer sur le navigateur (plus tard)'}
            </span>
            <ArrowRight className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
          </button>

          <p className="text-center text-[11px] text-slate-400">
            {isRtl
              ? 'التثبيت اختياري تماماً ويمكنك تفعيله في أي وقت من الشريط العلوي.'
              : 'L’installation est facultative et reste disponible en haut à tout moment.'}
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};
