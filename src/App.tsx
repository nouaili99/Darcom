import React, { useState, useEffect } from 'react';
import { Language, UserRole, ServiceOrder, ServiceTrack, CategoryId } from './types/marketplace';
import { translations } from './i18n/translations';
import { MOCK_ORDERS } from './data/mockData';
import { Navbar } from './components/Navbar';
import { CustomerView } from './components/CustomerView';
import { ProviderView } from './components/ProviderView';
import { AdminView } from './components/AdminView';
import { NewOrderModal } from './components/NewOrderModal';
import { LiveOrderTrackerModal } from './components/LiveOrderTrackerModal';
import { AICopilotDrawer } from './components/AICopilotDrawer';
import { FloatingAIAssistantButton } from './components/FloatingAIAssistantButton';
import { ShareQRModal } from './components/ShareQRModal';
import { CustomerPaymentModal } from './components/CustomerPaymentModal';
import { SecretAdminPINModal } from './components/SecretAdminPINModal';
import { ProviderAuthModal } from './components/ProviderAuthModal';
import { ShieldCheck, PhoneCall, QrCode, Lock } from 'lucide-react';

export default function App() {
  const [language, setLanguage] = useState<Language>('ar');
  const [currentRole, setCurrentRole] = useState<UserRole>('customer');
  const [orders, setOrders] = useState<ServiceOrder[]>(MOCK_ORDERS);
  const [defaultWelcomeBonus, setDefaultWelcomeBonus] = useState<number>(20.00);

  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => {
    return typeof window !== 'undefined' && sessionStorage.getItem('darcom_admin_unlocked') === 'true';
  });
  const [isSecretAdminModalOpen, setIsSecretAdminModalOpen] = useState(false);
  const [copyrightClicks, setCopyrightClicks] = useState(0);
  const [clickTimer, setClickTimer] = useState<any>(null);

  // Modals state
  const [isNewOrderOpen, setIsNewOrderOpen] = useState(false);
  const [newOrderTrack, setNewOrderTrack] = useState<ServiceTrack>('estimated_range');
  const [newOrderCategory, setNewOrderCategory] = useState<CategoryId>('plumbing');
  const [newOrderDescription, setNewOrderDescription] = useState<string>('');
  
  const [selectedOrderForTracker, setSelectedOrderForTracker] = useState<ServiceOrder | null>(null);
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<ServiceOrder | null>(null);
  const [isAICopilotOpen, setIsAICopilotOpen] = useState(false);
  const [isShareQROpen, setIsShareQROpen] = useState(false);
  const [isProviderAuthOpen, setIsProviderAuthOpen] = useState(false);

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

  const handleUnlockAdminSuccess = () => {
    setIsAdminUnlocked(true);
    sessionStorage.setItem('darcom_admin_unlocked', 'true');
    setCurrentRole('admin');
    setIsSecretAdminModalOpen(false);
  };

  const handleLockAdmin = () => {
    setIsAdminUnlocked(false);
    sessionStorage.removeItem('darcom_admin_unlocked');
    setCurrentRole('customer');
  };

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  const handleOpenNewOrder = (track: ServiceTrack = 'estimated_range', category: CategoryId = 'plumbing', desc: string = '') => {
    setNewOrderTrack(track);
    setNewOrderCategory(category);
    setNewOrderDescription(desc);
    setIsNewOrderOpen(true);
  };

  const handleSubmitOrder = (newOrder: ServiceOrder) => {
    setOrders(prev => [newOrder, ...prev]);
    setIsNewOrderOpen(false);
    setSelectedOrderForTracker(newOrder);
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
          assignedProviderId: 'prov-1',
          assignedProviderName: 'صبري بن علي',
          assignedProviderPhone: '+216 98 123 456',
          assignedProviderAvatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
          etaMinutes,
          acceptedAt: new Date().toISOString()
        };
      }
      return o;
    }));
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
    alert(language === 'ar' ? 'تم تسجيل الإبلاغ ونقل الطلب لمراجعة النزاعات والتحقق مع الزبون.' : 'Signalement enregistré. En attente de confirmation.');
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
    alert(language === 'ar' ? 'تم تأكيد الإلغاء واسترجاع رسوم القبول إلى محفظة المحترف.' : 'Annulation confirmée et frais remboursés au pro.');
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
    alert(language === 'ar' ? 'تم تأكيد الاتفاق واستمرار العمل تحت حماية ضمان داركم.' : 'Accord confirmé, chantier en cours sous garantie DARCOM.');
  };

  const handlePaymentSubmitted = (orderId: string, ref: string, method: string) => {
    alert(language === 'ar' ? `تم تسجيل دفعتك بنجاح بالمرجع ${ref} تحت حماية ضمان داركم!` : `Paiement enregistré avec réf ${ref} sous garantie DARCOM !`);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans flex flex-col selection:bg-orange-500 selection:text-white">
      
      {/* Top Navbar */}
      <Navbar
        language={language}
        setLanguage={setLanguage}
        currentRole={currentRole}
        setCurrentRole={setCurrentRole}
        onOpenAICopilot={() => setIsAICopilotOpen(true)}
        onOpenShareQR={() => setIsShareQROpen(true)}
        onOpenProviderAuth={() => {
          setCurrentRole('provider');
          setIsProviderAuthOpen(true);
        }}
        isAdminUnlocked={isAdminUnlocked}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentRole === 'customer' && (
          <CustomerView
            language={language}
            onOpenNewOrderModal={handleOpenNewOrder}
            onOpenOrderTracker={(order) => setSelectedOrderForTracker(order)}
            onOpenPaymentModal={(order) => setSelectedOrderForPayment(order)}
            onCustomerConfirmCancel={handleCustomerConfirmCancel}
            onCustomerConfirmAgreement={handleCustomerConfirmAgreement}
            activeOrders={orders.filter(o => o.status !== 'completed')}
            onOpenAICopilot={() => setIsAICopilotOpen(true)}
          />
        )}

        {currentRole === 'provider' && (
          <ProviderView
            language={language}
            orders={orders}
            onAcceptOrder={handleAcceptOrder}
            onReportNoShow={handleReportNoShow}
            onUpdateOrderStatus={(orderId, status) => handleUpdateOrderStatus(orderId, status)}
            defaultWelcomeBonus={defaultWelcomeBonus}
          />
        )}

        {currentRole === 'admin' && (
          <AdminView
            language={language}
            orders={orders}
            defaultWelcomeBonus={defaultWelcomeBonus}
            setDefaultWelcomeBonus={setDefaultWelcomeBonus}
            onLockAdmin={handleLockAdmin}
          />
        )}
      </main>

      {/* Modals */}
      {isNewOrderOpen && (
        <NewOrderModal
          language={language}
          initialTrack={newOrderTrack}
          initialCategory={newOrderCategory}
          initialDescription={newOrderDescription}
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
        />
      )}

      {selectedOrderForPayment && (
        <CustomerPaymentModal
          language={language}
          order={selectedOrderForPayment}
          onClose={() => setSelectedOrderForPayment(null)}
          onPaymentSubmitted={handlePaymentSubmitted}
        />
      )}

      {/* Context-Aware AI Quick Drawer & Modal */}
      {isAICopilotOpen && (
        <AICopilotDrawer
          language={language}
          currentRole={currentRole}
          onClose={() => setIsAICopilotOpen(false)}
          onOpenRequestModalWithDetails={handleOpenNewOrder}
        />
      )}

      {isShareQROpen && (
        <ShareQRModal
          language={language}
          onClose={() => setIsShareQROpen(false)}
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

      {/* Provider Auth & Registration Modal */}
      {isProviderAuthOpen && (
        <ProviderAuthModal
          language={language}
          onClose={() => setIsProviderAuthOpen(false)}
          onLoginSuccess={(_provider) => {
            setIsProviderAuthOpen(false);
            setCurrentRole('provider');
          }}
          defaultWelcomeBonus={defaultWelcomeBonus}
        />
      )}

      {/* Animated Floating AI Assistant Button (fixed bottom-5, RTL left-5 / LTR right-5) */}
      <FloatingAIAssistantButton
        language={language}
        onClick={() => setIsAICopilotOpen(true)}
        isOpen={isAICopilotOpen}
      />

      {/* Footer */}
      <footer className="bg-[#0F172A] text-slate-400 py-12 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center space-x-3 rtl:space-x-reverse cursor-pointer" onClick={() => setCurrentRole('customer')}>
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-white flex items-center justify-center border border-slate-700 shadow-md">
                <img src="/assets/aistudio/1796036349463_55f65ae0.jpg" alt="DARCOM" className="w-full h-full object-cover" />
              </div>
              <div>
                <span className="font-bold text-white text-sm block">{t.appTitle}</span>
                <span className="text-slate-500 text-[11px]">{t.secureEscrow}</span>
              </div>
            </div>
            
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-slate-300">
              <button
                onClick={() => setIsShareQROpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600/20 text-orange-400 border border-orange-500/30 rounded-xl hover:bg-orange-600/30 transition-all font-bold"
              >
                <QrCode className="w-4 h-4" />
                <span>{t.shareQRButton}</span>
              </button>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>{t.tunisianQuality}</span>
              </span>
              <a href="tel:71000123" className="flex items-center gap-1.5 text-orange-400 font-tabular font-bold">
                <PhoneCall className="w-4 h-4" />
                <span>71 000 123</span>
              </a>
              {/* Discreet Lock Icon Trigger */}
              <button
                onClick={() => setIsSecretAdminModalOpen(true)}
                className="p-1.5 text-slate-600 hover:text-slate-400 rounded-lg hover:bg-slate-800 transition-colors"
                title={language === 'ar' ? 'بوابة الإدارة السرية' : 'Accès Administration'}
                aria-label="Secret Admin Gate"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Bottom Bar with 5-Click Secret Trigger on Copyright */}
          <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-3">
            <p 
              onClick={handleCopyrightClick}
              className="cursor-pointer select-none hover:text-slate-300 transition-colors"
              title={language === 'ar' ? 'انقر 5 مرات سريعة لفتح بوابة الإدارة' : 'Cliquez 5 fois pour déverrouiller l’administration'}
            >
              © 2026 DARCOM (داركم). {language === 'ar' ? 'جميع الحقوق محفوظة. حلول بناء وخدمات منازل تونس.' : 'Tous droits réservés. Solutions Services & Bâtiment Tunisie.'}
            </p>
            <div className="flex items-center gap-4">
              <span className="font-tabular font-mono text-[10px] text-slate-600">DARCOM v2.6-PROD</span>
              {isAdminUnlocked ? (
                <button
                  onClick={handleLockAdmin}
                  className="text-red-400 hover:text-red-300 flex items-center gap-1 font-bold transition-colors"
                >
                  <Lock className="w-3 h-3" />
                  <span>{t.adminLockBtn}</span>
                </button>
              ) : (
                <button
                  onClick={() => setIsSecretAdminModalOpen(true)}
                  className="text-slate-700 hover:text-slate-500 flex items-center gap-1 transition-colors"
                  title="Admin Access"
                >
                  <Lock className="w-3 h-3" />
                  <span>{language === 'ar' ? 'إدارة' : 'Admin'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
