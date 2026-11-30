import React, { useState } from 'react';
import { Language, ServiceOrder, Provider, WalletTransaction } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_PROVIDERS, MOCK_TRANSACTIONS } from '../data/mockData';
import { translateAndDraftQuote } from '../services/geminiService';
import { TopUpModal } from './TopUpModal';
import { ProviderAuthModal } from './ProviderAuthModal';
import { Briefcase, CheckCircle2, Clock, MapPin, Phone, Sparkles, Award, ShieldCheck, Upload, Wallet, CreditCard, AlertTriangle, ArrowRight, ArrowLeft, History } from 'lucide-react';

interface ProviderViewProps {
  language: Language;
  orders: ServiceOrder[];
  onAcceptOrder: (orderId: string, etaMinutes: number) => void;
  onReportNoShow: (orderId: string) => void;
  onUpdateOrderStatus: (orderId: string, status: ServiceOrder['status']) => void;
  defaultWelcomeBonus: number;
}

export const ProviderView: React.FC<ProviderViewProps> = ({
  language,
  orders,
  onAcceptOrder,
  onReportNoShow,
  onUpdateOrderStatus,
  defaultWelcomeBonus,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [currentProvider, setCurrentProvider] = useState<Provider>(MOCK_PROVIDERS[0]);
  const [etaSelection, setEtaSelection] = useState<Record<string, number>>({});
  const [quoteNotes, setQuoteNotes] = useState('');
  const [translatedQuote, setTranslatedQuote] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>(MOCK_TRANSACTIONS);

  const incomingLeads = orders.filter(o => o.governorate === currentProvider.governorate && o.status === 'pending_dispatch');
  
  const myAcceptedJobs = orders.filter(o => 
    o.assignedProviderId === currentProvider.id || 
    (o.status !== 'pending_dispatch' && o.status !== 'cancelled' && (o.assignedProviderPhone === currentProvider.phone || o.assignedProviderName === currentProvider.name))
  );

  const handleTranslateQuote = async () => {
    if (!quoteNotes.trim()) return;
    setIsTranslating(true);
    const target = language === 'ar' ? 'fr' : 'ar';
    const res = await translateAndDraftQuote(quoteNotes, target);
    setTranslatedQuote(res);
    setIsTranslating(false);
  };

  const handleAcceptLeadWithBalanceCheck = (lead: ServiceOrder, eta: number) => {
    const fee = lead.acceptanceFeeTND || 3.00;
    if (currentProvider.walletBalanceTND < fee) {
      setWarningMsg(t.insufficientBalance);
      setIsTopUpOpen(true);
      return;
    }

    setWarningMsg(null);
    setCurrentProvider(prev => ({
      ...prev,
      walletBalanceTND: prev.walletBalanceTND - fee
    }));

    // Record transaction
    const newTx: WalletTransaction = {
      id: 'tx-' + Date.now(),
      providerId: currentProvider.id,
      type: 'lead_fee',
      amountTND: fee,
      status: 'completed',
      referenceCode: `ORD-${lead.id}`,
      createdAt: new Date().toISOString()
    };
    setTransactions(prev => [newTx, ...prev]);

    onAcceptOrder(lead.id, eta);
  };

  const handleTopUpSubmitted = (amount: number, type: any, ref?: string) => {
    setCurrentProvider(prev => ({
      ...prev,
      walletBalanceTND: prev.walletBalanceTND + amount
    }));

    const newTx: WalletTransaction = {
      id: 'tx-' + Date.now(),
      providerId: currentProvider.id,
      type: type,
      amountTND: amount,
      status: 'completed',
      referenceCode: ref,
      createdAt: new Date().toISOString()
    };
    setTransactions(prev => [newTx, ...prev]);

    setIsTopUpOpen(false);
    setWarningMsg(null);
  };

  return (
    <div className="space-y-8 pb-16">
      
      {/* Welcome Bonus Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-3xl p-6 text-white shadow-lg border border-emerald-500/30 flex items-center justify-between gap-4">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h4 className="font-bold text-sm sm:text-base text-emerald-300">{language === 'ar' ? 'رصيد الترحيب التلقائي نشط' : 'Bonus de bienvenue actif'}</h4>
            <p className="text-xs text-slate-200 mt-0.5">{t.welcomeBonusBanner}</p>
          </div>
        </div>
        <button
          onClick={() => setIsAuthOpen(true)}
          className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold whitespace-nowrap border border-white/20 transition-all"
        >
          {t.providerLogin}
        </button>
      </div>

      {/* Header Profile Summary with Wallet Card */}
      <div className="bg-gradient-to-r from-[#0F172A] to-[#1E3A8A] rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-4 rtl:space-x-reverse">
          <img
            src={currentProvider.avatar}
            alt={currentProvider.name}
            className="w-20 h-20 rounded-2xl object-cover border-2 border-orange-500 shadow-md"
          />
          <div>
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <h2 className="text-xl font-bold">{currentProvider.name}</h2>
              <span className="px-2.5 py-0.5 text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> {t.verifiedPro}
              </span>
            </div>
            <p className="text-sm text-slate-300 mt-0.5">{t.governorates[currentProvider.governorate]} • {t.categories[currentProvider.categories[0]]}</p>
            <p className="text-xs text-orange-400 font-tabular mt-1">{currentProvider.phone}</p>
          </div>
        </div>

        {/* Wallet & Top Up Card */}
        <div className="flex items-center gap-4 bg-slate-900/90 p-4 rounded-2xl border border-slate-700">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-12 h-12 rounded-xl bg-orange-600/20 text-orange-400 border border-orange-500/30 flex items-center justify-center">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 block">{t.walletBalance}</span>
              <span className="text-xl font-extrabold text-white font-tabular">{currentProvider.walletBalanceTND.toFixed(2)} {t.tndCurrency}</span>
            </div>
          </div>
          <button
            onClick={() => setIsTopUpOpen(true)}
            className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-orange-600/30 transition-all flex items-center gap-1.5"
          >
            <CreditCard className="w-4 h-4" />
            <span>{t.rechargeWallet}</span>
          </button>
        </div>
      </div>

      {warningMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-sm font-bold flex items-center justify-between">
          <span>{warningMsg}</span>
          <button onClick={() => setIsTopUpOpen(true)} className="px-3 py-1 bg-red-600 text-white text-xs rounded-lg">
            {t.rechargeWallet}
          </button>
        </div>
      )}

      {/* MY ACCEPTED & ACTIVE JOBS SECTION (Phone Revealed + 2-Hour Report) */}
      {myAcceptedJobs.length > 0 && (
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>{language === 'ar' ? 'الأشغال المقبولة وقيد التنفيذ' : 'Mes Chantiers Acceptés & En Cours'}</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {language === 'ar' ? 'تم كشف رقم هاتف الزبون بعد خصم رسوم القبول. تواصل معه فوراً.' : 'Numéro du client débloqué après déduction des frais.'}
              </p>
            </div>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full">
              {myAcceptedJobs.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {myAcceptedJobs.map(job => (
              <div key={job.id} className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-orange-600 font-tabular">#{job.id}</span>
                  <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                    job.status === 'disputed_cancellation' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {t.statuses[job.status]}
                  </span>
                </div>

                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-base">{job.customerName}</span>
                    {/* Phone Reveal Gate: Customer phone is revealed here! */}
                    <a
                      href={`tel:${job.customerPhone}`}
                      className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm hover:bg-emerald-700 transition-all font-tabular"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{job.customerPhone}</span>
                    </a>
                  </div>
                  <p className="text-slate-500 text-xs flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-orange-600" />
                    <span>{job.address} ({t.governorates[job.governorate]})</span>
                  </p>
                  <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">{job.description}</p>
                </div>

                {/* Anti-Fraud 2-Hour Report Button & Status Progression */}
                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  {job.status !== 'completed' && job.status !== 'disputed_cancellation' && (
                    <button
                      onClick={() => onReportNoShow(job.id)}
                      className="text-[11px] font-bold text-red-600 hover:text-red-700 underline flex items-center gap-1"
                      title={language === 'ar' ? 'الإبلاغ متاح فقط خلال ساعتين من القبول' : 'Disponible sous 2 heures'}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t.reportNoShow}</span>
                    </button>
                  )}

                  <div className="flex items-center gap-2">
                    {job.status === 'accepted' && (
                      <button
                        onClick={() => onUpdateOrderStatus(job.id, 'in_progress')}
                        className="px-3 py-1.5 rounded-xl bg-orange-600 text-white text-xs font-bold shadow-sm"
                      >
                        {language === 'ar' ? 'بدء العمل' : 'En cours'}
                      </button>
                    )}
                    {job.status === 'in_progress' && (
                      <button
                        onClick={() => onUpdateOrderStatus(job.id, 'completed')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm"
                      >
                        {language === 'ar' ? 'تم الإنجاز' : 'Terminé'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Incoming Leads Feed */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">{t.myLeads}</h2>
            <p className="text-sm text-slate-500 mt-1">
              {language === 'ar' ? 'الطلبات المتاحة في ولايتك مع خصم رسوم القبول الفوري' : 'Chantiers disponibles dans votre zone'}
            </p>
          </div>
        </div>

        {incomingLeads.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 text-slate-500">
            <Briefcase className="w-12 h-12 mx-auto text-slate-300 mb-3" />
            <p className="font-bold text-base">{language === 'ar' ? 'لا توجد طلبات جديدة في منطقتك حالياً' : 'Aucune nouvelle demande dans votre zone pour le moment'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {incomingLeads.map(lead => (
              <div key={lead.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-orange-600 font-tabular">#{lead.id}</span>
                  <span className="px-2.5 py-1 text-xs font-bold bg-amber-100 text-amber-800 rounded-full">
                    {t.categories[lead.categoryId]}
                  </span>
                </div>

                <div className="space-y-1 text-sm">
                  <p className="text-slate-800 font-bold">{lead.customerName}</p>
                  <p className="text-slate-500 text-xs flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-orange-600" />
                    <span>{lead.address} ({t.governorates[lead.governorate]})</span>
                  </p>
                  <p className="text-slate-700 mt-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">{lead.description}</p>
                  
                  {/* Acceptance Fee & Phone Reveal Notice */}
                  <div className="pt-2 flex items-center justify-between text-xs font-bold text-slate-600">
                    <span>{t.acceptanceFeeLabel} <strong className="text-orange-600 font-tabular">{lead.acceptanceFeeTND || 3.00} {t.tndCurrency}</strong></span>
                    <span className="text-slate-400 font-normal">{language === 'ar' ? 'رقم الهاتف مخفي حتى القبول' : 'Téléphone masqué avant acceptation'}</span>
                  </div>
                </div>

                {/* ETA Selector & Accept Button */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <select
                    value={etaSelection[lead.id] || 30}
                    onChange={(e) => setEtaSelection(prev => ({ ...prev, [lead.id]: Number(e.target.value) }))}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium"
                  >
                    <option value={15}>ETA: 15 min</option>
                    <option value={30}>ETA: 30 min</option>
                    <option value={60}>ETA: 1h</option>
                  </select>

                  <button
                    onClick={() => handleAcceptLeadWithBalanceCheck(lead, etaSelection[lead.id] || 30)}
                    className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-lg shadow-orange-600/30 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.acceptLead} ({lead.acceptanceFeeTND || 3.00} {t.tndCurrency})</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Wallet Transaction History */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <History className="w-5 h-5 text-orange-600" />
          <h3 className="font-bold text-lg text-slate-900">{language === 'ar' ? 'سجل المعاملات وحركات المحفظة' : 'Historique des transactions du portefeuille'}</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {transactions.map(tx => (
            <div key={tx.id} className="py-3 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-slate-800 block text-sm">
                  {tx.type === 'welcome_bonus' && (language === 'ar' ? 'هدية رصيد ترحيبي' : 'Bonus de bienvenue')}
                  {tx.type === 'lead_fee' && (language === 'ar' ? `رسوم قبول طلب ${tx.referenceCode || ''}` : `Frais d'acceptation ${tx.referenceCode || ''}`)}
                  {tx.type === 'topup_gateway' && (language === 'ar' ? 'شحن فوري عبر بوابة دفع' : 'Recharge par carte / passerelle')}
                  {tx.type === 'topup_transfer' && (language === 'ar' ? 'شحن عبر D17 / تحويل بنكي' : 'Recharge D17 / Virement')}
                  {tx.type === 'fee_refund' && (language === 'ar' ? 'استرجاع رسوم الإلغاء' : 'Remboursement de frais')}
                </span>
                <span className="text-slate-400 font-tabular">{tx.createdAt.split('T')[0]}</span>
              </div>
              <span className={`font-bold font-tabular text-sm ${
                tx.type === 'lead_fee' ? 'text-red-600' : 'text-emerald-600'
              }`}>
                {tx.type === 'lead_fee' ? '-' : '+'}{tx.amountTND.toFixed(2)} {t.tndCurrency}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* AI Quote & Translation Helper */}
      <section className="bg-gradient-to-r from-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-indigo-500/30 space-y-6">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5 text-indigo-300 animate-pulse" />
          </div>
          <div>
            <h3 className="font-bold text-lg">{language === 'ar' ? 'مساعد صياغة وعروض الأسعار الذكي' : 'Assistant Devis & Traduction Pro'}</h3>
            <p className="text-xs text-indigo-300">{language === 'ar' ? 'صغ عروض الأسعار والمراسلات باللغتين العربية والفرنسية بضغطة زر' : 'Rédigez vos devis et messages en arabe et français instantanément'}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">
              {language === 'ar' ? 'اكتب الملاحظات أو البنود بالعامية أو الفرنسية' : 'Notes ou détails du devis'}
            </label>
            <textarea
              rows={3}
              value={quoteNotes}
              onChange={(e) => setQuoteNotes(e.target.value)}
              placeholder={language === 'ar' ? 'مثال: تركيب أنابيب معزولة وضمان سنة كاملة...' : 'Ex: Installation tuyaux isolés avec garantie 1 an...'}
              className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            ></textarea>
            <button
              type="button"
              onClick={handleTranslateQuote}
              disabled={isTranslating || !quoteNotes.trim()}
              className="mt-3 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md disabled:opacity-50"
            >
              {isTranslating ? 'جاري الصياغة والترجمة...' : (language === 'ar' ? 'صياغة وترجمة احترافية بالذكاء الاصطناعي' : 'Traduire & Formater Pro')}
            </button>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-xl border border-indigo-500/25 flex flex-col justify-between">
            <div>
              <span className="text-xs text-indigo-300 font-bold block mb-2">{language === 'ar' ? 'النتيجة المهنية المعتمدة:' : 'Résultat professionnel :'}</span>
              <p className="text-xs text-slate-200 whitespace-pre-wrap">{translatedQuote || (language === 'ar' ? 'ستظهر هنا الصياغة الاحترافية الجاهزة للإرسال للزبون.' : 'Le texte formaté apparaîtra ici.')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Portfolio Gallery */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">{t.portfolioGallery}</h2>
            <p className="text-sm text-slate-500 mt-1">{language === 'ar' ? 'اعرض صور أعمالك السابقة لتعزيز ثقة الزبائن' : 'Présentez vos réalisations pour inspirer confiance'}</p>
          </div>
          <button className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5">
            <Upload className="w-4 h-4" />
            <span>{t.uploadWork}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {currentProvider.portfolio.map(item => (
            <div key={item.id} className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm group">
              <div className="h-48 overflow-hidden relative">
                <img src={item.image} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300" />
              </div>
              <div className="p-4">
                <h4 className="font-bold text-sm text-slate-900">{item.title}</h4>
                <span className="text-xs text-slate-400 font-tabular mt-1 block">{item.date}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TopUp Modal */}
      {isTopUpOpen && (
        <TopUpModal
          language={language}
          provider={currentProvider}
          onClose={() => setIsTopUpOpen(false)}
          onTopUpSubmitted={handleTopUpSubmitted}
        />
      )}

      {/* Auth Modal */}
      {isAuthOpen && (
        <ProviderAuthModal
          language={language}
          defaultWelcomeBonus={defaultWelcomeBonus}
          onClose={() => setIsAuthOpen(false)}
          onLoginSuccess={(prov) => {
            setCurrentProvider(prov);
            setIsAuthOpen(false);
          }}
        />
      )}

    </div>
  );
};
