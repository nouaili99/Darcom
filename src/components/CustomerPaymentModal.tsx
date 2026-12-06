import React, { useState } from 'react';
import { Language, ServiceOrder } from '../types/marketplace';
import { translations } from '../i18n/translations';
import {
  X,
  ShieldCheck,
  Upload,
  CheckCircle2,
  Building,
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

interface CustomerPaymentModalProps {
  language: Language;
  order: ServiceOrder;
  onClose: () => void;
  onPaymentSubmitted: (orderId: string, ref: string, method: string, proofImageUrl?: string) => void;
  platformSettings?: PlatformSettings;
}

export const CustomerPaymentModal: React.FC<CustomerPaymentModalProps> = ({
  language,
  order,
  onClose,
  onPaymentSubmitted,
  platformSettings = DEFAULT_PLATFORM_SETTINGS,
}) => {
  const t = translations[language];

  const [method, setMethod] = useState<'d17' | 'bank' | 'card'>('d17');
  const [transferRef, setTransferRef] = useState('');
  const [receiptImageUrl, setReceiptImageUrl] = useState<string | undefined>(undefined);
  const [receiptFileName, setReceiptFileName] = useState<string>('');
  const [proofError, setProofError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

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

  const handleSubmit = (e: React.FormEvent) => {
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
    setIsSubmitted(true);
    setTimeout(() => {
      onPaymentSubmitted(order.id, finalRef, method, receiptImageUrl);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 my-8">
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
              <h3 className="font-bold text-lg">
                {language === 'ar' ? 'الدفع الآمن مع ضمان داركم' : 'Paiement Sécurisé & Garantie DARCOM'}
              </h3>
              <p className="text-xs text-sky-100">
                DARCOM SARL • {language === 'ar' ? 'حساب وسيط مضمون' : 'Compte séquestre garanti'}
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

        {/* Payment Method Switcher */}
        <div className="bg-slate-50 p-3 border-b border-slate-200 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setMethod('d17')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              method === 'd17' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            D17 Poste
          </button>
          <button
            type="button"
            onClick={() => setMethod('bank')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              method === 'bank' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {language === 'ar' ? 'تحويل بنكي' : 'Virement Bancaire'}
          </button>
          <button
            type="button"
            onClick={() => setMethod('card')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              method === 'card' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {language === 'ar' ? 'بطاقة بنكية' : 'Carte Bancaire'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Warranty Notice */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-900 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">{t.warrantyNotice}</p>
          </div>

          {/* Official DARCOM Payment Details ONLY */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <Building className="w-4 h-4 text-orange-600" />
              <span>{language === 'ar' ? 'المستفيد الرسمي:' : 'Bénéficiaire Officiel :'}</span>
              <span className="text-orange-600 font-extrabold">{platformSettings.beneficiaryName}</span>
            </div>

            {method === 'd17' && (
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1 text-xs">
                <span className="text-slate-500 block">
                  {language === 'ar' ? 'رقم تطبيق D17 البريدي المعتمد:' : 'Numéro D17 Poste Mobile :'}
                </span>
                <span className="text-base font-extrabold text-slate-900 font-tabular" dir="ltr">
                  {platformSettings.d17Number}
                </span>
              </div>
            )}

            {method === 'bank' && (
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1 text-xs">
                <span className="text-slate-500 block">
                  {language === 'ar' ? 'الحساب البنكي الرسمي (RIB):' : 'RIB Bancaire (BIAT / ATB) :'}
                </span>
                <span className="text-sm font-extrabold text-slate-900 font-tabular" dir="ltr">
                  {platformSettings.bankRIB}
                </span>
              </div>
            )}

            {method === 'card' && (
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1 text-xs">
                <span className="text-slate-500 block">
                  {language === 'ar' ? 'بوابة الدفع الآمن التونسية:' : 'Passerelle certifiée :'}
                </span>
                <span className="text-xs font-bold text-slate-800">Konnect / ClicToPay / Flouci</span>
              </div>
            )}
          </div>

          {/* Receipt Proof: Reference OR Photo (either is sufficient) */}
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
                  ? 'اكتب رقم المرجع (مثال: D17-88992) أو أرفق صورة بالأسفل'
                  : 'Ex: D17-88992 ou joignez une photo ci-dessous'
              }
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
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

          {isSubmitted ? (
            <div className="p-3 bg-emerald-100 text-emerald-800 font-bold text-center rounded-xl text-xs flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                {language === 'ar'
                  ? 'تم تسجيل الإيصال بنجاح تحت حماية ضمان داركم!'
                  : 'Reçu enregistré sous garantie DARCOM !'}
              </span>
            </div>
          ) : (
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>
                {language === 'ar'
                  ? 'تأكيد إرسال الإيصال وتفعيل الضمان'
                  : 'Valider & Activer la Garantie'}
              </span>
            </button>
          )}

          <a
            href={buildWhatsAppHref(
              platformSettings.whatsappPhone,
              language === 'ar'
                ? `مرحباً إدارة داركم، بخصوص الطلب رقم ${order.id} أود إرسال وصل الدفع أو الاستفسار عبر واتساب.`
                : `Bonjour DARCOM, concernant la commande ${order.id}, je souhaite envoyer mon reçu via WhatsApp.`,
              language
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              {language === 'ar'
                ? 'إرسال وصل الدفع أو الاستفسار عبر واتساب'
                : 'Envoyer le reçu / contacter sur WhatsApp'}
            </span>
          </a>
        </form>
      </div>
    </div>
  );
};
