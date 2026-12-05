import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { Copy, Check, Share2, MessageCircle, Send, Globe, Image as ImageIcon, Download } from 'lucide-react';
import { getPublicShareUrl, replaceLegacyPlatformUrls } from '../utils/platformSettings';

interface SocialPublishBarProps {
  language: Language;
  shareText: string;
  shareUrl?: string;
  compact?: boolean;
  onOpenQR?: () => void;
}

export const SocialPublishBar: React.FC<SocialPublishBarProps> = ({
  language,
  shareText,
  shareUrl,
  compact = false,
  onOpenQR,
}) => {
  const isRtl = language === 'ar';
  const [copiedPost, setCopiedPost] = useState(false);
  const [posterSharedNotice, setPosterSharedNotice] = useState<string | null>(null);
  const [isSharingPoster, setIsSharingPoster] = useState(false);

  const targetUrl = getPublicShareUrl(shareUrl || '');
  const cleanShareText = replaceLegacyPlatformUrls(shareText);

  const fullMessage = cleanShareText.includes(targetUrl)
    ? cleanShareText
    : `${cleanShareText}\n${targetUrl}`;
  const encodedText = encodeURIComponent(cleanShareText);
  const encodedFull = encodeURIComponent(fullMessage);
  const encodedUrl = encodeURIComponent(targetUrl);

  const socialChannels = [
    {
      id: 'whatsapp',
      label: isRtl ? 'واتساب' : 'WhatsApp',
      href: `https://wa.me/?text=${encodedFull}`,
      className: 'bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-[#25D366]/25',
      icon: <MessageCircle className="w-4 h-4" />,
    },
    {
      id: 'facebook',
      label: isRtl ? 'فيسبوك' : 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
      className: 'bg-[#1877F2] hover:bg-[#1466d2] text-white shadow-[#1877F2]/25',
      icon: <Globe className="w-4 h-4" />,
    },
    {
      id: 'telegram',
      label: isRtl ? 'تيليغرام' : 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      className: 'bg-[#229ED9] hover:bg-[#1b88bc] text-white shadow-[#229ED9]/25',
      icon: <Send className="w-4 h-4" />,
    },
    {
      id: 'x',
      label: 'X',
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      className: 'bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 shadow-slate-900/20',
      icon: <Share2 className="w-3.5 h-3.5" />,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      className: 'bg-[#0A66C2] hover:bg-[#0855a3] text-white shadow-[#0A66C2]/25',
      icon: <Globe className="w-4 h-4" />,
    },
  ];

  const copyMessageToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(fullMessage);
      return true;
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = fullMessage;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        return true;
      } catch {
        return false;
      }
    }
  };

  const handleCopyPost = async () => {
    const ok = await copyMessageToClipboard();
    if (ok) {
      setCopiedPost(true);
      setTimeout(() => setCopiedPost(false), 2500);
    }
  };

  const handleShareWithAdPoster = async () => {
    setIsSharingPoster(true);
    await copyMessageToClipboard();
    try {
      const response = await fetch('/darcom-ad-poster.jpg');
      const blob = await response.blob();
      const posterFile = new File([blob], 'darcom-ad-poster.jpg', {
        type: blob.type || 'image/jpeg',
      });

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [posterFile] })
      ) {
        await navigator.share({
          title: 'DARCOM | داركم',
          text: fullMessage,
          files: [posterFile],
        });
        setPosterSharedNotice(
          isRtl ? 'تم فتح نافذة النشر مع صورة الإعلان الرسمية!' : 'Affiche et texte prêts à publier !'
        );
        setTimeout(() => setPosterSharedNotice(null), 3500);
        return;
      }

      // Fallback: download poster + keep text copied
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = 'darcom-ad-poster.jpg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);

      setPosterSharedNotice(
        isRtl
          ? 'تم تنزيل صورة الإعلان ونسخ النص! أرفق الصورة مباشرة في منشور فيسبوك.'
          : 'Affiche téléchargée et texte copié ! Joignez l’image à votre post.'
      );
      setTimeout(() => setPosterSharedNotice(null), 4500);
    } catch {
      setPosterSharedNotice(
        isRtl
          ? 'اضغط زر تحميل الصورة لإرفاقها في منشورك.'
          : 'Téléchargez l’affiche ci-contre pour la publier.'
      );
      setTimeout(() => setPosterSharedNotice(null), 3500);
    } finally {
      setIsSharingPoster(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'DARCOM | داركم',
          text: shareText,
          url: targetUrl,
        });
        return;
      } catch {
        // User canceled or unsupported
      }
    }
    handleCopyPost();
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleShareWithAdPoster}
          disabled={isSharingPoster}
          className={`inline-flex items-center gap-1.5 ${
            compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
          } rounded-xl font-extrabold bg-gradient-to-r from-[#0284C7] to-[#EA580C] hover:brightness-110 text-white shadow-md shadow-sky-700/25 transition-all hover:-translate-y-0.5 cursor-pointer`}
          title={
            isRtl
              ? 'ينشر الصورة الإشهارية الرسمية لداركم مباشرة بدون صورة الرابط الافتراضية'
              : 'Publier directement avec l’affiche officielle DARCOM'
          }
        >
          <ImageIcon className="w-4 h-4" />
          <span>
            {isSharingPoster
              ? isRtl
                ? 'جاري التحضير...'
                : 'Préparation...'
              : isRtl
                ? 'نشر الإعلان بالصورة الرسمية'
                : 'Publier avec Affiche Promo'}
          </span>
        </button>

        <a
          href="/darcom-ad-poster.jpg"
          download="darcom-ad-poster.jpg"
          className={`inline-flex items-center gap-1.5 ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
          } rounded-xl font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 shadow-sm transition-all`}
        >
          <Download className="w-4 h-4 text-orange-600" />
          <span>{isRtl ? 'تحميل صورة الإعلان' : 'Télécharger Affiche'}</span>
        </a>

        {socialChannels.map((ch) => (
          <a
            key={ch.id}
            href={ch.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 ${
              compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
            } rounded-xl font-bold shadow-md transition-all hover:-translate-y-0.5 cursor-pointer ${ch.className}`}
          >
            {ch.icon}
            <span>{ch.label}</span>
          </a>
        ))}

        <button
          type="button"
          onClick={handleCopyPost}
          className={`inline-flex items-center gap-1.5 ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
          } rounded-xl font-bold transition-all cursor-pointer border ${
            copiedPost
              ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/25'
              : 'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white border-pink-500/30 shadow-md shadow-pink-600/20'
          }`}
          title={isRtl ? 'نسخ المنشور والرابط لإنستغرام وتيك توك ومجموعات فيسبوك' : 'Copier le post pour Instagram / TikTok'}
        >
          {copiedPost ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>
            {copiedPost
              ? isRtl
                ? 'تم نسخ المنشور!'
                : 'Post copié !'
              : isRtl
                ? 'نسخ لإنستغرام / تيك توك'
                : 'Copier (IG / TikTok)'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleNativeShare}
          className={`inline-flex items-center gap-1.5 ${
            compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
          } rounded-xl font-bold bg-orange-600 hover:bg-orange-700 text-white shadow-md shadow-orange-600/25 transition-all cursor-pointer`}
        >
          <Share2 className="w-4 h-4" />
          <span>{isRtl ? 'مشاركة مباشرة' : 'Partager'}</span>
        </button>

        {onOpenQR && (
          <button
            type="button"
            onClick={onOpenQR}
            className={`inline-flex items-center gap-1.5 ${
              compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
            } rounded-xl font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-all cursor-pointer`}
          >
            <span>QR</span>
          </button>
        )}
      </div>

      {posterSharedNotice && (
        <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{posterSharedNotice}</span>
        </div>
      )}
    </div>
  );
};
