import React from 'react';
import { Language } from '../types/marketplace';
import {
  DEFAULT_BRAND_ICON_URL,
  ICON_3D_CANDIDATES,
  Icon3DOption,
} from '../utils/platformSettings';
import { SafeImage } from './SafeImage';
import { BackButton } from './BackButton';
import { X, Sparkles, CheckCircle2, RotateCcw, Smartphone, ShieldCheck } from 'lucide-react';

interface Icon3DSelectorModalProps {
  language: Language;
  currentIconUrl: string;
  onSelectIcon: (url: string, label: string) => void;
  onClose: () => void;
}

export const Icon3DSelectorModal: React.FC<Icon3DSelectorModalProps> = ({
  language,
  currentIconUrl,
  onSelectIcon,
  onClose,
}) => {
  const isRtl = language === 'ar';
  const activeCandidate = ICON_3D_CANDIDATES.find((c) => c.url === currentIconUrl);

  const handleChoose = (option: Icon3DOption) => {
    onSelectIcon(option.url, option.title[language]);
  };

  const handleResetDefault = () => {
    onSelectIcon(
      DEFAULT_BRAND_ICON_URL,
      language === 'ar' ? 'الأيقونة الأصلية للمنصة' : 'Icône originale'
    );
  };

  return (
    <div
      className="fixed inset-0 z-[85] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white text-slate-900 rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden border border-sky-200 my-4 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0284C7] via-[#0369A1] to-sky-700 text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center shadow-md flex-shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-base sm:text-lg truncate">
                {language === 'ar'
                  ? 'معرض الأيقونات ثلاثية الأبعاد (3D) لمنصة داركم'
                  : 'Galerie d’Icônes 3D — Choisissez votre emblème DARCOM'}
              </h2>
              <p className="text-xs text-sky-100 truncate">
                {language === 'ar'
                  ? 'اختر أي أيقونة لتطبيقها فوراً على المنصة ومعاينتها في الشريط العلوي وأيقونة الهاتف'
                  : 'Cliquez sur une icône pour l’appliquer immédiatement à toute la plateforme'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <BackButton
              language={language}
              variant="glass"
              compact
              onClick={onClose}
            />
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer flex-shrink-0"
              aria-label={isRtl ? 'إغلاق' : 'Fermer'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 bg-[#F0F9FF]">
          {/* Live Preview Comparison Bar */}
          <div className="bg-white rounded-2xl p-4 border border-sky-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-slate-200 shadow-sm bg-white mx-auto">
                  <SafeImage
                    src={DEFAULT_BRAND_ICON_URL}
                    alt="Original"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-500 mt-1 block">
                  {language === 'ar' ? 'الأصلية' : 'Originale'}
                </span>
              </div>

              <span className="text-slate-300 font-extrabold text-lg">←</span>

              <div className="text-center">
                <div className="w-16 h-16 rounded-[18px] overflow-hidden border-2 border-orange-500 shadow-lg bg-white mx-auto ring-4 ring-orange-100">
                  <SafeImage
                    src={currentIconUrl}
                    alt="Active"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-[11px] font-extrabold text-orange-600 mt-1 block">
                  {activeCandidate
                    ? language === 'ar'
                      ? `المختارة الآن (#${activeCandidate.number})`
                      : `Active (#${activeCandidate.number})`
                    : language === 'ar'
                    ? 'الأيقونة الحالية'
                    : 'Actuelle'}
                </span>
              </div>

              <div className="hidden sm:flex items-center gap-2 bg-slate-900 text-white px-3.5 py-2.5 rounded-2xl shadow-md">
                <Smartphone className="w-4 h-4 text-sky-400 flex-shrink-0" />
                <div className="flex items-center gap-2">
                  <img
                    src={currentIconUrl}
                    alt="Home Screen Preview"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-xl object-cover border border-white/25"
                  />
                  <div>
                    <span className="text-[11px] font-extrabold block leading-tight">DARCOM</span>
                    <span className="text-[9px] text-sky-300 block">
                      {language === 'ar' ? 'شكلها على شاشة الهاتف' : 'Aperçu écran mobile'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {currentIconUrl !== DEFAULT_BRAND_ICON_URL && (
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'استعادة الأصلية' : 'Restaurer l’originale'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{language === 'ar' ? 'اعتماد وإغلاق' : 'Valider et fermer'}</span>
              </button>
            </div>
          </div>

          {/* 5 Generated 3D Icons Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ICON_3D_CANDIDATES.map((option) => {
              const isSelected = currentIconUrl === option.url;
              return (
                <div
                  key={option.id}
                  onClick={() => handleChoose(option)}
                  className={`group bg-white rounded-3xl p-4 border-2 transition-all cursor-pointer flex flex-col justify-between shadow-sm hover:shadow-xl ${
                    isSelected
                      ? 'border-orange-500 ring-4 ring-orange-500/20 shadow-lg'
                      : 'border-sky-100 hover:border-sky-400'
                  }`}
                >
                  <div>
                    <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 mb-3.5">
                      <img
                        src={option.url}
                        alt={option.title[language]}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      <span className="absolute top-3 start-3 w-8 h-8 rounded-xl bg-slate-950/80 text-white font-extrabold text-sm flex items-center justify-center shadow-md font-tabular">
                        {option.number}
                      </span>
                      {isSelected && (
                        <span className="absolute top-3 end-3 px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-md">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{language === 'ar' ? 'مُفعّلة' : 'Active'}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="font-extrabold text-sm text-slate-900 mb-1">
                      {option.title[language]}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      {option.description[language]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleChoose(option);
                    }}
                    className={`w-full py-2.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#0284C7] hover:bg-orange-600 text-white shadow-sm'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{language === 'ar' ? 'تم اختيار هذه الأيقونة' : 'Icône sélectionnée'}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>{language === 'ar' ? `تجربة وتطبيق رقم ${option.number}` : `Appliquer #${option.number}`}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
