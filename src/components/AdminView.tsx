import React, { useState } from 'react';
import { Language, AdminStats, ServiceOrder, TunisianGovernorate } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_ADMIN_STATS } from '../data/mockData';
import { LayoutDashboard, TrendingUp, Users, ShieldCheck, AlertTriangle, CheckCircle2, XCircle, DollarSign, Award, Sparkles, Lock, Copy, Check } from 'lucide-react';

interface AdminViewProps {
  language: Language;
  orders: ServiceOrder[];
  defaultWelcomeBonus: number;
  setDefaultWelcomeBonus: (val: number) => void;
  onLockAdmin?: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  language,
  orders,
  defaultWelcomeBonus,
  setDefaultWelcomeBonus,
  onLockAdmin,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [stats, setStats] = useState<AdminStats>(MOCK_ADMIN_STATS);
  const [verifications, setVerifications] = useState([
    { id: 'ver-1', name: 'سامي الطرابلسي', category: 'سباكة وصحي', governorate: 'صفاقس', phone: '+216 98 777 888' },
    { id: 'ver-2', name: 'شركة البناء الراقي', category: 'مقاولات وبناء', governorate: 'تونس', phone: '+216 71 444 555' }
  ]);

  const [pendingTopups, setPendingTopups] = useState([
    { id: 'top-1', providerName: 'صبري بن علي', amount: 50.00, reference: 'D17-99881', channel: 'D17 / Poste', date: '2026-02-28 11:00' },
    { id: 'top-2', providerName: 'مؤسسة البناء الحديث', amount: 100.00, reference: 'ATB-BIAT-4432', channel: 'Virement', date: '2026-02-28 12:30' }
  ]);

  const [disputedOrders, setDisputedOrders] = useState([
    { id: 'ord-901', providerName: 'أيمن الزغيدي', customerName: 'كمال النايلي', fee: 3.00, reason: 'Client injoignable après acceptation' }
  ]);

  const [bonusInput, setBonusInput] = useState(defaultWelcomeBonus);

  const handleApproveVerification = (id: string) => {
    setVerifications(prev => prev.filter(v => v.id !== id));
  };

  const handleApproveTopup = (id: string) => {
    setPendingTopups(prev => prev.filter(p => p.id !== id));
    setStats(prev => ({ ...prev, pendingTopupsCount: prev.pendingTopupsCount - 1 }));
  };

  const handleResolveDispute = (id: string, action: 'refund' | 'flag') => {
    setDisputedOrders(prev => prev.filter(d => d.id !== id));
    alert(action === 'refund' ? (language === 'ar' ? 'تمت الموافقة على استرجاع الرصيد للمحفظة.' : 'Remboursement approuvé.') : t.flaggedWarning);
  };

  const handleSaveBonusSetting = (e: React.FormEvent) => {
    e.preventDefault();
    setDefaultWelcomeBonus(bonusInput);
    alert(language === 'ar' ? 'تم تحديث قيمة الرصيد الترحيبي بنجاح!' : 'Bonus de bienvenue mis à jour !');
  };

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="space-y-8 pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-extrabold text-slate-900">{t.adminDashboard}</h2>
            <span className="px-2.5 py-0.5 text-xs font-bold bg-amber-500/20 text-amber-700 border border-amber-500/30 rounded-full flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Session Active
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {language === 'ar' ? 'مراقبة العمليات المركزية، النزاعات، وإعدادات الرصيد الترحيبي' : 'Supervision centrale, litiges et paramètres du bonus'}
          </p>
        </div>

