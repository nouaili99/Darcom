import React from 'react';
import { Language, UserRole } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';
import { ShieldCheck, Globe, UserCheck, Briefcase, BookOpen, Share2, Megaphone } from 'lucide-react';

interface NavbarProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  onOpenUserGuide: () => void;
  onOpenShareQR: () => void;
  onOpenProviderAuth?: () => void;
  onOpenPublicPromo?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  language,
  setLanguage,
  currentRole,
  setCurrentRole,
  onOpenUserGuide,
  onOpenShareQR,
  onOpenProviderAuth,
  onOpenPublicPromo,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const handleRoleSwitch = (role: UserRole) => {
    setCurrentRole(role);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-50 bg-[#0284C7] text-white shadow-xl border-b border-sky-400/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Brand Logo & Title */}
          <div className="flex items-center space-x-3 rtl:space-x-reverse cursor-pointer" onClick={() => handleRoleSwitch('customer')}>
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-white shadow-lg shadow-orange-500/20 flex items-center justify-center border border-orange-500/30">
              <img src="/assets/aistudio/1796036349463_55f65ae0.jpg" alt="DARCOM" className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <span className="text-xl font-bold tracking-tight font-sans">{t.appTitle}</span>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> تونس
                </span>
              </div>
              <p className="text-xs text-slate-400 font-sans hidden sm:block">{t.appSubtitle}</p>
            </div>
          </div>

          {/* Role Switcher & Navigation Tabs */}
          <div className="hidden md:flex items-center bg-slate-900/80 p-1.5 rounded-xl border border-slate-800 space-x-1 rtl:space-x-reverse">
            <button
              onClick={() => handleRoleSwitch('customer')}
              className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                currentRole === 'customer'
                  ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>{t.navCustomer}</span>
            </button>
            <button
              onClick={() => handleRoleSwitch('provider')}
              className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                currentRole === 'provider'
                  ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>{t.navProvider}</span>
            </button>
          </div>

          {/* Right Actions: Provider Registration, AI Copilot, Share & Publish & Language Toggle */}
          <div className="flex items-center space-x-2.5 sm:space-x-3 rtl:space-x-reverse">
            
            {/* Quick Provider Registration / Auth Button */}
            {onOpenProviderAuth && (
              <button
                onClick={onOpenProviderAuth}
                className="hidden sm:flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-2 rounded-xl bg-orange-600/15 hover:bg-orange-600/25 border border-orange-500/35 text-orange-300 text-xs font-bold transition-all shadow-xs cursor-pointer"
                title={language === 'ar' ? 'فضاء المهنيين: تسجيل الدخول أو إنشاء حساب جديد' : 'Espace Pro : Inscription & Connexion'}
              >
                <UserCheck className="w-3.5 h-3.5 text-orange-400" />
                <span>{language === 'ar' ? 'تسجيل المهنيين' : 'Espace Pro'}</span>
              </button>
            )}

            {/* Install App (PWA) Button */}
            <div className="hidden md:flex">
              <PWAInstallButton language={language} />
            </div>

            {/* Social Share & QR Publish Button */}
            <button
              onClick={onOpenShareQR}
              className="hidden md:flex items-center space-x-2 rtl:space-x-reverse px-3.5 py-2 rounded-xl bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/30 text-orange-300 text-sm font-medium transition-all shadow-sm cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-orange-400" />
              <span>{language === 'ar' ? 'نشر ومشاركة' : 'Partager'}</span>
            </button>

            {/* Public Promo Page Button if published */}
            {onOpenPublicPromo && (
              <button
                type="button"
                onClick={onOpenPublicPromo}
                className="hidden xl:flex items-center space-x-1.5 rtl:space-x-reverse px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 text-white text-xs font-extrabold shadow-sm hover:scale-105 transition-all cursor-pointer"
              >
                <Megaphone className="w-3.5 h-3.5 animate-pulse" />
                <span>{language === 'ar' ? 'صفحة العروض التفاعلية' : 'Page Promo'}</span>
              </button>
            )}

            {/* User Guide Button */}
            <button
              onClick={onOpenUserGuide}
              className="hidden lg:flex items-center space-x-2 rtl:space-x-reverse px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-orange-300 text-sm font-medium transition-all shadow-sm cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-orange-400" />
              <span>{t.userGuideTitle}</span>
            </button>

            {/* Language Switcher */}
            <button
              onClick={() => setLanguage(language === 'ar' ? 'fr' : 'ar')}
              className="flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition-all"
              title="Switch Language / تغيير اللغة"
            >
              <Globe className="w-4 h-4 text-orange-400" />
              <span className="font-semibold">{language === 'ar' ? 'Français' : 'العربية'}</span>
            </button>
          </div>

        </div>

        {/* Mobile Navigation Bar */}
        <div className="flex md:hidden items-center justify-between gap-1.5 py-2 border-t border-slate-800 overflow-x-auto scrollbar-none">
          <button
            onClick={() => handleRoleSwitch('customer')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              currentRole === 'customer' ? 'bg-orange-600 text-white' : 'text-slate-300'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{t.navCustomer}</span>
          </button>
          <button
            onClick={() => handleRoleSwitch('provider')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
              currentRole === 'provider' ? 'bg-orange-600 text-white' : 'text-slate-300'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>{t.navProvider}</span>
          </button>
          {onOpenProviderAuth && (
            <button
              onClick={onOpenProviderAuth}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-orange-600/20 text-orange-300 border border-orange-500/35 whitespace-nowrap"
            >
              <Briefcase className="w-3.5 h-3.5 text-orange-400" />
              <span>{language === 'ar' ? 'تسجيل مهني' : 'Pro'}</span>
            </button>
          )}
          <PWAInstallButton language={language} compact />
          <button
            onClick={onOpenShareQR}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-orange-300 border border-slate-700 whitespace-nowrap cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-orange-400" />
            <span>{language === 'ar' ? 'نشر ومشاركة' : 'Partager'}</span>
          </button>
        </div>

      </div>
    </header>
  );
};
