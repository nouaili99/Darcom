import React, { useState, useEffect, useMemo } from 'react';
import { Language, UserRole, ServiceOrder, ServiceTrack, CategoryId, Provider, TunisianGovernorate } from './types/marketplace';
import { translations } from './i18n/translations';
import { Navbar, SessionKind } from './components/Navbar';
import { CustomerView } from './components/CustomerView';
import { ProviderView } from './components/ProviderView';
import { AdminView } from './components/AdminView';
import { NewOrderModal } from './components/NewOrderModal';
import { LiveOrderTrackerModal } from './components/LiveOrderTrackerModal';
import { UserGuideDrawer } from './components/UserGuideDrawer';
import { FloatingUserGuideButton } from './components/FloatingUserGuideButton';
import { PublicPromoPage } from './components/PublicPromoPage';
import { ShareQRModal } from './components/ShareQRModal';
import { CustomerPaymentModal } from './components/CustomerPaymentModal';
import { SecretAdminPINModal } from './components/SecretAdminPINModal';
import { ProviderAuthModal } from './components/ProviderAuthModal';
import { CustomerAuthModal } from './components/CustomerAuthModal';
import { Icon3DSelectorModal } from './components/Icon3DSelectorModal';
import { AdminSlideUnlock } from './components/AdminSlideUnlock';
import { OfflineIndicator } from './components/OfflineIndicator';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { StartupInstallModal } from './components/StartupInstallModal';
import { usePWAInstall } from './hooks/usePWAInstall';
import { isAdminSessionUnlocked, setAdminSessionUnlocked } from './utils/adminAuth';
import { CustomerProfile } from './utils/customerAuth';
import { getAllLocalProviders } from './utils/providerAuth';
import {
  DEFAULT_BRAND_ICON_URL,
  PlatformSettings,
  buildWhatsAppHref,
  loadPlatformSettings,
  replaceLegacyPlatformUrls,
  savePlatformSettings,
} from './utils/platformSettings';
import { LOCAL_PROMO_ASSETS, PROMO_UPDATED_EVENT, loadComprehensivePromo } from './utils/promoStorage';
import { recordPlatformVisit } from './utils/visitorAnalytics';
import {
  fetchPublicDirectoryProviders,
  sanitizeCategory,
  sanitizeGovernorate,
} from './utils/adminDirectory';
import { copyTextSafe, isIOSInAppBrowser } from './utils/iosCompat';
import { APP_UPDATE_READY_EVENT, reloadToLatestVersion } from './utils/appUpdater';
import { notifyAdminPushEvent } from './utils/adminAlerts';
import { auth, signOut } from './firebase';
import { SafeImage } from './components/SafeImage';
import { ShieldCheck, QrCode, Lock, Megaphone, CheckCircle2, MessageCircle, Compass, Copy, Check, RefreshCw } from 'lucide-react';

interface ParsedAuthLink {
  role: 'provider' | 'customer';
  mode: 'signup' | 'login';
  name: string;
  governorate: TunisianGovernorate;
  categoryId: CategoryId;
}

function parseAuthLinkParams(): ParsedAuthLink | null {
  try {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const regParam = params.get('register');
    const loginParam = params.get('login');

    let role: 'provider' | 'customer' | null = null;
    let mode: 'signup' | 'login' = 'signup';

    if (regParam === 'provider' || regParam === 'customer') {
      role = regParam;
      mode = 'signup';
    } else if (loginParam === 'provider' || loginParam === 'customer') {
      role = loginParam;
      mode = 'login';
    }

    if (!role) return null;

    const rawName = (params.get('name') || '')
      .replace(/[\u0000-\u001F\u007F<>]/g, '')
      .trim()
      .slice(0, 80);

    return {
      role,
      mode,
      name: rawName,
      governorate: sanitizeGovernorate(params.get('gov')),
      categoryId: sanitizeCategory(params.get('cat')),
    };
  } catch {
    return null;
  }
}

function clearAuthQueryParams(): void {
  try {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    let changed = false;
    ['register', 'login', 'name', 'gov', 'cat'].forEach((key) => {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    });
    if (changed) {
      window.history.replaceState({}, '', url.toString());
    }
  } catch {
    // ignore history errors
  }
}

const ACTIVE_SESSION_STORAGE_KEY = 'darcom_active_session_v1';
const STARTUP_INSTALL_DISMISSED_KEY = 'darcom_startup_install_dismissed_v1';

type StoredActiveSession =
  | { kind: 'customer'; customer: CustomerProfile }
  | { kind: 'provider'; provider: Provider };

function loadActiveSession(): StoredActiveSession | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw =
      window.localStorage?.getItem(ACTIVE_SESSION_STORAGE_KEY) ||
      window.sessionStorage?.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    if (window.localStorage && !window.localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY)) {
      window.localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, raw);
    }
    const parsed = JSON.parse(raw) as StoredActiveSession;
    if (parsed?.kind === 'customer' && parsed.customer?.id && parsed.customer?.name) {
      return parsed;
    }
    if (parsed?.kind === 'provider' && parsed.provider?.id && parsed.provider?.name) {
      const { password: _omitted, ...safeProvider } = parsed.provider as Provider & { password?: string };
      return { kind: 'provider', provider: safeProvider };
    }
    return null;
  } catch {
    return null;
  }
}

