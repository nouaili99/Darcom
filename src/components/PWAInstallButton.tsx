import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone, Share, PlusSquare, ExternalLink, X, CheckCircle2 } from 'lucide-react';

interface PWAInstallButtonProps {
  language: Language;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  compact = false,
}) => {
  const isRtl = language === 'ar';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Hide when already running inside the installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
  const appUrl = typeof window !== 'undefined' ? window.location.href : '/';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
          compact
            ? 'px-2.5 py-1.5 text-xs bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/35'
            : 'px-3.5 py-2 text-xs sm:text-sm bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md shadow-emerald-600/25'
        }`}
        title={isRtl ? 'تثبيت داركم كتطبيق على الهاتف أو الحاسوب' : 'Installer DARCOM comme application'}
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 flex-shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 flex-shrink-0" />
        )}
        <span>{isRtl ? 'تثبيت التطبيق' : 'Installer l’App'}</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuideModal(false);
          }}
        >
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 my-8">
            <div className="bg-[#0F172A] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-base">
                    {isRtl ? 'استعمال داركم كتطبيق' : 'Installer DARCOM en Application'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {isRtl ? 'يعمل على الأندرويد، الآيفون، والحاسوب' : 'Android, iPhone & Ordinateur (PWA)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
                aria-label={isRtl ? 'إغلاق' : 'Fermer'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              {isIOS ? (
                <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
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
                    <PlusSquare className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>
                      {isRtl
                        ? '2. مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                        : '2. Sélectionnez « Sur l’écran d’accueil ».'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <p className="font-bold text-slate-900">
                    {isRtl ? 'خطوات التثبيت على Android أو الحاسوب:' : 'Installation sur Android ou PC :'}
                  </p>
                  {isInIframe && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-2.5 rounded-xl leading-relaxed">
                      {isRtl
                        ? 'لظهور خيار التثبيت التلقائي في متصفحك، افتح التطبيق أولاً في نافذة مستقلة عبر الزر أدناه.'
                        : 'Pour activer l’installation directe, ouvrez d’abord l’application dans un nouvel onglet ci-dessous.'}
                    </p>
                  )}
                  <ul className="space-y-2 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>
                        {isRtl
                          ? 'على الهاتف (Chrome): اضغط قائمة النقاط ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'
                          : 'Mobile (Chrome) : Menu ⋮ → « Installer l’application ».'}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>
                        {isRtl
                          ? 'على الحاسوب (Chrome / Edge): اضغط أيقونة التثبيت في شريط العنوان أو زر «تثبيت التطبيق».'
                          : 'PC (Chrome / Edge) : Cliquez sur l’icône d’installation dans la barre d’adresse.'}
                      </span>
                    </li>
                  </ul>
                </div>
              )}

              {isInIframe && (
                <a
                  href={appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition-all"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>{isRtl ? 'فتح التطبيق في نافذة مستقلة للتثبيت' : 'Ouvrir dans un onglet pour installer'}</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                {isRtl ? 'إغلاق' : 'Fermer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
