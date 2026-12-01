import React, { useState, useEffect } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { Megaphone, Image as ImageIcon, Video, Upload, CheckCircle2, Globe, Eye, Trash2, Share2, Sparkles, X, Plus, Play, Pause, FileText, Check, Copy } from 'lucide-react';

interface PromoMediaItem {
  id: string;
  type: 'image' | 'video' | 'audio' | 'flyer';
  url: string;
  title: string;
  createdAt: string;
}

interface ComprehensivePromoState {
  isPublished: boolean;
  headline: { ar: string; fr: string };
  description: { ar: string; fr: string };
  mediaItems: PromoMediaItem[];
}

const STORAGE_KEY = 'darcom_comprehensive_promo_v2';

const INITIAL_PROMO: ComprehensivePromoState = {
  isPublished: true,
  headline: {
    ar: 'منصة داركم DARCOM — بوابتك الأولى لخدمات المنازل والمقاولات في تونس',
    fr: 'DARCOM Tunisie — Votre portail de référence pour l’habitat et le bâtiment'
  },
  description: {
    ar: 'اكتشف أفضل الحرفيين والمقاولين المعتمدين في جميع ولايات تونس. صيانة سريعة، تشطيبات، عزل ومقاولات كبرى مع ضمان الجودة والدفع الآمن.',
    fr: 'Découvrez les meilleurs artisans et entrepreneurs vérifiés dans tous les gouvernorats tunisiens. Maintenance rapide et grands chantiers.'
  },
  mediaItems: [
    {
      id: 'm-1',
      type: 'image',
      url: 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=1000',
      title: 'صورة إشهارية رئيسية - داركم تونس',
      createdAt: '2026-03-01'
    },
    {
      id: 'm-2',
      type: 'video',
      url: 'https://assets.mixkit.co/videos/preview/mixkit-handymen-renovating-a-house-41584-large.mp4',
      title: 'فيديو ملخص المنصة (دقيقة واحدة)',
      createdAt: '2026-03-01'
    }
  ]
};

export function loadComprehensivePromo(): ComprehensivePromoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return INITIAL_PROMO;
}

export function saveComprehensivePromo(state: ComprehensivePromoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // fallback
  }
}

interface AdminPromoManagerProps {
  language: Language;
  onOpenPublicPromo: () => void;
}

