import React, { useState } from 'react';
import { Language, Provider } from '../types/marketplace';
import { translations } from '../i18n/translations';
import {
  X,
  CreditCard,
  Upload,
  Building,
  Sparkles,
  MessageCircle,
  Camera,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import {
  PlatformSettings,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_BRAND_ICON_URL,
  buildWhatsAppHref,
} from '../utils/platformSettings';
import { SafeImage } from './SafeImage';
import { BackButton } from './BackButton';

interface TopUpModalProps {
  language: Language;
  provider: Provider;
  onClose: () => void;
  onTopUpSubmitted: (
    amountTND: number,
    type: 'topup_gateway' | 'topup_transfer',
    refCode?: string,
    proofUrl?: string
  ) => void;
  platformSettings?: PlatformSettings;
}

export const TopUpModal: React.FC<TopUpModalProps> = ({
  language,
  provider,
  onClose,
  onTopUpSubmitted,
  platformSettings = DEFAULT_PLATFORM_SETTINGS,
}) => {
  const t = translations[language];

  const [channel, setChannel] = useState<'gateway' | 'transfer'>('gateway');
  const [selectedAmount, setSelectedAmount] = useState<number>(50);
  const [transferRef, setTransferRef] = useState('');
  const [receiptImageUrl, setReceiptImageUrl] = useState<string | undefined>(undefined);
  const [receiptFileName, setReceiptFileName] = useState<string>('');
  const [proofError, setProofError] = useState<string | null>(null);

  const packageOptions = [
    { base: 20, bonus: 0, total: 20, label: '20 د.ت' },
    { base: 50, bonus: 5, total: 55, label: '50 د.ت (+5 هدية)' },
    { base: 100, bonus: 15, total: 115, label: '100 د.ت (+15 هدية)' },
    { base: 200, bonus: 40, total: 240, label: '200 د.ت (+40 هدية)' },
  ];

  const currentPkg = packageOptions.find((p) => p.base === selectedAmount) || packageOptions[1];
  const hasValidProof = Boolean(transferRef.trim() || receiptImageUrl);

  const handleReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProofError(
        language === 'ar'
          ? 'يرجى اختيار ملف صورة صالح (JPG أو PNG أو صورة من الكاميرا).'
          : 'Veuillez sélectionner une image valide (JPG, PNG).'
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setProofError(
        language === 'ar'
          ? 'حجم الصورة كبير جداً (الحد الأقصى 10 ميغابايت).'
          : 'Image trop volumineuse (max 10 Mo).'
      );
      return;
    }
    setProofError(null);
    setReceiptFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReceiptImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearReceiptImage = () => {
    setReceiptImageUrl(undefined);
    setReceiptFileName('');
  };

  const handleGatewaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onTopUpSubmitted(
      currentPkg.total,
      'topup_gateway',
      'KNC-' + Math.floor(100000 + Math.random() * 900000)
    );
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasValidProof) {
      setProofError(
        language === 'ar'
          ? 'يرجى كتابة رقم مرجع الإيصال أو إرفاق صورة الوصل (أحدهما كافي).'
          : 'Veuillez saisir la référence ou joindre la photo du reçu (l’un des deux suffit).'
      );
      return;
    }
    setProofError(null);
    const finalRef =
      transferRef.trim() ||
      (language === 'ar'
        ? `صورة-وصل-${Date.now().toString().slice(-4)}`
        : `IMG-${Date.now().toString().slice(-4)}`);
    onTopUpSubmitted(currentPkg.total, 'topup_transfer', finalRef, receiptImageUrl);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100 my-8">
        {/* Header */}
        <div className="bg-[#0284C7] text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-white p-0.5 flex items-center justify-center">
              <SafeImage
                src={platformSettings.brandIconUrl || DEFAULT_BRAND_ICON_URL}
                alt="DARCOM"
                className="w-full h-full object-cover rounded-lg"
              />
            </div>
            <div>
              <h3 className="font-bold text-lg">{t.rechargeWallet}</h3>
              <p className="text-xs text-sky-100 font-tabular">
                {t.walletBalance}: {provider.walletBalanceTND.toFixed(2)} {t.tndCurrency}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <BackButton
              language={language}
              variant="glass"
              compact
              onClick={onClose}
            />
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Channel Switcher */}
        <div className="bg-slate-50 p-3 border-b border-slate-200 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setChannel('gateway')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              channel === 'gateway' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {language === 'ar' ? 'بوابة الدفع السريع (Konnect / Flouci)' : 'Passerelle en ligne'}
          </button>
          <button
            type="button"
            onClick={() => setChannel('transfer')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              channel === 'transfer' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            D17 Poste / Virement Bancaire
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Package Selection with Bonus */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              {t.selectTopupPackage}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {packageOptions.map((pkg) => (
                <button
                  key={pkg.base}
                  type="button"
                  onClick={() => setSelectedAmount(pkg.base)}
                  className={`p-3.5 rounded-2xl border text-right rtl:text-right font-medium transition-all flex items-center justify-between cursor-pointer ${
                    selectedAmount === pkg.base
                      ? 'border-orange-600 bg-orange-50 text-orange-950 ring-2 ring-orange-500/20'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <span className="font-extrabold text-sm block font-tabular">
                      {pkg.base} {t.tndCurrency}
                    </span>
                    {pkg.bonus > 0 ? (
                      <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1 mt-0.5">
                        <Sparkles className="w-3 h-3" /> +{pkg.bonus} د.ت رصيد إضافي
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">باقة قياسية</span>
                    )}
                  </div>
                  <span className="text-xs font-bold bg-white px-2.5 py-1 rounded-lg border border-slate-200 font-tabular text-slate-800">
                    {pkg.total} {t.tndCurrency}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* CHANNEL 1: Gateway Simulation */}
          {channel === 'gateway' && (
            <form onSubmit={handleGatewaySubmit} className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs font-bold text-slate-700 block">{t.paymentChannelGateway}</span>
                <p className="text-xs text-slate-500">
                  {language === 'ar'
                    ? 'سيتم تحويلك بشكل آمن لإتمام الدفع وإضافة الرصيد فوراً إلى محفظتك.'
                    : 'Redirection sécurisée vers Konnect, Flouci ou ClicToPay.'}
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  {language === 'ar'
                    ? `دفع فوري (${currentPkg.base} د.ت ➔ تحصل على ${currentPkg.total} د.ت)`
                    : `Payer ${currentPkg.base} TND`}
                </span>
              </button>
            </form>
          )}

          {/* CHANNEL 2: D17 / Bank Transfer proof (Reference OR Photo) */}
          {channel === 'transfer' && (
            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Building className="w-4 h-4 text-orange-600" />
                  <span>
                    {language === 'ar' ? 'المستفيد:' : 'Bénéficiaire :'}{' '}
                    <strong>{platformSettings.beneficiaryName}</strong>
                  </span>
                </div>
                <p>
                  • RIB ATB / BIAT:{' '}
                  <span className="font-tabular font-bold text-slate-900" dir="ltr">
                    {platformSettings.bankRIB}
                  </span>
                </p>
                <p>
                  • D17 / Poste Mobile:{' '}
                  <span className="font-tabular font-bold text-slate-900" dir="ltr">
                    {platformSettings.d17Number}
                  </span>
                </p>
              </div>

              <div className="space-y-3 bg-sky-50/70 p-4 rounded-2xl border border-sky-200">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-extrabold text-slate-800">
                    {language === 'ar'
                      ? 'رقم مرجع الإيصال أو صورة الوصل'
                      : 'Référence ou photo du reçu'}
                  </label>
                  <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-lg border border-emerald-200">
                    {language === 'ar' ? 'أحدهما كافي ✓' : 'L’un des deux suffit ✓'}
                  </span>
                </div>

                <input
                  type="text"
                  value={transferRef}
                  onChange={(e) => {
                    setTransferRef(e.target.value);
                    if (proofError) setProofError(null);
                  }}
                  placeholder={
                    language === 'ar'
                      ? 'رقم الوصل أو مرجع الحوالة (مثال: D17-88992)'
                      : 'Référence du reçu (ex: D17-88992)'
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                />

                <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
                  <span className="flex-1 h-px bg-sky-200" />
                  <span>{language === 'ar' ? 'أو أرفق صورة الوصل' : 'ou joignez la photo'}</span>
                  <span className="flex-1 h-px bg-sky-200" />
                </div>

                {receiptImageUrl ? (
                  <div className="bg-white rounded-xl p-2.5 border border-emerald-300 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={receiptImageUrl}
                        alt={receiptFileName || 'Receipt'}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold text-emerald-700 block">
                          {language === 'ar' ? 'تم إرفاق صورة الوصل ✓' : 'Photo du reçu jointe ✓'}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate block">
                          {receiptFileName}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearReceiptImage}
                      className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer flex-shrink-0"
                      title={language === 'ar' ? 'حذف الصورة' : 'Supprimer'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl border-2 border-dashed border-sky-300 bg-white hover:bg-sky-50 text-[#0284C7] text-xs font-extrabold cursor-pointer transition-colors">
                    <Camera className="w-4 h-4 text-orange-600" />
                    <span>
                      {language === 'ar'
                        ? 'اختر صورة الوصل أو التقطها بالكاميرا'
                        : 'Choisir ou prendre une photo du reçu'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleReceiptFileChange}
                      className="sr-only"
                    />
                  </label>
                )}

                {proofError && (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-red-600 pt-1">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{proofError}</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{t.submitTopupRequest}</span>
              </button>
            </form>
          )}

          <a
            href={buildWhatsAppHref(
              platformSettings.whatsappPhone,
              language === 'ar'
                ? `مرحباً إدارة داركم، أنا المهني (${provider.name}) وأود تأكيد شحن المحفظة أو الاستفسار عبر واتساب.`
                : `Bonjour DARCOM, je suis le professionnel (${provider.name}) et souhaite confirmer une recharge.`,
              language
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              {language === 'ar'
                ? 'أرسل وصل الشحن أو تواصل مع الإدارة عبر واتساب'
                : 'Envoyer le reçu ou contacter sur WhatsApp'}
            </span>
          </a>
        </div>
      </div>
    </div>
  );
};