        {onLockAdmin && (
          <button
            onClick={onLockAdmin}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-red-600/20 transition-all self-start sm:self-auto cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>{t.adminLockBtn}</span>
          </button>
        )}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">{t.totalGMV}</span>
            <span className="text-2xl font-extrabold text-slate-900 font-tabular mt-1 block">
              {stats.totalGMVTND.toLocaleString()} {t.tndCurrency}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">{t.activeOrders}</span>
            <span className="text-2xl font-extrabold text-slate-900 font-tabular mt-1 block">
              {stats.activeOrdersCount}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <LayoutDashboard className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">{t.registeredPros}</span>
            <span className="text-2xl font-extrabold text-slate-900 font-tabular mt-1 block">
              {stats.registeredProvidersCount}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-bold block">{t.satisfactionRate}</span>
            <span className="text-2xl font-extrabold text-emerald-600 font-tabular mt-1 block">
              {stats.satisfactionRate}%
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Disputed Cancellations & Refund Queue */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">{t.disputesList}</h3>
              <p className="text-xs text-slate-500">{language === 'ar' ? 'مراجعة إلغاءات الحرفيين في أول ساعتين وفحص الشكاوى' : 'Gestion des litiges et annulations'}</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-bold rounded-full">
            {disputedOrders.length}
          </span>
        </div>

