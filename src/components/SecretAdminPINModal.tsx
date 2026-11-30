import React, { useState, useEffect } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { X, Lock, ShieldAlert, KeyRound, CheckCircle2, Eye, EyeOff } from 'lucide-react';

interface SecretAdminPINModalProps {
  language: Language;
  onClose: () => void;
  onUnlockSuccess: () => void;
}

export const SecretAdminPINModal: React.FC<SecretAdminPINModalProps> = ({
  language,
  onClose,
  onUnlockSuccess,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const correctPin = import.meta.env.VITE_ADMIN_SECRET_CODE || '2026#DARCOM';

  const [pinInput, setPinInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutTimer, setLockoutTimer] = useState(0);

  useEffect(() => {
    let interval: any = null;
    if (lockoutTimer > 0) {
      interval = setInterval(() => {
        setLockoutTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutTimer > 0) return;

    if (pinInput.trim() === correctPin) {
      sessionStorage.setItem('darcom_admin_unlocked', 'true');
      onUnlockSuccess();
    } else {
      const nextFail = failedAttempts + 1;
      setFailedAttempts(nextFail);
      if (nextFail >= 3) {
        setLockoutTimer(60);
        setFailedAttempts(0);
        setErrorMsg(t.adminLockoutMsg);
      } else {
        setErrorMsg(`${t.adminPinError} (${3 - nextFail} ${language === 'ar' ? 'محاولات متبقية' : 'tentatives restantes'})`);
      }
      setPinInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 text-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden my-8">
        
        {/* Header */}
        <div className="bg-slate-950 px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-600 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-600/20">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">{t.secretAdminTitle}</h3>
              <p className="text-xs text-slate-400">{t.secretAdminSubtitle}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          
          <div className="text-center py-2">
            <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <KeyRound className="w-8 h-8 text-orange-400" />
            </div>
            <p className="text-xs text-slate-300">
              {language === 'ar' ? 'الرجاء إدخال الرمز السري للإدارة للولوج للوحة التحكم' : 'Veuillez saisir le code PIN confidentiel'}
            </p>
            <span className="text-[11px] text-slate-500 font-mono mt-1 block">Demo Code: 2026#DARCOM</span>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-950/60 border border-red-500/40 text-red-300 rounded-xl text-xs font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">{t.enterAdminPin}</label>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                disabled={lockoutTimer > 0}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono tracking-widest text-center text-base focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute rtl:left-3 right-3 text-slate-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {lockoutTimer > 0 && (
            <div className="p-3 bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs rounded-xl text-center font-bold font-tabular">
              {language === 'ar' ? `مقفول مؤقتاً: انتظر ${lockoutTimer} ثانية` : `Bloqué : patientez ${lockoutTimer}s`}
            </div>
          )}

          <button
            type="submit"
            disabled={lockoutTimer > 0 || !pinInput.trim()}
            className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg shadow-orange-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            <span>{t.adminUnlockBtn}</span>
          </button>

        </form>

      </div>
    </div>
  );
};
