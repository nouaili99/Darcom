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
          ? 'كلمة السر الجديدة وتأكيدها غير متطابقتين!'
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
                mode === 'setup'
                  ? 'bg-gradient-to-tr from-emerald-600 to-teal-500 shadow-emerald-600/20'
                  : 'bg-gradient-to-tr from-orange-600 to-amber-500 shadow-orange-600/20'
              }`}
            >
              {mode === 'setup' ? (
                <ShieldCheck className="w-5 h-5 text-white" />
              ) : (
                <Lock className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {mode === 'setup'
                  ? isRtl
                    ? 'تعيين كلمة سر الإدارة (الدخول الأول)'
                    : 'Créer le mot de passe Admin'
                  : mode === 'recover'
                    ? isRtl
                      ? 'استرداد حساب الإدارة المحمي'
                      : 'Récupération sécurisée Admin'
                    : isRtl
                      ? 'دخول الإدارة'
                      : 'Connexion Administration'}
              </h3>
              <p className="text-xs text-slate-400">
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
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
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
          className="p-6 space-y-5"
        >
          <div className="text-center py-1 space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto shadow-inner">
              <KeyRound className={`w-7 h-7 ${mode === 'setup' ? 'text-emerald-400' : 'text-orange-400'}`} />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {mode === 'setup'
                ? isRtl
                  ? 'اختر كلمة سر قوية (6 أحرف أو أرقام على الأقل) واحتفظ بمفتاح الاسترداد أدناه. لن يتمكن أي شخص من تغيير كلمة السر بدونه.'
                  : 'Choisissez un mot de passe fort (6 caractères min.) et conservez la clé de récupération ci-dessous.'
                : mode === 'recover'
                  ? isRtl
                    ? 'لأمانك، لا يمكن إعادة تعيين كلمة السر إلا بإدخال مفتاح الاسترداد السري الذي حفظته عند التفعيل.'
                    : 'Entrez votre clé de récupération secrète pour définir un nouveau mot de passe.'
                  : isRtl
                    ? 'أدخل كلمة سر الإدارة التي قمت بحفظها لفتح لوحة التحكم.'
                    : 'Saisissez votre mot de passe administrateur pour accéder au tableau de bord.'}
            </p>
          </div>

          {infoMsg && (
            <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-bold flex items-start gap-2 select-all">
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

          {mode === 'setup' && (
            <div className="bg-slate-950/80 border border-amber-500/40 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-amber-300">
                  {isRtl ? 'مفتاح الاسترداد السري (يُعرض مرة واحدة):' : 'Clé de récupération secrète (à sauvegarder) :'}
                </span>
                <button
                  type="button"
                  onClick={handleCopyRecovery}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-600 text-white hover:bg-slate-700 text-[11px] font-bold cursor-pointer"
                >
                  {copiedRecovery ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRecovery ? (isRtl ? 'تم النسخ' : 'Copié') : isRtl ? 'نسخ' : 'Copier'}</span>
                </button>
              </div>
              <div
                dir="ltr"
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-center font-mono text-xs sm:text-sm font-extrabold text-amber-300 tracking-wider select-all"
              >
                {generatedRecoveryKey}
              </div>
              <label className="flex items-start gap-2 text-[11px] font-bold text-slate-200 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={savedRecoveryConfirmed}
                  onChange={(e) => setSavedRecoveryConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-600 text-orange-500 focus:ring-orange-500"
                />
                <span>
                  {isRtl
                    ? 'قمت بنسخ مفتاح الاسترداد السري وحفظه في مكان آمن'
                    : 'J’ai copié et sauvegardé ma clé de récupération en lieu sûr'}
                </span>
              </label>
            </div>
          )}

          {mode === 'recover' && (
            <>
              {recoveryConfigured ? (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-300">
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
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-amber-300 font-mono text-center text-sm font-bold focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-50"
                  />
                </div>
              ) : (
                <div className="p-4 bg-red-950/60 border border-red-500/40 rounded-2xl text-xs text-red-200 font-bold leading-relaxed space-y-2">
                  <p>
                    {isRtl
                      ? 'تم تعطيل إعادة التعيين المفتوحة لحماية الإدارة من الاختراق، ولم يتم إعداد مفتاح استرداد مسبق لهذا الحساب.'
                      : 'La réinitialisation ouverte est désactivée pour protéger l’administration, et aucune clé de récupération n’a été configurée.'}
                  </p>
                  <p className="font-medium text-red-300">
                    {isRtl
                      ? 'يمكن تغيير كلمة السر وتوليد مفتاح استرداد فقط من داخل لوحة الإدارة بعد تسجيل الدخول بكلمة السر الصحيحة.'
                      : 'Vous pouvez changer le mot de passe et générer une clé de récupération uniquement depuis le tableau de bord une fois connecté.'}
                  </p>
                </div>
              )}
            </>
          )}

          {(mode !== 'recover' || recoveryConfigured) && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-300">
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
                className="flex items-center rounded-xl bg-slate-950 border border-slate-700 focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-orange-500 overflow-hidden transition-all"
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
          )}

          {(mode === 'setup' || (mode === 'recover' && recoveryConfigured)) && (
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
                  disabled={lockoutTimer > 0}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="••••••"
                  className="flex-1 px-4 py-3 bg-transparent text-white font-mono tracking-widest text-center text-base focus:outline-none disabled:opacity-50"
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
              {isRtl ? `مقفول مؤقتاً للحماية: انتظر ${lockoutTimer} ثانية` : `Bloqué : patientez ${lockoutTimer}s`}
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
              className={`w-full py-3 rounded-xl text-white font-bold text-sm shadow-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer ${
                mode === 'setup'
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'
                  : 'bg-orange-600 hover:bg-orange-700 shadow-orange-600/30'
              }`}
            >
              {mode === 'setup' ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>
                {mode === 'setup'
                  ? isRtl
                    ? 'حفظ كلمة السر وفتح الإدارة'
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

          {mode === 'login' && (
            <div className="pt-2 border-t border-slate-800 text-center">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setInfoMsg(null);
                  setPasswordInput('');
                  setConfirmPasswordInput('');
                  setMode('recover');
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-orange-400 transition-colors cursor-pointer"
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
            <div className="pt-2 border-t border-slate-800 text-center">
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
                className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-orange-400 transition-colors cursor-pointer"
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
