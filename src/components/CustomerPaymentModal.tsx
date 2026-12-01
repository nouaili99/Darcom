import React, { useState } from 'react';
import { Language, ServiceOrder } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { X, ShieldCheck, CreditCard, Upload, CheckCircle2, Phone, Building } from 'lucide-react';
import { PlatformSettings, DEFAULT_PLATFORM_SETTINGS } from '../utils/platformSettings';
import { SafeImage } from './SafeImage';

interface CustomerPaymentModalProps {
  language: Language;
  order: ServiceOrder;
  onClose: () => void;
  onPaymentSubmitted: (orderId: string, ref: string, method: string) => void;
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
  const isRtl = language === 'ar';

  const [method, setMethod] = useState<'d17' | 'bank' | 'card'>('d17');
  const [transferRef, setTransferRef] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferRef.trim()) return;
    setIsSubmitted(true);
    setTimeout(() => {
      onPaymentSubmitted(order.id, transferRef, method);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 my-8">
        
        {/* Header */}
        <div className="bg-[#0284C7] text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-white p-1 flex items-center justify-center">
              <SafeImage src="/assets/aistudio/1796036349463_55f65ae0.jpg" alt="DARCOM" className="w-full h-full object-contain" />
            </div>
            <div>
              <h3 className="font-bold text-lg">{language === 'ar' ? 'الدفع الآمن مع ضمان داركم' : 'Paiement Sécurisé & Garantie DARCOM'}</h3>
              <p className="text-xs text-sky-100">DARCOM SARL • {language === 'ar' ? 'حساب وسيط مضمون' : 'Compte séquestre garanti'}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Payment Method Switcher */}
        <div className="bg-slate-50 p-3 border-b border-slate-200 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setMethod('d17')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              method === 'd17' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            D17 Poste
          </button>
          <button
            type="button"
            onClick={() => setMethod('bank')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              method === 'bank' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {language === 'ar' ? 'تحويل بنكي' : 'Virement Bancaire'}
          </button>
          <button
            type="button"
            onClick={() => setMethod('card')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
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
            <p className="leading-relaxed">
              {t.warrantyNotice}
            </p>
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
                <span className="text-slate-500 block">{language === 'ar' ? 'رقم تطبيق D17 البريدي المعتمد:' : 'Numéro D17 Poste Mobile :'}</span>
                <span className="text-base font-extrabold text-slate-900 font-tabular" dir="ltr">{platformSettings.d17Number}</span>
              </div>
            )}

            {method === 'bank' && (
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1 text-xs">
                <span className="text-slate-500 block">{language === 'ar' ? 'الحساب البنكي الرسمي (RIB):' : 'RIB Bancaire (BIAT / ATB) :'}</span>
                <span className="text-sm font-extrabold text-slate-900 font-tabular" dir="ltr">{platformSettings.bankRIB}</span>
              </div>
            )}

            {method === 'card' && (
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1 text-xs">
                <span className="text-slate-500 block">{language === 'ar' ? 'بوابة الدفع الآمن التونسية:' : 'Passerelle certifiée :'}</span>
                <span className="text-xs font-bold text-slate-800">Konnect / ClicToPay / Flouci</span>
              </div>
            )}
          </div>

          {/* Receipt Proof / Reference */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {language === 'ar' ? 'رقم مرجع الإيصال أو الوصل' : 'Référence du reçu ou numéro de transaction'}
            </label>
            <input
              type="text"
              required
              value={transferRef}
              onChange={(e) => setTransferRef(e.target.value)}
              placeholder="Ex: D17-88992 or KNC-4412"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
            />
          </div>

          {isSubmitted ? (
            <div className="p-3 bg-emerald-100 text-emerald-800 font-bold text-center rounded-xl text-xs flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{language === 'ar' ? 'تم تسجيل الإيصال بنجاح تحت حماية ضمان داركم!' : 'Reçu enregistré sous garantie DARCOM !'}</span>
            </div>
          ) : (
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 transition-all"
            >
              <Upload className="w-4 h-4" />
              <span>{language === 'ar' ? 'تأكيد إرسال الإيصال وتفعيل الضمان' : 'Valider & Activer la Garantie'}</span>
            </button>
          )}

        </form>

      </div>
    </div>
  );
};
