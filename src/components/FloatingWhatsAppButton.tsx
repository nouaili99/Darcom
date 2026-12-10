import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { buildWhatsAppHref } from '../utils/platformSettings';
import { MessageCircle } from 'lucide-react';

interface FloatingWhatsAppButtonProps {
  language: Language;
  whatsappPhone: string;
}

export const FloatingWhatsAppButton: React.FC<FloatingWhatsAppButtonProps> = ({
  language,
  whatsappPhone,
}) => {
  const isRtl = language === 'ar';
  const [isHovered, setIsHovered] = useState(false);

  const greeting = isRtl
    ? 'مرحباً، أرغب في التواصل مع إدارة داركم (استضافة / استفسار / إعلان).'
    : 'Bonjour DARCOM, je souhaite vous contacter sur WhatsApp.';

  return (
    <div
      className={`fixed z-40 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] sm:bottom-6 ${
        isRtl ? 'right-5 sm:right-6' : 'left-5 sm:left-6'
      } transition-all duration-300 flex items-center`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <a
        href={buildWhatsAppHref(whatsappPhone, greeting, language)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={isRtl ? 'تواصل مباشر عبر واتساب' : 'Contacter sur WhatsApp'}
        className="flex items-center gap-2.5 p-3.5 sm:px-4 sm:py-3.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-2xl shadow-emerald-950/30 border border-white/40 transition-colors cursor-pointer select-none"
      >
        <MessageCircle className="w-5 h-5 flex-shrink-0" />
        <div className="flex flex-col text-start">
          <span className="text-xs sm:text-sm font-extrabold tracking-tight text-white whitespace-nowrap hidden sm:inline-block">
            {isRtl ? 'واتساب الإدارة المباشر' : 'WhatsApp Direct'}
          </span>
          <span className="text-[10px] text-emerald-50 font-medium hidden md:inline-block -mt-0.5">
            {isRtl ? 'تواصل واستضافة فورية للحرفاء' : 'Accueil & assistance directe'}
          </span>
        </div>
        <span className="sm:hidden text-[11px] font-extrabold text-white">
          {isRtl ? 'واتساب' : 'WhatsApp'}
        </span>
      </a>

      {isHovered && (
        <div
          className={`absolute bottom-full mb-3 ${
            isRtl ? 'right-0' : 'left-0'
          } px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-xs font-bold border border-emerald-400/40 shadow-xl whitespace-nowrap backdrop-blur-md pointer-events-none hidden sm:block`}
        >
          <span>
            {isRtl
              ? 'تواصل واستضافة مباشرة معي عبر واتساب'
              : 'Discuter directement avec nous sur WhatsApp'}
          </span>
        </div>
      )}
    </div>
  );
};
