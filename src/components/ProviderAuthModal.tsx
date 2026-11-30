import React, { useState } from 'react';
import { Language, Provider, TunisianGovernorate, CategoryId, ServiceTrack } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_CATEGORIES } from '../data/mockData';
import { supabase } from '../services/supabaseClient';
import { X, Phone, Lock, User, MapPin, Wrench, Sparkles, CheckCircle2, ShieldCheck } from 'lucide-react';

interface ProviderAuthModalProps {
  language: Language;
  onClose: () => void;
  onLoginSuccess: (provider: Provider) => void;
  defaultWelcomeBonus: number;
}

export const ProviderAuthModal: React.FC<ProviderAuthModalProps> = ({
  language,
  onClose,
  onLoginSuccess,
  defaultWelcomeBonus,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [isSignup, setIsSignup] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [governorate, setGovernorate] = useState<TunisianGovernorate>('Tunis');
  const [categoryId, setCategoryId] = useState<CategoryId>('plumbing');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const governorates: TunisianGovernorate[] = [
    'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Sousse', 'Sfax', 'Bizerte', 'Monastir', 'Mahdia', 'Gabes'
  ];

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      if (isSignup) {
        // Sign Up with Phone + Password
        if (supabase) {
          const { data, error } = await supabase.auth.signUp({
            email: `${phone.replace(/\+/g, '')}@tuniservice.tn`, // Deterministic auth email mapping for phone
            password,
          });
          if (error) throw error;
        }

        // Create new provider state with automatic welcome bonus
        const newProvider: Provider = {
          id: 'prov-' + Date.now(),
          name: fullName || 'حرفي معتمد',
          phone,
          password,
          avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
          governorate,
          categories: [categoryId],
          track: 'estimated_range',
          isVerified: true,
          isAvailableNow: true,
          isBoosted: false,
          kpis: {
            avgResponseMinutes: 10,
            punctualityRate: 95,
            completedJobsCount: 0,
            rating: 5.0
          },
          bio: {
            ar: 'حرفي معتمد ومسجل حديثاً في منصة تونيسيرفيس برو.',
            fr: 'Artisan qualifié inscrit sur TuniService Pro.'
          },
          portfolio: [],
          leadCredits: 10,
          walletBalanceTND: defaultWelcomeBonus, // Automatic welcome bonus
          tier: 'free',
          falseCancellationFlagsCount: 0
        };

        onLoginSuccess(newProvider);
      } else {
        // Login with Phone + Password
        if (supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: `${phone.replace(/\+/g, '')}@tuniservice.tn`,
            password,
          });
          if (error) throw error;
        }

        // Mock / fallback login match or default mock pro
        const loggedProvider: Provider = {
          id: 'prov-1',
          name: 'صبري بن علي',
          phone,
          password,
          avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150',
          governorate: 'Tunis',
          categories: ['plumbing'],
          track: 'estimated_range',
          isVerified: true,
          isAvailableNow: true,
          isBoosted: true,
          kpis: {
            avgResponseMinutes: 8,
            punctualityRate: 98,
            completedJobsCount: 234,
            rating: 4.9
          },
          bio: {
            ar: 'أخصائي سباكة وعزل معتمد بخبرة تتجاوز 12 عاماً.',
            fr: 'Plombier qualifié et spécialiste en étanchéité.'
          },
          portfolio: [],
          leadCredits: 15,
          walletBalanceTND: 35.00,
          tier: 'pro',
          falseCancellationFlagsCount: 0
        };

        onLoginSuccess(loggedProvider);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 my-8">
        
        {/* Header */}
        <div className="bg-[#0F172A] text-white px-6 py-5 flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center">
              <Wrench className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">{isSignup ? t.providerSignup : t.providerLogin}</h3>
              <p className="text-xs text-slate-400">TuniService Pro Tunisia</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="p-6 space-y-4">
          
          {errorMsg && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs font-bold border border-red-200">
              {errorMsg}
            </div>
          )}

          {isSignup && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{t.fullNameLabel}</label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-slate-400 absolute rtl:right-3 left-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="محمد بن صالح"
                  className="w-full px-4 py-2.5 rtl:pr-10 rtl:pl-4 pl-10 pr-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t.phoneLabel}</label>
            <div className="relative flex items-center">
              <Phone className="w-4 h-4 text-slate-400 absolute rtl:right-3 left-3" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+216 98 000 000"
                className="w-full px-4 py-2.5 rtl:pr-10 rtl:pl-4 pl-10 pr-4 rounded-xl border border-slate-300 text-sm font-tabular focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">{t.passwordLabel}</label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-slate-400 absolute rtl:right-3 left-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rtl:pr-10 rtl:pl-4 pl-10 pr-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
              />
            </div>
          </div>

          {isSignup && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{language === 'ar' ? 'الولاية' : 'Gouvernorat'}</label>
                  <select
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value as TunisianGovernorate)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium bg-white"
                  >
                    {governorates.map(gov => (
                      <option key={gov} value={gov}>{t.governorates[gov]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{language === 'ar' ? 'الاختصاص الأساسي' : 'Spécialité'}</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value as CategoryId)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-medium bg-white"
                  >
                    {MOCK_CATEGORIES.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name[language]}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Welcome Bonus Highlight */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-emerald-800 text-xs flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span>{language === 'ar' ? `تحصل فوراً على ${defaultWelcomeBonus} د.ت رصيد ترحيبي في محفظتك!` : `Recevez ${defaultWelcomeBonus} TND de bonus de bienvenue !`}</span>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg shadow-orange-600/30 flex items-center justify-center gap-2 transition-all mt-4"
          >
            <span>{isSignup ? t.signupButton : t.loginButton}</span>
          </button>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setIsSignup(!isSignup)}
              className="text-xs text-orange-600 hover:text-orange-700 font-bold underline"
            >
              {isSignup ? t.haveAccount : t.noAccount}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
