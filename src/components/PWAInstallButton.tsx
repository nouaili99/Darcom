import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  Download,
  Smartphone,
  Share,
  PlusSquare,
  ExternalLink,
  X,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle,
} from 'lucide-react';

interface PWAInstallButtonProps {
  language: Language;
  compact?: boolean;
  variant?: 'header' | 'hero';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  compact = false,
  variant = 'header',
}) => {
  const isRtl = language === 'ar';
  const { isInstallable, isInstalled, isIOS, isInIframe, isInAppBrowser, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled) {
    return null;
  }

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '/';

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const buttonClass =
    variant === 'hero'
      ? 'inline-flex items-center gap-2.5 px-5 py-2.5 rounded-2xl bg-white text-[#0284C7] hover:bg-sky-50 font-extrabold text-xs sm:text-sm shadow-xl border-2 border-amber-300/80 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap'
      : compact
        ? 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-[11px] font-extrabold shadow-md border border-white/40 transition-all active:scale-95 cursor-pointer whitespace-nowrap'
        : 'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs sm:text-sm font-extrabold shadow-lg border border-white/40 transition-all hover:scale-[1.03] active:scale-95 cursor-pointer whitespace-nowrap';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClass}
        title={isRtl ? 'تثبيت داركم كتطبيق على هاتفك' : 'Installer DARCOM sur votre appareil'}
      >
        <img
          src="/pwa-192x192.png"
          alt="DARCOM App"
          className={`${compact ? 'w-4 h-4 rounded-md' : 'w-5 h-5 rounded-lg'} object-cover shadow-sm flex-shrink-0`}
        />
        <span>
          {compact
            ? isRtl
              ? 'تثبيت'
              : 'Installer'
            : isRtl
              ? 'تثبيت التطبيق'
              : 'Installer l’app'}
        </span>
        <Download className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} flex-shrink-0`} />
      </button>

      {showGuideModal && (
        <PWAInstallGuideModal
          language={language}
          isIOS={isIOS}
          isInIframe={isInIframe}
          isInAppBrowser={isInAppBrowser}
          isInstallable={isInstallable}
          appUrl={appUrl}
          copiedUrl={copiedUrl}
          onCopyUrl={handleCopyUrl}
          onTriggerNativeInstall={async () => {
            const ok = await install();
            if (ok) setShowGuideModal(false);
          }}
          onClose={() => setShowGuideModal(false)}
        />
      )}
    </>
  );
};

export const PWAInstallBanner: React.FC<{ language: Language }> = ({ language }) => {
  const isRtl = language === 'ar';
  const { isInstallable, isInstalled, isIOS, isInIframe, isInAppBrowser, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (isInstalled || dismissed) {
    return null;
  }

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '/';

  const handleInstallAction = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  return (
    <>
      <div
        className={`fixed bottom-20 left-3 right-3 sm:bottom-6 ${
          isRtl ? 'sm:left-auto sm:right-6' : 'sm:right-auto sm:left-6'
        } sm:max-w-sm z-40 animate-fade-in`}
      >
        <div className="bg-white/95 backdrop-blur-md border-2 border-sky-400/70 rounded-2xl shadow-2xl p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="DARCOM 3D Icon"
              className="w-11 h-11 rounded-xl shadow-md flex-shrink-0 border border-sky-200"
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                {isRtl ? 'تطبيق داركم DARCOM' : 'Application DARCOM'}
              </p>
              <p className="text-[11px] text-slate-600 font-medium truncate">
                {isInstallable
                  ? isRtl
                    ? 'جاهز للتثبيت المباشر والعمل دون إنترنت'
                    : 'Prêt à installer & mode hors-ligne'
                  : isInIframe
                    ? isRtl
                      ? 'افتحه في نافذة مستقلة للتثبيت كتطبيق'
                      : 'Ouvrir en plein onglet pour installer'
                    : isRtl
                      ? 'ثبّت التطبيق بأيقونة 3D على شاشتك'
                      : 'Installez l’icône 3D sur votre écran'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={handleInstallAction}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-orange-500 hover:from-[#0369A1] hover:to-orange-600 text-white text-xs font-extrabold shadow-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isRtl ? 'تثبيت الآن' : 'Installer'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
              aria-label={isRtl ? 'إخفاء' : 'Masquer'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {showGuideModal && (
        <PWAInstallGuideModal
          language={language}
          isIOS={isIOS}
          isInIframe={isInIframe}
          isInAppBrowser={isInAppBrowser}
          isInstallable={isInstallable}
          appUrl={appUrl}
          copiedUrl={copiedUrl}
          onCopyUrl={handleCopyUrl}
          onTriggerNativeInstall={async () => {
            const ok = await install();
            if (ok) setShowGuideModal(false);
          }}
          onClose={() => setShowGuideModal(false)}
        />
      )}
    </>
  );
};

interface PWAInstallGuideModalProps {
  language: Language;
  isIOS: boolean;
  isInIframe: boolean;
  isInAppBrowser: boolean;
  isInstallable: boolean;
  appUrl: string;
  copiedUrl: boolean;
  onCopyUrl: () => void;
  onTriggerNativeInstall: () => void;
  onClose: () => void;
}

const PWAInstallGuideModal: React.FC<PWAInstallGuideModalProps> = ({
  language,
  isIOS,
  isInIframe,
  isInAppBrowser,
  isInstallable,
  appUrl,
  copiedUrl,
  onCopyUrl,
  onTriggerNativeInstall,
  onClose,
}) => {
  const isRtl = language === 'ar';

  return (
    <div
      className="fixed inset-0 z-[70] bg-sky-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white text-slate-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-sky-200 my-8">
        <div className="bg-gradient-to-r from-[#0284C7] to-[#0369A1] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="DARCOM 3D"
              className="w-11 h-11 rounded-2xl border-2 border-white/40 shadow-lg"
            />
            <div>
              <h3 className="font-extrabold text-base">
                {isRtl ? 'تثبيت داركم كتطبيق مستقل' : 'Installer l’application DARCOM'}
              </h3>
              <p className="text-xs text-sky-100">
                {isRtl ? 'يعمل على الأندرويد، الآيفون، والحاسوب' : 'Android, iPhone & PC'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer transition-colors"
            aria-label={isRtl ? 'إغلاق' : 'Fermer'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm">
          {isInstallable && (
            <button
              type="button"
              onClick={onTriggerNativeInstall}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>{isRtl ? 'تثبيت الآن بنقرة واحدة' : 'Installer en un clic'}</span>
            </button>
          )}

          {(isInIframe || isInAppBrowser) && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-3">
              <div className="flex items-start gap-2 text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs font-bold leading-relaxed">
                  {isInIframe
                    ? isRtl
                      ? 'المعاينة داخل الإطار لا تسمح بتثبيت التطبيقات مباشرة. اضغط الزر أدناه لفتح المنصة في نافذة متصفح مستقلة، وسيظهر لك خيار "تثبيت التطبيق" فوراً.'
                      : 'L’aperçu intégré bloque l’installation directe. Ouvrez l’application dans un nouvel onglet ci-dessous pour activer l’installation.'
                    : isRtl
                      ? 'أنت تتصفح من داخل تطبيق (مثل واتساب أو فيسبوك). انسخ الرابط وافتحه في متصفح Chrome أو Safari لتثبيت التطبيق.'
                      : 'Vous êtes dans un navigateur intégré. Ouvrez le lien dans Chrome ou Safari pour installer l’application.'}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <a
                  href={appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'فتح في نافذة مستقلة' : 'Ouvrir dans le navigateur'}</span>
                </a>
                <button
                  type="button"
                  onClick={onCopyUrl}
                  className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedUrl ? (isRtl ? 'تم النسخ' : 'Copié') : isRtl ? 'نسخ الرابط' : 'Copier'}</span>
                </button>
              </div>
            </div>
          )}

          {isIOS ? (
            <div className="space-y-3 bg-sky-50/80 p-4 rounded-2xl border border-sky-200">
              <p className="font-extrabold text-slate-900 text-xs">
                {isRtl ? 'التثبيت على iPhone / iPad (Safari):' : 'Installation sur iPhone / iPad (Safari) :'}
              </p>
              <div className="flex items-start gap-2.5 text-xs text-slate-700 font-medium">
                <Share className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                <span>
                  {isRtl
                    ? '1. افتح الرابط في متصفح Safari ثم اضغط على أيقونة المشاركة (Share).'
                    : '1. Ouvrez le lien dans Safari puis appuyez sur Partager.'}
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-700 font-medium">
                <PlusSquare className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                <span>
                  {isRtl
                    ? '2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                    : '2. Sélectionnez « Sur l’écran d’accueil ».'}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 bg-sky-50/80 p-4 rounded-2xl border border-sky-200">
              <p className="font-extrabold text-slate-900 text-xs">
                {isRtl ? 'خطوات التثبيت عبر Chrome / Edge:' : 'Étapes d’installation (Chrome / Edge) :'}
              </p>
              <ul className="space-y-2 text-xs text-slate-700 font-medium">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                  <span>
                    {isRtl
                      ? 'على الهاتف (Android Chrome): افتح قائمة النقاط ⋮ أعلى الشاشة ثم اختر «تثبيت التطبيق» (Install App).'
                      : 'Android Chrome : Menu ⋮ → « Installer l’application ».'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                  <span>
                    {isRtl
                      ? 'على الحاسوب (Chrome / Edge): اضغط على أيقونة التثبيت (+) في شريط العنوان بالأعلى.'
                      : 'PC (Chrome / Edge) : Cliquez sur l’icône d’installation dans la barre d’adresse.'}
                  </span>
                </li>
              </ul>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold cursor-pointer transition-colors"
          >
            {isRtl ? 'إغلاق' : 'Fermer'}
          </button>
        </div>
      </div>
    </div>
  );
};
