import React, { useState, useEffect } from 'react';
import { Language, Provider, ServiceOrder, TunisianGovernorate, ServiceTrack, CategoryId } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_CATEGORIES } from '../data/mockData';
import { SafeImage } from './SafeImage';
import { PlatformQRBannerCard } from './PlatformQRBannerCard';
import { BackButton } from './BackButton';
import {
  Search,
  MapPin,
  Wrench,
  Building2,
  BookOpen,
  ShieldCheck,
  Star,
  ArrowRight,
  ArrowLeft,
  Clock,
  Lock,
  AlertTriangle,
  CheckCircle2,
  X,
  ArrowUp,
  Layers,
  Users,
  RotateCcw,
  PlayCircle,
  MessageCircle,
  Zap,
  AirVent,
  Paintbrush,
  Home,
  Hammer,
  Sparkles,
  Trees,
  Flame,
  MessageSquare,
} from 'lucide-react';

import {
  DEFAULT_BRAND_ICON_URL,
  DEFAULT_PLATFORM_SETTINGS,
  buildWhatsAppHref,
  getPublicShareUrl,
} from '../utils/platformSettings';

interface CustomerViewProps {
  language: Language;
  providers?: Provider[];
  onOpenNewOrderModal: (track?: ServiceTrack, categoryId?: CategoryId) => void;
  onOpenOrderTracker: (order: ServiceOrder) => void;
  onOpenPaymentModal: (order: ServiceOrder) => void;
  onCustomerConfirmCancel: (orderId: string) => void;
  onCustomerConfirmAgreement: (orderId: string) => void;
  activeOrders: ServiceOrder[];
  onOpenUserGuide: () => void;
  onOpenPublicPromo?: () => void;
  onOpenProviderAuth?: () => void;
  brandIconUrl?: string;
  whatsappPhone?: string;
  platformShareUrl?: string;
  onOpenShareQR?: () => void;
  canGoBack?: boolean;
  onGoBack?: () => void;
}

