import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { QRCodeSVG } from 'qrcode.react';
import { SocialPublishBar } from './SocialPublishBar';
import { SafeImage } from './SafeImage';
import { X, QrCode, Copy, Share2, Download, Check, MessageCircle, Image as ImageIcon } from 'lucide-react';
import {
  DEFAULT_PLATFORM_SETTINGS,
  buildWhatsAppHref,
  getPublicShareUrl,
} from '../utils/platformSettings';

interface ShareQRModalProps {
  language: Language;
  onClose: () => void;
  whatsappPhone?: string;
}

export const ShareQRModal: React.FC<ShareQRModalProps> = ({
  language,
  onClose,
  whatsappPhone = DEFAULT_PLATFORM_SETTINGS.whatsappPhone,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';
  const platformUrl = getPublicShareUrl(
    typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : ''
  );

  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'poster' | 'qr' | 'flyer'>('poster');

  const handleCopyLink = () => {
    navigator.clipboard.writeText(platformUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: t.appTitle,
          text: t.appSubtitle,
          url: platformUrl,
        });
      } catch (err) {
        console.log('Share canceled', err);
      }
    } else {
      handleCopyLink();
    }
  };

  const handleDownloadQR = () => {
    const svg = document.getElementById('tuniservice-qrcode');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = 400;
      canvas.height = 400;
      ctx?.drawImage(img, 0, 0, 400, 400);
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = 'tuniservice-pro-qr.png';
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 my-8">
        
        {/* Header */}
        <div className="bg-[#0284C7] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">{t.shareQRTitle}</h3>
              <p className="text-xs text-sky-100">{t.shareQRSubtitle}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View Mode Switcher */}
        <div className="bg-slate-50 p-3 border-b border-slate-200 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => setViewMode('poster')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'poster' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700'
            }`}
          >
            {isRtl ? 'صورة الإعلان الرسمية' : 'Affiche Promo'}
          </button>
          <button
            onClick={() => setViewMode('qr')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'qr' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700'
            }`}
          >
            {language === 'ar' ? 'رمز QR السريع' : 'Code QR'}
          </button>
          <button
            onClick={() => setViewMode('flyer')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === 'flyer' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700'
            }`}
          >
            {t.mobileFlyer}
          </button>
        </div>

        <div className="p-6 space-y-6 text-center">
          
          {viewMode === 'poster' ? (
            <div className="space-y-3">
              <div className="rounded-3xl overflow-hidden border-2 border-sky-200 shadow-lg bg-sky-950">
                <SafeImage
                  src="/darcom-ad-poster.jpg"
                  alt="DARCOM Official Promotional Poster"
                  className="w-full h-auto object-cover"
                />
              </div>
              <p className="text-[11px] font-bold text-slate-600 leading-relaxed">
                {isRtl
                  ? 'استخدم زر «نشر الإعلان بالصورة الرسمية» أو حمّل هذه الصورة وأرفقها مباشرة في فيسبوك لتجنّب ظهور صورة معاينة الرابط.'
                  : 'Téléchargez ou publiez directement cette affiche sur Facebook pour remplacer l’aperçu par défaut.'}
              </p>
            </div>
          ) : viewMode === 'qr' ? (
            <div className="space-y-4">
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 inline-block shadow-inner">
                <QRCodeSVG
                  id="tuniservice-qrcode"
                  value={platformUrl}
                  size={200}
                  level="H"
                  includeMargin={true}
                  bgColor="#ffffff"
                  fgColor="#0F172A"
                />
              </div>

              <div className="bg-slate-100 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 font-tabular truncate">
                {platformUrl}
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-br from-[#0284C7] to-[#0369A1] text-white p-6 rounded-3xl shadow-xl border border-sky-300/40 space-y-4 text-center">
              <div className="flex flex-col items-center gap-2.5">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white p-1 shadow-lg border-2 border-white/60">
                  <SafeImage
                    src="/darcom-icon-3d.jpg"
                    alt="DARCOM"
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
                <span className="px-3 py-1 bg-white/20 text-amber-200 text-xs font-bold rounded-full">
                  DARCOM Tunisia
                </span>
              </div>
              <h4 className="font-extrabold text-xl">{language === 'ar' ? 'سوق الخدمات المنزلية والبناء' : 'Marketplace Habitat Tunisie'}</h4>
              <div className="bg-white p-4 rounded-2xl inline-block shadow-md">
                <QRCodeSVG
                  value={platformUrl}
                  size={150}
                  level="H"
                  includeMargin={true}
                  bgColor="#ffffff"
                  fgColor="#0F172A"
                />
              </div>
              <p className="text-xs text-slate-100">{language === 'ar' ? 'امسح الرمز أو شارك المنصة مع أصدقائك وحرفي منطقتك' : 'Scannez pour accéder instantanément sur mobile'}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <a
              href="/darcom-ad-poster.jpg"
              download="darcom-ad-poster.jpg"
              className="py-3 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all shadow-md"
            >
              <Download className="w-4 h-4 flex-shrink-0" />
              <span>{isRtl ? 'تحميل ملصق الإعلان' : 'Télécharger Affiche'}</span>
            </a>

            <a
              href="/darcom-icon-3d.jpg"
              download="darcom-icon-3d.jpg"
              className="py-3 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#0284C7] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all border border-sky-200"
            >
              <ImageIcon className="w-4 h-4 flex-shrink-0" />
              <span>{isRtl ? 'الأيقونة 3D' : 'Icône 3D'}</span>
            </a>

            <button
              onClick={viewMode === 'qr' ? handleDownloadQR : handleNativeShare}
              className="col-span-2 sm:col-span-1 py-3 px-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-orange-600/30 transition-all cursor-pointer"
            >
              {viewMode === 'qr' ? <Download className="w-4 h-4 flex-shrink-0" /> : <Share2 className="w-4 h-4 flex-shrink-0" />}
              <span>{viewMode === 'qr' ? t.downloadQR : t.nativeShare}</span>
            </button>
          </div>

          {/* Social Media Publish Buttons */}
          <div className="pt-2 border-t border-slate-100 text-start space-y-2.5">
            <span className="block text-xs font-extrabold text-slate-700">
              {isRtl ? 'النشر المباشر على أدوات التواصل الاجتماعي:' : 'Publier sur les réseaux sociaux :'}
            </span>
            <SocialPublishBar
              language={language}
              shareText={
                isRtl
                  ? `اكتشف منصة داركم DARCOM في تونس — اطلب حرفي أو مقاول موثوق للصيانة والبناء في دقائق! للتواصل المباشر عبر واتساب: ${buildWhatsAppHref(whatsappPhone, undefined, language)}`
                  : `Découvrez DARCOM Tunisie — Trouvez des artisans et entrepreneurs vérifiés ! Contact WhatsApp : ${buildWhatsAppHref(whatsappPhone, undefined, language)}`
              }
              shareUrl={platformUrl}
              compact
            />
          </div>

          <a
            href={buildWhatsAppHref(
              whatsappPhone,
              isRtl
                ? 'مرحباً إدارة داركم، أود التواصل معكم مباشرة عبر واتساب.'
                : 'Bonjour DARCOM, je souhaite vous contacter directement sur WhatsApp.',
              language
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-md"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              {isRtl
                ? `التواصل واستضافة الحرفاء عبر واتساب (${whatsappPhone})`
                : `Contact direct WhatsApp (${whatsappPhone})`}
            </span>
          </a>

          <button
            onClick={handleCopyLink}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? t.linkCopied : t.copyLink}</span>
          </button>

        </div>

      </div>
    </div>
  );
};
