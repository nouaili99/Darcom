import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { Copy, Check, Share2, MessageCircle, Send, Globe } from 'lucide-react';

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

  const targetUrl =
    shareUrl || (typeof window !== 'undefined' ? window.location.href : 'https://darcom.tn');

  const fullMessage = `${shareText}\n${targetUrl}`;
  const encodedText = encodeURIComponent(shareText);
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

  const handleCopyPost = async () => {
    try {
      await navigator.clipboard.writeText(fullMessage);
      setCopiedPost(true);
      setTimeout(() => setCopiedPost(false), 2500);
    } catch {
      // Fallback copy method
      try {
        const textarea = document.createElement('textarea');
        textarea.value = fullMessage;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopiedPost(true);
        setTimeout(() => setCopiedPost(false), 2500);
      } catch {
        // Ignore clipboard failure
      }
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
    <div className="flex flex-wrap items-center gap-2">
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
  );
};
