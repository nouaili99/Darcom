import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { Sparkles, Bot } from 'lucide-react';

interface FloatingAIAssistantButtonProps {
  language: Language;
  onClick: () => void;
  isOpen?: boolean;
}

export const FloatingAIAssistantButton: React.FC<FloatingAIAssistantButtonProps> = ({
  language,
  onClick,
  isOpen = false,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';
  const [isHovered, setIsHovered] = useState(false);

  if (isOpen) return null; // Hide floating button when drawer/modal is already open

  return (
    <div
      className={`fixed z-40 bottom-5 sm:bottom-6 ${
        isRtl ? 'left-5 sm:left-6' : 'right-5 sm:right-6'
      } transition-all duration-300 flex items-center group`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Outer Breathing Pulsing Rings */}
      <span className="absolute -inset-1 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-30 blur-md group-hover:opacity-60 transition duration-500 animate-pulse" />
      <span className="absolute inset-0 rounded-full bg-indigo-500 animate-ping opacity-20" />

      {/* Main Interactive Button */}
      <button
        onClick={onClick}
        aria-label={t.floatingAITooltip}
        title={t.floatingAITooltip}
        className={`relative flex items-center ${
          isRtl ? 'flex-row' : 'flex-row-reverse'
        } gap-2.5 p-3.5 sm:px-4 sm:py-3.5 rounded-full bg-gradient-to-tr from-indigo-600 via-violet-600 to-purple-600 text-white shadow-2xl shadow-indigo-600/40 hover:shadow-indigo-600/60 hover:scale-105 active:scale-95 transition-all duration-300 border border-white/20 cursor-pointer backdrop-blur-sm select-none`}
      >
        {/* Glowing Brain / Neural Sparkle Icon */}
        <div className="relative flex items-center justify-center w-6 h-6">
          <Sparkles className="w-5 h-5 text-amber-300 animate-pulse group-hover:rotate-12 transition-transform duration-300" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 border-2 border-indigo-700 rounded-full" />
        </div>

        {/* Expandable Bilingual Pill Label */}
        <div className="flex flex-col text-start">
          <span className="text-xs sm:text-sm font-extrabold tracking-tight text-white whitespace-nowrap drop-shadow-sm hidden sm:inline-block">
            {t.floatingAIPill}
          </span>
          <span className="text-[10px] text-indigo-200 font-medium hidden md:inline-block -mt-0.5">
            Gemini 2.5 Flash
          </span>
        </div>

        {/* Mobile Mini Badge (shown on mobile instead of full text) */}
        <span className="sm:hidden text-[11px] font-bold text-amber-200">
          AI
        </span>
      </button>

      {/* Floating Hover Mini Tooltip for Mobile & Desktop Context */}
      {isHovered && (
        <div
          className={`absolute bottom-full mb-3 ${
            isRtl ? 'left-0' : 'right-0'
          } px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-xs font-bold border border-indigo-500/30 shadow-xl whitespace-nowrap backdrop-blur-md pointer-events-none transition-all duration-200 animate-fade-in hidden sm:block`}
        >
          <div className="flex items-center gap-1.5 text-indigo-300">
            <Bot className="w-3.5 h-3.5 text-indigo-400" />
            <span>{t.floatingAITooltip}</span>
          </div>
        </div>
      )}
    </div>
  );
};
