import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Language } from '../types/marketplace';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { copyTextSafe } from '../utils/iosCompat';
import {
  Smartphone,
  Share,
  PlusSquare,
  ExternalLink,
  X,
  CheckCircle2,
  Sparkles,
  Copy,
  Check,
} from 'lucide-react';

interface PWAInstallButtonProps {
  language: Language;
  compact?: boolean;
  brandIconUrl?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  compact = false,
  brandIconUrl,
}) => {
  const isRtl = language === 'ar';
  const { isInstallable, isInstalled, isIOS, isInIframe, isInAppBrowser, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Hide when already running inside the installed standalone PWA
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
    const ok = await copyTextSafe(appUrl);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`relative inline-flex items-center gap-1.5 sm:gap-2 rounded-2xl font-extrabold transition-colors duration-200 cursor-pointer whitespace-nowrap overflow-hidden group ${
          compact
            ? 'px-3 py-1.5 text-xs bg-gradient-to-r from-sky-500 via-blue-600 to-orange-500 text-white shadow-md shadow-sky-500/30 border border-white/30'
            : 'px-4 py-2.5 text-xs sm:text-sm bg-gradient-to-r from-sky-500 via-blue-600 to-orange-500 text-white shadow-xl shadow-sky-500/40 hover:shadow-sky-500/60 border-2 border-white/40'
        }`}
        title={isRtl ? 'تثبيت داركم كتطبيق ثلاثي الأبعاد على هاتفك' : 'Installer l’application 3D DARCOM'}
      >
        {/* 3D Glossy Light Reflection Effect */}
        <span className="absolute inset-x-0 top-0 h-1/2 bg-white/25 rounded-t-2xl pointer-events-none group-hover:bg-white/35 transition-colors" />

        <div className="relative flex items-center justify-center w-5 h-5 rounded-xl bg-white/20 p-0.5 shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
        </div>

        <span className="relative drop-shadow-sm font-extrabold tracking-tight">
          {compact
            ? isRtl
              ? '✨ تثبيت (3D)'
              : '✨ App (3D)'
            : isRtl
              ? '✨ تثبيت التطبيق (3D)'
              : '✨ Installer App (3D)'}
        </span>
      </button>

      {showGuideModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuideModal(false);
          }}
        >
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 my-8">
            <div className="bg-gradient-to-r from-[#0284C7] to-blue-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={brandIconUrl || '/pwa-192x192.png'}
                  alt="DARCOM 3D"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-xl border border-white/30 shadow-md object-cover bg-white"
                />
                <div>
                  <h3 className="font-extrabold text-base">
                    {isRtl ? 'تثبيت داركم كتطبيق ثلاثي الأبعاد' : 'Installer DARCOM en Application 3D'}
                  </h3>
                  <p className="text-xs text-sky-100">
                    {isRtl ? 'يعمل على الأندرويد، الآيفون، والحاسوب' : 'Android, iPhone & PC'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-8 h-8 rounded-full bg-black/20 hover:bg-black/40 flex items-center justify-center text-white cursor-pointer transition-colors"
                aria-label={isRtl ? 'إغلاق' : 'Fermer'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) setShowGuideModal(false);
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-orange-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>{isRtl ? 'تثبيت التطبيق مباشرة الآن' : 'Installer directement maintenant'}</span>
                </button>
              )}

              {isIOS ? (
                <div className="space-y-3 bg-sky-50/70 p-4 rounded-2xl border border-sky-100">
                  <p className="font-bold text-slate-900">
                    {isRtl ? 'خطوات التثبيت على iPhone / iPad (Safari):' : 'Installation sur iPhone / iPad (Safari) :'}
                  </p>
                  <div className="flex items-start gap-2.5 text-xs text-slate-700">
                    <Share className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                    <span>
                      {isRtl
                        ? '1. اضغط على زر المشاركة (Share) في شريط متصفح Safari بالأسفل.'
                        : '1. Appuyez sur le bouton Partager dans la barre Safari.'}
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs text-slate-700">
                    <PlusSquare className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
                    <span>
                      {isRtl
                        ? '2. مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                        : '2. Sélectionnez « Sur l’écran d’accueil ».'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 bg-sky-50/70 p-4 rounded-2xl border border-sky-100">
                  <p className="font-bold text-slate-900">
                    {isRtl ? 'خطوات التثبيت على Android أو الحاسوب:' : 'Installation sur Android ou PC :'}
                  </p>
                  {(isInIframe || isInAppBrowser) && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-2.5 rounded-xl leading-relaxed">
                      {isRtl
                        ? 'لظهور خيار التثبيت التلقائي في متصفحك، افتح التطبيق أولاً في نافذة مستقلة عبر الزر أدناه.'
                        : 'Pour activer l’installation directe, ouvrez d’abord l’application dans un nouvel onglet ci-dessous.'}
                    </p>
                  )}
                  <ul className="space-y-2 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sky-600 flex-shrink-0" />
                      <span>
                        {isRtl
                          ? 'على الهاتف (Chrome): اضغط قائمة النقاط ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'
                          : 'Mobile (Chrome) : Menu ⋮ → « Installer l’application ».'}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sky-600 flex-shrink-0" />
                      <span>
                        {isRtl
                          ? 'على الحاسوب (Chrome / Edge): اضغط أيقونة التثبيت في شريط العنوان أو زر «تثبيت التطبيق».'
                          : 'PC (Chrome / Edge) : Cliquez sur l’icône d’installation dans la barre d’adresse.'}
                      </span>
                    </li>
                  </ul>
                </div>
              )}

              {(isInIframe || isInAppBrowser) && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <a
                    href={appUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-sky-600/25 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{isRtl ? 'فتح التطبيق في نافذة مستقلة للتثبيت' : 'Ouvrir dans un onglet'}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="py-3 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedUrl ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedUrl ? (isRtl ? 'نُسخ' : 'Copié') : isRtl ? 'نسخ' : 'Copier'}</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer transition-colors"
              >
                {isRtl ? 'إغلاق' : 'Fermer'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
