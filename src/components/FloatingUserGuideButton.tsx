import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { BookOpen, HelpCircle } from 'lucide-react';

interface FloatingUserGuideButtonProps {
  language: Language;
  onClick: () => void;
  isOpen?: boolean;
}

export const FloatingUserGuideButton: React.FC<FloatingUserGuideButtonProps> = ({
  language,
  onClick,
  isOpen = false,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';
  const [isHovered, setIsHovered] = useState(false);

  if (isOpen) return null;

  return (
    <div
      className={`fixed z-40 bottom-5 sm:bottom-6 ${
        isRtl ? 'left-5 sm:left-6' : 'right-5 sm:right-6'
      } transition-all duration-300 flex items-center group`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={t.floatingGuideTooltip}
        title={t.floatingGuideTooltip}
        className={`relative flex items-center ${
          isRtl ? 'flex-row' : 'flex-row-reverse'
        } gap-2.5 p-3.5 sm:px-4 sm:py-3.5 rounded-full bg-gradient-to-tr from-[#0F172A] via-slate-800 to-orange-700 text-white shadow-2xl shadow-slate-900/40 hover:scale-105 active:scale-95 transition-all duration-300 border border-orange-400/30 cursor-pointer select-none`}
      >
        <div className="relative flex items-center justify-center w-6 h-6">
          <BookOpen className="w-5 h-5 text-orange-400 group-hover:scale-110 transition-transform duration-300" />
        </div>

        <div className="flex flex-col text-start">
          <span className="text-xs sm:text-sm font-extrabold tracking-tight text-white whitespace-nowrap hidden sm:inline-block">
            {t.floatingGuidePill}
          </span>
          <span className="text-[10px] text-orange-200 font-medium hidden md:inline-block -mt-0.5">
            {language === 'ar' ? 'الخطوات والأسعار والضمان' : 'Étapes, Tarifs & FAQ'}
          </span>
        </div>

        <span className="sm:hidden text-[11px] font-bold text-orange-200">
          {language === 'ar' ? 'دليل' : 'Guide'}
        </span>
      </button>

      {isHovered && (
        <div
          className={`absolute bottom-full mb-3 ${
            isRtl ? 'left-0' : 'right-0'
          } px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-xs font-bold border border-orange-500/30 shadow-xl whitespace-nowrap backdrop-blur-md pointer-events-none transition-all duration-200 hidden sm:block`}
        >
          <div className="flex items-center gap-1.5 text-orange-300">
            <HelpCircle className="w-3.5 h-3.5 text-orange-400" />
            <span>{t.floatingGuideTooltip}</span>
          </div>
        </div>
      )}
    </div>
  );
};
