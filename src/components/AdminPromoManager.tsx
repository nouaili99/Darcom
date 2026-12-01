import React, { useState, useEffect } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { Megaphone, Image as ImageIcon, Video, Upload, CheckCircle2, Globe, Eye, Trash2, Share2, Sparkles, X } from 'lucide-react';

interface PromoAssets {
  bannerImage: string;
  summaryVideo: string;
  voiceoverScript: { ar: string; fr: string };
  customUploads: Array<{ id: string; type: 'image' | 'video'; url: string; title: string }>;
  isPublished: boolean;
}

const STORAGE_KEY = 'darcom_promo_assets_v1';

const DEFAULT_PROMO: PromoAssets = {
  bannerImage: 'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=1200',
  summaryVideo: 'https://assets.mixkit.co/videos/preview/mixkit-handymen-renovating-a-house-41584-large.mp4',
  voiceoverScript: {
    ar: 'مرحباً بكم في منصة داركم (DARCOM) في تونس. المنصة الأولى المتكاملة لخدمات الصيانة المنزلية ومقاولات البناء في جميع الولايات التونسية. من السباكة والكهرباء والتكييف إلى التشطيبات والترميم الشامل، نربطك بأفضل الحرفيين والمقاولين المعتمدين مع ضمان الجودة، تتبع الطلبات لحظياً، والدفع الآمن.',
    fr: 'Bienvenue sur DARCOM Tunisie. La première plateforme intégrée pour la maintenance et les travaux du bâtiment dans tous les gouvernorats. De la plomberie aux grands chantiers, connectez-vous aux meilleurs professionnels vérifiés avec suivi en direct et paiement sécurisé.'
  },
  customUploads: [
    { id: 'up-1', type: 'image', url: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f107d?w=800', title: 'ورشة بناء كبرى في تونس العاصمة' },
    { id: 'up-2', type: 'image', url: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=800', title: 'تدخل سريع لصيانة الكهرباء' }
  ],
  isPublished: true,
};

export function loadPromoAssets(): PromoAssets {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fallback
  }
  return DEFAULT_PROMO;
}

export function savePromoAssets(assets: PromoAssets): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(assets));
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

  const [assets, setAssets] = useState<PromoAssets>(loadPromoAssets());
  const [toast, setToast] = useState<string | null>(null);
  const [manualTitle, setManualTitle] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleTogglePublish = () => {
    const next = { ...assets, isPublished: !assets.isPublished };
    setAssets(next);
    savePromoAssets(next);
    showToast(
      next.isPublished
        ? (language === 'ar' ? 'تم نشر صفحة العروض والإشهار للعموم بنجاح!' : 'Page promotionnelle publiée pour le public !')
        : (language === 'ar' ? 'تم إيقاف نشر الصفحة مؤقتاً.' : 'Publication suspendue.')
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        const newItem = {
          id: 'up-' + Date.now(),
          type,
          url: reader.result,
          title: manualTitle.trim() || (type === 'image' ? (language === 'ar' ? 'صورة إشهارية جديدة' : 'Nouvelle image') : (language === 'ar' ? 'فيديو ترويجي جديد' : 'Nouvelle vidéo'))
        };
        const next = {
          ...assets,
          customUploads: [newItem, ...assets.customUploads]
        };
        setAssets(next);
        savePromoAssets(next);
        setManualTitle('');
        showToast(language === 'ar' ? 'تمت إضافة الملف بنجاح من هاتفك!' : 'Fichier ajouté avec succès depuis votre appareil !');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteUpload = (id: string) => {
    const next = {
      ...assets,
      customUploads: assets.customUploads.filter(item => item.id !== id)
    };
    setAssets(next);
    savePromoAssets(next);
    showToast(language === 'ar' ? 'تم حذف العنصر.' : 'Élément supprimé.');
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-600 to-amber-500 text-white flex items-center justify-center shadow-md shadow-orange-600/30">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-slate-900">
              {language === 'ar' ? 'إدارة وسائل الإشهار وصفحة العروض التفاعلية' : 'Gestion Publicité & Page Promo'}
            </h3>
            <p className="text-xs text-slate-500">
              {language === 'ar'
                ? 'تحكم في الصورة الإشهارية، فيديو الملخص الصوتي (دقيقة)، والإضافات اليدوية من هاتفك'
                : 'Gérez l’image, la vidéo récapitulative (1 min) et vos ajouts manuels'}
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
              assets.isPublished
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-white'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>
              {assets.isPublished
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

      {/* Main Assets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Banner Image Asset */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-orange-600" />
              <span>{language === 'ar' ? 'الصورة الإشهارية الرسمية للمشروع' : 'Image publicitaire officielle'}</span>
            </h4>
          </div>
          
          <div className="h-44 rounded-xl overflow-hidden border border-slate-300 relative group bg-black">
            <img src={assets.bannerImage} alt="Promo Banner" className="w-full h-full object-cover group-hover:opacity-90 transition-opacity" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'رفع صورة إشهارية جديدة من هاتفك أو الكمبيوتر' : 'Télécharger une nouvelle image'}
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onloadend = () => {
                  if (typeof reader.result === 'string') {
                    const next = { ...assets, bannerImage: reader.result };
                    setAssets(next);
                    savePromoAssets(next);
                    showToast(language === 'ar' ? 'تم تحديث الصورة الإشهارية بنجاح!' : 'Image mise à jour !');
                  }
                };
                reader.readAsDataURL(file);
              }}
              className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-600 file:text-white hover:file:bg-orange-700 file:cursor-pointer"
            />
          </div>
        </div>

        {/* 1-Minute Summary Video & Voiceover Script */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Video className="w-4 h-4 text-indigo-600" />
              <span>{language === 'ar' ? 'فيديو ملخص المنصة (صوت بشري - دقيقة واحدة)' : 'Vidéo récapitulative (1 min)'}</span>
            </h4>
            <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
              Voiceover 1 min
            </span>
          </div>

          <div className="h-44 rounded-xl overflow-hidden border border-slate-300 relative bg-black flex items-center justify-center">
            {assets.summaryVideo.startsWith('data:video') || assets.summaryVideo.startsWith('http') ? (
              <video src={assets.summaryVideo} controls className="w-full h-full object-cover" />
            ) : (
              <p className="text-xs text-slate-400">فيديو توضيحي</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'رفع فيديو الملخص الصوتي من هاتفك' : 'Télécharger la vidéo récapitulative'}
            </label>
            <input
              type="file"
              accept="video/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onloadend = () => {
                  if (typeof reader.result === 'string') {
                    const next = { ...assets, summaryVideo: reader.result };
                    setAssets(next);
                    savePromoAssets(next);
                    showToast(language === 'ar' ? 'تم تحديث الفيديو بنجاح!' : 'Vidéo mise à jour !');
                  }
                };
                reader.readAsDataURL(file);
              }}
              className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 file:cursor-pointer"
            />
          </div>
        </div>

      </div>

      {/* Voiceover Script Box */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3">
        <h4 className="font-bold text-sm text-amber-300 flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          <span>{language === 'ar' ? 'نص التعليق الصوتي البشري (ملخص دقيقة واحدة)' : 'Script de la voix off (1 minute)'}</span>
        </h4>
        <textarea
          rows={3}
          value={assets.voiceoverScript[language]}
          onChange={(e) => {
            const next = {
              ...assets,
              voiceoverScript: {
                ...assets.voiceoverScript,
                [language]: e.target.value
              }
            };
            setAssets(next);
            savePromoAssets(next);
          }}
          className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
        ></textarea>
      </div>

      {/* Manual Upload Zones (Image & Video Additions) */}
      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
        <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <Upload className="w-4 h-4 text-orange-600" />
          <span>{language === 'ar' ? 'إضافة صور وفيديوهات يدوياً من هاتفك' : 'Ajouter manuellement des photos et vidéos'}</span>
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'عنوان العنصر (اختياري)' : 'Titre du média'}
            </label>
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder={language === 'ar' ? 'مثال: إشهار ولاية سوسة' : 'Ex: Promo Sousse'}
              className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'رفع صورة يدوية' : 'Ajouter une image'}
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileUpload(e, 'image')}
              className="w-full text-[11px] text-slate-500 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-slate-800 file:text-white file:cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'رفع فيديو يدوي' : 'Ajouter une vidéo'}
            </label>
            <input
              type="file"
              accept="video/*"
              onChange={(e) => handleFileUpload(e, 'video')}
              className="w-full text-[11px] text-slate-500 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-slate-800 file:text-white file:cursor-pointer"
            />
          </div>
        </div>

        {/* Uploaded Gallery Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {assets.customUploads.map(item => (
            <div key={item.id} className="bg-white rounded-xl overflow-hidden border border-slate-200 shadow-xs relative group">
              <div className="h-28 bg-black relative">
                {item.type === 'image' ? (
                  <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <video src={item.url} className="w-full h-full object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteUpload(item.id)}
                  className="absolute top-2 right-2 w-7 h-7 bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-md"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-2.5">
                <span className="text-[11px] font-bold text-slate-800 block truncate">{item.title}</span>
                <span className="text-[10px] text-slate-400 capitalize">{item.type}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
