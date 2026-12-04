import React, { useState, useEffect } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import {
  ComprehensivePromoState,
  LOCAL_PROMO_ASSETS,
  PROMO_UPDATED_EVENT,
  PromoMediaItem,
  hydratePromoMedia,
  loadComprehensivePromo,
} from '../utils/promoStorage';
import { SafeImage } from './SafeImage';
import { SocialPublishBar } from './SocialPublishBar';
import {
  X,
  Megaphone,
  ArrowRight,
  ArrowLeft,
  Volume2,
  Square,
  Mic,
  Video,
  Maximize2,
  BookOpen,
  Download,
  MessageCircle,
} from 'lucide-react';

import {
  DEFAULT_BRAND_ICON_URL,
  DEFAULT_PLATFORM_SETTINGS,
  buildWhatsAppHref,
  getPublicShareUrl,
} from '../utils/platformSettings';

interface PublicPromoPageProps {
  language: Language;
  onClose: () => void;
  onOpenNewOrderModal?: () => void;
  onOpenProviderAuth?: () => void;
  onOpenUserGuide?: () => void;
  brandIconUrl?: string;
  whatsappPhone?: string;
}

export const PublicPromoPage: React.FC<PublicPromoPageProps> = ({
  language,
  onClose,
  onOpenNewOrderModal,
  onOpenProviderAuth,
  onOpenUserGuide,
  brandIconUrl = DEFAULT_BRAND_ICON_URL,
  whatsappPhone = DEFAULT_PLATFORM_SETTINGS.whatsappPhone,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [promo, setPromo] = useState<ComprehensivePromoState>(() => loadComprehensivePromo());
  const [videoFailed, setVideoFailed] = useState(false);
  const [forceDefaultVideo, setForceDefaultVideo] = useState(false);
  const [failedGalleryVideos, setFailedGalleryVideos] = useState<Record<string, boolean>>({});
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<PromoMediaItem | null>(null);

  useEffect(() => {
    let active = true;
    const syncPromo = () => {
      hydratePromoMedia(loadComprehensivePromo()).then((hydrated) => {
        if (active) {
          setPromo(hydrated);
          setVideoFailed(false);
          setForceDefaultVideo(false);
          setFailedGalleryVideos({});
        }
      });
    };
    syncPromo();
    window.addEventListener(PROMO_UPDATED_EVENT, syncPromo);
    return () => {
      active = false;
      window.removeEventListener(PROMO_UPDATED_EVENT, syncPromo);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const mainImage =
    promo.mediaItems.find((m) => m.type === 'image' || m.type === 'flyer')?.url ||
    LOCAL_PROMO_ASSETS.hero;
  const mainVideo = forceDefaultVideo
    ? LOCAL_PROMO_ASSETS.video
    : promo.mediaItems.find((m) => m.type === 'video' && m.url)?.url || LOCAL_PROMO_ASSETS.video;
  const uploadedAudio = promo.mediaItems.find((m) => m.type === 'audio' && m.url);

  const toggleVoiceNarration = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(promo.voiceScript[language]);
    utterance.lang = language === 'ar' ? 'ar-TN' : 'fr-FR';
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="fixed inset-0 z-[80] bg-sky-950/75 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white text-slate-900 w-full max-w-5xl min-h-screen sm:min-h-0 sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col my-0 sm:my-8 border border-sky-200">
        {/* Top Header */}
        <div className="bg-[#0284C7] text-white px-6 py-4 flex items-center justify-between border-b border-sky-400/30">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-white flex items-center justify-center border border-white/40 shadow-md flex-shrink-0">
              <SafeImage
                src={brandIconUrl}
                alt="DARCOM"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="font-extrabold text-sm block">
                {language === 'ar'
                  ? 'DARCOM | داركم (صفحة العروض والوسائط الإشهارية)'
                  : 'DARCOM Tunisie — Page Promotionnelle Interactive'}
              </span>
              <span className="text-[11px] text-sky-100 block">{t.appSubtitle}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 p-5 sm:p-8 space-y-8 bg-gradient-to-b from-[#F0F9FF] to-white">
          {/* Hero Banner */}
          <div className="relative rounded-3xl overflow-hidden shadow-xl bg-[#0369A1] border border-sky-300">
            <div className="absolute inset-0 bg-gradient-to-r from-[#075985]/95 via-[#0369A1]/70 to-[#0284C7]/25 z-10" />
            <SafeImage
              src={mainImage}
              alt={promo.headline[language]}
              className="w-full h-72 sm:h-[420px] object-cover"
            />

            <div className="absolute inset-0 z-20 p-6 sm:p-10 flex flex-col justify-end max-w-3xl space-y-4">
              <span className="text-xs font-extrabold text-amber-300 tracking-wide">
                {language === 'ar'
                  ? '🇹🇳 منصة الخدمات المنزلية والمقاولات الأولى في تونس'
                  : '🇹🇳 Plateforme de référence Habitat & BTP en Tunisie'}
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
                {promo.headline[language]}
              </h1>
              <p className="text-xs sm:text-sm text-sky-50 leading-relaxed">
                {promo.description[language]}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {onOpenNewOrderModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNewOrderModal();
                    }}
                    className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-extrabold text-xs sm:text-sm shadow-lg flex items-center gap-2 cursor-pointer transition-all min-h-[44px]"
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
                    className="px-6 py-3 bg-white/15 hover:bg-white/25 backdrop-blur-md text-white border border-white/30 rounded-xl font-extrabold text-xs sm:text-sm cursor-pointer transition-all min-h-[44px]"
                  >
                    <span>
                      {language === 'ar' ? 'انضم كحرفي أو مقاول' : 'Rejoignez-nous en tant que Pro'}
                    </span>
                  </button>
                )}

                <a
                  href={buildWhatsAppHref(
                    whatsappPhone,
                    language === 'ar'
                      ? 'مرحباً، شاهدت إعلان داركم وأرغب في التواصل معكم مباشرة.'
                      : 'Bonjour DARCOM, suite à votre annonce, je souhaite vous contacter sur WhatsApp.',
                    language
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 bg-[#25D366] hover:bg-[#1ebe5d] text-white rounded-xl font-extrabold text-xs sm:text-sm shadow-lg flex items-center gap-2 cursor-pointer transition-all min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {language === 'ar' ? 'تواصل مباشر عبر واتساب' : 'Contacter sur WhatsApp'}
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Main Video & 1-Minute Voiceover Section */}
          <div className="bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#0EA5E9] rounded-3xl p-5 sm:p-8 text-white shadow-xl border border-sky-300/40 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <div className="w-11 h-11 rounded-xl bg-orange-500 flex items-center justify-center shadow-md flex-shrink-0">
                  <Megaphone className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg">
                    {language === 'ar'
                      ? 'فيديو الملخص الإشهاري والتعليق الصوتي (دقيقة واحدة)'
                      : 'Vidéo récapitulative & Voix off (1 min)'}
                  </h3>
                  <p className="text-xs text-sky-100">
                    {language === 'ar'
                      ? 'شاهد واستمع إلى ملخص كامل لخدمات الصيانة، المقاولات، وضمان داركم في تونس'
                      : 'Découvrez nos services, garanties et inscription pro'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleVoiceNarration}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 cursor-pointer transition-all shadow-md self-start sm:self-auto min-h-[44px] ${
                  isSpeaking
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-white text-[#0284C7] hover:bg-sky-50'
                }`}
              >
                {isSpeaking ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>
                  {isSpeaking
                    ? language === 'ar'
                      ? 'إيقاف الصوت'
                      : 'Arrêter la voix'
                    : language === 'ar'
                    ? 'تشغيل القراءة الصوتية (دقيقة)'
                    : 'Écouter le résumé (1 min)'}
                </span>
              </button>
            </div>

            {/* Uploaded Admin Human Voiceover Bar (if available) */}
            {uploadedAudio && (
              <div className="bg-white/15 backdrop-blur-md rounded-2xl p-4 border border-white/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Mic className="w-5 h-5 text-amber-300 flex-shrink-0" />
                  <div>
                    <span className="text-xs font-extrabold block">{uploadedAudio.title}</span>
                    <span className="text-[11px] text-sky-100">
                      {language === 'ar' ? 'تسجيل صوتي بشري رسمي' : 'Enregistrement vocal officiel'}
                    </span>
                  </div>
                </div>
                <audio src={uploadedAudio.url} controls className="w-full sm:w-72" />
              </div>
            )}

            {/* Video Player */}
            <div className="rounded-2xl overflow-hidden bg-slate-950 aspect-video max-h-[480px] shadow-2xl border border-white/20 flex items-center justify-center relative">
              {videoFailed ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-sky-950">
                  <Video className="w-10 h-10 text-amber-300" />
                  <p className="text-sm font-bold text-white">
                    {language === 'ar'
                      ? 'تعذر تشغيل هذا الفيديو مباشرة على المتصفح.'
                      : 'Impossible de lire cette vidéo sur ce navigateur.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVideoFailed(false)}
                      className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                    >
                      {language === 'ar' ? 'إعادة المحاولة' : 'Réessayer'}
                    </button>
                    {mainVideo !== LOCAL_PROMO_ASSETS.video && (
                      <button
                        type="button"
                        onClick={() => {
                          setForceDefaultVideo(true);
                          setVideoFailed(false);
                        }}
                        className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                      >
                        {language === 'ar' ? 'تشغيل الفيديو الرسمي' : 'Vidéo officielle'}
                      </button>
                    )}
                    <a
                      href={mainVideo}
                      download="darcom-promo.mp4"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'تحميل الفيديو' : 'Télécharger'}</span>
                    </a>
                  </div>
                </div>
              ) : (
                <video
                  key={mainVideo}
                  src={mainVideo}
                  poster={mainImage}
                  controls
                  playsInline
                  preload="auto"
                  onError={() => setVideoFailed(true)}
                  className="w-full h-full object-contain bg-black"
                />
              )}
            </div>

            {/* Expandable Voiceover Script & Video Download */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
              <button
                type="button"
                onClick={() => setShowTranscript((prev) => !prev)}
                className="text-sky-100 hover:text-white underline font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {showTranscript
                    ? language === 'ar'
                      ? 'إخفاء نص التعليق الصوتي'
                      : 'Masquer le texte vocal'
                    : language === 'ar'
                    ? 'عرض نص التعليق الصوتي الكامل'
                    : 'Afficher le texte du résumé vocal'}
                </span>
              </button>

              <a
                href={mainVideo}
                download="darcom-promo.mp4"
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'تحميل الفيديو (MP4)' : 'Télécharger (MP4)'}</span>
              </a>
            </div>
            {showTranscript && (
              <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-4 text-xs sm:text-sm text-white leading-relaxed border border-white/20">
                {promo.voiceScript[language]}
              </div>
            )}
          </div>

          {/* All Uploaded Media & Promotional Flyers Library */}
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                {language === 'ar'
                  ? 'معرض الوسائط الإشهارية والملصقات'
                  : 'Galerie des médias et affiches'}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {language === 'ar'
                  ? 'جميع الصور، الفيديوهات، والملفات الصوتية المضافة من الإدارة — انقر للمعاينة بالحجم الكامل'
                  : 'Cliquez sur un visuel pour l’agrandir'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {promo.mediaItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl overflow-hidden border border-sky-100 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between group"
                >
                  <div className="h-52 bg-sky-950 relative overflow-hidden">
                    {item.type === 'image' || item.type === 'flyer' ? (
                      <button
                        type="button"
                        onClick={() => setLightboxItem(item)}
                        className="w-full h-full block cursor-pointer relative"
                        aria-label={item.title}
                      >
                        <SafeImage
                          src={item.url}
                          alt={item.title}
                          fallbackLabel={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm">
                          <Maximize2 className="w-4 h-4" />
                        </span>
                      </button>
                    ) : item.type === 'video' ? (
                      failedGalleryVideos[item.id] ? (
                        <div className="w-full h-full bg-sky-950 flex flex-col items-center justify-center p-4 text-white text-center gap-2">
                          <Video className="w-8 h-8 text-amber-300" />
                          <button
                            type="button"
                            onClick={() =>
                              setFailedGalleryVideos((prev) => ({ ...prev, [item.id]: false }))
                            }
                            className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-bold cursor-pointer"
                          >
                            {language === 'ar' ? 'إعادة تشغيل الفيديو' : 'Recharger vidéo'}
                          </button>
                        </div>
                      ) : (
                        <video
                          key={item.url}
                          src={item.url}
                          poster={LOCAL_PROMO_ASSETS.hero}
                          controls
                          playsInline
                          preload="auto"
                          onError={() =>
                            setFailedGalleryVideos((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover bg-black"
                        />
                      )
                    ) : (
                      <div className="w-full h-full bg-gradient-to-tr from-[#0369A1] to-[#0284C7] flex flex-col items-center justify-center p-4 text-white text-center space-y-2">
                        <Mic className="w-8 h-8 text-amber-300" />
                        <span className="text-xs font-bold">{item.title}</span>
                        <audio src={item.url} controls className="w-full" />
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-sky-950/75 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider pointer-events-none">
                      {item.type}
                    </span>
                  </div>

                  <div className="p-4">
                    <h4 className="font-bold text-sm text-slate-900">{item.title}</h4>
                    <span className="text-xs text-[#0284C7] font-bold mt-1 block">
                      DARCOM Tunisie
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Share Promo Section */}
          <div className="bg-white rounded-2xl p-5 border border-sky-200 space-y-3">
            <span className="block text-xs font-extrabold text-slate-800">
              {language === 'ar'
                ? 'شارك العرض التفاعلي لداركم مع أصدقائك:'
                : 'Partagez cette page promotionnelle :'}
            </span>
            <SocialPublishBar
              language={language}
              shareText={
                language === 'ar'
                  ? `${promo.headline.ar} — ${promo.description.ar}\nللتواصل والاستفسار مباشرة عبر واتساب: ${buildWhatsAppHref(whatsappPhone, undefined, language)}`
                  : `${promo.headline.fr} — ${promo.description.fr}\nContact direct WhatsApp : ${buildWhatsAppHref(whatsappPhone, undefined, language)}`
              }
              shareUrl={getPublicShareUrl('/?promo=1')}
              compact
            />
          </div>

          {/* Quick Footer Action */}
          <div className="bg-gradient-to-r from-orange-600 to-amber-500 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center sm:text-start">
              <h3 className="text-lg font-extrabold">
                {language === 'ar'
                  ? 'جاهز لبدء مشروعك أو التواصل معنا مباشرة؟'
                  : 'Prêt à démarrer votre projet ou nous contacter ?'}
              </h3>
              <p className="text-xs text-orange-50">
                {language === 'ar'
                  ? 'نستقبلكم ونرافقكم خطوة بخطوة عبر الواتساب الرسمي لمنصة داركم.'
                  : 'Assistance directe et accueil personnalisé sur notre WhatsApp officiel.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href={buildWhatsAppHref(
                  whatsappPhone,
                  language === 'ar'
                    ? 'مرحباً، أود التواصل معكم بخصوص عرض أو خدمة على منصة داركم.'
                    : 'Bonjour DARCOM, je souhaite vous joindre via WhatsApp.',
                  language
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 bg-[#25D366] hover:bg-[#1ebe5d] text-white rounded-xl text-xs font-extrabold shadow-lg flex items-center gap-2 cursor-pointer transition-all min-h-[44px]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{language === 'ar' ? 'راسلنا على واتساب الآن' : 'WhatsApp Direct'}</span>
              </a>
              {onOpenUserGuide && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenUserGuide();
                  }}
                  className="px-5 py-3 bg-white/20 hover:bg-white/30 backdrop-blur-md text-white rounded-xl text-xs font-bold cursor-pointer transition-all min-h-[44px]"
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
                  className="px-6 py-3 bg-white text-orange-700 hover:bg-orange-50 rounded-xl text-xs font-extrabold shadow-lg cursor-pointer transition-all min-h-[44px]"
                >
                  {t.requestService}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Fullscreen Image Preview */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-[90] bg-black/90 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-slate-900 rounded-2xl overflow-hidden border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>
            <SafeImage
              src={lightboxItem.url}
              alt={lightboxItem.title}
              className="w-full max-h-[80vh] object-contain bg-black"
            />
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div>
                <span className="font-bold text-sm block">{lightboxItem.title}</span>
                <span className="text-xs text-slate-400 font-tabular">{lightboxItem.createdAt}</span>
              </div>
              <a
                href={lightboxItem.url}
                download={`${lightboxItem.title || 'darcom-promo'}.jpg`}
                className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>{language === 'ar' ? 'تحميل الصورة' : 'Télécharger'}</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