        {disputedOrders.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            {language === 'ar' ? 'لا توجد نزاعات أو إلغاءات معلقة.' : 'Aucun litige en attente.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {disputedOrders.map(item => (
              <div key={item.id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">الطلب #{item.id} • الحرفي: {item.providerName}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">الزبون: {item.customerName} • رسوم الخصم: <span className="font-tabular font-bold text-orange-600">{item.fee} TND</span></p>
                  <p className="text-xs text-red-600 font-medium mt-1">{item.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleResolveDispute(item.id, 'refund')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.approveRefund}</span>
                  </button>
                  <button
                    onClick={() => handleResolveDispute(item.id, 'flag')}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center gap-1"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{t.rejectAndFlag}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Welcome Bonus Settings */}
      <section className="bg-gradient-to-r from-indigo-900 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-indigo-500/30 space-y-6">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5 text-indigo-300 animate-pulse" />
          </div>
          <div>
            <h3 className="font-bold text-lg">{language === 'ar' ? 'إعدادات الرصيد الترحيبي التلقائي' : 'Paramètre du Bonus de Bienvenue'}</h3>
            <p className="text-xs text-indigo-300">{language === 'ar' ? 'حدد المبلغ الذي يحصل عليه كل حرفي ومقاول جديد فور تسجيله' : 'Définissez le montant accordé automatiquement aux nouveaux pros'}</p>
          </div>
        </div>

        <form onSubmit={handleSaveBonusSetting} className="flex flex-col sm:flex-row gap-4 items-center bg-slate-800/80 p-4 rounded-2xl border border-indigo-500/25">
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-slate-300 mb-1">{t.defaultWelcomeBonusSetting}</label>
            <input
              type="number"
              step="0.5"
              required
              value={bonusInput}
              onChange={(e) => setBonusInput(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-tabular font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-all whitespace-nowrap"
          >
            {language === 'ar' ? 'حفظ التعديل' : 'Enregistrer'}
          </button>
        </form>

        {/* Tiered Acceptance Fee Schedule Configuration */}
        <div className="pt-4 border-t border-indigo-500/30">
          <h4 className="text-sm font-bold text-slate-200 mb-3">{language === 'ar' ? 'جدول رسوم قبول الطلبات المعتمد (DARCOM Fees)' : 'Grille tarifaire des frais de lead'}</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <span className="text-slate-400 block">{language === 'ar' ? 'صيانة بسيطة' : 'Maintenance simple'}</span>
              <span className="text-base font-extrabold text-orange-400 font-tabular">3.000 د.ت</span>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <span className="text-slate-400 block">{language === 'ar' ? 'صيانة متوسطة / تركيب' : 'Pose / Moyenne'}</span>
              <span className="text-base font-extrabold text-orange-400 font-tabular">5.000 د.ت</span>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <span className="text-slate-400 block">{language === 'ar' ? 'ترميم خفيف' : 'Rénovation légère'}</span>
              <span className="text-base font-extrabold text-orange-400 font-tabular">10.000 د.ت</span>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <span className="text-slate-400 block">{language === 'ar' ? 'معاينة بناء / Devis' : 'Visite Devis BTP'}</span>
              <span className="text-base font-extrabold text-orange-400 font-tabular">15.000 د.ت</span>
            </div>
          </div>
        </div>

        {/* DARCOM Official Accounts Reference with 1-Click Copy */}
        <div className="pt-4 border-t border-indigo-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
          <div>
            <span className="font-bold text-white block">{t.darcomOfficialBeneficiary}</span>
            <span className="text-indigo-300 text-[11px]">{language === 'ar' ? 'الحسابات الرسمية المعتمدة لاستلام مدفوعات الضمان وشحن المحافظ' : 'Comptes officiels pour encaissement séquestre & recharges'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-900/90 px-3 py-1.5 rounded-xl border border-indigo-500/30">
              <span className="text-slate-400 font-medium">RIB:</span>
              <span className="font-mono font-bold text-orange-400">{t.darcomRIB}</span>
              <button
                type="button"
                onClick={() => handleCopyText('rib', t.darcomRIB)}
                className="text-slate-400 hover:text-white p-1"
                title={t.copy}
              >
                {copiedKey === 'rib' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-900/90 px-3 py-1.5 rounded-xl border border-indigo-500/30">
              <span className="text-slate-400 font-medium">D17:</span>
              <span className="font-mono font-bold text-orange-400">{t.darcomD17}</span>
              <button
                type="button"
                onClick={() => handleCopyText('d17', t.darcomD17)}
                className="text-slate-400 hover:text-white p-1"
                title={t.copy}
              >
                {copiedKey === 'd17' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Pending Top-Ups Approval Queue */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">{t.pendingTopups}</h3>
              <p className="text-xs text-slate-500">{language === 'ar' ? 'مراجعة وصلات التحويل البنكي أو بريد التونس (D17) واعتماد الشحن للمحفظة' : 'Vérification des reçus de virement et D17'}</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-orange-100 text-orange-800 text-xs font-bold rounded-full">
            {pendingTopups.length}
          </span>
        </div>

        {pendingTopups.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            {language === 'ar' ? 'لا توجد طلبات شحن معلقة.' : 'Aucune recharge en attente.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingTopups.map(top => (
              <div key={top.id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{top.providerName}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {top.channel} • مرجع: <span className="font-tabular font-bold">{top.reference}</span> • المبلغ: <span className="font-tabular font-bold text-orange-600">{top.amount} {t.tndCurrency}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleApproveTopup(top.id)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.approve}</span>
                  </button>
                  <button
                    onClick={() => handleApproveTopup(top.id)}
                    className="px-4 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs flex items-center gap-1"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{t.reject}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Contractor Verification Queue */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900">{t.pendingVerification}</h3>
              <p className="text-xs text-slate-500">{language === 'ar' ? 'فحص وثائق الهوية والاعتماد المهني للحرفيين والمقاولين الجدد' : 'Vérification des pièces d’identité'}</p>
            </div>
          </div>
          <span className="px-3 py-1 bg-orange-100 text-orange-800 text-xs font-bold rounded-full">
            {verifications.length}
          </span>
        </div>

        {verifications.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">
            {language === 'ar' ? 'لا توجد طلبات اعتماد في انتظار المراجعة حالياً.' : 'Aucune demande en attente.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {verifications.map(item => (
              <div key={item.id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{item.name}</h4>
                  <p className="text-xs text-slate-500 mt-0.5">{item.category} • {t.governorates[item.governorate as TunisianGovernorate]} • <span className="font-tabular">{item.phone}</span></p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleApproveVerification(item.id)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.approve}</span>
                  </button>
                  <button
                    onClick={() => handleApproveVerification(item.id)}
                    className="px-4 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 font-bold text-xs flex items-center gap-1"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{t.reject}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
};
