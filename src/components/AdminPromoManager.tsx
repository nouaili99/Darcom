import React, { useState, useEffect } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import {
  ComprehensivePromoState,
  DEFAULT_PROMO_STATE,
  LOCAL_PROMO_ASSETS,
  PromoMediaItem,
  deleteMediaBlob,
  formatBytes,
  hydratePromoMedia,
  loadComprehensivePromo,
  saveComprehensivePromo,
  saveMediaBlob,
} from '../utils/promoStorage';
import { SafeImage } from './SafeImage';
import { SocialPublishBar } from './SocialPublishBar';
import {
  Megaphone,
  Image as ImageIcon,
  Video,
  Mic,
  Upload,
  CheckCircle2,
  Globe,
  Eye,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  Save,
  AlertTriangle,
  Volume2,
  Square,
  FileImage,
  Download,
  ExternalLink,
} from 'lucide-react';

import {
  DEFAULT_PLATFORM_SETTINGS,
  buildWhatsAppHref,
  getPublicShareUrl,
} from '../utils/platformSettings';

export { loadComprehensivePromo, saveComprehensivePromo };

interface AdminPromoManagerProps {
  language: Language;
  onOpenPublicPromo: () => void;
  onPublishStatusChange?: (isPublished: boolean) => void;
  onOpenShareQR?: () => void;
  whatsappPhone?: string;
}