function saveActiveSession(session: StoredActiveSession | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (!session) {
      window.localStorage?.removeItem(ACTIVE_SESSION_STORAGE_KEY);
      window.sessionStorage?.removeItem(ACTIVE_SESSION_STORAGE_KEY);
      return;
    }
    const serialized =
      session.kind === 'provider'
        ? (() => {
            const { password: _omitted, ...safeProvider } = session.provider as Provider & { password?: string };
            return JSON.stringify({ kind: 'provider', provider: safeProvider });
          })()
        : JSON.stringify(session);
    window.localStorage?.setItem(ACTIVE_SESSION_STORAGE_KEY, serialized);
    window.sessionStorage?.setItem(ACTIVE_SESSION_STORAGE_KEY, serialized);
  } catch {
    // ignore storage errors
  }
}

const REAL_ORDERS_STORAGE_KEY = 'darcom_real_orders_v1';

const EMPTY_PROVIDER_PROFILE: Provider = {
  id: 'guest-provider',
  name: '',
  avatar: LOCAL_PROMO_ASSETS.avatar,
  phone: '',
  contactMethod: 'in_app_chat',
  governorate: 'Tunis',
  categories: ['plumbing'],
  track: 'estimated_range',
  isVerified: false,
  isAvailableNow: false,
  isBoosted: false,
  kpis: {
    avgResponseMinutes: 0,
    punctualityRate: 100,
    completedJobsCount: 0,
    rating: 5.0,
  },
  bio: { ar: '', fr: '' },
  portfolio: [],
  leadCredits: 0,
  walletBalanceTND: 0,
  tier: 'free',
  falseCancellationFlagsCount: 0,
};

