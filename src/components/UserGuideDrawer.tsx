import React, { useState, useEffect } from 'react';
import { Language, UserRole, CategoryId, ServiceTrack } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_CATEGORIES } from '../data/mockData';
import { PlatformSettings } from '../utils/platformSettings';
import { BackButton } from './BackButton';
import {
  X,
  BookOpen,
  UserCheck,
  Briefcase,
  ShieldCheck,
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  PhoneCall,
  Mail,
  ChevronDown,
  ChevronUp,
  Wrench,
  Building2,
  Wallet,
  Clock,
  Lock,
  Search,
  MessageCircle
} from 'lucide-react';
import { DEFAULT_PLATFORM_SETTINGS, buildWhatsAppHref } from '../utils/platformSettings';

interface UserGuideDrawerProps {
  language: Language;
  currentRole: UserRole;
  sessionKind?: 'guest' | 'customer' | 'provider' | 'admin';
  onClose: () => void;
  onOpenNewOrderModal?: (track: ServiceTrack, categoryId: CategoryId, description?: string) => void;
  onOpenProviderAuth?: () => void;
  platformSettings?: PlatformSettings;
  defaultWelcomeBonus?: number;
}

type GuideTab = 'customer' | 'provider' | 'pricing' | 'faq';

export const UserGuideDrawer: React.FC<UserGuideDrawerProps> = ({
  language,
  currentRole,
  sessionKind = 'guest',
  onClose,
  onOpenNewOrderModal,
  onOpenProviderAuth,
  platformSettings,
  defaultWelcomeBonus = 20,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [activeTab, setActiveTab] = useState<GuideTab>(
    currentRole === 'provider' || sessionKind === 'provider' ? 'provider' : 'customer'
  );
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const customerSteps =
    language === 'ar'
      ? [
          {
            num: '01',
            title: 'اختر الخدمة والولاية',
            desc: 'تصفح أقسام الصيانة السريعة (سباكة، كهرباء، تكييف، دهان) أو مقاولات البناء والترميم، وحدد ولايتك في تونس.',
          },
          {
            num: '02',
            title: 'أرسل تفاصيل الطلب وأكد برمز الهاتف',
            desc: 'اكتب وصفاً واضحاً للمشكل، اختر التوقيت (عاجل خلال ساعة أو موعد محدد)، وأكد الطلب برمز التثبت القصير.',
          },
          {
            num: '03',
            title: 'قبول الحرفي وكشف التواصل المباشر',
            desc: 'عند قبول المهني المعتمد لطلبك وتحديد وقت الوصول (ETA)، يظهر رقم الهاتف وتتبع حالة الطلب لحظياً.',
          },
          {
            num: '04',
            title: 'الدفع الآمن وضمان داركم',
            desc: 'يمكنك الدفع بأمان عبر D17 أو التحويل البنكي أو عند إتمام العمل مع حفظ حقوقك عبر منظومة الضمان والنزاعات.',
          },
        ]
      : [
          {
            num: '01',
            title: 'Choisissez le service et le gouvernorat',
            desc: 'Parcourez la maintenance rapide (plomberie, électricité, clim, peinture) ou les travaux & rénovation dans votre gouvernorat.',
          },
          {
            num: '02',
            title: 'Décrivez le besoin et validez par SMS',
            desc: 'Rédigez les détails, sélectionnez le créneau (urgent sous 1h ou planifié) et confirmez votre numéro par code de validation.',
          },
          {
            num: '03',
            title: 'Prise en charge & suivi en direct',
            desc: 'Dès qu’un professionnel vérifié accepte avec son délai d’arrivée (ETA), les coordonnées sont débloquées et le suivi s’active.',
          },
          {
            num: '04',
            title: 'Paiement sécurisé sous garantie DARCOM',
            desc: 'Réglez en toute confiance via D17, virement bancaire ou après validation du chantier avec protection anti-litige.',
          },
        ];

  const providerSteps =
    language === 'ar'
      ? [
          {
            num: '01',
            title: 'أنشئ حسابك المهني واحصل على الرصيد الترحيبي',
            desc: `سجل برقم هاتفك التونسي (8 أرقام) واختر اختصاصاتك لتتحصل آلياً على ${defaultWelcomeBonus.toFixed(0)} د.ت رصيداً ترحيبياً لقبول أولى الطلبات.`,
          },
          {
            num: '02',
            title: 'استقبل الطلبات القريبة من ولايتك',
            desc: 'تظهر لك الطلبات المتاحة في ولايتك مع تفاصيل العطل ورسوم القبول. حدد مدة الوصول المتوقعة (ETA) واضغط قبول لكشف رقم الزبون.',
          },
          {
            num: '03',
            title: 'حماية حقوقك ضد الإلغاء الوهمي',
            desc: 'في حال عدم رد الزبون أو إلغائه خلال ساعتين، يمكنك التبليغ مباشرة من لوحة المحترف لاسترجاع رسوم القبول إلى محفظتك.',
          },
          {
            num: '04',
            title: 'شحن المحفظة والترويج لخدماتك',
            desc: 'اشحن رصيدك عبر D17 أو التحويل البنكي أو بوابات الدفع، أضف صور أعمالك المنجزة، واستخدم أزرار النشر على الشبكات الاجتماعية.',
          },
        ]
      : [
          {
            num: '01',
            title: 'Créez votre compte Pro et activez le bonus',
            desc: `Inscrivez-vous avec votre numéro tunisien (8 chiffres) et recevez automatiquement ${defaultWelcomeBonus.toFixed(0)} TND de crédit de bienvenue.`,
          },
          {
            num: '02',
            title: 'Acceptez les chantiers dans votre zone',
            desc: 'Consultez les demandes de votre gouvernorat, choisissez votre ETA et acceptez le chantier pour débloquer le numéro du client.',
          },
          {
            num: '03',
            title: 'Protection contre les annulations',
            desc: 'Si le client est injoignable ou annule sous 2h, signalez-le depuis votre espace Pro pour demander le remboursement des frais.',
          },
          {
            num: '04',
            title: 'Rechargement & mise en avant',
            desc: 'Rechargez votre portefeuille via D17, virement ou carte, publiez vos réalisations et partagez votre profil sur les réseaux sociaux.',
          },
        ];

  const faqItems =
    language === 'ar'
      ? [
          {
            q: 'ما الفرق بين مسار الصيانة السريعة ومسار المقاولات والبناء؟',
            a: 'مسار الصيانة السريعة يخص الأعطال اليومية (سباكة، كهرباء، تكييف، دهان وزليج) ويعرض نطاق سعر تقديري فوري بالدينار التونسي. أما مسار المقاولات فيشمل البناء، العزل، الترميم والديكور مع معاينة ميدانية وتقديم عرض سعر مفصل (Devis).',
          },
          {
            q: 'متى يظهر رقم هاتف الحريف أو الحرفي؟',
            a: 'تُحفظ الخصوصية عبر بوابة كشف الهاتف: لا يظهر الرقم إلا بعد قبول الحرفي للطلب وتأكيد الإسناد، ما يحفظ جدية المواعيد وحقوق الطرفين.',
          },
          {
            q: 'كيف يتم الدفع على منصة داركم؟',
            a: 'يمكن للحريف الدفع عبر التحويل البريدي D17 أو التحويل البنكي (RIB) المسجل في المنصة، كما يشحن المهنيون محافظهم عبر Konnect / Flouci / ClicToPay أو التحويل مع رفع وصل الدفع.',
          },
          {
            q: 'ماذا لو تعذّر التواصل أو ألغي الطلب بعد القبول؟',
            a: 'يمكن للحرفي الإبلاغ عن عدم تواصل الزبون خلال ساعتين، ويتم إرسال تأكيد سريع للزبون لحسم الحالة؛ عند ثبوت الإلغاء تُسترجع رسوم القبول إلى محفظة الحرفي.',
          },
          {
            q: 'كيف أستخدم داركم كتطبيق على الهاتف؟',
            a: 'منصة داركم مهيأة كتطبيق ويب تقدمي (PWA)؛ اضغط على زر "تثبيت التطبيق" في الشريط العلوي أو اختر "إضافة إلى الشاشة الرئيسية" من متصفح الهاتف.',
          },
        ]
      : [
          {
            q: 'Quelle différence entre Maintenance rapide et Construction & Devis ?',
            a: 'La Maintenance rapide concerne les dépannages (plomberie, électricité, clim, peinture) avec une fourchette estimative en TND. La Construction couvre le gros œuvre, l’étanchéité et la rénovation avec visite technique gratuite et devis.',
          },
          {
            q: 'Quand le numéro de téléphone est-il affiché ?',
            a: 'Le numéro reste protégé jusqu’à l’acceptation officielle du chantier par le professionnel, garantissant le sérieux de la mise en relation.',
          },
          {
            q: 'Quels moyens de paiement sont disponibles en Tunisie ?',
            a: 'D17, virement bancaire (RIB officiel affiché lors du paiement) et passerelles tunisiennes (Konnect / Flouci / ClicToPay) pour le rechargement Pro.',
          },
          {
            q: 'Comment fonctionne la protection en cas d’annulation ?',
            a: 'Le pro peut signaler un client injoignable sous 2h. Le client confirme en un clic et l’administration valide le remboursement des frais de lead si l’annulation est confirmée.',
          },
          {
            q: 'Puis-je installer DARCOM sur mon téléphone ?',
            a: 'Oui ! DARCOM est une application PWA installable. Cliquez sur le bouton « Installer l’application » en haut ou sur « Ajouter à l’écran d’accueil » dans votre navigateur.',
          },
        ];

  const filteredFaqs = faqItems.filter(
    (item) =>
      !searchFilter.trim() ||
      item.q.toLowerCase().includes(searchFilter.toLowerCase()) ||
      item.a.toLowerCase().includes(searchFilter.toLowerCase())
  );

  const filteredCategories = MOCK_CATEGORIES.filter(
    (cat) =>
      !searchFilter.trim() ||
      cat.name[language].toLowerCase().includes(searchFilter.toLowerCase()) ||
      cat.description[language].toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden animate-fade-in">
      <div
        className="bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-3xl h-[90vh] sm:h-[680px] flex flex-col border border-slate-200 overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="bg-[#0284C7] text-white px-5 sm:px-6 py-4 flex items-center justify-between border-b border-sky-400/30 shadow-md">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-600/30">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-white tracking-tight">
                {t.guideDrawerTitle}
              </h3>
              <p className="text-xs text-slate-400">
                {language === 'ar'
                  ? 'كل ما تحتاج معرفته لاستخدام منصة داركم في تونس خطوة بخطوة'
                  : 'Tout savoir pour utiliser la plateforme DARCOM Tunisie pas à pas'}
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
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Quick Search */}
        <div className="bg-slate-100 px-4 sm:px-6 py-3 border-b border-slate-200 space-y-2.5 flex-shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {sessionKind !== 'provider' && (
              <button
                type="button"
                onClick={() => setActiveTab('customer')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'customer'
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-orange-300'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'دليل الزبون' : 'Guide Client'}</span>
              </button>
            )}
            {sessionKind !== 'customer' && (
              <button
                type="button"
                onClick={() => setActiveTab('provider')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'provider'
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:border-orange-300'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'دليل الحرفي والمقاول' : 'Guide Pro'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('pricing')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'pricing'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-orange-300'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'جدول الأسعار والخدمات' : 'Tarifs & Services'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('faq')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'faq'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-orange-300'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'الأسئلة الشائعة والدعم' : 'FAQ & Support'}</span>
            </button>
          </div>

          {(activeTab === 'pricing' || activeTab === 'faq') && (
            <div className="flex items-center bg-white border border-slate-200 rounded-xl px-3 py-1.5">
              <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder={
                  language === 'ar' ? 'ابحث في الدليل أو الخدمات...' : 'Rechercher dans le guide...'
                }
                className="w-full px-2.5 py-1 text-xs bg-transparent focus:outline-none text-slate-800"
              />
              {searchFilter && (
                <button
                  type="button"
                  onClick={() => setSearchFilter('')}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50/70">
          {/* TAB 1: CUSTOMER GUIDE */}
          {activeTab === 'customer' && (
            <div className="space-y-5">
              <div className="bg-gradient-to-r from-[#0284C7] to-[#0369A1] text-white rounded-2xl p-5 shadow-md">
                <h4 className="font-extrabold text-sm sm:text-base mb-1">
                  {language === 'ar'
                    ? 'كيف تطلب خدمة صيانة أو مقاولة في أقل من دقيقة؟'
                    : 'Comment commander un service ou chantier en moins d’une minute ?'}
                </h4>
                <p className="text-xs text-sky-100">
                  {language === 'ar'
                    ? 'تغطي منصة داركم 11 ولاية تونسية مع حرفيين ومقاولين معتمدين وحماية كاملة للضمان.'
                    : 'DARCOM couvre les gouvernorats tunisiens avec des artisans vérifiés et garantie de suivi.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {customerSteps.map((step) => (
                  <div
                    key={step.num}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-orange-100 text-orange-700 font-extrabold text-xs flex items-center justify-center font-tabular">
                        {step.num}
                      </span>
                      <h5 className="font-bold text-sm text-slate-900">{step.title}</h5>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                ))}
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-emerald-900">
                    <strong className="block mb-0.5">
                      {language === 'ar' ? 'نصيحة الضمان والسلامة' : 'Conseil de sécurité & garantie'}
                    </strong>
                    <span>{t.warrantyNotice}</span>
                  </div>
                </div>
                {onOpenNewOrderModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNewOrderModal('estimated_range', 'plumbing', '');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shadow-md cursor-pointer self-start sm:self-center"
                  >
                    <span>{t.requestService}</span>
                    {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: PROVIDER GUIDE */}
          {activeTab === 'provider' && (
            <div className="space-y-5">
              <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="font-extrabold text-sm sm:text-base mb-1">
                    {language === 'ar'
                      ? 'دليل الحرفي والمقاول المعتمد على داركم'
                      : 'Guide Artisan & Entrepreneur DARCOM'}
                  </h4>
                  <p className="text-xs text-orange-100">
                    {language === 'ar'
                      ? `احصل على طلبات حقيقية في ولايتك مع ${defaultWelcomeBonus.toFixed(0)} د.ت رصيد ترحيبي عند التسجيل.`
                      : `Recevez des chantiers qualifiés dans votre région avec ${defaultWelcomeBonus.toFixed(0)} TND de bonus.`}
                  </p>
                </div>
                {onOpenProviderAuth && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProviderAuth();
                    }}
                    className="px-4 py-2 rounded-xl bg-white text-orange-700 hover:bg-orange-50 text-xs font-extrabold whitespace-nowrap shadow-sm cursor-pointer self-start sm:self-center"
                  >
                    {language === 'ar' ? 'فتح بوابة التسجيل' : 'Ouvrir Espace Pro'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {providerSteps.map((step) => (
                  <div
                    key={step.num}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-slate-900 text-white font-extrabold text-xs flex items-center justify-center font-tabular">
                        {step.num}
                      </span>
                      <h5 className="font-bold text-sm text-slate-900">{step.title}</h5>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center gap-2.5">
                  <Wallet className="w-4 h-4 text-orange-600 flex-shrink-0" />
                  <span className="font-semibold text-slate-700">
                    {language === 'ar' ? 'شحن فوري عبر D17 و RIB' : 'Recharge rapide D17 & RIB'}
                  </span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="font-semibold text-slate-700">
                    {language === 'ar' ? 'تحديد وقت الوصول ETA' : 'Délai d’arrivée ETA précis'}
                  </span>
                </div>
                <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex items-center gap-2.5">
                  <Lock className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <span className="font-semibold text-slate-700">
                    {language === 'ar' ? 'استرجاع رسوم الإلغاء المؤكد' : 'Remboursement annulation'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PRICING & SERVICES REFERENCE */}
          {activeTab === 'pricing' && (
            <div className="space-y-3">
              {filteredCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center flex-shrink-0">
                      {cat.track === 'estimated_range' ? (
                        <Wrench className="w-5 h-5" />
                      ) : (
                        <Building2 className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="font-bold text-sm text-slate-900">{cat.name[language]}</h5>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                            cat.track === 'estimated_range'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {cat.track === 'estimated_range'
                            ? language === 'ar'
                              ? 'صيانة سريعة'
                              : 'Maintenance'
                            : language === 'ar'
                            ? 'معاينة و Devis مجاني'
                            : 'Devis sur visite'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{cat.description[language]}</p>
                      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-bold font-tabular">
                        {cat.estimatedBasePriceTND ? (
                          <span className="text-emerald-700">
                            {t.estimatedPrice}: {cat.estimatedBasePriceTND.min} - {cat.estimatedBasePriceTND.max}{' '}
                            {t.tndCurrency}
                          </span>
                        ) : (
                          <span className="text-blue-700">{t.inspectionVisit}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {onOpenNewOrderModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenNewOrderModal(cat.track, cat.id, '');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer self-end sm:self-center"
                    >
                      {cat.track === 'estimated_range' ? t.bookNow : t.requestQuote}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TAB 4: FAQ & SUPPORT */}
          {activeTab === 'faq' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                {filteredFaqs.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={idx}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-start font-bold text-xs sm:text-sm text-slate-900 hover:bg-slate-50 cursor-pointer"
                      >
                        <span>{item.q}</span>
                        {isOpen ? (
                          <ChevronUp className="w-4 h-4 text-orange-600 flex-shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Direct Official Support Card (WhatsApp Primary) */}
              <div className="bg-gradient-to-r from-[#0284C7] to-[#0369A1] text-white rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                  <h5 className="font-bold text-sm">
                    {language === 'ar'
                      ? 'تواصل واستضافة مباشرة مع إدارة داركم عبر واتساب'
                      : 'Support officiel & accueil direct DARCOM sur WhatsApp'}
                  </h5>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <a
                    href={buildWhatsAppHref(
                      platformSettings?.whatsappPhone || DEFAULT_PLATFORM_SETTINGS.whatsappPhone,
                      language === 'ar'
                        ? 'مرحباً إدارة داركم، أود التواصل معكم عبر واتساب.'
                        : 'Bonjour DARCOM, je souhaite vous contacter sur WhatsApp.',
                      language
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold shadow-md transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {language === 'ar'
                        ? `راسلنا على واتساب (${platformSettings?.whatsappPhone || DEFAULT_PLATFORM_SETTINGS.whatsappPhone})`
                        : `WhatsApp Direct (${platformSettings?.whatsappPhone || DEFAULT_PLATFORM_SETTINGS.whatsappPhone})`}
                    </span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
