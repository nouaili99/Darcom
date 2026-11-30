import React, { useState, useEffect } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import {
  normalizeAdminPassword,
  hasAdminPassword,
  saveAdminPassword,
  clearAdminPassword,
  verifyAdminPassword,
  setAdminSessionUnlocked,
} from '../utils/adminAuth';
import { X, Lock, ShieldAlert, KeyRound, Eye, EyeOff, ShieldCheck, CheckCircle2, RotateCcw } from 'lucide-react';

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

  const [isFirstTimeSetup, setIsFirstTimeSetup] = useState<boolean>(() => !hasAdminPassword());
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutTimer, setLockoutTimer] = useState(0);
  const [confirmResetStep, setConfirmResetStep] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  useEffect(() => {
    if (lockoutTimer <= 0) return;
    const interval = setInterval(() => {
      setLockoutTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  const normalizedPass = normalizeAdminPassword(passwordInput);
  const normalizedConfirm = normalizeAdminPassword(confirmPasswordInput);
  const isSetupMatch =
    normalizedPass.length >= 4 &&
    normalizedConfirm.length > 0 &&
    normalizedPass === normalizedConfirm;

  const handleFirstSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (normalizedPass.length < 4) {
      setErrorMsg(
        isRtl
          ? 'يجب أن تتكون كلمة السر من 4 أحرف أو أرقام على الأقل.'
          : 'Le mot de passe doit contenir au moins 4 caractères.'
      );
      return;
    }

    if (normalizedPass !== normalizedConfirm) {
      setErrorMsg(
        isRtl
          ? 'كلمة السر وتأكيدها غير متطابقين! تأكد من كتابة نفس الكلمة في الخانتين.'
          : 'Les deux mots de passe ne correspondent pas !'
      );
      return;
    }

    saveAdminPassword(normalizedPass);
    setAdminSessionUnlocked(true);
    onUnlockSuccess();
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutTimer > 0) return;
    setErrorMsg(null);
    setInfoMsg(null);

    if (verifyAdminPassword(passwordInput)) {
      setAdminSessionUnlocked(true);
      onUnlockSuccess();
    } else {
      const nextFail = failedAttempts + 1;
      setFailedAttempts(nextFail);
      if (nextFail >= 3) {
        setLockoutTimer(60);
        setFailedAttempts(0);
        setErrorMsg(t.adminLockoutMsg);
      } else {
        setErrorMsg(
          `${t.adminPinError} (${3 - nextFail} ${isRtl ? 'محاولات متبقية' : 'tentatives restantes'})`
        );
      }
      setPasswordInput('');
    }
  };

  const handleResetPassword = () => {
    if (!confirmResetStep) {
      setConfirmResetStep(true);
      return;
    }
    clearAdminPassword();
    setIsFirstTimeSetup(true);
    setPasswordInput('');
    setConfirmPasswordInput('');
    setFailedAttempts(0);
    setLockoutTimer(0);
    setErrorMsg(null);
    setConfirmResetStep(false);
    setInfoMsg(
      isRtl
        ? 'تم مسح كلمة السر السابقة. اكتب الآن كلمة سر جديدة باختيارك للدخول الأول.'
        : 'Ancien mot de passe effacé. Définissez maintenant votre nouveau mot de passe.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-slate-900 border border-slate-700 text-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden my-8">
        
        {/* Header */}
        <div className="bg-slate-950 px-6 py-5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg ${
                isFirstTimeSetup
                  ? 'bg-gradient-to-tr from-emerald-600 to-teal-500 shadow-emerald-600/20'
                  : 'bg-gradient-to-tr from-orange-600 to-amber-500 shadow-orange-600/20'
              }`}
            >
              {isFirstTimeSetup ? (
                <ShieldCheck className="w-5 h-5 text-white" />
              ) : (
                <Lock className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {isFirstTimeSetup
                  ? isRtl
                    ? 'تعيين كلمة سر الإدارة (الدخول الأول)'
                    : 'Créer le mot de passe Admin'
                  : isRtl
                    ? 'دخول الإدارة'
                    : 'Connexion Administration'}
              </h3>
              <p className="text-xs text-slate-400">
                {isFirstTimeSetup
                  ? isRtl
                    ? 'اكتب كلمة سرك الخاصة وسيتم حفظها آلياً'
                    : 'Choisissez votre mot de passe personnel'
                  : t.secretAdminSubtitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={isFirstTimeSetup ? handleFirstSetupSubmit : handleUnlockSubmit} className="p-6 space-y-5">
          
          <div className="text-center py-1 space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto shadow-inner">
              <KeyRound className={`w-7 h-7 ${isFirstTimeSetup ? 'text-emerald-400' : 'text-orange-400'}`} />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {isFirstTimeSetup
                ? isRtl
                  ? 'هذا هو الدخول الأول للإدارة: اكتب كلمة السر التي تختارها (4 أحرف أو أرقام على الأقل) ليتم حفظها آلياً، ويمكنك تغييرها في أي وقت من داخل لوحة الإدارة.'
                  : 'Première connexion : définissez votre mot de passe (4 caractères min.). Il sera enregistré automatiquement et modifiable depuis l’administration.'
                : isRtl
                  ? 'أدخل كلمة سر الإدارة التي قمت بحفظها لفتح لوحة التحكم.'
                  : 'Saisissez votre mot de passe administrateur pour accéder au tableau de bord.'}
            </p>
          </div>

          {infoMsg && (
            <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
              <span>{infoMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-950/60 border border-red-500/40 text-red-300 rounded-xl text-xs font-bold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Password Input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-300">
              {isFirstTimeSetup
                ? isRtl
                  ? 'كلمة السر الجديدة (4 أحرف أو أرقام على الأقل)'
                  : 'Nouveau mot de passe (4 caractères min.)'
                : isRtl
                  ? 'كلمة سر الإدارة'
                  : 'Mot de passe Admin'}
            </label>
            <div
              dir="ltr"
              className="flex items-center rounded-xl bg-slate-950 border border-slate-700 focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500 overflow-hidden transition-all"
            >
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoFocus
                autoComplete={isFirstTimeSetup ? 'new-password' : 'current-password'}
                disabled={lockoutTimer > 0}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••"
                className="flex-1 px-4 py-3 bg-transparent text-white font-mono tracking-widest text-center text-base focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="px-3.5 py-3 text-slate-400 hover:text-white transition-colors cursor-pointer flex-shrink-0"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password Input (First-Time Setup Only) */}
          {isFirstTimeSetup && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
                {isRtl ? 'تأكيد كلمة السر' : 'Confirmer le mot de passe'}
              </label>
              <div
                dir="ltr"
                className="flex items-center rounded-xl bg-slate-950 border border-slate-700 focus-within:ring-2 focus-within:ring-emerald-500 focus-within:border-emerald-500 overflow-hidden transition-all"
              >
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="••••"
                  className="flex-1 px-4 py-3 bg-transparent text-white font-mono tracking-widest text-center text-base focus:outline-none"
                />
                {isSetupMatch && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 mr-2 flex-shrink-0" />
                )}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="px-3.5 py-3 text-slate-400 hover:text-white transition-colors cursor-pointer flex-shrink-0"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {lockoutTimer > 0 && (
            <div className="p-3 bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs rounded-xl text-center font-bold font-tabular">
              {isRtl ? `مقفول مؤقتاً: انتظر ${lockoutTimer} ثانية` : `Bloqué : patientez ${lockoutTimer}s`}
            </div>
          )}

          <button
            type="submit"
            disabled={
              lockoutTimer > 0 ||
              !normalizedPass ||
              (isFirstTimeSetup && !normalizedConfirm)
            }
            className={`w-full py-3 rounded-xl text-white font-bold text-sm shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer ${
              isFirstTimeSetup
                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'
                : 'bg-orange-600 hover:bg-orange-700 shadow-orange-600/30'
            }`}
          >
            {isFirstTimeSetup ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span>
              {isFirstTimeSetup
                ? isRtl
                  ? 'حفظ كلمة السر وفتح الإدارة'
                  : 'Enregistrer et ouvrir l’administration'
                : isRtl
                  ? 'دخول إلى لوحة الإدارة'
                  : 'Ouvrir l’administration'}
            </span>
          </button>

          {/* Reset option when a password is already saved */}
          {!isFirstTimeSetup && (
            <div className="pt-2 border-t border-slate-800 text-center">
              {!confirmResetStep ? (
                <button
                  type="button"
                  onClick={handleResetPassword}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>
                    {isRtl
                      ? 'نسيت كلمة السر؟ مسح وإعادة التعيين'
                      : 'Mot de passe oublié ? Réinitialiser'}
                  </span>
                </button>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-[11px] text-amber-300 font-semibold">
                    {isRtl ? 'هل تريد مسح كلمة السر القديمة وتعيين واحدة جديدة؟' : 'Effacer l’ancien mot de passe ?'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      {isRtl ? 'نعم، مسح الآن' : 'Oui, effacer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetStep(false)}
                      className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </form>

      </div>
    </div>
  );
};