export const AdminPromoManager: React.FC<AdminPromoManagerProps> = ({
  language,
  onOpenPublicPromo,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [promoState, setPromoState] = useState<ComprehensivePromoState>(loadComprehensivePromo());
  const [toast, setToast] = useState<string | null>(null);
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video' | 'audio' | 'flyer'>('image');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleTogglePublish = () => {
    const next = { ...promoState, isPublished: !promoState.isPublished };
    setPromoState(next);
    saveComprehensivePromo(next);
    showToast(
      next.isPublished
        ? (language === 'ar' ? 'تم نشر صفحة الإشهار التفاعلية للعموم بنجاح!' : 'Page publicitaire publiée !')
        : (language === 'ar' ? 'تم إيقاف نشر الصفحة مؤقتاً.' : 'Publication suspendue.')
    );
  };

  const handleManualUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          const detectedType: 'image' | 'video' | 'audio' | 'flyer' =
            file.type.startsWith('video/')
              ? 'video'
              : file.type.startsWith('audio/')
              ? 'audio'
              : mediaType;

          const newItem: PromoMediaItem = {
            id: 'm-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            type: detectedType,
            url: reader.result,
            title: mediaTitle.trim() || file.name || (language === 'ar' ? 'ملف إشهاري جديد' : 'Nouveau média'),
            createdAt: new Date().toISOString().split('T')[0]
          };

          setPromoState(prev => {
            const next = {
              ...prev,
              mediaItems: [newItem, ...prev.mediaItems]
            };
            saveComprehensivePromo(next);
            return next;
          });
          setMediaTitle('');
          showToast(language === 'ar' ? 'تمت إضافة الوسائط الإشهارية بنجاح من هاتفك!' : 'Média ajouté avec succès depuis votre appareil !');
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDeleteMedia = (id: string) => {
    const next = {
      ...promoState,
      mediaItems: promoState.mediaItems.filter(item => item.id !== id)
    };
    setPromoState(next);
    saveComprehensivePromo(next);
    showToast(language === 'ar' ? 'تم حذف العنصر الإشهاري.' : 'Élément supprimé.');
  };

  const handleCopyLink = (id: string) => {
    navigator.clipboard.writeText(window.location.origin + '/#promo-' + id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-600 to-amber-500 text-white flex items-center justify-center shadow-md shadow-orange-600/30">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-slate-900">
              {language === 'ar' ? 'مركز وسائل الإشهار وصفحة العروض التفاعلية' : 'Centre Publicitaire & Page Interactive'}
            </h3>
            <p className="text-xs text-slate-500">
              {language === 'ar'
                ? 'أضف الصور، الفيديوهات، والملفات الصوتية يدوياً من هاتفك ونشرها فوراً للعموم'
                : 'Ajoutez photos, vidéos et audio depuis votre téléphone et publiez instantanément'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPublicPromo}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Eye className="w-4 h-4 text-orange-600" />
            <span>{language === 'ar' ? 'معاينة الصفحة العامة' : 'Voir Page Publique'}</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePublish}
            className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all shadow-sm ${
              promoState.isPublished
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-white'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>
              {promoState.isPublished
                ? (language === 'ar' ? 'الصفحة منشورة للعموم (انقر للإيقاف)' : 'Publié (Cliquer pour désactiver)')
                : (language === 'ar' ? 'نشر الصفحة للعموم' : 'Publier pour le public')}
            </span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Manual Upload Control Panel from Phone */}
      <div className="bg-gradient-to-br from-slate-900 via-[#13294B] to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-xl space-y-4">
        <h4 className="font-bold text-sm text-orange-300 flex items-center gap-2">
          <Upload className="w-4 h-4 text-orange-400" />
          <span>{language === 'ar' ? 'إضافة وسائط إشهارية يدوياً من هاتفك' : 'Ajouter manuellement des médias publicitaires'}</span>
        </h4>
        <p className="text-xs text-slate-300">
          {language === 'ar'
            ? 'حدد نوع الوسائط (صورة إشهارية، فيديو توضيحي، أو تسجيل صوتي بشري)، اكتب العنوان، ثم اضغط زر التحميل من هاتفك.'
            : 'Sélectionnez le type de média, indiquez un titre, puis téléchargez depuis votre appareil.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              {language === 'ar' ? 'نوع الوسائط' : 'Type de média'}
            </label>
            <select
              value={mediaType}
              onChange={(e) => setMediaType(e.target.value as any)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-orange-500 font-medium"
            >
              <option value="image">{language === 'ar' ? 'صورة إشهارية (Image)' : 'Image publicitaire'}</option>
              <option value="video">{language === 'ar' ? 'فيديو توضيحي (Video)' : 'Vidéo de présentation'}</option>
              <option value="audio">{language === 'ar' ? 'تسجيل صوتي بشري (Audio 1 min)' : 'Voix off audio (1 min)'}</option>
              <option value="flyer">{language === 'ar' ? 'ملصق إشهاري (Flyer)' : 'Flyer / Affiche'}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              {language === 'ar' ? 'عنوان الوسائط' : 'Titre du média'}
            </label>
            <input
              type="text"
              value={mediaTitle}
              onChange={(e) => setMediaTitle(e.target.value)}
              placeholder={language === 'ar' ? 'مثال: إشهار ولاية سوسة الصيفي' : 'Ex: Promo Sousse'}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              {language === 'ar' ? 'اختر الملف من هاتفك' : 'Choisir le fichier'}
            </label>
            <label className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer shadow-md transition-all">
              <Upload className="w-4 h-4" />
              <span>{language === 'ar' ? 'تحميل من الهاتف' : 'Parcourir...'}</span>
              <input
                type="file"
                accept="image/*,video/*,audio/*"
                onChange={handleManualUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Media Items Library Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-bold text-sm text-slate-900">
            {language === 'ar' ? `مكتبة الوسائط الإشهارية النشطة (${promoState.mediaItems.length})` : `Bibliothèque médias (${promoState.mediaItems.length})`}
          </h4>
          <span className="text-xs text-slate-400">
            {language === 'ar' ? 'تظهر مباشرة في صفحة العروض العامة' : 'Affiché sur la page publique'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {promoState.mediaItems.map((item) => (
            <div key={item.id} className="bg-slate-50 rounded-2xl overflow-hidden border border-slate-200 shadow-sm flex flex-col justify-between group">
              <div>
                <div className="h-44 bg-black relative flex items-center justify-center">
                  {item.type === 'image' || item.type === 'flyer' ? (
                    <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                  ) : item.type === 'video' ? (
                    <video src={item.url} controls className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-tr from-indigo-900 to-slate-900 flex flex-col items-center justify-center p-4 text-white text-center">
                      <Sparkles className="w-8 h-8 text-amber-300 mb-2 animate-pulse" />
                      <audio src={item.url} controls className="w-full mt-2" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
                    {item.type}
                  </span>
                </div>

                <div className="p-4 space-y-1">
                  <h5 className="font-bold text-sm text-slate-900 truncate">{item.title}</h5>
                  <span className="text-[11px] text-slate-400 font-tabular block">{item.createdAt}</span>
                </div>
              </div>

              <div className="p-4 pt-0 flex items-center justify-between gap-2 border-t border-slate-100 mt-2">
                <button
                  type="button"
                  onClick={() => handleCopyLink(item.id)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer"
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

                <button
                  type="button"
                  onClick={() => handleDeleteMedia(item.id)}
                  className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer transition-colors"
                  title="Delete media"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
