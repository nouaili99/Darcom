import React from 'react';
import { Language } from '../types/marketplace';
import { ArrowRight, ArrowLeft } from 'lucide-react';

interface BackButtonProps {
  language: Language;
  onClick: () => void;
  variant?: 'light' | 'glass' | 'dark';
  compact?: boolean;
  label?: string;
  className?: string;
}

export const BackButton: React.FC<BackButtonProps> = ({
  language,
  onClick,
  variant = 'light',
  compact = false,
  label,
  className = '',
}) => {
  const isRtl = language === 'ar';
  const fullText = label || (isRtl ? 'الرجوع إلى ما قبل' : 'Retour');
  const shortText = label || (isRtl ? 'رجوع' : 'Retour');

  const variantClasses =
    variant === 'glass'
      ? 'bg-white/15 hover:bg-white/25 text-white border border-white/30'
      : variant === 'dark'
        ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600'
        : 'bg-white hover:bg-sky-50 text-[#0369A1] border border-sky-200 shadow-sm';

  return (
    <button
      type="button"
      onClick={onClick}
      title={fullText}
      aria-label={fullText}
      className={`inline-flex items-center gap-1.5 rounded-xl font-extrabold text-xs transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
        compact ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
      } ${variantClasses} ${className}`}
    >
      {isRtl ? (
        <ArrowRight className="w-4 h-4 flex-shrink-0" />
      ) : (
        <ArrowLeft className="w-4 h-4 flex-shrink-0" />
      )}
      {compact ? (
        <>
          <span className="hidden sm:inline">{fullText}</span>
          <span className="sm:hidden">{shortText}</span>
        </>
      ) : (
        <span>{fullText}</span>
      )}
    </button>
  );
};
