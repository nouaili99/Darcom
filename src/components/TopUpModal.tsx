import React, { useState } from 'react';
import { Language, Provider } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { X, Wallet, CreditCard, Upload, Building, Sparkles } from 'lucide-react';
import { PlatformSettings, DEFAULT_PLATFORM_SETTINGS } from '../utils/platformSettings';
import { SafeImage } from './SafeImage';

interface TopUpModalProps {
  language: Language;
  provider: Provider;
  onClose: () => void;
  onTopUpSubmitted: (amountTND: number, type: 'topup_gateway' | 'topup_transfer', refCode?: string) => void;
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
  const isRtl = language === 'ar';

  const [channel, setChannel] = useState<'gateway' | 'transfer'>('gateway');
  const [selectedAmount, setSelectedAmount] = useState<number>(50);
  const [transferRef, setTransferRef] = useState('');

  const packageOptions = [
    { base: 20, bonus: 0, total: 20, label: '20 د.ت' },
    { base: 50, bonus: 5, total: 55, label: '50 د.ت (+5 هدية)' },
    { base: 100, bonus: 15, total: 115, label: '100 د.ت (+15 هدية)' },
    { base: 200, bonus: 40, total: 240, label: '200 د.ت (+40 هدية)' }
  ];

  const currentPkg = packageOptions.find(p => p.base === selectedAmount) || packageOptions[1];

  const handleGatewaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onTopUpSubmitted(currentPkg.total, 'topup_gateway', 'KNC-' + Math.floor(100000 + Math.random() * 900000));
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferRef.trim()) return;
    onTopUpSubmitted(currentPkg.total, 'topup_transfer', transferRef);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100 my-8">
        
        {/* Header */}
        <div className="bg-[#0284C7] text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-white p-1 flex items-center justify-center">
              <SafeImage src="/assets/aistudio/1796036349463_55f65ae0.jpg" alt="DARCOM" className="w-full h-full object-contain" />
            </div>
            <div>
              <h3 className="font-bold text-lg">{t.rechargeWallet}</h3>
              <p className="text-xs text-sky-100 font-tabular">{t.walletBalance}: {provider.walletBalanceTND.toFixed(2)} {t.tndCurrency}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Channel Switcher */}
        <div className="bg-slate-50 p-3 border-b border-slate-200 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setChannel('gateway')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
              channel === 'gateway' ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {language === 'ar' ? 'بوابة الدفع السريع (Konnect / Flouci)' : 'Passerelle en ligne'}
          </button>
          <button
            type="button"
            onClick={() => setChannel('transfer')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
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
              {packageOptions.map(pkg => (
                <button
                  key={pkg.base}
                  type="button"
                  onClick={() => setSelectedAmount(pkg.base)}
                  className={`p-3.5 rounded-2xl border text-right rtl:text-right font-medium transition-all flex items-center justify-between ${
                    selectedAmount === pkg.base
                      ? 'border-orange-600 bg-orange-50 text-orange-950 ring-2 ring-orange-500/20'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <span className="font-extrabold text-sm block font-tabular">{pkg.base} {t.tndCurrency}</span>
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
                  {language === 'ar' ? 'سيتم تحويلك بشكل آمن لإتمام الدفع وإضافة الرصيد فوراً إلى محفظتك.' : 'Redirection sécurisée vers Konnect, Flouci ou ClicToPay.'}
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                <span>{language === 'ar' ? `دفع فوري (${currentPkg.base} د.ت ➔ تحصل على ${currentPkg.total} د.ت)` : `Payer ${currentPkg.base} TND`}</span>
              </button>
            </form>
          )}

          {/* CHANNEL 2: D17 / Bank Transfer proof upload */}
          {channel === 'transfer' && (
            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-1.5 font-bold text-slate-800">
                  <Building className="w-4 h-4 text-orange-600" />
                  <span>{language === 'ar' ? 'المستفيد:' : 'Bénéficiaire :'} <strong>{platformSettings.beneficiaryName}</strong></span>
                </div>
                <p>• RIB ATB / BIAT: <span className="font-tabular font-bold text-slate-900" dir="ltr">{platformSettings.bankRIB}</span></p>
                <p>• D17 / Poste Mobile: <span className="font-tabular font-bold text-slate-900" dir="ltr">{platformSettings.d17Number}</span></p>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  {t.uploadTransferProof}
                </label>
                <input
                  type="text"
                  required
                  value={transferRef}
                  onChange={(e) => setTransferRef(e.target.value)}
                  placeholder="رقم الوصل أو مرجع الحوالة (مثال: D17-88992)"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>{t.submitTopupRequest}</span>
              </button>
            </form>
          )}

        </div>

      </div>
    </div>
  );
};
