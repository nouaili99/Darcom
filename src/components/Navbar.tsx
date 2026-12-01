import React from 'react';
import { Language, UserRole } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';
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

  const handleRoleSwitch = (role: UserRole) => {
    setCurrentRole(role);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-50 w-full max-w-full overflow-x-clip bg-[#0284C7] text-white shadow-lg border-b border-sky-300/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-2">
          {/* Brand Logo & Title */}
          <div
            className="flex items-center space-x-3 rtl:space-x-reverse cursor-pointer min-w-0"
            onClick={() => handleRoleSwitch('customer')}
          >
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden bg-white shadow-md flex items-center justify-center border border-white/40 flex-shrink-0">
              <SafeImage
                src="/assets/aistudio/1796036349463_55f65ae0.jpg"
                alt="DARCOM"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <span className="text-lg sm:text-xl font-extrabold tracking-tight font-sans whitespace-nowrap">
                  {t.appTitle}
                </span>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/25 text-emerald-100 border border-emerald-300/40 rounded-full hidden sm:flex items-center gap-1 whitespace-nowrap">
                  <ShieldCheck className="w-3 h-3" /> تونس
                </span>
              </div>
              <p className="text-xs text-sky-100 font-sans hidden sm:block truncate">{t.appSubtitle}</p>
            </div>
          </div>

          {/* Role Switcher & Navigation Tabs */}
          <div className="hidden md:flex items-center bg-sky-900/30 p-1.5 rounded-xl border border-sky-200/25 space-x-1 rtl:space-x-reverse flex-shrink-0">
            <button
              onClick={() => handleRoleSwitch('customer')}
              className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                currentRole === 'customer'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-sky-50 hover:text-white hover:bg-white/15'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>{t.navCustomer}</span>
            </button>
            <button
              onClick={() => handleRoleSwitch('provider')}
              className={`flex items-center space-x-2 rtl:space-x-reverse px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                currentRole === 'provider'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-sky-50 hover:text-white hover:bg-white/15'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>{t.navProvider}</span>
            </button>
          </div>

          {/* Right Actions */}
          <div className="flex items-center space-x-2 sm:space-x-2.5 rtl:space-x-reverse flex-shrink-0">
            {onOpenProviderAuth && (
              <button
                onClick={onOpenProviderAuth}
                className="hidden sm:flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                title={
                  language === 'ar'
                    ? 'فضاء المهنيين: تسجيل الدخول أو إنشاء حساب جديد'
                    : 'Espace Pro : Inscription & Connexion'
                }
              >
                <UserCheck className="w-3.5 h-3.5 text-amber-200" />
                <span>{language === 'ar' ? 'تسجيل المهنيين' : 'Espace Pro'}</span>
              </button>
            )}

            <div className="hidden md:flex">
              <PWAInstallButton language={language} />
            </div>

            <button
              onClick={onOpenShareQR}
              className="hidden md:flex items-center space-x-2 rtl:space-x-reverse px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-4 h-4 text-amber-200" />
              <span>{language === 'ar' ? 'نشر ومشاركة' : 'Partager'}</span>
            </button>

            {onOpenPublicPromo && (
              <button
                type="button"
                onClick={onOpenPublicPromo}
                className="hidden md:flex items-center space-x-1.5 rtl:space-x-reverse px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-white text-xs font-extrabold shadow-sm hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'صفحة العروض' : 'Page Promo'}</span>
              </button>
            )}

            <button
              onClick={onOpenUserGuide}
              className="hidden lg:flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-amber-200" />
              <span>{t.userGuideTitle}</span>
            </button>

            <button
              onClick={() => setLanguage(language === 'ar' ? 'fr' : 'ar')}
              className="flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs sm:text-sm font-bold border border-white/30 transition-colors cursor-pointer whitespace-nowrap"
              title="Switch Language / تغيير اللغة"
            >
              <Globe className="w-4 h-4 text-amber-200" />
              <span className="font-semibold">{language === 'ar' ? 'Français' : 'العربية'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Bar (PWAInstallButton placed first so it's immediately visible!) */}
        <div className="flex md:hidden items-center justify-start gap-1.5 py-2 border-t border-sky-300/30 overflow-x-auto scrollbar-none">
          <PWAInstallButton language={language} compact />
          <button
            onClick={() => handleRoleSwitch('customer')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
              currentRole === 'customer' ? 'bg-orange-600 text-white' : 'text-sky-50'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{t.navCustomer}</span>
          </button>
          <button
            onClick={() => handleRoleSwitch('provider')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
              currentRole === 'provider' ? 'bg-orange-600 text-white' : 'text-sky-50'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>{t.navProvider}</span>
          </button>
          {onOpenPublicPromo && (
            <button
              type="button"
              onClick={onOpenPublicPromo}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-orange-600 text-white whitespace-nowrap cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'العروض' : 'Promo'}</span>
            </button>
          )}
          {onOpenProviderAuth && (
            <button
              onClick={onOpenProviderAuth}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white/15 text-white border border-white/25 whitespace-nowrap cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5 text-amber-200" />
              <span>{language === 'ar' ? 'تسجيل مهني' : 'Pro'}</span>
            </button>
          )}
          <button
            onClick={onOpenShareQR}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white/15 text-white border border-white/25 whitespace-nowrap cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-amber-200" />
            <span>{language === 'ar' ? 'مشاركة' : 'Partager'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