function loadRealOrders(): ServiceOrder[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(REAL_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((o) => o && o.id !== 'ord-101' && o.id !== 'ord-102')
      : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [initialSession] = useState<StoredActiveSession | null>(() => loadActiveSession());
  const [language, setLanguage] = useState<Language>('ar');
  const [currentRole, setCurrentRole] = useState<UserRole>(() =>
    initialSession?.kind === 'provider' ? 'provider' : 'customer'
  );
  const [orders, setOrders] = useState<ServiceOrder[]>(() => loadRealOrders());
  const [activeProvider, setActiveProvider] = useState<Provider>(() =>
    initialSession?.kind === 'provider' ? initialSession.provider : EMPTY_PROVIDER_PROFILE
  );
  const [customerSession, setCustomerSession] = useState<CustomerProfile | null>(() =>
    initialSession?.kind === 'customer' ? initialSession.customer : null
  );
  const [defaultWelcomeBonus, setDefaultWelcomeBonus] = useState<number>(20.00);
  const [platformAnnouncement, setPlatformAnnouncement] = useState<string | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(() => loadPlatformSettings());

  const handleUpdatePlatformSettings = (next: PlatformSettings) => {
    const saved = savePlatformSettings(next);
    setPlatformSettings(saved);
  };

  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => isAdminSessionUnlocked());
  const [isProviderAuthenticated, setIsProviderAuthenticated] = useState<boolean>(
    () => initialSession?.kind === 'provider'
  );
  const [roleHistory, setRoleHistory] = useState<UserRole[]>([]);
  const [isSecretAdminModalOpen, setIsSecretAdminModalOpen] = useState(false);
  const [copyrightClicks, setCopyrightClicks] = useState(0);
  const [clickTimer, setClickTimer] = useState<any>(null);

  const [initialAuthLink] = useState<ParsedAuthLink | null>(() => parseAuthLinkParams());
  const [publicDirectoryProviders, setPublicDirectoryProviders] = useState<Provider[]>([]);
  const [providerAuthInitialMode, setProviderAuthInitialMode] = useState<'login' | 'signup'>(
    initialAuthLink?.role === 'provider' ? initialAuthLink.mode : 'signup'
  );
  const [customerAuthInitialMode, setCustomerAuthInitialMode] = useState<'login' | 'signup'>(
    initialAuthLink?.role === 'customer' ? initialAuthLink.mode : 'login'
  );
  const [authPrefillName, setAuthPrefillName] = useState<string>(initialAuthLink?.name || '');
  const [authPrefillGov, setAuthPrefillGov] = useState<TunisianGovernorate>(
    initialAuthLink?.governorate || 'Tunis'
  );
  const [authPrefillCat, setAuthPrefillCat] = useState<CategoryId>(
    initialAuthLink?.categoryId || 'plumbing'
  );

  // Modals state
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [newOrderTrack, setNewOrderTrack] = useState<ServiceTrack>('estimated_range');
  const [newOrderCategory, setNewOrderCategory] = useState<CategoryId>('plumbing');
  const [newOrderDescription, setNewOrderDescription] = useState<string>('');
  
  const [selectedOrderForTracker, setSelectedOrderForTracker] = useState<ServiceOrder | null>(null);
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<ServiceOrder | null>(null);
  const [isUserGuideOpen, setIsUserGuideOpen] = useState(false);
  const [isShareQROpen, setIsShareQROpen] = useState(false);
  const [isProviderAuthOpen, setIsProviderAuthOpen] = useState<boolean>(
    () => initialAuthLink?.role === 'provider'
  );
  const [isCustomerAuthOpen, setIsCustomerAuthOpen] = useState<boolean>(
    () => initialAuthLink?.role === 'customer'
  );
  const [isIconSelectorOpen, setIsIconSelectorOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).has('icons');
  });
  const [isPromoPublished, setIsPromoPublished] = useState<boolean>(() => loadComprehensivePromo().isPublished);
  const [isPublicPromoOpen, setIsPublicPromoOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const hasPromoParam = params.has('promo') || window.location.hash === '#promo';
    return hasPromoParam && loadComprehensivePromo().isPublished;
  });
  const [appToast, setAppToast] = useState<string | null>(null);

  const [iosInAppBannerOpen, setIosInAppBannerOpen] = useState<boolean>(() => isIOSInAppBrowser());
  const [iosLinkCopied, setIosLinkCopied] = useState(false);
  const { isInstalled: isPWAInstalled } = usePWAInstall();
  const [isStartupInstallOpen, setIsStartupInstallOpen] = useState(false);
  const [isAppUpdatePending, setIsAppUpdatePending] = useState(false);

  useEffect(() => {
    const onUpdateReady = () => setIsAppUpdatePending(true);
    window.addEventListener(APP_UPDATE_READY_EVENT, onUpdateReady);
    return () => window.removeEventListener(APP_UPDATE_READY_EVENT, onUpdateReady);
  }, []);

  const handleDismissStartupInstall = () => {
    setIsStartupInstallOpen(false);
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(STARTUP_INSTALL_DISMISSED_KEY, '1');
      }
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (isPWAInstalled) {
      setIsStartupInstallOpen(false);
      return;
    }

    try {
      if (
        typeof window !== 'undefined' &&
        window.sessionStorage &&
        window.sessionStorage.getItem(STARTUP_INSTALL_DISMISSED_KEY) === '1'
      ) {
        return;
      }
    } catch {
      // ignore storage errors
    }

    const hasOtherModalOpen =
      Boolean(initialAuthLink) ||
      isPublicPromoOpen ||
      isIconSelectorOpen ||
      isCustomerAuthOpen ||
      isProviderAuthOpen ||
      isSecretAdminModalOpen ||
      isNewOrderOpen ||
      isUserGuideOpen ||
      isShareQROpen;

    if (hasOtherModalOpen) return;

    const timer = window.setTimeout(() => {
      setIsStartupInstallOpen(true);
    }, 900);

    return () => window.clearTimeout(timer);
  }, [
    isPWAInstalled,
    initialAuthLink,
    isPublicPromoOpen,
    isIconSelectorOpen,
    isCustomerAuthOpen,
    isProviderAuthOpen,
    isSecretAdminModalOpen,
    isNewOrderOpen,
    isUserGuideOpen,
    isShareQROpen,
  ]);

  const showAppToast = (msg: string) => {
    setAppToast(msg);
    setTimeout(() => setAppToast(null), 4000);
  };

  const t = translations[language];

  const handleCopyrightClick = () => {
    if (clickTimer) clearTimeout(clickTimer);
    const nextClicks = copyrightClicks + 1;
    if (nextClicks >= 5) {
      setCopyrightClicks(0);
      setIsSecretAdminModalOpen(true);
    } else {
      setCopyrightClicks(nextClicks);
      const timer = setTimeout(() => {
        setCopyrightClicks(0);
      }, 3000);
      setClickTimer(timer);
    }
  };

  const navigateToRole = (nextRole: UserRole) => {
    setRoleHistory((prev) =>
      currentRole !== nextRole ? [...prev.slice(-9), currentRole] : prev
    );
    setCurrentRole(nextRole);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUnlockAdminSuccess = () => {
    setIsAdminUnlocked(true);
    setAdminSessionUnlocked(true);
    navigateToRole('admin');
    setIsSecretAdminModalOpen(false);
  };

  const sessionKind: SessionKind =
    isAdminUnlocked && currentRole === 'admin'
      ? 'admin'
      : isProviderAuthenticated
      ? 'provider'
      : customerSession
      ? 'customer'
      : 'guest';

  const handleLogout = () => {
    setCustomerSession(null);
    setIsProviderAuthenticated(false);
    saveActiveSession(null);
    setRoleHistory([]);
    setCurrentRole('customer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showAppToast(language === 'ar' ? 'تم تسجيل الخروج بنجاح.' : 'Déconnexion réussie.');
  };

  const handleLockAdmin = () => {
    setIsAdminUnlocked(false);
    setAdminSessionUnlocked(false);
    void signOut(auth);
    setRoleHistory([]);
    setCurrentRole(isProviderAuthenticated ? 'provider' : 'customer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoBackFromView = () => {
    const fallback: UserRole = isProviderAuthenticated ? 'provider' : 'customer';
    const prevAccessible = [...roleHistory].reverse().find((r) => {
      if (r === currentRole) return false;
      if (r === 'admin') return isAdminUnlocked;
      if (r === 'provider') return isProviderAuthenticated;
      if (r === 'customer') return !isProviderAuthenticated;
      return true;
    });

    if (prevAccessible) {
      const idx = roleHistory.lastIndexOf(prevAccessible);
      setRoleHistory(idx >= 0 ? roleHistory.slice(0, idx) : []);
      setCurrentRole(prevAccessible);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (currentRole === 'provider' && isProviderAuthenticated) {
      handleLogout();
      return;
    }

    if (currentRole === 'admin') {
      setCurrentRole(fallback);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (isPublicPromoOpen) {
      void recordPlatformVisit('promo', language);
      return;
    }
    if (currentRole === 'provider') {
      void recordPlatformVisit('provider', language);
      return;
    }
    if (currentRole === 'customer') {
      void recordPlatformVisit('home', language);
    }
  }, [isPublicPromoOpen, currentRole, language]);

  const [localProvidersRefreshKey, setLocalProvidersRefreshKey] = useState(0);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(REAL_ORDERS_STORAGE_KEY, JSON.stringify(orders.slice(0, 100)));
      }
    } catch {
      // ignore storage errors
    }
  }, [orders]);

  useEffect(() => {
    let active = true;
    void fetchPublicDirectoryProviders().then((items) => {
      if (active) {
        setPublicDirectoryProviders(items);
      }
    });
    return () => {
      active = false;
    };
  }, [localProvidersRefreshKey]);

  const mergedMarketplaceProviders = useMemo(() => {
    const seenIds = new Set<string>();
    const combined: Provider[] = [];
    const localRegistered = getAllLocalProviders().map((entry) => entry.provider);
    for (const p of [...publicDirectoryProviders, ...localRegistered]) {
      if (!seenIds.has(p.id) && p.isAvailableNow !== false && p.id !== 'prov-1') {
        seenIds.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [publicDirectoryProviders, localProvidersRefreshKey]);

  const openCustomerAuthModal = (mode: 'login' | 'signup' = 'login') => {
    setCustomerAuthInitialMode(mode);
    setAuthPrefillName('');
    setAuthPrefillGov('Tunis');
    setIsCustomerAuthOpen(true);
  };

  const openProviderAuthModal = (mode: 'login' | 'signup' = 'signup') => {
    setProviderAuthInitialMode(mode);
    setAuthPrefillName('');
    setAuthPrefillGov('Tunis');
    setAuthPrefillCat('plumbing');
    setIsProviderAuthOpen(true);
  };

  useEffect(() => {
    const syncPublished = () => {
      setIsPromoPublished(loadComprehensivePromo().isPublished);
    };
    window.addEventListener(PROMO_UPDATED_EVENT, syncPublished);
    return () => window.removeEventListener(PROMO_UPDATED_EVENT, syncPublished);
  }, []);

  const activeBrandIconUrl = platformSettings.brandIconUrl || DEFAULT_BRAND_ICON_URL;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const iconSelectors = ['link[rel="icon"]', 'link[rel="apple-touch-icon"]'];
    iconSelectors.forEach((selector) => {
      const el = document.querySelector(selector) as HTMLLinkElement | null;
      if (el) {
        el.href = activeBrandIconUrl;
      }
    });
  }, [activeBrandIconUrl]);

  const openPublicPromo = () => {
    setIsPublicPromoOpen(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('promo', '1');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history errors
    }
  };

  const closePublicPromo = () => {
    setIsPublicPromoOpen(false);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('promo');
      if (url.hash === '#promo') url.hash = '';
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history errors
    }
  };

  const handleOpenNewOrder = (track: ServiceTrack = 'estimated_range', category: CategoryId = 'plumbing', desc: string = '') => {
    setNewOrderTrack(track);
    setNewOrderCategory(category);
    setNewOrderDescription(desc);
    setIsNewOrderOpen(true);
  };

  const handleSubmitOrder = (newOrder: ServiceOrder) => {
    setOrders(prev => [newOrder, ...prev]);
    if (!customerSession && !isProviderAuthenticated) {
      const nextCustomer: CustomerProfile = {
        id: `cust-${Date.now()}`,
        name: newOrder.customerName,
        phone: newOrder.customerPhone,
        governorate: newOrder.governorate,
        contactMethod: newOrder.customerContactMethod,
        contactHandle: newOrder.customerContactHandle,
      };
      setCustomerSession(nextCustomer);
      saveActiveSession({ kind: 'customer', customer: nextCustomer });
      setCurrentRole('customer');
    }
    setIsNewOrderOpen(false);
    setSelectedOrderForTracker(newOrder);
    void notifyAdminPushEvent({
      kind: 'new_order',
      headline: `🛠️ طلب خدمة جديد في داركم`,
      details: `الاختصاص: ${newOrder.categoryId} · الولاية: ${newOrder.governorate}`,
    });
  };

  const handleUpdateOrderStatus = (orderId: string, status: ServiceOrder['status'], rating?: number, review?: string) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status,
          rating: rating ?? o.rating,
          reviewComment: review ?? o.reviewComment,
          completedAt: status === 'completed' ? new Date().toISOString() : o.completedAt
        };
      }
      return o;
    }));
    if (selectedOrderForTracker && selectedOrderForTracker.id === orderId) {
      setSelectedOrderForTracker(prev => prev ? { ...prev, status, rating, reviewComment: review } : null);
    }
  };

  const handleAcceptOrder = (orderId: string, etaMinutes: number) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status: 'accepted',
          phoneRevealed: true, // Phone Reveal Gate activates upon acceptance!
          assignedProviderId: activeProvider.id,
          assignedProviderName: activeProvider.name,
          assignedProviderPhone: activeProvider.phone,
          assignedProviderAvatar: activeProvider.avatar || LOCAL_PROMO_ASSETS.avatar,
          etaMinutes,
          acceptedAt: new Date().toISOString()
        };
      }
      return o;
    }));
    void notifyAdminPushEvent({
      kind: 'order_accepted',
      headline: `✅ حرفي قبل طلب خدمة (${activeProvider.name || 'حرفي'})`,
      details: `رقم الطلب: ${orderId}`,
    });
  };

  const handleReportNoShow = (orderId: string) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status: 'disputed_cancellation'
        };
      }
      return o;
    }));
    showAppToast(language === 'ar' ? 'تم تسجيل الإبلاغ ونقل الطلب لمراجعة النزاعات والتحقق مع الزبون.' : 'Signalement enregistré. En attente de confirmation.');
    void notifyAdminPushEvent({
      kind: 'order_dispute',
      headline: `⚠️ تنبيه: إبلاغ عن عدم حضور أو نزاع طلب`,
      details: `رقم الطلب: ${orderId}`,
    });
  };

  const handleCustomerConfirmCancel = (orderId: string) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status: 'cancelled',
          cancelledBy: 'customer',
          feeRefunded: true
        };
      }
      return o;
    }));
    showAppToast(language === 'ar' ? 'تم تأكيد الإلغاء واسترجاع رسوم القبول إلى محفظة المحترف.' : 'Annulation confirmée et frais remboursés au pro.');
  };

  const handleCustomerConfirmAgreement = (orderId: string) => {
    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status: 'in_progress'
        };
      }
      return o;
    }));
    showAppToast(language === 'ar' ? 'تم تأكيد الاتفاق واستمرار العمل تحت حماية ضمان داركم.' : 'Accord confirmé, chantier en cours sous garantie DARCOM.');
  };

  const handlePaymentSubmitted = (orderId: string, ref: string, _method: string, proofImageUrl?: string) => {
    setOrders(prev => prev.map(o => (
      o.id === orderId ? { ...o, escrowPaid: true, paymentRef: ref, paymentProofUrl: proofImageUrl } : o
    )));
    if (selectedOrderForTracker && selectedOrderForTracker.id === orderId) {
      setSelectedOrderForTracker(prev => prev ? { ...prev, escrowPaid: true, paymentRef: ref, paymentProofUrl: proofImageUrl } : null);
    }
    showAppToast(language === 'ar' ? `تم تسجيل دفعتك بنجاح بالمرجع ${ref} وكشف رقم المهني تحت حماية ضمان داركم!` : `Paiement enregistré (réf ${ref}) — numéro débloqué sous garantie DARCOM !`);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#F0F9FF] text-slate-900 font-sans flex flex-col selection:bg-orange-500 selection:text-white">
      
      {/* Top Navbar */}
      <Navbar
        language={language}
        setLanguage={setLanguage}
        currentRole={currentRole}
        setCurrentRole={(role) => {
          if (role === 'provider' && !isProviderAuthenticated) {
            openProviderAuthModal('signup');
            return;
          }
          if (role === 'customer' && isProviderAuthenticated) {
            return;
          }
          navigateToRole(role);
        }}
        sessionKind={sessionKind}
        sessionUserName={
          sessionKind === 'provider'
            ? activeProvider.name
            : sessionKind === 'customer'
            ? customerSession?.name
            : undefined
        }
        onOpenUserGuide={() => setIsUserGuideOpen(true)}
        onOpenShareQR={() => setIsShareQROpen(true)}
        onOpenCustomerAuth={
          sessionKind === 'guest' ? () => openCustomerAuthModal('login') : undefined
        }
        onOpenProviderAuth={
          sessionKind === 'guest' ? () => openProviderAuthModal('signup') : undefined
        }
        onOpenPublicPromo={isPromoPublished ? openPublicPromo : undefined}
        onLogout={
          sessionKind === 'customer' || sessionKind === 'provider' ? handleLogout : undefined
        }
        brandIconUrl={activeBrandIconUrl}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full min-w-0 mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        {iosInAppBannerOpen && (
          <div className="mb-5 bg-sky-900 text-white px-4 py-3.5 rounded-2xl shadow-lg border border-sky-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed">
              <Compass className="w-5 h-5 text-amber-300 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold block text-amber-200">
                  {language === 'ar'
                    ? 'لأفضل أداء على الآيفون (iPhone):'
                    : 'Pour une expérience optimale sur iPhone :'}
                </span>
                <span>
                  {language === 'ar'
                    ? 'اضغط على زر البوصلة (Safari) أو ⋯ بالأعلى ثم «فتح في Safari» لتشغيل جميع المزايا والتثبيت بسهولة.'
                    : 'Appuyez sur l’icône Safari ou « Ouvrir dans Safari » dans le menu ⋯ pour tout activer.'}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextSafe(window.location.href);
                  if (ok) {
                    setIosLinkCopied(true);
                    setTimeout(() => setIosLinkCopied(false), 2500);
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {iosLinkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {iosLinkCopied
                    ? language === 'ar'
                      ? 'تم نسخ الرابط'
                      : 'Copié'
                    : language === 'ar'
                      ? 'نسخ الرابط'
                      : 'Copier'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setIosInAppBannerOpen(false)}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                aria-label={t.close}
              >
                ✕
              </button>
            </div>
          </div>
        )}
        {isAppUpdatePending && (
          <div className="mb-5 bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
              <RefreshCw className="w-4 h-4 flex-shrink-0 animate-spin" />
              <span>
                {language === 'ar'
                  ? 'تتوفر نسخة جديدة محدثة من داركم — يمكنك التحديث الآن دون فقدان بياناتك.'
                  : 'Une nouvelle version de DARCOM est prête — actualisez en un clic.'}
              </span>
            </div>
            <button
              type="button"
              onClick={reloadToLatestVersion}
              className="px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-extrabold cursor-pointer self-end sm:self-center shadow-sm"
            >
              {language === 'ar' ? 'تحديث الآن' : 'Mettre à jour'}
            </button>
          </div>
        )}
        {appToast && (
          <div className="mb-5 bg-emerald-50 border border-emerald-200 text-emerald-900 px-5 py-3.5 rounded-2xl shadow-md flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{appToast}</span>
            </div>
            <button
              type="button"
              onClick={() => setAppToast(null)}
              className="text-emerald-700 hover:text-emerald-900 text-xs font-bold cursor-pointer"
              aria-label={t.close}
            >
              ✕
            </button>
          </div>
        )}
        {platformAnnouncement && (
          <div className="mb-6 bg-gradient-to-r from-orange-600 to-amber-500 text-white px-5 py-3.5 rounded-2xl shadow-lg flex items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-extrabold">
              <Megaphone className="w-4 h-4 flex-shrink-0" />
              <span>{platformAnnouncement}</span>
            </div>
            <button
              type="button"
              onClick={() => setPlatformAnnouncement(null)}
              className="text-white/80 hover:text-white text-xs font-bold cursor-pointer"
              aria-label={t.close}
            >
              ✕
            </button>
          </div>
        )}

        {currentRole === 'customer' && !isProviderAuthenticated && (
          <CustomerView
            language={language}
            providers={mergedMarketplaceProviders}
            onOpenNewOrderModal={handleOpenNewOrder}
            onOpenOrderTracker={(order) => setSelectedOrderForTracker(order)}
            onOpenPaymentModal={(order) => setSelectedOrderForPayment(order)}
            onCustomerConfirmCancel={handleCustomerConfirmCancel}
            onCustomerConfirmAgreement={handleCustomerConfirmAgreement}
            activeOrders={orders.filter(o => o.status !== 'completed')}
            onOpenUserGuide={() => setIsUserGuideOpen(true)}
            onOpenPublicPromo={isPromoPublished ? openPublicPromo : undefined}
            onOpenProviderAuth={() => openProviderAuthModal('signup')}
            brandIconUrl={activeBrandIconUrl}
            whatsappPhone={platformSettings.whatsappPhone}
            platformShareUrl={platformSettings.promoShareUrl}
            onOpenShareQR={() => setIsShareQROpen(true)}
            canGoBack={roleHistory.some((r) => (r === 'admin' ? isAdminUnlocked : false))}
            onGoBack={handleGoBackFromView}
          />
        )}

        {currentRole === 'provider' && isProviderAuthenticated && (
          <ProviderView
            language={language}
            orders={orders}
            onAcceptOrder={handleAcceptOrder}
            onReportNoShow={handleReportNoShow}
            onUpdateOrderStatus={(orderId, status) => handleUpdateOrderStatus(orderId, status)}
            defaultWelcomeBonus={defaultWelcomeBonus}
            activeProvider={activeProvider}
            onProviderUpdate={(prov) => {
              setActiveProvider(prov);
              if (isProviderAuthenticated) {
                saveActiveSession({ kind: 'provider', provider: prov });
              }
            }}
            onOpenShareQR={() => setIsShareQROpen(true)}
            platformSettings={platformSettings}
            isProviderAuthenticated={isProviderAuthenticated}
            onProviderAuthenticated={() => setIsProviderAuthenticated(true)}
            onLogout={handleLogout}
            onGoBack={handleGoBackFromView}
          />
        )}

        {currentRole === 'admin' && isAdminUnlocked && (
          <AdminView
            language={language}
            orders={orders}
            defaultWelcomeBonus={defaultWelcomeBonus}
            setDefaultWelcomeBonus={setDefaultWelcomeBonus}
            onLockAdmin={handleLockAdmin}
            onGoBack={handleGoBackFromView}
            platformAnnouncement={platformAnnouncement}
            onPublishAnnouncement={(msg) =>
              setPlatformAnnouncement(msg ? replaceLegacyPlatformUrls(msg) : null)
            }
            onOpenShareQR={() => setIsShareQROpen(true)}
            platformSettings={platformSettings}
            onUpdatePlatformSettings={handleUpdatePlatformSettings}
            onOpenPublicPromo={openPublicPromo}
            onOpenIconSelector={() => setIsIconSelectorOpen(true)}
            onPublicProvidersUpdated={(provs) => setPublicDirectoryProviders(provs)}
          />
        )}
      </main>

      {/* Modals */}
      {isNewOrderOpen && !isProviderAuthenticated && (
        <NewOrderModal
          language={language}
          initialTrack={newOrderTrack}
          initialCategory={newOrderCategory}
          initialDescription={newOrderDescription}
          initialGovernorate={customerSession?.governorate}
          initialCustomerName={customerSession?.name}
          initialCustomerPhone={customerSession?.phone}
          initialCustomerContactMethod={customerSession?.contactMethod}
          initialCustomerContactHandle={customerSession?.contactHandle}
          onClose={() => {
            setIsNewOrderOpen(false);
            setNewOrderDescription('');
          }}
          onSubmitOrder={handleSubmitOrder}
        />
      )}

      {selectedOrderForTracker && (
        <LiveOrderTrackerModal
          language={language}
          order={selectedOrderForTracker}
          onClose={() => setSelectedOrderForTracker(null)}
          onUpdateStatus={handleUpdateOrderStatus}
          onOpenPaymentModal={(order) => setSelectedOrderForPayment(order)}
        />
      )}

      {selectedOrderForPayment && (
        <CustomerPaymentModal
          language={language}
          order={selectedOrderForPayment}
          onClose={() => setSelectedOrderForPayment(null)}
          onPaymentSubmitted={handlePaymentSubmitted}
          platformSettings={platformSettings}
        />
      )}

      {/* Interactive User Guide Drawer */}
      {isUserGuideOpen && (
        <UserGuideDrawer
          language={language}
          currentRole={currentRole}
          sessionKind={sessionKind}
          onClose={() => setIsUserGuideOpen(false)}
          onOpenNewOrderModal={sessionKind === 'provider' ? undefined : handleOpenNewOrder}
          onOpenProviderAuth={
            sessionKind === 'customer' || sessionKind === 'provider'
              ? undefined
              : () => openProviderAuthModal('signup')
          }
          platformSettings={platformSettings}
          defaultWelcomeBonus={defaultWelcomeBonus}
        />
      )}

      {isShareQROpen && (
        <ShareQRModal
          language={language}
          onClose={() => setIsShareQROpen(false)}
          whatsappPhone={platformSettings.whatsappPhone}
          customAdImageUrl={platformSettings.customAdImageUrl}
          customShareUrl={platformSettings.promoShareUrl}
        />
      )}

      {/* Public Interactive Promo Page Modal */}
      {isPublicPromoOpen && (
        <PublicPromoPage
          language={language}
          onClose={closePublicPromo}
          onOpenNewOrderModal={sessionKind === 'provider' ? undefined : () => handleOpenNewOrder()}
          onOpenProviderAuth={
            sessionKind === 'customer' || sessionKind === 'provider'
              ? undefined
              : () => openProviderAuthModal('signup')
          }
          onOpenUserGuide={() => setIsUserGuideOpen(true)}
          brandIconUrl={activeBrandIconUrl}
          whatsappPhone={platformSettings.whatsappPhone}
        />
      )}

      {/* Secret Admin PIN Modal Gate */}
      {isSecretAdminModalOpen && (
        <SecretAdminPINModal
          language={language}
          onClose={() => setIsSecretAdminModalOpen(false)}
          onUnlockSuccess={handleUnlockAdminSuccess}
        />
      )}

      {/* Customer Auth & Registration Modal */}
      {isCustomerAuthOpen && (
        <CustomerAuthModal
          language={language}
          initialMode={customerAuthInitialMode}
          prefillName={authPrefillName}
          prefillGovernorate={authPrefillGov}
          brandIconUrl={activeBrandIconUrl}
          onClose={() => {
            setIsCustomerAuthOpen(false);
            clearAuthQueryParams();
          }}
          onLoginSuccess={(customer) => {
            setCustomerSession(customer);
            setIsProviderAuthenticated(false);
            saveActiveSession({ kind: 'customer', customer });
            setIsCustomerAuthOpen(false);
            clearAuthQueryParams();
            setCurrentRole('customer');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            showAppToast(
              language === 'ar'
                ? `مرحباً ${customer.name}! تم فتح فضاء الحريف الخاص بك.`
                : `Bienvenue ${customer.name} ! Votre espace client est actif.`
            );
          }}
        />
      )}

      {/* Provider Auth & Registration Modal */}
      {isProviderAuthOpen && (
        <ProviderAuthModal
          language={language}
          initialMode={providerAuthInitialMode}
          prefillName={authPrefillName}
          prefillGovernorate={authPrefillGov}
          prefillCategoryId={authPrefillCat}
          brandIconUrl={activeBrandIconUrl}
          onClose={() => {
            setIsProviderAuthOpen(false);
            clearAuthQueryParams();
          }}
          onLoginSuccess={(provider) => {
            setCustomerSession(null);
            setActiveProvider(provider);
            setIsProviderAuthenticated(true);
            saveActiveSession({ kind: 'provider', provider });
            setLocalProvidersRefreshKey((k) => k + 1);
            setIsProviderAuthOpen(false);
            clearAuthQueryParams();
            setCurrentRole('provider');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            showAppToast(
              language === 'ar'
                ? `مرحباً ${provider.name}! تم فتح لوحة المهني الخاصة بك.`
                : `Bienvenue ${provider.name} ! Votre tableau professionnel est actif.`
            );
          }}
          defaultWelcomeBonus={defaultWelcomeBonus}
        />
      )}

      {/* 3D Brand Icon Gallery & Selector */}
      {isIconSelectorOpen && (
        <Icon3DSelectorModal
          language={language}
          currentIconUrl={activeBrandIconUrl}
          onSelectIcon={(url, label) => {
            handleUpdatePlatformSettings({
              ...platformSettings,
              brandIconUrl: url,
            });
            showAppToast(
              language === 'ar'
                ? `تم تطبيق الأيقونة (${label}) على المنصة بنجاح!`
                : `Icône appliquée : ${label}`
            );
          }}
          onClose={() => setIsIconSelectorOpen(false)}
        />
      )}

      {/* Optional Startup PWA Install Invitation */}
      {isStartupInstallOpen && !isPWAInstalled && (
        <StartupInstallModal
          language={language}
          brandIconUrl={activeBrandIconUrl}
          onDismiss={handleDismissStartupInstall}
          onInstallAccepted={() =>
            showAppToast(
              language === 'ar'
                ? 'تم تثبيت تطبيق داركم بنجاح!'
                : 'Application DARCOM installée avec succès !'
            )
          }
        />
      )}

      {/* Floating Direct WhatsApp Contact & Client Hosting Button */}
      <FloatingWhatsAppButton
        language={language}
        whatsappPhone={platformSettings.whatsappPhone}
      />

      {/* Floating User Guide Button (fixed bottom-5, RTL left-5 / LTR right-5) */}
      <FloatingUserGuideButton
        language={language}
        onClick={() => setIsUserGuideOpen(true)}
        isOpen={isUserGuideOpen}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator language={language} />

      {/* Footer */}
      <footer className="bg-[#0284C7] text-sky-100 pt-12 pb-20 sm:pb-14 border-t border-sky-400/30 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div
              className="flex items-center space-x-3 rtl:space-x-reverse cursor-pointer"
              onClick={() => {
                if (sessionKind !== 'provider' && currentRole !== 'admin') {
                  setCurrentRole('customer');
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-white flex items-center justify-center border border-white/30 shadow-md">
                <SafeImage src={activeBrandIconUrl} alt="DARCOM" className="w-full h-full object-cover" />
              </div>
              <div>
                <span className="font-bold text-white text-sm block">{t.appTitle}</span>
                <span className="text-sky-100 text-[11px]">{t.secureEscrow}</span>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 text-sky-50">
              <a
                href={buildWhatsAppHref(
                  platformSettings.whatsappPhone,
                  language === 'ar'
                    ? 'مرحباً، أرغب في التواصل مع إدارة داركم عبر واتساب.'
                    : 'Bonjour DARCOM, je souhaite vous contacter sur WhatsApp.',
                  language
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#25D366] hover:bg-[#1ebe5d] text-white rounded-xl font-extrabold shadow-md transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {language === 'ar'
                    ? `واتساب الإدارة (${platformSettings.whatsappPhone})`
                    : `WhatsApp (${platformSettings.whatsappPhone})`}
                </span>
              </a>
              <button
                onClick={() => setIsShareQROpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-500 text-white border border-orange-400/40 rounded-xl hover:bg-orange-600 transition-all font-bold cursor-pointer"
              >
                <QrCode className="w-4 h-4" />
                <span>{t.shareQRButton}</span>
              </button>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                <span>{t.tunisianQuality}</span>
              </span>
            </div>
          </div>

          {/* Bottom Bar with 5-Click Secret Trigger on Copyright */}
          <div className="pt-6 border-t border-sky-400/30 flex flex-col sm:flex-row items-center justify-between text-[11px] text-sky-100 gap-3">
            <p 
              onClick={handleCopyrightClick}
              className="cursor-default select-none transition-colors"
            >
              © 2026 DARCOM (داركم). {language === 'ar' ? 'جميع الحقوق محفوظة. حلول بناء وخدمات منازل تونس.' : 'Tous droits réservés. Solutions Services & Bâtiment Tunisie.'}
            </p>
            <div className="flex items-center gap-4">
              <span className="font-tabular font-mono text-[10px] text-sky-200">DARCOM v2.6-PROD</span>
              {isAdminUnlocked ? (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setCurrentRole('admin');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="text-amber-400 hover:text-amber-300 font-bold transition-colors cursor-pointer"
                  >
                    {t.navAdmin}
                  </button>
                  <button
                    onClick={handleLockAdmin}
                    className="text-red-400 hover:text-red-300 flex items-center gap-1 font-bold transition-colors cursor-pointer"
                  >
                    <Lock className="w-3 h-3" />
                    <span>{t.adminLockBtn}</span>
                  </button>
                </div>
              ) : (
                <AdminSlideUnlock
                  language={language}
                  onUnlockTrigger={() => setIsSecretAdminModalOpen(true)}
                />
              )}
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
