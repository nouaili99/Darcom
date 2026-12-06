import React, { useState, useEffect, useCallback } from 'react';
import { Language } from '../types/marketplace';
import {
  auth,
  googleProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from '../firebase';
import {
  AUTHORIZED_ADMIN_EMAIL,
  fetchAdminVisitorAnalytics,
  isAuthorizedAdminUser,
  VisitDeviceType,
  VisitorAnalyticsSummary,
  VisitPage,
  VisitSource,
} from '../utils/visitorAnalytics';
import {
  BarChart3,
  Users,
  CalendarDays,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  RefreshCw,
  ShieldCheck,
  LogIn,
  LogOut,
  TrendingUp,
  Clock,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';

interface AdminVisitorStatsSectionProps {
  language: Language;
}

const SOURCE_META: Record<
  VisitSource,
  { ar: string; fr: string; barClass: string; badgeClass: string }
> = {
  facebook: {
    ar: 'فيسبوك (Facebook)',
    fr: 'Facebook',
    barClass: 'bg-[#1877F2]',
    badgeClass: 'bg-blue-50 text-[#1877F2] border-blue-200',
  },
  whatsapp: {
    ar: 'واتساب (WhatsApp)',
    fr: 'WhatsApp',
    barClass: 'bg-[#25D366]',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  bitly: {
    ar: 'الرابط المختصر للمنصة',
    fr: 'Lien court officiel',
    barClass: 'bg-orange-500',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  direct: {
    ar: 'دخول مباشر للمنصة',
    fr: 'Accès direct',
    barClass: 'bg-[#0284C7]',
    badgeClass: 'bg-sky-50 text-[#0284C7] border-sky-200',
  },
  telegram: {
    ar: 'تيليغرام (Telegram)',
    fr: 'Telegram',
    barClass: 'bg-[#0088cc]',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  instagram: {
    ar: 'إنستغرام (Instagram)',
    fr: 'Instagram',
    barClass: 'bg-pink-500',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
  },
  tiktok: {
    ar: 'تيك توك (TikTok)',
    fr: 'TikTok',
    barClass: 'bg-slate-900',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  google: {
    ar: 'بحث غوغل (Google)',
    fr: 'Google',
    barClass: 'bg-amber-500',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  x: {
    ar: 'منصة إكس (X)',
    fr: 'X (Twitter)',
    barClass: 'bg-slate-700',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  other: {
    ar: 'مصادر أخرى',
    fr: 'Autres sources',
    barClass: 'bg-violet-500',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
};

const PAGE_LABELS: Record<VisitPage, { ar: string; fr: string }> = {
  home: { ar: 'الصفحة الرئيسية', fr: 'Accueil' },
  promo: { ar: 'صفحة الإعلان الترويجية', fr: 'Page Promo' },
  customer: { ar: 'فضاء الحرفاء والزبائن', fr: 'Espace Clients' },
  provider: { ar: 'بوابة الحرفيين', fr: 'Portail Pros' },
  admin: { ar: 'الإدارة', fr: 'Admin' },
};

export const AdminVisitorStatsSection: React.FC<AdminVisitorStatsSectionProps> = ({
  language,
}) => {
  const isRtl = language === 'ar';
  const [firebaseUser, setFirebaseUser] = useState<User | null>(() => auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [summary, setSummary] = useState<VisitorAnalyticsSummary | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isAuthorized = isAuthorizedAdminUser(
    firebaseUser?.email,
    firebaseUser?.emailVerified
  );

  const loadAnalytics = useCallback(async () => {
    if (!authReady || !isAuthorized) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchAdminVisitorAnalytics();
      setSummary(data);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      setErrorMsg(
        isRtl
          ? 'تعذر تحميل إحصائيات الزوار حالياً. تأكد من اتصالك وصلاحية حساب الإدارة.'
          : `Impossible de charger les statistiques : ${raw}`
      );
    } finally {
      setIsLoading(false);
    }
  }, [authReady, isAuthorized, isRtl]);

  useEffect(() => {
    if (authReady && isAuthorized) {
      void loadAnalytics();
    }
  }, [authReady, isAuthorized, loadAnalytics]);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(
          isRtl
            ? 'تعذر تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.'
            : 'Erreur lors de la connexion Google.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setSummary(null);
    } finally {
      setAuthBusy(false);
    }
  };

  const sourceEntries = summary
    ? (Object.entries(summary.bySource) as Array<[VisitSource, number]>)
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1])
    : [];

  const totalRecent = summary
    ? Object.values(summary.byDevice).reduce((acc, val) => acc + val, 0)
    : 0;
  const maxDayCount = summary
    ? Math.max(1, ...summary.last7Days.map((d) => d.count))
    : 1;

  return (
    <section className="bg-white rounded-3xl p-6 sm:p-8 border border-sky-200 shadow-sm space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284C7] to-emerald-500 text-white flex items-center justify-center shadow-md shadow-sky-600/20 flex-shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-slate-900">
              {isRtl
                ? 'إحصائيات زوار المنصة المباشرة (مساحة الإدارة)'
                : 'Statistiques Réelles des Visiteurs (Espace Admin)'}
            </h3>
            <p className="text-xs text-slate-600">
              {isRtl
                ? 'متابعة حقيقية لعدد الزوار من جميع الهواتف والأجهزة، مصادر الزيارات (فيسبوك، واتساب، الرابط المختصر)، والأيام السبعة الأخيرة.'
                : 'Suivi réel multi-appareils des visites, sources de trafic (Facebook, WhatsApp, Lien court) et tendance sur 7 jours.'}
            </p>
          </div>
        </div>

        {isAuthorized && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void loadAnalytics()}
              className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isRtl ? 'تحديث الإحصائيات' : 'Actualiser'}</span>
            </button>
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleSignOut()}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title={firebaseUser?.email || ''}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isRtl ? 'تبديل الحساب' : 'Déconnexion'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Auth Gate for Reading Persistent Cloud Visitor Data */}
      {!authReady ? (
        <div className="p-8 text-center text-xs text-slate-500">
          {isRtl ? 'جاري التحقق من الاتصال بقاعدة البيانات...' : 'Vérification de la connexion...'}
        </div>
      ) : !firebaseUser ? (
        <div className="bg-gradient-to-br from-sky-50 to-slate-50 rounded-2xl p-6 border border-sky-200 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#0284C7] text-white flex items-center justify-center mx-auto shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="max-w-lg mx-auto space-y-1.5">
            <h4 className="font-extrabold text-base text-slate-900">
              {isRtl
                ? 'تسجيل دخول مدير المنصة لعرض إحصائيات الزوار السحابية'
                : 'Connexion Admin Google pour consulter les statistiques'}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isRtl
                ? `لحماية خصوصية بيانات الزيارات، يُسمح فقط لحساب الإدارة (${AUTHORIZED_ADMIN_EMAIL}) بقراءة سجل الزوار المسجل من جميع الأجهزة.`
                : `Pour protéger les données, seul le compte administrateur (${AUTHORIZED_ADMIN_EMAIL}) peut lire les visites enregistrées.`}
            </p>
          </div>
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void handleGoogleSignIn()}
            className="px-6 py-3 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-md transition-all disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>
              {authBusy
                ? isRtl
                  ? 'جاري فتح نافذة Google...'
                  : 'Connexion...'
                : isRtl
                  ? 'الدخول بحساب Google لعرض الإحصائيات'
                  : 'Se connecter avec Google'}
            </span>
          </button>
        </div>
      ) : !isAuthorized ? (
        <div className="bg-amber-50 rounded-2xl p-5 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-extrabold text-amber-900">
                {isRtl
                  ? `الحساب الحالي (${firebaseUser.email}) غير مخوّل لقراءة إحصائيات الإدارة.`
                  : `Le compte (${firebaseUser.email}) n’est pas autorisé.`}
              </p>
              <p className="text-amber-800">
                {isRtl
                  ? `يرجى تسجيل الدخول باستخدام الحساب المعتمد: ${AUTHORIZED_ADMIN_EMAIL}`
                  : `Veuillez vous connecter avec : ${AUTHORIZED_ADMIN_EMAIL}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void handleGoogleSignOut()}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer self-start sm:self-auto"
          >
            {isRtl ? 'تغيير حساب Google' : 'Changer de compte'}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {errorMsg && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Top 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-sky-50/70 rounded-2xl p-4 border border-sky-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-sky-800 block">
                  {isRtl ? 'إجمالي الزيارات' : 'Visites totales'}
                </span>
                <span className="text-2xl font-extrabold text-slate-900 font-tabular mt-1 block">
                  {summary ? summary.totalVisits.toLocaleString() : '—'}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#0284C7] text-white flex items-center justify-center">
                <Globe className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-emerald-50/70 rounded-2xl p-4 border border-emerald-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-emerald-800 block">
                  {isRtl ? 'زيارات اليوم' : 'Aujourd’hui'}
                </span>
                <span className="text-2xl font-extrabold text-emerald-700 font-tabular mt-1 block">
                  {summary ? summary.todayVisits.toLocaleString() : '—'}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                <CalendarDays className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-orange-50/70 rounded-2xl p-4 border border-orange-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-orange-800 block">
                  {isRtl ? 'زوار فريدون (آخر 200)' : 'Visiteurs uniques'}
                </span>
                <span className="text-2xl font-extrabold text-orange-700 font-tabular mt-1 block">
                  {summary ? summary.uniqueVisitorsRecent.toLocaleString() : '—'}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-violet-50/70 rounded-2xl p-4 border border-violet-200 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-violet-800 block">
                  {isRtl ? 'من الإعلانات والروابط' : 'Via Pubs & Liens'}
                </span>
                <span className="text-2xl font-extrabold text-violet-700 font-tabular mt-1 block">
                  {summary ? summary.promoOrSocialVisitsRecent.toLocaleString() : '—'}
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>
          </div>

          {summary && summary.totalVisits === 0 ? (
            <div className="bg-slate-50 rounded-2xl p-8 text-center border border-slate-200 space-y-2">
              <TrendingUp className="w-8 h-8 text-[#0284C7] mx-auto" />
              <p className="text-sm font-extrabold text-slate-800">
                {isRtl
                  ? 'تم تفعيل التتبع السحابي بنجاح — بانتظار تسجيل أول الزيارات!'
                  : 'Suivi activé — en attente des premières visites !'}
              </p>
              <p className="text-xs text-slate-500">
                {isRtl
                  ? 'كل شخص يفتح المنصة أو رابط الإعلان من أي هاتف أو حاسوب سيظهر هنا تلقائياً مع مصدر الزيارة.'
                  : 'Chaque visite depuis mobile ou ordinateur apparaîtra ici avec sa source.'}
              </p>
            </div>
          ) : (
            summary && (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Traffic Sources Breakdown */}
                  <div className="lg:col-span-6 bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
                    <h4 className="text-sm font-extrabold text-slate-900">
                      {isRtl
                        ? 'مصادر الزيارات (من أين دخل الزوار؟)'
                        : 'Sources de trafic (d’où viennent les visiteurs ?)'}
                    </h4>

                    <div className="space-y-3">
                      {sourceEntries.map(([source, count]) => {
                        const meta = SOURCE_META[source] || SOURCE_META.other;
                        const pct = totalRecent > 0 ? Math.round((count / totalRecent) * 100) : 0;
                        return (
                          <div key={source} className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span className="text-slate-800">
                                {isRtl ? meta.ar : meta.fr}
                              </span>
                              <span className="font-tabular text-slate-700">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${meta.barClass}`}
                                style={{ width: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 7-Day Trend + Devices + Pages */}
                  <div className="lg:col-span-6 space-y-4">
                    {/* 7-Day Chart */}
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3">
                      <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-[#0284C7]" />
                        <span>{isRtl ? 'الزيارات خلال آخر 7 أيام' : 'Visites des 7 derniers jours'}</span>
                      </h4>
                      <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                        {summary.last7Days.map((day) => {
                          const heightPct = Math.round((day.count / maxDayCount) * 100);
                          return (
                            <div key={day.dateKey} className="flex flex-col items-center gap-1 h-full justify-end">
                              <span className="text-[10px] font-extrabold font-tabular text-slate-700">
                                {day.count}
                              </span>
                              <div className="w-full max-w-[32px] bg-sky-100 rounded-t-lg h-16 flex items-end overflow-hidden">
                                <div
                                  className="w-full bg-[#0284C7] rounded-t-lg transition-all"
                                  style={{ height: `${day.count > 0 ? Math.max(12, heightPct) : 0}%` }}
                                />
                              </div>
                              <span className="text-[10px] font-tabular text-slate-500">
                                {day.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Devices & Languages */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 text-center space-y-1">
                        <Smartphone className="w-4 h-4 text-[#0284C7] mx-auto" />
                        <span className="block text-[11px] font-bold text-slate-600">
                          {isRtl ? 'هاتف' : 'Mobile'}
                        </span>
                        <span className="block text-base font-extrabold text-slate-900 font-tabular">
                          {summary.byDevice.mobile}
                        </span>
                      </div>
                      <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 text-center space-y-1">
                        <Monitor className="w-4 h-4 text-orange-600 mx-auto" />
                        <span className="block text-[11px] font-bold text-slate-600">
                          {isRtl ? 'حاسوب' : 'Desktop'}
                        </span>
                        <span className="block text-base font-extrabold text-slate-900 font-tabular">
                          {summary.byDevice.desktop}
                        </span>
                      </div>
                      <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 text-center space-y-1">
                        <Tablet className="w-4 h-4 text-emerald-600 mx-auto" />
                        <span className="block text-[11px] font-bold text-slate-600">
                          {isRtl ? 'لوحي' : 'Tablette'}
                        </span>
                        <span className="block text-base font-extrabold text-slate-900 font-tabular">
                          {summary.byDevice.tablet}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Visits Log */}
                <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#0284C7]" />
                      <span>
                        {isRtl ? 'آخر الزيارات المسجّلة في المنصة' : 'Dernières visites enregistrées'}
                      </span>
                    </h4>
                    <span className="text-[11px] font-bold text-slate-500">
                      {isRtl
                        ? `العربية: ${summary.byLanguage.ar} • الفرنسية: ${summary.byLanguage.fr}`
                        : `AR : ${summary.byLanguage.ar} • FR : ${summary.byLanguage.fr}`}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200/80 max-h-64 overflow-y-auto bg-white rounded-xl border border-slate-200">
                    {summary.recentVisits.slice(0, 20).map((item) => {
                      const srcMeta = SOURCE_META[item.source] || SOURCE_META.other;
                      const pageMeta = PAGE_LABELS[item.page] || PAGE_LABELS.home;
                      const formattedTime = new Date(item.createdAtMs).toLocaleString(
                        isRtl ? 'ar-TN' : 'fr-FR',
                        {
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        }
                      );
                      return (
                        <div
                          key={item.id}
                          className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-bold ${srcMeta.badgeClass}`}
                            >
                              {isRtl ? srcMeta.ar : srcMeta.fr}
                            </span>
                            <span className="font-semibold text-slate-800">
                              {isRtl ? pageMeta.ar : pageMeta.fr}
                            </span>
                            <span className="text-[11px] text-slate-500 uppercase">
                              {item.deviceType === 'mobile'
                                ? isRtl
                                  ? 'هاتف'
                                  : 'Mobile'
                                : item.deviceType === 'tablet'
                                  ? isRtl
                                    ? 'لوحي'
                                    : 'Tablette'
                                  : isRtl
                                    ? 'حاسوب'
                                    : 'Desktop'}
                              {' • '}
                              {item.language.toUpperCase()}
                            </span>
                          </div>
                          <span className="text-[11px] font-tabular text-slate-500">
                            {formattedTime}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )
          )}
        </div>
      )}
    </section>
  );
};
