import React, { useState, useEffect } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import {
  normalizeAdminPassword,
  hasAdminPassword,
  saveAdminPassword,
  verifyAdminPassword,
  getAdminLockoutRemainingSeconds,
  recordAdminFailedAttempt,
  resetAdminFailedAttempts,
  setAdminSessionUnlocked,
} from '../utils/adminAuth';
import { auth, signInWithGoogleResilient, signOut } from '../firebase';
import { AUTHORIZED_ADMIN_EMAIL, isAuthorizedAdminUser } from '../utils/visitorAnalytics';
import { BackButton } from './BackButton';
import {
  X,
  Lock,
  ShieldAlert,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  LogIn,
} from 'lucide-react';

interface SecretAdminPINModalProps {
  language: Language;
  onClose: () => void;
  onUnlockSuccess: () => void;
}

type ModalMode = 'login' | 'recover';

export const SecretAdminPINModal: React.FC<SecretAdminPINModalProps> = ({
  language,
  onClose,
  onUnlockSuccess,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [mode, setMode] = useState<ModalMode>('login');
  const [hasLocalPassword] = useState<boolean>(() => hasAdminPassword());
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [recoverGoogleVerified, setRecoverGoogleVerified] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [lockoutTimer, setLockoutTimer] = useState<number>(() => getAdminLockoutRemainingSeconds());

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
      const remaining = getAdminLockoutRemainingSeconds();
      setLockoutTimer(remaining);
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  const normalizedPass = normalizeAdminPassword(passwordInput);
  const normalizedConfirm = normalizeAdminPassword(confirmPasswordInput);
  const isRecoverMatch =
    normalizedPass.length >= 6 &&
    normalizedConfirm.length > 0 &&
    normalizedPass === normalizedConfirm;

  const verifyWithAuthorizedGoogle = async (purpose: 'unlock' | 'recover'): Promise<void> => {
    const currentLockout = getAdminLockoutRemainingSeconds();
    if (currentLockout > 0) {
      setLockoutTimer(currentLockout);
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setIsGoogleLoading(true);

    try {
      const result = await signInWithGoogleResilient();
      if (!result) return;
      const user = result.user;

      if (!isAuthorizedAdminUser(user.email, user.emailVerified)) {
        await signOut(auth);
        const res = recordAdminFailedAttempt();
        setLockoutTimer(res.lockoutSeconds);
        setErrorMsg(
          isRtl
            ? `الحساب (${user.email || 'غير معروف'}) غير مخوّل للدخول إلى الإدارة. يُسمح فقط بحساب الإدارة المعتمد.`
            : `Le compte (${user.email || 'inconnu'}) n’est pas autorisé. Seul le compte administrateur officiel est accepté.`
        );
        return;
      }

      resetAdminFailedAttempts();

      if (purpose === 'unlock') {
        setAdminSessionUnlocked(true);
        onUnlockSuccess();
      } else {
        setRecoverGoogleVerified(true);
        setInfoMsg(
          isRtl
            ? 'تم التحقق من هويتك عبر حساب الإدارة المعتمد! يمكنك فتح اللوحة مباشرة أو تعيين كلمة سر جديدة لهذا المتصفح.'
            : 'Identité vérifiée ! Vous pouvez ouvrir le tableau de bord ou définir un nouveau mot de passe sur ce navigateur.'
        );
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg(
          isRtl ? 'تم إلغاء نافذة تسجيل الدخول بحساب Google.' : 'Connexion Google annulée.'
        );
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          isRtl
            ? 'المتصفح حظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجدداً.'
            : 'La fenêtre popup a été bloquée par votre navigateur.'
        );
      } else {
        setErrorMsg(
          isRtl
            ? 'تعذر التحقق عبر Google حالياً. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.'
            : 'Impossible de vérifier votre compte Google actuellement.'
        );
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentLockout = getAdminLockoutRemainingSeconds();
    if (currentLockout > 0) {
      setLockoutTimer(currentLockout);
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setIsSubmitting(true);

    try {
      const ok = await verifyAdminPassword(passwordInput);
      if (ok) {
        resetAdminFailedAttempts();
        setAdminSessionUnlocked(true);
        onUnlockSuccess();
      } else {
        const res = recordAdminFailedAttempt();
        setLockoutTimer(res.lockoutSeconds);
        if (res.lockoutSeconds > 0) {
          setErrorMsg(t.adminLockoutMsg);
        } else {
          setErrorMsg(
            `${t.adminPinError} (${res.remainingAttempts} ${
              isRtl ? 'محاولات متبقية' : 'tentatives restantes'
            })`
          );
        }
        setPasswordInput('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveNewLocalPasswordAfterGoogle = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!recoverGoogleVerified) {
      setErrorMsg(
        isRtl
          ? 'يرجى التحقق أولاً عبر حساب Google المعتمد.'
          : 'Veuillez d’abord vérifier votre identité via Google.'
      );
      return;
    }

    if (normalizedPass.length < 6) {
      setErrorMsg(
        isRtl
          ? 'يجب أن تتكون كلمة السر الجديدة من 6 أحرف أو أرقام على الأقل.'
          : 'Le nouveau mot de passe doit contenir au moins 6 caractères.'
      );
      return;
    }

    if (normalizedPass !== normalizedConfirm) {
      setErrorMsg(
        isRtl
          ? 'كلمة السر الجديدة وتأكيدها غير متطابقتين!'
          : 'Les deux mots de passe ne correspondent pas !'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await saveAdminPassword(normalizedPass);
      resetAdminFailedAttempts();
      setAdminSessionUnlocked(true);
      onUnlockSuccess();
    } finally {
      setIsSubmitting(false);
    }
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
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-tr from-orange-600 to-amber-500 shadow-orange-600/20">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {mode === 'recover'
                  ? isRtl
                    ? 'التحقق واستعادة دخول الإدارة'
                    : 'Vérification & accès Admin'
                  : isRtl
                    ? 'دخول الإدارة المحمي'
                    : 'Connexion Administration'}
              </h3>
              <p className="text-xs text-slate-400">
                {mode === 'recover'
                  ? isRtl
                    ? 'حماية موحدة عبر حساب Google المعتمد'
                    : 'Vérification sécurisée par compte Google'
                  : t.secretAdminSubtitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <BackButton
              language={language}
              variant="dark"
              compact
              onClick={() => {
                if (mode === 'recover') {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setRecoverGoogleVerified(false);
                  setMode('login');
                } else {
                  onClose();
                }
              }}
            />
            <button
              onClick={onClose}
              type="button"
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="text-center py-1 space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto shadow-inner">
              {mode === 'recover' ? (
                <ShieldCheck className="w-7 h-7 text-emerald-400" />
              ) : (
                <KeyRound className="w-7 h-7 text-orange-400" />
              )}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {mode === 'recover'
                ? isRtl
                  ? 'لإعادة الدخول أو تعيين كلمة سر جديدة لهذا المتصفح، يجب تأكيد الهوية بحساب Google المعتمد للإدارة فقط.'
                  : 'Confirmez votre identité via le compte Google officiel pour accéder ou réinitialiser le mot de passe local.'
                : hasLocalPassword
                  ? isRtl
                    ? 'يمكنك الدخول مباشرة بحساب Google المعتمد من أي متصفح، أو إدخال كلمة السر المحفوظة على هذا الجهاز.'
                    : 'Connectez-vous avec votre compte Google officiel ou avec le mot de passe enregistré sur cet appareil.'
                  : isRtl
                    ? 'لأمان المنصة عند الدخول من متصفح أو جهاز جديد، يتم فتح الإدارة حصرياً عبر حساب Google المعتمد.'
                    : 'Depuis un nouveau navigateur, l’accès est sécurisé exclusivement via votre compte Google administrateur.'}
            </p>
          </div>

          {infoMsg && (
            <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-bold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400 mt-0.5" />
              <span className="break-words">{infoMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-950/60 border border-red-500/40 text-red-300 rounded-xl text-xs font-bold flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 text-red-400 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {lockoutTimer > 0 && (
            <div className="p-3 bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs rounded-xl text-center font-bold font-tabular">
              {isRtl ? `مقفول مؤقتاً للحماية: انتظر ${lockoutTimer} ثانية` : `Bloqué : patientez ${lockoutTimer}s`}
            </div>
          )}

          {mode === 'login' && (
            <div className="space-y-4">
              {/* Verified Cross-Browser Google Sign-In */}
              <div className="bg-slate-950/90 border border-sky-500/35 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-sky-200 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-sky-400" />
                    <span>
                      {isRtl ? 'الدخول الموحد من أي متصفح' : 'Connexion sécurisée multi-navigateurs'}
                    </span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isRtl
                    ? `الحساب المعتمد: ${AUTHORIZED_ADMIN_EMAIL}`
                    : `Compte autorisé : ${AUTHORIZED_ADMIN_EMAIL}`}
                </p>
                <button
                  type="button"
                  disabled={isGoogleLoading || lockoutTimer > 0}
                  onClick={() => void verifyWithAuthorizedGoogle('unlock')}
                  className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-xs sm:text-sm shadow-md transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4 text-sky-600" />
                  <span>
                    {isGoogleLoading
                      ? isRtl
                        ? 'جاري التحقق عبر Google...'
                        : 'Vérification Google...'
                      : isRtl
                        ? 'الدخول بحساب Google المعتمد'
                        : 'Se connecter avec Google Admin'}
                  </span>
                </button>
              </div>

              {/* Optional Local Device Password Form (ONLY if already configured on THIS browser) */}
              {hasLocalPassword && (
                <>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <div className="h-px flex-1 bg-slate-800" />
                    <span>{isRtl ? 'أو بكلمة سر هذا الجهاز' : 'Ou mot de passe local'}</span>
                    <div className="h-px flex-1 bg-slate-800" />
                  </div>

                  <form onSubmit={handleUnlockSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-300">
                        {isRtl ? 'كلمة سر الإدارة المحفوظة هنا' : 'Mot de passe Admin local'}
                      </label>
                      <div
                        dir="ltr"
                        className="flex items-center rounded-xl bg-slate-950 border border-slate-700 focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500 overflow-hidden transition-all"
                      >
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          disabled={lockoutTimer > 0}
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="••••••"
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

                    <button
                      type="submit"
                      disabled={isSubmitting || lockoutTimer > 0 || !normalizedPass}
                      className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg shadow-orange-600/30 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{isRtl ? 'دخول بكلمة السر' : 'Déverrouiller par mot de passe'}</span>
                    </button>

                    <div className="pt-2 border-t border-slate-800 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setInfoMsg(null);
                          setPasswordInput('');
                          setConfirmPasswordInput('');
                          setRecoverGoogleVerified(false);
                          setMode('recover');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition-colors cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>
                          {isRtl
                            ? 'نسيت كلمة سر هذا الجهاز؟ التحقق عبر Google'
                            : 'Mot de passe oublié ? Vérifier via Google'}
                        </span>
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          )}

          {mode === 'recover' && (
            <div className="space-y-4">
              {!recoverGoogleVerified ? (
                <div className="bg-slate-950/90 border border-sky-500/35 rounded-2xl p-4 space-y-3 text-center">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {isRtl
                      ? `اضغط أدناه لتأكيد هويتك بحساب Google المعتمد (${AUTHORIZED_ADMIN_EMAIL})، دون الحاجة لأي رموز استرداد.`
                      : `Confirmez votre identité avec ${AUTHORIZED_ADMIN_EMAIL} sans code de récupération.`}
                  </p>
                  <button
                    type="button"
                    disabled={isGoogleLoading || lockoutTimer > 0}
                    onClick={() => void verifyWithAuthorizedGoogle('recover')}
                    className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-xs sm:text-sm shadow-md transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 text-sky-600" />
                    <span>
                      {isGoogleLoading
                        ? isRtl
                          ? 'جاري التحقق...'
                          : 'Vérification...'
                        : isRtl
                          ? 'التحقق عبر حساب Google المعتمد'
                          : 'Vérifier avec Google Admin'}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminSessionUnlocked(true);
                      onUnlockSuccess();
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{isRtl ? 'فتح لوحة الإدارة مباشرة الآن' : 'Ouvrir l’administration maintenant'}</span>
                  </button>

                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <div className="h-px flex-1 bg-slate-800" />
                    <span>{isRtl ? 'أو تعيين كلمة سر جديدة لهذا المتصفح' : 'Ou définir un nouveau mot de passe'}</span>
                    <div className="h-px flex-1 bg-slate-800" />
                  </div>

                  <form onSubmit={handleSaveNewLocalPasswordAfterGoogle} className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-300">
                        {isRtl ? 'كلمة السر الجديدة (6 أحرف على الأقل)' : 'Nouveau mot de passe (6 car. min.)'}
                      </label>
                      <div
                        dir="ltr"
                        className="flex items-center rounded-xl bg-slate-950 border border-slate-700 focus-within:ring-2 focus-within:ring-orange-500 overflow-hidden"
                      >
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="••••••"
                          className="flex-1 px-4 py-3 bg-transparent text-white font-mono tracking-widest text-center text-base focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="px-3.5 py-3 text-slate-400 hover:text-white cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-300">
                        {isRtl ? 'تأكيد كلمة السر الجديدة' : 'Confirmer le mot de passe'}
                      </label>
                      <div
                        dir="ltr"
                        className="flex items-center rounded-xl bg-slate-950 border border-slate-700 focus-within:ring-2 focus-within:ring-emerald-500 overflow-hidden"
                      >
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          value={confirmPasswordInput}
                          onChange={(e) => setConfirmPasswordInput(e.target.value)}
                          placeholder="••••••"
                          className="flex-1 px-4 py-3 bg-transparent text-white font-mono tracking-widest text-center text-base focus:outline-none"
                        />
                        {isRecoverMatch && <CheckCircle2 className="w-4 h-4 text-emerald-400 mr-3 flex-shrink-0" />}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting || !normalizedPass || !normalizedConfirm}
                      className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{isRtl ? 'حفظ كلمة السر وفتح الإدارة' : 'Enregistrer et ouvrir'}</span>
                    </button>
                  </form>
                </div>
              )}

              <div className="pt-2 border-t border-slate-800 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    setPasswordInput('');
                    setConfirmPasswordInput('');
                    setRecoverGoogleVerified(false);
                    setMode('login');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-orange-400 transition-colors cursor-pointer"
                >
                  {isRtl ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                  <span>{isRtl ? 'العودة لخيارات الدخول' : 'Retour aux options de connexion'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