export const AdminPromoManager: React.FC<AdminPromoManagerProps> = ({
  language,
  onOpenPublicPromo,
  onPublishStatusChange,
  onOpenShareQR,
  whatsappPhone = DEFAULT_PLATFORM_SETTINGS.whatsappPhone,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [promoState, setPromoState] = useState<ComprehensivePromoState>(() => loadComprehensivePromo());
  const [headlineAr, setHeadlineAr] = useState(promoState.headline.ar);
  const [headlineFr, setHeadlineFr] = useState(promoState.headline.fr);
  const [descAr, setDescAr] = useState(promoState.description.ar);
  const [descFr, setDescFr] = useState(promoState.description.fr);
  const [voiceScriptAr, setVoiceScriptAr] = useState(promoState.voiceScript.ar);
  const [voiceScriptFr, setVoiceScriptFr] = useState(promoState.voiceScript.fr);

  const [imageTitle, setImageTitle] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [audioTitle, setAudioTitle] = useState('');
  const [isUploading, setIsUploading] = useState<'image' | 'video' | 'audio' | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mediaErrors, setMediaErrors] = useState<Record<string, boolean>>({});
  const [isSpeakingPreview, setIsSpeakingPreview] = useState(false);

  useEffect(() => {
    let active = true;
    hydratePromoMedia(loadComprehensivePromo()).then((hydrated) => {
      if (active) {
        setPromoState(hydrated);
      }
    });
    return () => {
      active = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const handleTogglePublish = () => {
    const next = { ...promoState, isPublished: !promoState.isPublished };
    setPromoState(next);
    saveComprehensivePromo(next);
    if (onPublishStatusChange) {
      onPublishStatusChange(next.isPublished);
    }
    showToast(
      next.isPublished
        ? language === 'ar'
          ? 'تم نشر صفحة الإشهار التفاعلية للعموم بنجاح!'
          : 'Page publicitaire publiée pour le public !'
        : language === 'ar'
        ? 'تم إيقاف النشر العام مؤقتاً.'
        : 'Publication publique suspendue.'
    );
  };

  const handleSaveTextSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const next: ComprehensivePromoState = {
      ...promoState,
      headline: {
        ar: headlineAr.trim() || DEFAULT_PROMO_STATE.headline.ar,
        fr: headlineFr.trim() || DEFAULT_PROMO_STATE.headline.fr,
      },
      description: {
        ar: descAr.trim() || DEFAULT_PROMO_STATE.description.ar,
        fr: descFr.trim() || DEFAULT_PROMO_STATE.description.fr,
      },
      voiceScript: {
        ar: voiceScriptAr.trim() || DEFAULT_PROMO_STATE.voiceScript.ar,
        fr: voiceScriptFr.trim() || DEFAULT_PROMO_STATE.voiceScript.fr,
      },
    };
    setPromoState(next);
    saveComprehensivePromo(next);
    showToast(
      language === 'ar'
        ? 'تم حفظ النصوص الإشهارية وسكربت الصوت بنجاح!'
        : 'Textes publicitaires et script vocal enregistrés !'
    );
  };

  const handleUploadFromDevice = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'video' | 'audio'
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(kind);
    try {
      const uploadedItems: PromoMediaItem[] = [];
      for (const file of Array.from(files)) {
        const id = `m-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        const storageKey = `blob-${id}`;
        const blobUrl = await saveMediaBlob(storageKey, file);

        const customTitle =
          kind === 'image'
            ? imageTitle.trim()
            : kind === 'video'
            ? videoTitle.trim()
            : audioTitle.trim();

        const resolvedType: PromoMediaItem['type'] = file.type.startsWith('video/')
          ? 'video'
          : file.type.startsWith('audio/')
          ? 'audio'
          : kind;

        uploadedItems.push({
          id,
          type: resolvedType,
          url: blobUrl,
          storageKey,
          title:
            customTitle ||
            file.name.replace(/\.[^/.]+$/, '') ||
            (language === 'ar' ? 'ملف إشهاري من الهاتف' : 'Média appareil'),
          fileSizeLabel: formatBytes(file.size),
          createdAt: new Date().toISOString().split('T')[0],
        });
      }

      setPromoState((prev) => {
        const next: ComprehensivePromoState = {
          ...prev,
          mediaItems: [...uploadedItems, ...prev.mediaItems],
        };
        saveComprehensivePromo(next);
        return next;
      });

      if (kind === 'image') setImageTitle('');
      if (kind === 'video') setVideoTitle('');
      if (kind === 'audio') setAudioTitle('');

      showToast(
        language === 'ar'
          ? `تم حفظ وإضافة ${uploadedItems.length} ملف بنجاح من هاتفك في مكتبة الإشهار!`
          : `${uploadedItems.length} média(s) enregistré(s) depuis votre appareil !`
      );
    } catch {
      showToast(
        language === 'ar'
          ? 'تعذر قراءة الملف من الجهاز، يرجى اختيار ملف صالح.'
          : 'Impossible de charger ce fichier.',
        'error'
      );
    } finally {
      setIsUploading(null);
      e.target.value = '';
    }
  };

  const handleDeleteMedia = async (item: PromoMediaItem) => {
    if (item.storageKey) {
      await deleteMediaBlob(item.storageKey);
    }
    setPromoState((prev) => {
      const next: ComprehensivePromoState = {
        ...prev,
        mediaItems: prev.mediaItems.filter((m) => m.id !== item.id),
      };
      saveComprehensivePromo(next);
      return next;
    });
    showToast(language === 'ar' ? 'تم حذف العنصر الإشهاري.' : 'Élément supprimé.');
  };

  const handleResetDefaults = () => {
    setPromoState(DEFAULT_PROMO_STATE);
    setHeadlineAr(DEFAULT_PROMO_STATE.headline.ar);
    setHeadlineFr(DEFAULT_PROMO_STATE.headline.fr);
    setDescAr(DEFAULT_PROMO_STATE.description.ar);
    setDescFr(DEFAULT_PROMO_STATE.description.fr);
    setVoiceScriptAr(DEFAULT_PROMO_STATE.voiceScript.ar);
    setVoiceScriptFr(DEFAULT_PROMO_STATE.voiceScript.fr);
    setMediaErrors({});
    saveComprehensivePromo(DEFAULT_PROMO_STATE);
    if (onPublishStatusChange) {
      onPublishStatusChange(DEFAULT_PROMO_STATE.isPublished);
    }
    showToast(
      language === 'ar'
        ? 'تمت استعادة الصور والفيديو الإفتراضي السليم بنجاح!'
        : 'Médias par défaut restaurés avec succès !'
    );
  };

  const handleCopyShareLink = (id: string) => {
    const shareLink = getPublicShareUrl(`/?promo=${id}`);
    try {
      navigator.clipboard.writeText(shareLink);
    } catch {
      // ignore clipboard errors
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleVoicePreview = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast(
        language === 'ar' ? 'المتصفح لا يدعم القراءة الصوتية المباشرة.' : 'Synthèse vocale non prise en charge.',
        'error'
      );
      return;
    }

    if (isSpeakingPreview) {
      window.speechSynthesis.cancel();
      setIsSpeakingPreview(false);
      return;
    }

    window.speechSynthesis.cancel();
    const scriptText = language === 'ar' ? voiceScriptAr : voiceScriptFr;
    const utterance = new SpeechSynthesisUtterance(scriptText);
    utterance.lang = language === 'ar' ? 'ar-TN' : 'fr-FR';
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeakingPreview(false);
    utterance.onerror = () => setIsSpeakingPreview(false);
    setIsSpeakingPreview(true);
    window.speechSynthesis.speak(utterance);
  };

  const imageCount = promoState.mediaItems.filter((m) => m.type === 'image' || m.type === 'flyer').length;
  const videoCount = promoState.mediaItems.filter((m) => m.type === 'video').length;
  const audioCount = promoState.mediaItems.filter((m) => m.type === 'audio').length;

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-8 border border-sky-200 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0284C7] to-[#0EA5E9] text-white flex items-center justify-center shadow-md shadow-sky-600/25 flex-shrink-0">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-slate-900">
              {language === 'ar'
                ? 'مركز وسائل الإشهار وصفحة العروض التفاعلية'
                : 'Centre Publicitaire & Page Interactive'}
            </h3>
            <p className="text-xs text-slate-600">
              {language === 'ar'
                ? 'مساحات مستقلة لإضافة الصور، الفيديو، والتسجيل الصوتي البشري يدوياً من هاتفك ونشرها للعموم'
                : 'Espaces dédiés pour ajouter photos, vidéos et voix off depuis votre téléphone'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
            title={language === 'ar' ? 'استعادة الوسائط الافتراضية' : 'Restaurer par défaut'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'استعادة الافتراضي' : 'Réinitialiser'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenPublicPromo}
            className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
          >
            <Eye className="w-4 h-4" />
            <span>{language === 'ar' ? 'معاينة الصفحة العامة' : 'Voir Page Publique'}</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePublish}
            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all shadow-sm ${
              promoState.isPublished
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-700 hover:bg-slate-800 text-white'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>
              {promoState.isPublished
                ? language === 'ar'
                  ? 'منشورة للعموم (انقر للإيقاف)'
                  : 'Publiée (Cliquer pour masquer)'
                : language === 'ar'
                ? 'نشر الصفحة للعموم'
                : 'Publier pour le public'}
            </span>
          </button>
        </div>
      </div>

      {/* Quick Media Summary Strip */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="bg-sky-50/80 border border-sky-200 rounded-2xl p-3">
          <span className="text-[11px] text-sky-700 font-bold block">
            {language === 'ar' ? 'الصور والملصقات' : 'Images & Flyers'}
          </span>
          <span className="text-xl font-extrabold text-sky-900 font-tabular">{imageCount}</span>
        </div>
        <div className="bg-orange-50/80 border border-orange-200 rounded-2xl p-3">
          <span className="text-[11px] text-orange-700 font-bold block">
            {language === 'ar' ? 'الفيديوهات الإشهارية' : 'Vidéos promo'}
          </span>
          <span className="text-xl font-extrabold text-orange-900 font-tabular">{videoCount}</span>
        </div>
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-3">
          <span className="text-[11px] text-emerald-700 font-bold block">
            {language === 'ar' ? 'المقاطع الصوتية' : 'Voix off audio'}
          </span>
          <span className="text-xl font-extrabold text-emerald-900 font-tabular">{audioCount}</span>
        </div>
      </div>

      {toast && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 animate-fade-in ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* 3 Dedicated Manual Upload Spaces From Phone */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Space 1: Add Promotional Image from Phone */}
        <div className="bg-gradient-to-br from-[#0284C7] to-[#0369A1] rounded-2xl p-5 text-white shadow-md space-y-3 border border-sky-400/30">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <ImageIcon className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm">
                {language === 'ar' ? 'مساحة إضافة صورة إشهارية' : 'Ajouter une Image Promo'}
              </h4>
              <span className="text-[11px] text-sky-100">
                {language === 'ar' ? 'JPG, PNG, WebP من الهاتف' : 'Depuis votre galerie'}
              </span>
            </div>
          </div>

          <input
            type="text"
            value={imageTitle}
            onChange={(e) => setImageTitle(e.target.value)}
            placeholder={language === 'ar' ? 'عنوان الصورة الإشهارية (اختياري)' : 'Titre de l’image...'}
            className="w-full px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-xs text-white placeholder:text-sky-100 focus:outline-none focus:ring-2 focus:ring-amber-300"
          />

          <label className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold cursor-pointer shadow-md transition-all min-h-[44px]">
            <Upload className="w-4 h-4" />
            <span>
              {isUploading === 'image'
                ? language === 'ar'
                  ? 'جاري الحفظ...'
                  : 'Import...'
                : language === 'ar'
                ? 'اختر صورة من هاتفي'
                : 'Choisir photo depuis mobile'}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleUploadFromDevice(e, 'image')}
              className="hidden"
            />
          </label>
        </div>

        {/* Space 2: Add Promotional Video from Phone */}
        <div className="bg-gradient-to-br from-[#0284C7] to-[#0369A1] rounded-2xl p-5 text-white shadow-md space-y-3 border border-sky-400/30">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Video className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm">
                {language === 'ar' ? 'مساحة إضافة فيديو إشهاري' : 'Ajouter une Vidéo Promo'}
              </h4>
              <span className="text-[11px] text-sky-100">
                {language === 'ar' ? 'MP4, MOV, WebM من الهاتف' : 'Vidéo depuis téléphone'}
              </span>
            </div>
          </div>

          <input
            type="text"
            value={videoTitle}
            onChange={(e) => setVideoTitle(e.target.value)}
            placeholder={language === 'ar' ? 'عنوان الفيديو (اختياري)' : 'Titre de la vidéo...'}
            className="w-full px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-xs text-white placeholder:text-sky-100 focus:outline-none focus:ring-2 focus:ring-amber-300"
          />

          <label className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold cursor-pointer shadow-md transition-all min-h-[44px]">
            <Upload className="w-4 h-4" />
            <span>
              {isUploading === 'video'
                ? language === 'ar'
                  ? 'جاري حفظ الفيديو...'
                  : 'Import...'
                : language === 'ar'
                ? 'اختر فيديو من هاتفي'
                : 'Choisir vidéo depuis mobile'}
            </span>
            <input
              type="file"
              accept="video/*"
              onChange={(e) => handleUploadFromDevice(e, 'video')}
              className="hidden"
            />
          </label>
        </div>

        {/* Space 3: Add 1-Min Human Voiceover Audio from Phone */}
        <div className="bg-gradient-to-br from-[#0284C7] to-[#0369A1] rounded-2xl p-5 text-white shadow-md space-y-3 border border-sky-400/30">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
              <Mic className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm">
                {language === 'ar' ? 'مساحة إضافة صوت بشري (دقيقة)' : 'Ajouter Voix Off Humaine'}
              </h4>
              <span className="text-[11px] text-sky-100">
                {language === 'ar' ? 'MP3, M4A, WAV تسجيل صوتي' : 'Audio MP3 / M4A / WAV'}
              </span>
            </div>
          </div>

          <input
            type="text"
            value={audioTitle}
            onChange={(e) => setAudioTitle(e.target.value)}
            placeholder={language === 'ar' ? 'عنوان المقطع الصوتي (اختياري)' : 'Titre de l’audio...'}
            className="w-full px-3 py-2 rounded-xl bg-white/15 border border-white/25 text-xs text-white placeholder:text-sky-100 focus:outline-none focus:ring-2 focus:ring-amber-300"
          />

          <label className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold cursor-pointer shadow-md transition-all min-h-[44px]">
            <Upload className="w-4 h-4" />
            <span>
              {isUploading === 'audio'
                ? language === 'ar'
                  ? 'جاري الحفظ...'
                  : 'Import...'
                : language === 'ar'
                ? 'رفع تسجيل صوتي من هاتفي'
                : 'Importer audio depuis mobile'}
            </span>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => handleUploadFromDevice(e, 'audio')}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Editable Promo Headline, Description & 1-Minute Voiceover Script */}
      <form
        onSubmit={handleSaveTextSettings}
        className="bg-sky-50/70 rounded-2xl p-5 border border-sky-200 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h4 className="font-extrabold text-sm text-slate-900">
            {language === 'ar'
              ? 'نصوص الصفحة الإشهارية والملخص الصوتي (دقيقة واحدة)'
              : 'Textes de la page promo & script voix off (1 minute)'}
          </h4>
          <button
            type="button"
            onClick={toggleVoicePreview}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto transition-all ${
              isSpeakingPreview
                ? 'bg-red-600 text-white'
                : 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
            }`}
          >
            {isSpeakingPreview ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>
              {isSpeakingPreview
                ? language === 'ar'
                  ? 'إيقاف القراءة الصوتية'
                  : 'Arrêter l’écoute'
                : language === 'ar'
                ? 'استماع فوري للملخص الصوتي'
                : 'Écouter le script vocal'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'العنوان الإشهاري (بالعربية)' : 'Titre principal (AR)'}
            </label>
            <input
              type="text"
              dir="rtl"
              value={headlineAr}
              onChange={(e) => setHeadlineAr(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'العنوان الإشهاري (بالفرنسية)' : 'Titre principal (FR)'}
            </label>
            <input
              type="text"
              dir="ltr"
              value={headlineFr}
              onChange={(e) => setHeadlineFr(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'الوصف التعريفي (بالعربية)' : 'Description (AR)'}
            </label>
            <textarea
              rows={2}
              dir="rtl"
              value={descAr}
              onChange={(e) => setDescAr(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'الوصف التعريفي (بالفرنسية)' : 'Description (FR)'}
            </label>
            <textarea
              rows={2}
              dir="ltr"
              value={descFr}
              onChange={(e) => setDescFr(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar'
                ? 'نص التعليق الصوتي التلقائي (دقيقة واحدة - يقرأه الموقع عند عدم رفع ملف صوتي)'
                : 'Script voix off automatique (1 min)'}
            </label>
            <textarea
              rows={2}
              dir={isRtl ? 'rtl' : 'ltr'}
              value={isRtl ? voiceScriptAr : voiceScriptFr}
              onChange={(e) =>
                isRtl ? setVoiceScriptAr(e.target.value) : setVoiceScriptFr(e.target.value)
              }
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{language === 'ar' ? 'حفظ النصوص الإشهارية' : 'Enregistrer les textes'}</span>
          </button>
        </div>
      </form>

      {/* Media Items Library Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-extrabold text-sm text-slate-900">
            {language === 'ar'
              ? `مكتبة الوسائط الإشهارية النشطة (${promoState.mediaItems.length})`
              : `Bibliothèque médias active (${promoState.mediaItems.length})`}
          </h4>
          <span className="text-xs text-slate-500">
            {language === 'ar' ? 'تظهر مباشرة في صفحة العروض العامة' : 'Affichée sur la page publique'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {promoState.mediaItems.map((item) => {
            const hasError = !!mediaErrors[item.id];
            return (
              <div
                key={item.id}
                className="bg-slate-50 rounded-2xl overflow-hidden border border-slate-200 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="h-48 bg-sky-950 relative flex items-center justify-center overflow-hidden">
                    {item.type === 'image' || item.type === 'flyer' ? (
                      <SafeImage
                        src={item.url}
                        alt={item.title}
                        fallbackLabel={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : item.type === 'video' ? (
                      hasError || !item.url ? (
                        <div className="w-full h-full bg-gradient-to-br from-sky-800 to-sky-950 flex flex-col items-center justify-center p-4 text-white text-center space-y-2">
                          <Video className="w-8 h-8 text-amber-300" />
                          <p className="text-xs font-bold">
                            {language === 'ar' ? 'تعذر تشغيل هذا الفيديو' : 'Vidéo indisponible'}
                          </p>
                          <button
                            type="button"
                            onClick={() => setMediaErrors((prev) => ({ ...prev, [item.id]: false }))}
                            className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
                          >
                            {language === 'ar' ? 'إعادة المحاولة' : 'Réessayer'}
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
                          onError={() => setMediaErrors((prev) => ({ ...prev, [item.id]: true }))}
                          className="w-full h-full object-cover bg-black"
                        />
                      )
                    ) : (
                      <div className="w-full h-full bg-gradient-to-tr from-[#0369A1] to-[#0284C7] flex flex-col items-center justify-center p-4 text-white text-center space-y-2">
                        <Mic className="w-8 h-8 text-amber-300" />
                        <span className="text-xs font-bold truncate max-w-full">{item.title}</span>
                        <audio
                          src={item.url}
                          controls
                          onError={() => setMediaErrors((prev) => ({ ...prev, [item.id]: true }))}
                          className="w-full"
                        />
                      </div>
                    )}

                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-sky-950/75 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                      {item.type === 'video' && <Video className="w-3 h-3 text-amber-300" />}
                      {item.type === 'audio' && <Mic className="w-3 h-3 text-emerald-300" />}
                      {(item.type === 'image' || item.type === 'flyer') && (
                        <FileImage className="w-3 h-3 text-sky-300" />
                      )}
                      <span>{item.type}</span>
                    </span>
                  </div>

                  <div className="p-4 space-y-1">
                    <h5 className="font-bold text-sm text-slate-900 truncate">{item.title}</h5>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-tabular">
                      <span>{item.createdAt}</span>
                      {item.fileSizeLabel && <span>{item.fileSizeLabel}</span>}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 bg-white">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyShareLink(item.id)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer min-h-[38px]"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{t.copy}</span>
                        </>
                      )}
                    </button>

                    <a
                      href={item.url}
                      download={
                        item.type === 'video'
                          ? 'darcom-promo.mp4'
                          : item.type === 'audio'
                            ? 'darcom-voiceover.mp3'
                            : 'darcom-promo.jpg'
                      }
                      className="flex items-center gap-1 px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284C7] text-xs font-extrabold transition-colors min-h-[38px]"
                      title={language === 'ar' ? 'حفظ على جهازك للنشر' : 'Télécharger pour publier'}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'حفظ' : 'Sauver'}</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteMedia(item)}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer transition-colors min-h-[38px]"
                    title={language === 'ar' ? 'حذف' : 'Supprimer'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'حذف' : 'Supprimer'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Direct Social Publish Strip + Direct Link & Media Downloads */}
      <div className="pt-5 border-t border-slate-100 space-y-4">
        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="block text-xs font-extrabold text-slate-900">
                {language === 'ar'
                  ? 'الرابط المباشر لصفحة الإشهار العمومية (يفتح صفحة الفيديو والصور فوراً):'
                  : 'Lien direct vers la page promo publique :'}
              </span>
              <code dir="ltr" className="text-[11px] font-mono text-[#0284C7] font-bold break-all">
                {getPublicShareUrl('/?promo=1')}
              </code>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => handleCopyShareLink('1')}
                className="px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {copiedId === '1' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {copiedId === '1'
                    ? language === 'ar'
                      ? 'تم نسخ الرابط!'
                      : 'Lien copié !'
                    : language === 'ar'
                      ? 'نسخ رابط الإشهار'
                      : 'Copier le lien'}
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenPublicPromo}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-sky-100 text-[#0284C7] border border-sky-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'فتح' : 'Ouvrir'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-sky-200/70">
            <a
              href="/darcom-ad-poster.jpg"
              download="darcom-ad-poster.jpg"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {language === 'ar'
                  ? 'تنزيل الملصق الإشهاري التحفيزي (JPG)'
                  : 'Télécharger l’affiche promo (JPG)'}
              </span>
            </a>
            <a
              href="/darcom-icon-3d.jpg"
              download="darcom-icon-3d.jpg"
              className="px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {language === 'ar' ? 'تنزيل أيقونة المنصة (3D)' : 'Télécharger l’icône 3D'}
              </span>
            </a>
            <a
              href={
                promoState.mediaItems.find((m) => m.type === 'video')?.url ||
                LOCAL_PROMO_ASSETS.video
              }
              download="darcom-promo-video.mp4"
              className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'تنزيل الفيديو للنشر (MP4)' : 'Télécharger la vidéo'}</span>
            </a>
          </div>
        </div>

        {/* Official Promotional Poster Preview Card */}
        <div className="bg-gradient-to-br from-sky-50 to-orange-50/60 border border-sky-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-white shadow-md flex-shrink-0 bg-sky-950">
            <SafeImage
              src="/darcom-ad-poster.jpg"
              alt="DARCOM Promotional Poster"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-1.5 text-center sm:text-start">
            <h4 className="font-extrabold text-sm text-slate-900">
              {language === 'ar'
                ? 'صورة الإعلان الرسمية لداركم (نصوص تحفيزية + شعارك 3D)'
                : 'Affiche publicitaire officielle DARCOM (prête pour Facebook & Instagram)'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {language === 'ar'
                ? 'استخدم زر «نشر الإعلان بالصورة الرسمية» أدناه لإرفاق هذه الصورة مباشرة في منشور فيسبوك، حتى لا يظهر شعار AI Studio (Cookie check) عند مشاركة الرابط وحده.'
                : 'Utilisez « Publier avec Affiche Promo » ci-dessous pour joindre cette image directement dans votre post Facebook.'}
            </p>
          </div>
        </div>

        <span className="block text-xs font-extrabold text-slate-800">
          {language === 'ar'
            ? 'نشر صفحة الإشهار التفاعلية مباشرة عبر أدوات التواصل:'
            : 'Partager la page promo directement sur les réseaux sociaux :'}
        </span>
        <SocialPublishBar
          language={language}
          shareText={
            language === 'ar'
              ? `${promoState.headline.ar} — ${promoState.description.ar}\nللتواصل والاستفسار مباشرة عبر واتساب: ${buildWhatsAppHref(whatsappPhone, undefined, language)}`
              : `${promoState.headline.fr} — ${promoState.description.fr}\nContact direct WhatsApp : ${buildWhatsAppHref(whatsappPhone, undefined, language)}`
          }
          shareUrl={getPublicShareUrl('/?promo=1')}
          compact
          onOpenQR={onOpenShareQR}
        />
      </div>
    </div>
  );
};
