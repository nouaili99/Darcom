import React from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { loadPromoAssets } from './AdminPromoManager';
import { X, Megaphone, Sparkles, ShieldCheck, PhoneCall, CheckCircle2, ArrowRight, ArrowLeft, BookOpen, Wrench, Building2, Globe } from 'lucide-react';

interface PublicPromoPageProps {
  language: Language;
  onClose: () => void;
  onOpenNewOrderModal?: () => void;
  onOpenProviderAuth?: () => void;
  onOpenUserGuide?: () => void;
}

export const PublicPromoPage: React.FC<PublicPromoPageProps> = ({
  language,
  onClose,
  onOpenNewOrderModal,
  onOpenProviderAuth,
  onOpenUserGuide,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';
  const assets = loadPromoAssets();

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white text-slate-900 w-full max-w-4xl min-h-screen sm:min-h-0 sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col my-0 sm:my-8 border border-slate-200">
        
        {/* Top Floating Close & Branding Bar */}
        <div className="bg-[#0F172A] text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-white flex items-center justify-center border border-orange-500/30">
              <img src="/assets/aistudio/1796036349463_55f65ae0.jpg" alt="DARCOM" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="font-extrabold text-sm block">DARCOM | داركم (الصفحة الإشهارية الرسمية)</span>
              <span className="text-[10px] text-orange-400 block">{t.appSubtitle}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Promo Content Body */}
        <div className="flex-1 p-5 sm:p-8 space-y-8 bg-gradient-to-b from-slate-50 to-white">
          
          {/* Hero Banner Showcase */}
          <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-slate-900 border border-slate-800">
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/60 to-transparent z-10"></div>
            <img src={assets.bannerImage} alt="DARCOM Promo" className="w-full h-72 sm:h-96 object-cover opacity-80" />
            
            <div className="absolute inset-0 z-20 p-6 sm:p-10 flex flex-col justify-end max-w-2xl space-y-4">
              <span className="px-3.5 py-1.5 rounded-full bg-orange-600 text-white text-xs font-extrabold w-fit shadow-md">
                {language === 'ar' ? '🇹🇳 منصة الخدمات الأولى في تونس' : '🇹🇳 Premiere plateforme en Tunisie'}
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {language === 'ar' ? 'من الصيانة السريعة إلى مقاولات البناء الكبرى' : 'De la maintenance rapide aux grands chantiers'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {assets.voiceoverScript[language]}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {onOpenNewOrderModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNewOrderModal();
                    }}
                    className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-extrabold text-xs sm:text-sm shadow-xl shadow-orange-600/30 flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <span>{t.requestService}</span>
                    {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                  </button>
                )}

                {onOpenProviderAuth && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProviderAuth();
                    }}
                    className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/20 rounded-xl font-extrabold text-xs sm:text-sm cursor-pointer transition-all"
                  >
                    <span>{language === 'ar' ? 'انضم كحرفي أو مقاول' : 'Rejoignez-nous en tant que Pro'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 1-Minute Summary Video Section */}
          <div className="bg-[#0F172A] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-slate-800 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center shadow-md">
                  <Megaphone className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg">
                    {language === 'ar' ? 'شاهد ملخص منصة داركم (فيديو صوت بشري - دقيقة واحدة)' : 'Vidéo récapitulative DARCOM (1 minute)'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {language === 'ar' ? 'تعرف على كيفية عمل المنصة، طلب الخدمات، والضمان' : 'Découvrez le fonctionnement de la plateforme et nos garanties'}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold self-start sm:self-auto">
                HD 1 Min
              </span>
            </div>

            <div className="rounded-2xl overflow-hidden bg-black aspect-video max-h-96 shadow-2xl border border-slate-800 flex items-center justify-center">
              <video src={assets.summaryVideo} controls autoPlay muted loop className="w-full h-full object-cover" />
            </div>
          </div>

          {/* Uploaded Gallery Grid */}
          {assets.customUploads.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                {language === 'ar' ? 'معرض الأعمال والإشهارات المضافة' : 'Galerie des réalisations et promotions'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {assets.customUploads.map(item => (
                  <div key={item.id} className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm group">
                    <div className="h-48 bg-black relative">
                      {item.type === 'image' ? (
                        <img src={item.url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <video src={item.url} controls className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="p-4">
                      <h4 className="font-bold text-sm text-slate-900">{item.title}</h4>
                      <span className="text-xs text-orange-600 font-semibold mt-1 block">DARCOM Tunisie</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Footer Action Banner */}
          <div className="bg-gradient-to-r from-orange-600 to-amber-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center sm:text-start">
              <h3 className="text-lg font-extrabold">
                {language === 'ar' ? 'جاهز لبدء مشروعك أو صيانة منزلك؟' : 'Prêt à démarrer votre projet ?'}
              </h3>
              <p className="text-xs text-orange-100">
                {language === 'ar' ? 'انضم إلى آلاف الزبائن والحرفيين المعتمدين في تونس اليوم.' : 'Rejoignez des milliers de clients et artisans en Tunisie.'}
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              {onOpenUserGuide && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUserGuide();
                  }}
                  className="px-5 py-3 bg-white/20 hover:bg-white/30 backdrop-blur-md text-white rounded-xl text-xs font-bold cursor-pointer transition-all"
                >
                  {language === 'ar' ? 'تصفح الدليل' : 'Guide'}
                </button>
              )}
              {onOpenNewOrderModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenNewOrderModal();
                  }}
                  className="px-6 py-3 bg-white text-orange-700 hover:bg-orange-50 rounded-xl text-xs font-extrabold shadow-lg cursor-pointer transition-all"
                >
                  {t.requestService}
                </button>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
