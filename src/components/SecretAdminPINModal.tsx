import React, { useState, useEffect } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import {
  normalizeAdminPassword,
  hasAdminPassword,
  hasAdminRecoveryKey,
  generateRecoveryKey,
  saveAdminCredentials,
  verifyAdminPassword,
  verifyAdminRecoveryKey,
  getAdminLockoutRemainingSeconds,
  recordAdminFailedAttempt,
  resetAdminFailedAttempts,
  setAdminSessionUnlocked,
} from '../utils/adminAuth';
import {
  X,
  Lock,
  ShieldAlert,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

interface SecretAdminPINModalProps {
  language: Language;
  onClose: () => void;
  onUnlockSuccess: () => void;
}

type ModalMode = 'setup' | 'login' | 'recover';

export const SecretAdminPINModal: React.FC<SecretAdminPINModalProps> = ({
  language,
  onClose,
  onUnlockSuccess,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [mode, setMode] = useState<ModalMode>(() => (hasAdminPassword() ? 'login' : 'setup'));
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [recoveryKeyInput, setRecoveryKeyInput] = useState('');
  const [generatedRecoveryKey, setGeneratedRecoveryKey] = useState<string>(() => generateRecoveryKey());
  const [savedRecoveryConfirmed, setSavedRecoveryConfirmed] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [lockoutTimer, setLockoutTimer] = useState<number>(() => getAdminLockoutRemainingSeconds());

  const recoveryConfigured = hasAdminRecoveryKey();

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
  const isSetupMatch =
    normalizedPass.length >= 6 &&
    normalizedConfirm.length > 0 &&
    normalizedPass === normalizedConfirm;

  const handleCopyRecovery = async () => {
    try {
      await navigator.clipboard.writeText(generatedRecoveryKey);
      setCopiedRecovery(true);
      setTimeout(() => setCopiedRecovery(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleFirstSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (normalizedPass.length < 6) {
      setErrorMsg(
        isRtl
          ? 'لحماية لوحة الإدارة، يجب أن تتكون كلمة السر من 6 أحرف أو أرقام على الأقل.'
          : 'Pour votre sécurité, le mot de passe doit contenir au moins 6 caractères.'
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

    if (!savedRecoveryConfirmed) {
      setErrorMsg(
        isRtl
          ? 'يرجى نسخ مفتاح الاسترداد السري وتحديد مربع التأكيد قبل المتابعة.'
          : 'Veuillez copier votre clé de récupération et cocher la case de confirmation.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await saveAdminCredentials(normalizedPass, generatedRecoveryKey);
      resetAdminFailedAttempts();
      setAdminSessionUnlocked(true);
      onUnlockSuccess();
    } finally {
      setIsSubmitting(false);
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

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentLockout = getAdminLockoutRemainingSeconds();
    if (currentLockout > 0) {
      setLockoutTimer(currentLockout);
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);

    if (!recoveryConfigured) {
      setErrorMsg(
        isRtl
          ? 'تعذر إعادة التعيين لعدم إعداد مفتاح استرداد مسبق. لا يُسمح بتغيير كلمة السر إلا بعد الدخول بكلمة السر الحالية.'
          : 'Réinitialisation impossible sans clé de récupération enregistrée.'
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
          ? 'كلمة السر الجديدة وتأكيدها غير متطابقين!'
          : 'Les deux mots de passe ne correspondent pas !'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const validRecovery = await verifyAdminRecoveryKey(recoveryKeyInput);
      if (!validRecovery) {
        const res = recordAdminFailedAttempt();
        setLockoutTimer(res.lockoutSeconds);
        if (res.lockoutSeconds > 0) {
          setErrorMsg(
            isRtl
              ? 'تم إيقاف المحاولات مؤقتاً لمدة 60 ثانية بسبب تكرار مفتاح الاسترداد الخاطئ.'
              : 'Trop d’échecs : accès bloqué 60 secondes.'
          );
        } else {
          setErrorMsg(
            isRtl
              ? `مفتاح الاسترداد السري غير صحيح! (${res.remainingAttempts} محاولات متبقية)`
              : `Clé de récupération incorrecte ! (${res.remainingAttempts} essais restants)`
          );
        }
        return;
      }

      const nextFreshKey = generateRecoveryKey();
      await saveAdminCredentials(normalizedPass, nextFreshKey);
      resetAdminFailedAttempts();
      setGeneratedRecoveryKey(nextFreshKey);
      setRecoveryKeyInput('');
      setPasswordInput('');
      setConfirmPasswordInput('');
      setMode('login');
      setInfoMsg(
        isRtl
          ? `تم تحديث كلمة السر بنجاح! مفتاح الاسترداد الجديد الخاص بك هو: ${nextFreshKey} (احفظه الآن في مكان آمن).`
          : `Mot de passe réinitialisé ! Votre nouvelle clé de récupération : ${nextFreshKey}`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-sky-950/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-sky-200 text-slate-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden my-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0284C7] to-[#0369A1] px-6 py-5 flex items-center justify-between text-white border-b border-sky-300/30">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg ${
                mode === 'setup'
                  ? 'bg-emerald-500'
                  : mode === 'recover'
                    ? 'bg-amber-500'
                    : 'bg-orange-500'
              }`}
            >
              {mode === 'setup' ? (
                <ShieldCheck className="w-5 h-5 text-white" />
              ) : (
                <Lock className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white">
                {mode === 'setup'
                  ? isRtl
                    ? 'إعداد أمان الإدارة (للمرة الأولى)'
                    : 'Configuration Sécurité Admin'
                  : mode === 'recover'
                    ? isRtl
                      ? 'استرداد حساب الإدارة المحمي'
                      : 'Récupération sécurisée Admin'
                    : isRtl
                      ? 'دخول الإدارة المحمي'
                      : 'Connexion Administration'}
              </h3>
              <p className="text-xs text-sky-100">
                {mode === 'setup'
                  ? isRtl
                    ? 'كلمة سر مشفرة + مفتاح استرداد خاص بك'
                    : 'Mot de passe chiffré + clé de récupération'
                  : mode === 'recover'
                    ? isRtl
                      ? 'يتطلب التحقق عبر مفتاح الاسترداد السري'
                      : 'Vérification par clé secrète requise'
                    : t.secretAdminSubtitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 flex items-center justify-center text-white transition-colors cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={
            mode === 'setup'
              ? handleFirstSetupSubmit
              : mode === 'recover'
                ? handleRecoverSubmit
                : handleUnlockSubmit
          }
          className="p-6 space-y-4"
        >
          <div className="text-center py-1 space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center mx-auto">
              <KeyRound className={`w-6 h-6 ${mode === 'setup' ? 'text-emerald-600' : 'text-[#0284C7]'}`} />
            </div>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              {mode === 'setup'
                ? isRtl
                  ? 'اختر كلمة سر قوية (6 أحرف أو أرقام على الأقل) واحتفظ بمفتاح الاسترداد أدناه. لن يتمكن أي شخص من تغيير كلمة السر بدونه.'
                  : 'Choisissez un mot de passe fort (6 caractères min.) et conservez la clé de récupération ci-dessous.'
                : mode === 'recover'
                  ? isRtl
                    ? 'لأمانك، لا يمكن إعادة تعيين كلمة السر إلا بإدخال مفتاح الاسترداد السري الذي حفظته عند التفعيل.'
                    : 'Entrez votre clé de récupération secrète pour définir un nouveau mot de passe.'
                  : isRtl
                    ? 'أدخل كلمة سر الإدارة المشفرة لفتح لوحة التحكم.'
                    : 'Saisissez votre mot de passe administrateur pour accéder au tableau de bord.'}
            </p>
          </div>

          {infoMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-bold flex items-start gap-2 select-all">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600 mt-0.5" />
              <span className="break-words">{infoMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-300 text-red-800 rounded-xl text-xs font-bold flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 text-red-600 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Setup Mode: Secret Recovery Key Box */}
          {mode === 'setup' && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-amber-900">
                  {isRtl ? 'مفتاح الاسترداد السري (يُعرض مرة واحدة):' : 'Clé de récupération secrète (à sauvegarder) :'}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRecovery}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 text-[11px] font-bold cursor-pointer"
                >
                  {copiedRecovery ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRecovery ? (isRtl ? 'تم النسخ' : 'Copié') : isRtl ? 'نسخ' : 'Copier'}</span>
                </button>
              </div>
              <div
                dir="ltr"
                className="bg-white border border-amber-200 rounded-xl px-3 py-2 text-center font-mono text-xs sm:text-sm font-extrabold text-slate-900 tracking-wider select-all"
              >
                {generatedRecoveryKey}
              </div>
              <label className="flex items-start gap-2 text-[11px] font-bold text-amber-950 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={savedRecoveryConfirmed}
                  onChange={(e) => setSavedRecoveryConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-amber-400 text-[#0284C7] focus:ring-[#0284C7]"
                />
                <span>
                  {isRtl
                    ? 'قمت بنسخ مفتاح الاسترداد السري وحفظه في مكان آمن'
                    : 'J’ai copié et sauvegardé ma clé de récupération en lieu sûr'}
                </span>
              </label>
            </div>
          )}

          {/* Recovery Mode: Enter Recovery Key or Locked Notice */}
          {mode === 'recover' && (
            <>
              {recoveryConfigured ? (
                <div className="space-y-1.5">
                  <label className="block text-xs font-extrabold text-slate-700">
                    {isRtl ? 'مفتاح الاسترداد السري (DARCOM-...)' : 'Clé de récupération secrète (DARCOM-...)'}
                  </label>
                  <input
                    dir="ltr"
                    type="text"
                    required
                    disabled={lockoutTimer > 0}
                    value={recoveryKeyInput}
                    onChange={(e) => setRecoveryKeyInput(e.target.value)}
                    placeholder="DARCOM-XXXX-XXXX-XXXX"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono text-center text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#0284C7] disabled:opacity-50"
                  />
                </div>
              ) : (
                <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-900 font-bold leading-relaxed space-y-2">
                  <p>
                    {isRtl
                      ? 'تم تعطيل إعادة التعيين المفتوحة لحماية الإدارة من الاختراق، ولم يتم إعداد مفتاح استرداد مسبق لهذا الحساب.'
                      : 'La réinitialisation ouverte est désactivée pour protéger l’administration, et aucune clé de récupération n’a été configurée.'}
                  </p>
                  <p className="font-medium text-red-800">
                    {isRtl
                      ? 'يمكن تغيير كلمة السر وتوليد مفتاح استرداد فقط من داخل لوحة الإدارة بعد تسجيل الدخول بكلمة السر الصحيحة.'
                      : 'Vous pouvez changer le mot de passe et générer une clé de récupération uniquement depuis le tableau de bord une fois connecté.'}
                  </p>
                </div>
              )}
            </>
          )}

          {/* Password Field (shown in login, setup, or recover if recoveryConfigured) */}
          {(mode !== 'recover' || recoveryConfigured) && (
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-slate-700">
                {mode === 'login'
                  ? isRtl
                    ? 'كلمة سر الإدارة'
                    : 'Mot de passe Admin'
                  : isRtl
                    ? 'كلمة السر الجديدة (6 أحرف أو أرقام على الأقل)'
                    : 'Nouveau mot de passe (6 caractères min.)'}
              </label>
              <div
                dir="ltr"
                className="flex items-center rounded-xl bg-slate-50 border border-slate-300 focus-within:ring-2 focus-within:ring-[#0284C7] focus-within:border-[#0284C7] overflow-hidden"
              >
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus={mode !== 'recover'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  disabled={lockoutTimer > 0}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••"
                  className="flex-1 px-4 py-3 bg-transparent text-slate-900 font-mono tracking-widest text-center text-base font-bold focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="px-3.5 py-3 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer flex-shrink-0"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {/* Confirm Password Field (Setup or Recover with key) */}
          {(mode === 'setup' || (mode === 'recover' && recoveryConfigured)) && (
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-slate-700">
                {isRtl ? 'تأكيد كلمة السر' : 'Confirmer le mot de passe'}
              </label>
              <div
                dir="ltr"
                className="flex items-center rounded-xl bg-slate-50 border border-slate-300 focus-within:ring-2 focus-within:ring-emerald-500 focus-within:border-emerald-500 overflow-hidden"
              >
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  disabled={lockoutTimer > 0}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="••••••"
                  className="flex-1 px-4 py-3 bg-transparent text-slate-900 font-mono tracking-widest text-center text-base font-bold focus:outline-none disabled:opacity-50"
                />
                {isSetupMatch && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-2 flex-shrink-0" />
                )}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="px-3.5 py-3 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer flex-shrink-0"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {lockoutTimer > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-300 text-amber-900 text-xs rounded-xl text-center font-extrabold font-tabular">
              {isRtl ? `مقفول مؤقتاً للحماية: انتظر ${lockoutTimer} ثانية` : `Bloqué par sécurité : ${lockoutTimer}s`}
            </div>
          )}

          {(mode !== 'recover' || recoveryConfigured) && (
            <button
              type="submit"
              disabled={
                isSubmitting ||
                lockoutTimer > 0 ||
                !normalizedPass ||
                (mode !== 'login' && !normalizedConfirm) ||
                (mode === 'recover' && !recoveryKeyInput.trim())
              }
              className={`w-full py-3 rounded-xl text-white font-extrabold text-sm shadow-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer ${
                mode === 'setup'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-[#0284C7] hover:bg-[#0369A1]'
              }`}
            >
              {mode === 'setup' ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>
                {mode === 'setup'
                  ? isRtl
                    ? 'حفظ كلمة السر المشفرة وفتح الإدارة'
                    : 'Enregistrer et ouvrir l’administration'
                  : mode === 'recover'
                    ? isRtl
                      ? 'التحقق من المفتاح وتغيير كلمة السر'
                      : 'Vérifier la clé et réinitialiser'
                    : isRtl
                      ? 'دخول إلى لوحة الإدارة'
                      : 'Ouvrir l’administration'}
              </span>
            </button>
          )}

          {/* Switch between Login & Secure Recovery */}
          {mode === 'login' && (
            <div className="pt-2 border-t border-slate-200 text-center">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setPasswordInput('');
                  setConfirmPasswordInput('');
                  setMode('recover');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#0284C7] transition-colors cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>
                  {isRtl
                    ? 'نسيت كلمة السر؟ الاسترداد بمفتاح الأمان السري'
                    : 'Mot de passe oublié ? Récupération par clé'}
                </span>
              </button>
            </div>
          )}

          {mode === 'recover' && (
            <div className="pt-2 border-t border-slate-200 text-center">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setPasswordInput('');
                  setConfirmPasswordInput('');
                  setRecoveryKeyInput('');
                  setMode('login');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0284C7] hover:text-[#0369A1] transition-colors cursor-pointer"
              >
                {isRtl ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                <span>{isRtl ? 'العودة لتسجيل الدخول بكلمة السر' : 'Retour à la connexion'}</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