export const CustomerView: React.FC<CustomerViewProps> = ({
  language,
  providers,
  onOpenNewOrderModal,
  onOpenOrderTracker,
  onOpenPaymentModal,
  onCustomerConfirmCancel,
  onCustomerConfirmAgreement,
  activeOrders,
  onOpenUserGuide,
  onOpenPublicPromo,
  onOpenProviderAuth,
  brandIconUrl = DEFAULT_BRAND_ICON_URL,
  whatsappPhone = DEFAULT_PLATFORM_SETTINGS.whatsappPhone,
  platformShareUrl,
  onOpenShareQR,
  canGoBack = false,
  onGoBack,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [selectedGov, setSelectedGov] = useState<TunisianGovernorate | 'All'>('All');
  const [selectedTrack, setSelectedTrack] = useState<ServiceTrack | 'All'>('All');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [filterHistory, setFilterHistory] = useState<
    Array<{
      gov: TunisianGovernorate | 'All';
      track: ServiceTrack | 'All';
      category: CategoryId | 'All';
    }>
  >([]);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const governorates: TunisianGovernorate[] = [
    'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Sousse', 'Sfax', 'Bizerte', 'Monastir', 'Mahdia', 'Gabes'
  ];

  const renderCategoryIcon = (catId: CategoryId) => {
    switch (catId) {
      case 'electricity':
        return <Zap className="w-6 h-6" />;
      case 'hvac':
        return <AirVent className="w-6 h-6" />;
      case 'tiling_painting':
        return <Paintbrush className="w-6 h-6" />;
      case 'waterproofing':
        return <ShieldCheck className="w-6 h-6" />;
      case 'carpentry':
        return <Hammer className="w-6 h-6" />;
      case 'metalwork':
        return <Flame className="w-6 h-6" />;
      case 'landscaping':
        return <Trees className="w-6 h-6" />;
      case 'gros_oeuvre':
        return <Building2 className="w-6 h-6" />;
      case 'finition':
        return <Home className="w-6 h-6" />;
      case 'renovation_complete':
        return <Hammer className="w-6 h-6" />;
      case 'interior_design':
        return <Sparkles className="w-6 h-6" />;
      case 'plumbing':
      default:
        return <Wrench className="w-6 h-6" />;
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const pushFilterSnapshot = () => {
    setFilterHistory((prev) => [
      ...prev.slice(-9),
      { gov: selectedGov, track: selectedTrack, category: selectedCategory },
    ]);
  };

  const applyGov = (gov: TunisianGovernorate | 'All') => {
    if (gov !== selectedGov) pushFilterSnapshot();
    setSelectedGov(gov);
  };

  const applyTrack = (track: ServiceTrack | 'All') => {
    if (track !== selectedTrack) pushFilterSnapshot();
    setSelectedTrack(track);
  };

  const applyCategory = (cat: CategoryId | 'All') => {
    if (cat !== selectedCategory) pushFilterSnapshot();
    setSelectedCategory(cat);
  };

  const resetFilters = () => {
    setFilterHistory([]);
    setSelectedGov('All');
    setSelectedTrack('All');
    setSelectedCategory('All');
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedGov !== 'All' || selectedTrack !== 'All' || selectedCategory !== 'All' || searchQuery.trim() !== '';

  const handleGoBackStep = () => {
    if (filterHistory.length > 0) {
      const prev = filterHistory[filterHistory.length - 1];
      setFilterHistory((h) => h.slice(0, -1));
      setSelectedGov(prev.gov);
      setSelectedTrack(prev.track);
      setSelectedCategory(prev.category);
      return;
    }
    if (hasActiveFilters) {
      resetFilters();
      return;
    }
    if (canGoBack && onGoBack) {
      onGoBack();
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredCategories = MOCK_CATEGORIES.filter(cat => {
    if (selectedTrack !== 'All' && cat.track !== selectedTrack) return false;
    if (selectedCategory !== 'All' && cat.id !== selectedCategory) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        cat.name.ar.toLowerCase().includes(q) ||
        cat.name.fr.toLowerCase().includes(q) ||
        cat.description.ar.toLowerCase().includes(q) ||
        cat.description.fr.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeProvidersList = providers ?? [];

  const filteredProviders = activeProvidersList.filter(prov => {
    if (selectedGov !== 'All' && prov.governorate !== selectedGov) return false;
    if (selectedTrack !== 'All' && prov.track !== selectedTrack) return false;
    if (selectedCategory !== 'All' && !prov.categories.includes(selectedCategory)) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        prov.name.toLowerCase().includes(q) ||
        prov.bio.ar.toLowerCase().includes(q) ||
        prov.bio.fr.toLowerCase().includes(q) ||
        t.governorates[prov.governorate].toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-10 pb-16">
      
      {/* Hero Section with DARCOM Branding */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#0284C7] text-white py-16 px-4 sm:px-6 lg:px-8 rounded-3xl shadow-2xl border border-sky-400/30">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#F59E0B_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="max-w-4xl mx-auto text-center relative z-10 space-y-6">
          
          {/* Logo Badge */}
          <div className="flex items-center justify-center">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white shadow-xl border border-orange-500/30">
              <SafeImage src={brandIconUrl} alt="DARCOM" className="h-11 w-11 object-cover rounded-xl" />
              <div className="text-right rtl:text-right text-slate-900 border-r rtl:border-r-0 rtl:border-l border-slate-200 pr-2.5 rtl:pr-0 rtl:pl-2.5">
                <span className="font-extrabold text-sm block">داركم | DARCOM</span>
                <span className="text-[10px] text-orange-600 block">خدمات وحلول بناء في تونس</span>
              </div>
            </div>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white">
            {t.appSubtitle}
          </h1>
          <p className="text-base sm:text-lg text-sky-50 max-w-2xl mx-auto font-medium">
            {t.tagline}
          </p>

          {/* Search & Governorate Filter Bar */}
          <div className="bg-white p-3 rounded-2xl shadow-2xl max-w-3xl w-full mx-auto flex flex-col sm:flex-row gap-3 min-w-0">
            <div className="flex-1 min-w-0 flex items-center px-3 bg-slate-50 rounded-xl border border-slate-200">
              <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-w-0 px-3 py-3 bg-transparent focus:outline-none text-sm text-slate-800 placeholder-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-200 transition-colors cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            
            <select
              value={selectedGov}
              onChange={(e) => applyGov(e.target.value as any)}
              className="w-full sm:w-auto px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="All">{language === 'ar' ? 'كل الولايات (تونس)' : 'Tous les gouvernorats'}</option>
              {governorates.map(gov => (
                <option key={gov} value={gov}>{t.governorates[gov]}</option>
              ))}
            </select>

            <button
              onClick={() => onOpenNewOrderModal('estimated_range', 'plumbing')}
              className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-lg shadow-orange-600/30 transition-all flex items-center justify-center gap-2 flex-shrink-0 cursor-pointer"
            >
              <span>{t.requestService}</span>
            </button>
          </div>

          {/* Quick User Guide & Promo Video Links */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2">
            <span className="text-xs text-sky-50 font-medium">
              {language === 'ar'
                ? 'تريد معرفة خطوات الطلب، الأسعار التقديرية، أو ضمان داركم؟'
                : 'Besoin d’aide pour commander ou consulter les tarifs ?'}
            </span>
            <button
              type="button"
              onClick={onOpenUserGuide}
              className="text-xs font-extrabold text-amber-200 hover:text-white underline flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'افتح دليل المستخدم' : 'Ouvrir le guide'}</span>
            </button>
            {onOpenPublicPromo && (
              <button
                type="button"
                onClick={onOpenPublicPromo}
                className="text-xs font-extrabold text-white hover:text-amber-200 underline flex items-center gap-1 cursor-pointer"
              >
                <PlayCircle className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {language === 'ar' ? 'شاهد الفيديو الترويجي والعروض' : 'Voir la vidéo & offres'}
                </span>
              </button>
            )}
            <a
              href={buildWhatsAppHref(
                whatsappPhone,
                language === 'ar'
                  ? 'مرحباً، أود التواصل مع إدارة داركم بخصوص استضافة أو طلب خدمة.'
                  : 'Bonjour DARCOM, je souhaite vous contacter sur WhatsApp.',
                language
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold shadow-md transition-colors cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>
                {language === 'ar'
                  ? 'تواصل واستضافة عبر واتساب'
                  : 'Contact & Accueil WhatsApp'}
              </span>
            </a>
          </div>

        </div>
      </section>

      {/* Quick Browse & Section Jump Toolbar */}
      <nav
        aria-label={language === 'ar' ? 'شريط التصفح السريع' : 'Navigation rapide'}
        className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-2.5 shadow-sm flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex flex-wrap items-center gap-2 py-0.5">
          {activeOrders.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToSection('active-orders-section')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'طلباتي النشطة' : 'Mes demandes'}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-tabular">
                {activeOrders.length}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => scrollToSection('services-section')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-orange-600" />
            <span>{language === 'ar' ? 'الأقسام والخدمات' : 'Catégories'}</span>
            <span className="text-[10px] text-slate-500 font-tabular">({filteredCategories.length})</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('providers-section')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            <span>{language === 'ar' ? 'المهنيون المعتمدون' : 'Professionnels'}</span>
            <span className="text-[10px] text-slate-500 font-tabular">({filteredProviders.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {(canGoBack || hasActiveFilters || filterHistory.length > 0) && (
            <BackButton
              language={language}
              onClick={handleGoBackStep}
            />
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? 'إظهار الكل' : 'Réinitialiser'}</span>
            </button>
          )}
        </div>
      </nav>

      {/* Active Orders Widget & Disputed Cancellation Prompts */}
      {activeOrders.length > 0 && (
        <section id="active-orders-section" className="scroll-mt-24 bg-orange-50 border border-orange-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <Clock className="w-5 h-5 text-orange-600" />
              <h3 className="font-bold text-base text-orange-900">
                {language === 'ar' ? 'طلباتك النشطة قيد المتابعة' : 'Vos demandes actives'}
              </h3>
            </div>
            <span className="px-3 py-1 bg-orange-200 text-orange-800 text-xs font-bold rounded-full">
              {activeOrders.length}
            </span>
          </div>

          {/* Anti-Fraud Disputed Cancellation 1-Tap Customer Confirmations */}
          {activeOrders.filter(o => o.status === 'disputed_cancellation').map(order => (
            <div key={'dispute-' + order.id} className="bg-white border-2 border-red-400 rounded-2xl p-5 shadow-md space-y-3">
              <div className="flex items-center gap-2 text-red-600 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <span>{language === 'ar' ? `تأكيد حالة الطلب #${order.id}` : `Confirmation de l'état de la commande #${order.id}`}</span>
              </div>
              <p className="text-xs text-slate-700">
                {language === 'ar' 
                  ? 'أبلغ المحترف عن تعذر التواصل معك أو إلغاء الموعد. الرجاء التأكيد لحفظ حقوقك وضمانك:' 
                  : 'Le professionnel a signalé une annulation. Veuillez confirmer :'}
              </p>
              <p className="text-xs font-bold text-slate-900">{t.disputedCancellationPrompt}</p>
              
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => onCustomerConfirmCancel(order.id)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs"
                >
                  {language === 'ar' ? 'نعم، ألغيت الطلب (استرجاع الرسوم للمحترف)' : 'Oui, commande annulée'}
                </button>
                <button
                  onClick={() => onCustomerConfirmAgreement(order.id)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'لا، تم الاتفاق والعمل جارٍ (حماية الضمان)' : 'Non, nous avons convenu'}</span>
                </button>
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeOrders.map(order => (
              <div
                key={order.id}
                className="bg-white p-5 rounded-2xl border border-orange-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-orange-600 font-tabular">#{order.id}</span>
                    <span className="px-2.5 py-0.5 text-[10px] font-bold bg-orange-100 text-orange-800 rounded-full">
                      {t.statuses[order.status]}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900">{t.categories[order.categoryId]}</h4>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{order.description}</p>
                  {order.photoUrl && (
                    <div className="mt-2.5 h-24 rounded-xl overflow-hidden border border-slate-200">
                      <SafeImage src={order.photoUrl} alt={t.categories[order.categoryId]} className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                  <button
                    onClick={() => onOpenOrderTracker(order)}
                    className="w-full py-2 bg-sky-50 hover:bg-sky-100 text-[#0284C7] border border-sky-200 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'تتبع الطلب والمراسلة الآمنة' : 'Suivre & Messagerie sécurisée'}</span>
                    {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    onClick={() => onOpenPaymentModal(order)}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'الدفع الآمن مع ضمان داركم (D17 / بنك)' : 'Payer sous Garantie DARCOM'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Dual Track Service Categories */}
      <section id="services-section" className="scroll-mt-24 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {language === 'ar' ? 'خدمات الصيانة والإنشاءات في تونس' : 'Services & Travaux en Tunisie'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {language === 'ar' ? 'اختر بين الصيانة الفورية أو مقاولات البناء الكبرى' : 'Choisissez entre maintenance rapide et grands travaux'}
            </p>
          </div>
          
          <div className="flex items-center bg-slate-200 p-1 rounded-xl text-xs font-bold">
            <button
              onClick={() => applyTrack('All')}
              className={`px-3 py-2 rounded-lg transition-all cursor-pointer ${selectedTrack === 'All' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              {language === 'ar' ? 'الكل' : 'Tous'}
            </button>
            <button
              onClick={() => applyTrack('estimated_range')}
              className={`px-3 py-2 rounded-lg transition-all cursor-pointer ${selectedTrack === 'estimated_range' ? 'bg-orange-600 text-white shadow-sm' : 'text-slate-600'}`}
            >
              {language === 'ar' ? 'صيانة سريعة' : 'Maintenance'}
            </button>
            <button
              onClick={() => applyTrack('inspection_quote')}
              className={`px-3 py-2 rounded-lg transition-all cursor-pointer ${selectedTrack === 'inspection_quote' ? 'bg-orange-600 text-white shadow-sm' : 'text-slate-600'}`}
            >
              {language === 'ar' ? 'بناء ومقاولات' : 'Construction'}
            </button>
          </div>
        </div>

        {/* One-Tap Category Quick Filter Strip */}
        <div className="flex flex-wrap items-center gap-2 pb-1">
          <button
            type="button"
            onClick={() => applyCategory('All')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:border-orange-400'
            }`}
          >
            {language === 'ar' ? 'كل التخصصات' : 'Toutes spécialités'}
          </button>
          {MOCK_CATEGORIES.map(cat => (
            <button
              key={'chip-' + cat.id}
              type="button"
              onClick={() => applyCategory(selectedCategory === cat.id ? 'All' : cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-orange-600 text-white border-orange-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-orange-400'
              }`}
            >
              {cat.name[language]}
            </button>
          ))}
        </div>

        {filteredCategories.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-3">
            <p className="text-sm font-bold text-slate-600">
              {language === 'ar' ? 'لا توجد خدمات مطابقة لبحثك حالياً.' : 'Aucun service trouvé pour cette recherche.'}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 bg-orange-600 text-white rounded-xl text-xs font-bold cursor-pointer"
            >
              {language === 'ar' ? 'عرض جميع الخدمات' : 'Afficher tous les services'}
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredCategories.map(cat => (
            <div
              key={cat.id}
              onClick={() => onOpenNewOrderModal(cat.track, cat.id)}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-xl hover:border-orange-500/50 transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-orange-50 group-hover:bg-orange-600 text-orange-600 group-hover:text-white flex items-center justify-center transition-all mb-4 shadow-sm">
                  {renderCategoryIcon(cat.id)}
                </div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-base text-slate-900">{cat.name[language]}</h3>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                    cat.track === 'estimated_range' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {cat.track === 'estimated_range' ? (language === 'ar' ? 'سعر تقديري' : 'Devis auto') : (language === 'ar' ? 'معاينة هندسية' : 'Visite devis')}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">{cat.description[language]}</p>
                {cat.estimatedBasePriceTND && (
                  <div className="text-xs font-bold text-orange-600 font-tabular mb-2">
                    {t.estimatedPrice}: {cat.estimatedBasePriceTND.min} - {cat.estimatedBasePriceTND.max} {t.tndCurrency}
                  </div>
                )}
              </div>
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-700 group-hover:text-orange-600 transition-colors">
                <span>{cat.track === 'estimated_range' ? t.bookNow : t.requestQuote}</span>
                {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </div>
            </div>
          ))}
        </div>
        )}
      </section>

      {/* Verified Providers with 3 Objective KPIs */}
      <section id="providers-section" className="scroll-mt-24 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {language === 'ar' ? 'أبرز الحرفيين والمقاولين المعتمدين' : 'Artisans & Entrepreneurs Vérifiés'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {language === 'ar' ? 'مؤشرات سلوكية موضوعية: سرعة الرد، الالتزام بالموعد، والأشغال المنجزة' : 'KPIs objectifs : réactivité, ponctualité et chantiers réussis'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold self-start sm:self-auto">
            <MapPin className="w-3.5 h-3.5" />
            <span>{selectedGov === 'All' ? (language === 'ar' ? 'كل الولايات' : 'Toute la Tunisie') : t.governorates[selectedGov]}</span>
          </span>
        </div>

        {filteredProviders.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-3">
            <p className="text-sm font-bold text-slate-600">
              {activeProvidersList.length === 0
                ? language === 'ar'
                  ? 'لا يوجد حرفيون مسجّلون متاحون حالياً.'
                  : 'Aucun professionnel inscrit pour le moment.'
                : language === 'ar'
                  ? 'لا يوجد محترفون مطابقون للتصفية الحالية.'
                  : 'Aucun professionnel ne correspond aux filtres sélectionnés.'}
            </p>
            {activeProvidersList.length === 0 ? (
              onOpenProviderAuth && (
                <button
                  type="button"
                  onClick={onOpenProviderAuth}
                  className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-extrabold cursor-pointer shadow-sm"
                >
                  {language === 'ar' ? 'تسجيل كحرفي / مقاول' : 'S’inscrire comme professionnel'}
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 bg-orange-600 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                {language === 'ar' ? 'إعادة ضبط التصفية' : 'Réinitialiser les filtres'}
              </button>
            )}
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredProviders.map(prov => (
            <div
              key={prov.id}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center space-x-4 rtl:space-x-reverse mb-4">
                  <div className="relative">
                    <SafeImage
                      src={prov.avatar}
                      alt={prov.name}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-orange-500 shadow-md"
                    />
                    {prov.isVerified && (
                      <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-white shadow-sm" title="Vérifié">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-900">{prov.name}</h3>
                    <span className="text-xs text-slate-500 font-medium">{t.governorates[prov.governorate]}</span>
                    <div className="flex items-center gap-1 text-amber-500 text-xs font-bold mt-1">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      <span>{prov.kpis.rating}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 mb-4 line-clamp-2">{prov.bio[language]}</p>

                {/* 3 Objective KPIs */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl mb-4 text-center border border-slate-200">
                  <div>
                    <span className="text-[10px] text-slate-400 block">{t.responseSpeed}</span>
                    <span className="text-xs font-bold text-slate-800 font-tabular">{prov.kpis.avgResponseMinutes} min</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">{t.punctuality}</span>
                    <span className="text-xs font-bold text-emerald-600 font-tabular">{prov.kpis.punctualityRate}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">{t.completedJobs}</span>
                    <span className="text-xs font-bold text-orange-600 font-tabular">{prov.kpis.completedJobsCount}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <span
                  className="px-3 py-2 rounded-xl bg-sky-50 text-[#0284C7] text-xs font-bold flex items-center gap-1.5 border border-sky-200"
                  title={
                    language === 'ar'
                      ? 'يمكنك طلب الخدمة ومراسلة الحرفي داخل المنصة بدون إظهار رقم الهاتف'
                      : 'Messagerie sécurisée disponible sans partager votre numéro'
                  }
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#0284C7] flex-shrink-0" />
                  <span>{language === 'ar' ? 'مراسلة آمنة (بدون هاتف)' : 'Chat privé sécurisé'}</span>
                </span>
                <button
                  onClick={() => onOpenNewOrderModal(prov.track, prov.categories[0])}
                  className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-md shadow-orange-600/30 cursor-pointer"
                >
                  {t.bookNow}
                </button>
              </div>

            </div>
          ))}
        </div>
        )}
      </section>

      {/* Platform QR & Direct Link Card on Customer Dashboard */}
      <PlatformQRBannerCard
        language={language}
        platformUrl={getPublicShareUrl(platformShareUrl)}
        variant="customer"
        onOpenShareQR={onOpenShareQR}
      />

      {/* Scroll Back to Top Floating Button (stacked cleanly above FloatingWhatsAppButton) */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={language === 'ar' ? 'العودة إلى الأعلى' : 'Haut de page'}
          title={language === 'ar' ? 'العودة إلى الأعلى' : 'Haut de page'}
          className={`fixed z-30 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] sm:bottom-24 ${
            isRtl ? 'right-5 sm:right-6' : 'left-5 sm:left-6'
          } w-11 h-11 rounded-full bg-[#0284C7] hover:bg-orange-600 text-white shadow-xl border border-sky-400/30 flex items-center justify-center transition-colors cursor-pointer`}
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

    </div>
  );
};
