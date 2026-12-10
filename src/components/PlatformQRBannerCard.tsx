import React, { useState, useId } from 'react';
import { Language } from '../types/marketplace';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, Copy, Check, Download, Link2, Maximize2 } from 'lucide-react';
import { DEFAULT_AD_POSTER_URL, OFFICIAL_PROMO_SHARE_URL } from '../utils/platformSettings';
import { copyTextSafe } from '../utils/iosCompat';
import { SafeImage } from './SafeImage';

interface PlatformQRBannerCardProps {
  language: Language;
  platformUrl: string;
  variant: 'customer' | 'provider';
  onOpenShareQR?: () => void;
}

function getSafeHttpUrl(url: string): string {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return OFFICIAL_PROMO_SHARE_URL;
}

export const PlatformQRBannerCard: React.FC<PlatformQRBannerCardProps> = ({
  language,
  platformUrl,
  variant,
  onOpenShareQR,
}) => {
  const isRtl = language === 'ar';
  const safeUrl = getSafeHttpUrl(platformUrl);
  const svgId = useId().replace(/:/g, '');
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextSafe(safeUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadQR = () => {
    const svg = document.getElementById(`darcom-qr-${svgId}`);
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
      const link = document.createElement('a');
      link.download = 'darcom-platform-qr.png';
      link.href = pngFile;
      link.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <section
      aria-label={isRtl ? 'رمز QR ورابط المنصة المباشر' : 'Code QR et lien direct DARCOM'}
      className="bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#0EA5E9] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-sky-300/40"
    >
      <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8">
        {/* Official Platform Image + Live Scannable QR Code */}
        <div className="flex-shrink-0 flex items-center justify-center gap-3">
          <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden bg-white shadow-2xl border-2 border-white/80 flex-shrink-0">
            <SafeImage
              src={DEFAULT_AD_POSTER_URL}
              alt={isRtl ? 'صورة منصة داركم الرسمية' : 'Visuel officiel DARCOM'}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="bg-white p-2.5 sm:p-3 rounded-2xl shadow-2xl border-2 border-amber-300/80">
              <QRCodeSVG
                id={`darcom-qr-${svgId}`}
                value={safeUrl}
                size={128}
                level="H"
                includeMargin={true}
                bgColor="#ffffff"
                fgColor="#0F172A"
              />
            </div>
            <span className="text-[11px] font-bold text-sky-100">
              {isRtl ? 'امسح الكود بكاميرا الهاتف' : 'Scannez avec votre mobile'}
            </span>
          </div>
        </div>

        {/* Platform Link & Actions */}
        <div className="flex-1 w-full space-y-4 text-center md:text-start">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-amber-200 text-xs font-extrabold">
              <QrCode className="w-3.5 h-3.5 text-amber-300" />
              <span>{isRtl ? 'الرابط السريع ورمز QR للمنصة' : 'Accès rapide QR & Lien officiel'}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-white">
              {variant === 'provider'
                ? isRtl
                  ? 'ادعُ زبائنك عبر رابط داركم ورمز QR'
                  : 'Invitez vos clients via le lien & QR DARCOM'
                : isRtl
                  ? 'افتح أو شارك منصة داركم عبر رمز QR والرابط'
                  : 'Accédez à DARCOM via Code QR ou Lien direct'}
            </h3>
            <p className="text-xs sm:text-sm text-sky-50 leading-relaxed max-w-2xl">
              {variant === 'provider'
                ? isRtl
                  ? 'وجّه الحرفاء لطلب خدماتك بأمان تحت ضمان داركم عبر مسح رمز QR مباشرة أو نسخ رابط المنصة المعتمد.'
                  : 'Orientez vos clients vers DARCOM en scannant ce code QR ou en partageant le lien officiel ci-dessous.'
                : isRtl
                  ? 'امسح رمز QR للدخول الفوري من الهاتف، أو انسخ رابط المنصة المباشر للاحتفاظ به ومشاركته بسهولة.'
                  : 'Scannez le code QR sur mobile ou copiez le lien officiel de la plateforme en un clic.'}
            </p>
          </div>

          {/* Copyable Direct Link Box */}
          <div className="bg-slate-950/55 border border-sky-200/30 rounded-2xl p-2.5 sm:p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-slate-900/70 rounded-xl border border-white/10 min-w-0">
              <Link2 className="w-4 h-4 text-amber-300 flex-shrink-0" />
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="font-mono text-xs sm:text-sm font-bold text-white hover:text-amber-200 truncate transition-colors"
              >
                {safeUrl}
              </a>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-200" /> : <Copy className="w-4 h-4" />}
                <span>
                  {copied
                    ? isRtl
                      ? 'تم نسخ الرابط!'
                      : 'Lien copié !'
                    : isRtl
                      ? 'نسخ رابط المنصة'
                      : 'Copier le lien'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleDownloadQR}
                className="px-3.5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-sky-50 text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#0284C7]" />
                <span>{isRtl ? 'تحميل QR' : 'Télécharger QR'}</span>
              </button>

              {onOpenShareQR && (
                <button
                  type="button"
                  onClick={onOpenShareQR}
                  className="px-3 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  title={isRtl ? 'تكبير بطاقة QR' : 'Agrandir la carte QR'}
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'تكبير' : 'Agrandir'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
