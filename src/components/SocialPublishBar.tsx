import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import {
  Copy,
  Check,
  Download,
  Share2,
  MessageCircle,
  Send,
  QrCode,
  Sparkles,
} from 'lucide-react';
import {
  getActiveAdImageUrl,
  getPublicShareUrl,
  replaceLegacyPlatformUrls,
} from '../utils/platformSettings';

interface SocialPublishBarProps {
  language: Language;
  shareText: string;
  shareUrl?: string;
  customImageUrl?: string;
  compact?: boolean;
  onOpenQR?: () => void;
}

export const SocialPublishBar: React.FC<SocialPublishBarProps> = ({
  language,
  shareText,
  shareUrl,
  customImageUrl,
  compact = false,
  onOpenQR,
}) => {
  const isRtl = language === 'ar';
  const [copiedKey, setCopiedKey] = useState<'post' | 'instagram' | 'tiktok' | null>(null);
  const [sharingNative, setSharingNative] = useState(false);

  const targetUrl = getPublicShareUrl(shareUrl || '');
  const cleanShareText = replaceLegacyPlatformUrls(shareText, targetUrl);
  const fullMessage = cleanShareText.includes(targetUrl)
    ? cleanShareText
    : cleanShareText.trim()
      ? `${cleanShareText.trim()}\n🔗 ${targetUrl}`
      : targetUrl;
  const activeImage = customImageUrl?.trim() || getActiveAdImageUrl();

  const copyTextToClipboard = async (text: string, key: 'post' | 'instagram' | 'tiktok') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        // Ignore clipboard failure
      }
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleNativeShareWithImage = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) {
      await copyTextToClipboard(fullMessage, 'post');
      return;
    }

    setSharingNative(true);
    try {
      let sharedWithFile = false;
      if (activeImage && typeof navigator.canShare === 'function') {
        try {
          const response = await fetch(activeImage);
          const blob = await response.blob();
          const mimeType = blob.type || 'image/jpeg';
          const ext = mimeType.includes('png') ? 'png' : 'jpg';
          const imageFile = new File([blob], `darcom-ad.${ext}`, { type: mimeType });
          const shareDataWithFiles: ShareData = {
            title: 'DARCOM — داركم تونس',
            text: fullMessage,
            url: targetUrl,
            files: [imageFile],
          };
          if (navigator.canShare(shareDataWithFiles)) {
            await navigator.share(shareDataWithFiles);
            sharedWithFile = true;
          }
        } catch {
          // Fallback to sharing text + url without file attachment
        }
      }

      if (!sharedWithFile) {
        await navigator.share({
          title: 'DARCOM — داركم تونس',
          text: cleanShareText || 'داركم DARCOM — سوق الخدمات المنزلية والمقاولات في تونس',
          url: targetUrl,
        });
      }
    } catch {
      // User cancelled share or browser blocked; ignore
    } finally {
      setSharingNative(false);
    }
  };

  const whatsappShareHref = `https://wa.me/?text=${encodeURIComponent(fullMessage)}`;
  const facebookShareHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(targetUrl)}&quote=${encodeURIComponent(fullMessage)}`;
  const telegramShareHref = `https://t.me/share/url?url=${encodeURIComponent(targetUrl)}&text=${encodeURIComponent(cleanShareText || 'DARCOM')}`;
  const xShareHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(cleanShareText || 'DARCOM')}&url=${encodeURIComponent(targetUrl)}`;
  const linkedinShareHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(targetUrl)}`;

  const btnPadding = compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-xs sm:text-sm';
  const canUseNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {canUseNativeShare && (
          <button
            type="button"
            disabled={sharingNative}
            onClick={handleNativeShareWithImage}
            className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-extrabold bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white shadow-md transition-all cursor-pointer disabled:opacity-60`}
          >
            <Share2 className="w-4 h-4" />
            <span>
              {sharingNative
                ? isRtl
                  ? 'جاري تجهيز الصورة...'
                  : 'Préparation...'
                : isRtl
                  ? 'نشر الإعلان مع الصورة (مشاركة فورية)'
                  : 'Publier avec image (Partage direct)'}
            </span>
          </button>
        )}

        <a
          href={facebookShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-extrabold bg-[#1877F2] hover:bg-[#166FE5] text-white shadow-sm transition-all`}
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
          </svg>
          <span>{isRtl ? 'فيسبوك' : 'Facebook'}</span>
        </a>

        <a
          href={whatsappShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-extrabold bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-sm transition-all`}
        >
          <MessageCircle className="w-4 h-4" />
          <span>{isRtl ? 'واتساب' : 'WhatsApp'}</span>
        </a>

        <a
          href={telegramShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-extrabold bg-[#0088cc] hover:bg-[#0077b5] text-white shadow-sm transition-all`}
        >
          <Send className="w-4 h-4" />
          <span>{isRtl ? 'تيليغرام' : 'Telegram'}</span>
        </a>

        <a
          href={xShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-extrabold bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-all`}
        >
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          <span>{isRtl ? 'إكس (X)' : 'X'}</span>
        </a>

        <a
          href={linkedinShareHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-extrabold bg-[#0A66C2] hover:bg-[#0958A8] text-white shadow-sm transition-all`}
        >
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
          </svg>
          <span>LinkedIn</span>
        </a>

        <a
          href="https://www.instagram.com/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => copyTextToClipboard(fullMessage, 'instagram')}
          className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-extrabold bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:opacity-95 text-white shadow-sm transition-all`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {copiedKey === 'instagram'
              ? isRtl
                ? 'تم نسخ النص — الصق في إنستغرام'
                : 'Copié pour Instagram !'
              : isRtl
                ? 'إنستغرام (نسخ + فتح)'
                : 'Instagram'}
          </span>
        </a>

        <a
          href="https://www.tiktok.com/upload"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => copyTextToClipboard(fullMessage, 'tiktok')}
          className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-extrabold bg-slate-950 hover:bg-slate-900 text-white border border-cyan-400/50 shadow-sm transition-all`}
        >
          <span className="font-black text-cyan-300">♪</span>
          <span>
            {copiedKey === 'tiktok'
              ? isRtl
                ? 'تم نسخ النص — الصق في تيك توك'
                : 'Copié pour TikTok !'
              : isRtl
                ? 'تيك توك (نسخ + فتح)'
                : 'TikTok'}
          </span>
        </a>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => copyTextToClipboard(fullMessage, 'post')}
          className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-bold transition-all cursor-pointer border ${
            copiedKey === 'post'
              ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
              : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm'
          }`}
        >
          {copiedKey === 'post' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>
            {copiedKey === 'post'
              ? isRtl
                ? 'تم نسخ النص والرابط!'
                : 'Copié !'
              : isRtl
                ? 'نسخ النص والرابط'
                : 'Copier texte & lien'}
          </span>
        </button>

        <a
          href={activeImage}
          download="darcom-ad-image.jpg"
          className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-bold bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 shadow-sm transition-all`}
        >
          <Download className="w-4 h-4" />
          <span>{isRtl ? 'تنزيل صورة الإعلان' : 'Télécharger image'}</span>
        </a>

        {onOpenQR && (
          <button
            type="button"
            onClick={onOpenQR}
            className={`inline-flex items-center gap-1.5 ${btnPadding} rounded-xl font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-all cursor-pointer`}
          >
            <QrCode className="w-4 h-4" />
            <span>QR</span>
          </button>
        )}
      </div>
    </div>
  );
};
