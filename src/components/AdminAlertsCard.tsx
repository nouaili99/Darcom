import React, { useEffect, useState } from 'react';
import { Language } from '../types/marketplace';
import { MOCK_CATEGORIES } from '../data/mockData';
import { auth, onAuthStateChanged, signInWithGoogleResilient, User } from '../firebase';
import { isAuthorizedAdminUser } from '../utils/visitorAnalytics';
import { copyTextSafe } from '../utils/iosCompat';
import {
  AdminAlertConfig,
  fetchAlertConfigFromCloud,
  generateDefaultNtfyTopic,
  playNotificationChime,
  requestBrowserNotificationPermission,
  sanitizeNtfyTopic,
  saveAlertConfigToCloud,
  sendNtfyPushToTopic,
  showLocalBrowserNotification,
  subscribeAdminLiveRegistrations,
} from '../utils/adminAlerts';
import {
  Bell,
  BellRing,
  Check,
  Copy,
  ExternalLink,
  LogIn,
  RefreshCw,
  Send,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface AdminAlertsCardProps {
  language: Language;
  onLiveRegistrationDetected?: () => void;
}

export const AdminAlertsCard: React.FC<AdminAlertsCardProps> = ({
  language,
  onLiveRegistrationDetected,
}) => {
  const isRtl = language === 'ar';
  const [firebaseUser, setFirebaseUser] = useState<User | null>(() => auth.currentUser);
  const [config, setConfig] = useState<AdminAlertConfig>(() => ({
    ntfyTopic: generateDefaultNtfyTopic(),
    enabled: false,
    browserAlertsEnabled: true,
    soundEnabled: true,
  }));
  const [topicDraft, setTopicDraft] = useState('');
  const [permissionState, setPermissionState] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [copiedTopic, setCopiedTopic] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [lastLiveAlert, setLastLiveAlert] = useState<string | null>(null);

  const isAdminVerified = isAuthorizedAdminUser(
    firebaseUser?.email,
    firebaseUser?.emailVerified
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setFirebaseUser(u));
    return () => unsub();
  }, []);

  useEffect(() => {
    let active = true;
    void fetchAlertConfigFromCloud().then((loaded) => {
      if (!active) return;
      setConfig(loaded);
      setTopicDraft(loaded.ntfyTopic);
    });
    return () => {
      active = false;
    };
  }, [isAdminVerified]);

  // Real-time Firestore listener while Admin is signed in
  useEffect(() => {
    if (!isAdminVerified) return;

    const unsubscribe = subscribeAdminLiveRegistrations({
      onNewRegistration: (evt) => {
        const catLabel = evt.categoryId
          ? MOCK_CATEGORIES.find((c) => c.id === evt.categoryId)?.name[language] || evt.categoryId
          : '';
        const headline =
          evt.role === 'provider'
            ? isRtl
              ? `🔔 حرفي جديد: ${evt.name}`
              : `🔔 Nouvel artisan : ${evt.name}`
            : isRtl
              ? `🔔 حريف جديد: ${evt.name}`
              : `🔔 Nouveau client : ${evt.name}`;
        const details = [evt.governorate, catLabel].filter(Boolean).join(' · ');

        setLastLiveAlert(`${headline}${details ? ` (${details})` : ''}`);

        if (config.soundEnabled) {
          playNotificationChime();
        }
        if (config.browserAlertsEnabled) {
          void showLocalBrowserNotification(headline, details || 'DARCOM');
        }
        onLiveRegistrationDetected?.();
      },
    });

    return () => unsubscribe();
  }, [
    isAdminVerified,
    config.soundEnabled,
    config.browserAlertsEnabled,
    isRtl,
    language,
    onLiveRegistrationDetected,
  ]);

  const handleEnableBrowserAlerts = async () => {
    const result = await requestBrowserNotificationPermission();
    setPermissionState(result);
    if (result === 'granted') {
      const next = { ...config, browserAlertsEnabled: true };
      const res = await saveAlertConfigToCloud(next);
      setConfig(res.config);
      playNotificationChime();
      await showLocalBrowserNotification(
        isRtl ? 'تم تفعيل إشعارات داركم 🔔' : 'Notifications DARCOM activées 🔔',
        isRtl
          ? 'سيصلك تنبيه فوري عند أي تسجيل جديد أو طلب.'
          : 'Vous recevrez une alerte à chaque nouvelle activité.'
      );
      setStatusFeedback({
        type: 'ok',
        text: isRtl ? 'تم تفعيل إشعارات المتصفح والصوت بنجاح.' : 'Notifications navigateur activées.',
      });
    } else if (result === 'denied') {
      setStatusFeedback({
        type: 'err',
        text: isRtl
          ? 'المتصفح منع الإشعارات؛ فعّل الإشعارات من إعدادات الموقع في المتصفح أو استعمل تطبيق ntfy بالأسفل.'
          : 'Autorisation refusée par le navigateur. Utilisez l’application ntfy ci-dessous.',
      });
    }
  };

  const handleSaveCloudAlerts = async (nextEnabled: boolean) => {
    setIsSaving(true);
    setStatusFeedback(null);
    const cleanTopic = sanitizeNtfyTopic(topicDraft || config.ntfyTopic);
    setTopicDraft(cleanTopic);

    const res = await saveAlertConfigToCloud({
      ...config,
      ntfyTopic: cleanTopic,
      enabled: nextEnabled,
    });
    setConfig(res.config);
    setIsSaving(false);

    if (res.savedToCloud) {
      setStatusFeedback({
        type: 'ok',
        text: nextEnabled
          ? isRtl
            ? 'تم تفعيل وحفظ قناة تنبيهات الهاتف في السحابة بنجاح!'
            : 'Canal d’alertes enregistré et activé dans le cloud !'
          : isRtl
            ? 'تم إيقاف تنبيهات ntfy مؤقتاً.'
            : 'Alertes ntfy mises en pause.',
      });
    } else {
      setStatusFeedback({
        type: 'err',
        text: isRtl
          ? 'سجّل الدخول بحساب Google الإدارة أولاً حتى تُحفظ القناة لكل الزوار.'
          : 'Connectez-vous avec le Google Admin pour synchroniser le canal.',
      });
    }
  };

  const handleSendTestPush = async () => {
    setIsTesting(true);
    setStatusFeedback(null);
    const activeTopic = sanitizeNtfyTopic(topicDraft || config.ntfyTopic);
    setTopicDraft(activeTopic);

    if (config.soundEnabled) {
      playNotificationChime();
    }
    if (permissionState === 'granted') {
      void showLocalBrowserNotification(
        isRtl ? 'تجربة تنبيه داركم 🔔' : 'Test alerte DARCOM 🔔',
        isRtl ? 'الإشعارات المباشرة تعمل بنجاح!' : 'Les notifications en direct fonctionnent !'
      );
    }

    const ok = await sendNtfyPushToTopic(
      activeTopic,
      'DARCOM: Test Alert Ready',
      isRtl
        ? '🔔 تجربة ناجحة من منصة داركم! سيصلك تنبيه مثل هذا تلقائياً على هاتفك فور تسجيل أي حرفي أو طلب جديد.'
        : '🔔 Test réussi ! Vous recevrez une alerte similaire dès qu’un artisan ou une demande arrive.',
      'high'
    );
    setIsTesting(false);
    setStatusFeedback({
      type: ok ? 'ok' : 'err',
      text: ok
        ? isRtl
          ? `تم إرسال إشعار تجريبي إلى القناة (${activeTopic}). تفقد تطبيق ntfy على هاتفك الآن!`
          : `Notification test envoyée vers (${activeTopic}).`
        : isRtl
          ? 'تعذّر إرسال التجربة حالياً، تثبت من اتصال الإنترنت.'
          : 'Échec de l’envoi test.',
    });
  };

  const handleCopyTopic = async () => {
    const activeTopic = sanitizeNtfyTopic(topicDraft || config.ntfyTopic);
    const copied = await copyTextSafe(activeTopic);
    if (copied) {
      setCopiedTopic(true);
      setTimeout(() => setCopiedTopic(false), 2500);
    }
  };

  return (
    <section className="bg-white rounded-3xl p-5 sm:p-6 border border-sky-200 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0284C7] to-indigo-600 text-white flex items-center justify-center shadow-md flex-shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
              {isRtl
                ? 'تنبيهات الهاتف التلقائية (حتى ترتاح من المراقبة)'
                : 'Alertes téléphone automatiques 24h/24'}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              {isRtl
                ? 'يصلك إشعار فوري على هاتفك كلما سجّل حرفي جديد أو زبون أو وصل طلب — حتى عندما تكون المنصة مغلقة.'
                : 'Recevez une alerte instantanée à chaque nouvelle inscription ou commande, même application fermée.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span
            className={`px-3 py-1 rounded-xl text-xs font-extrabold border ${
              config.enabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {config.enabled
              ? isRtl
                ? '🟢 تنبيهات الهاتف مفعّلة'
                : '🟢 Alertes actives'
              : isRtl
                ? '⚪ غير مفعّلة بعد'
                : '⚪ Non activée'}
          </span>
        </div>
      </div>

      {lastLiveAlert && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-extrabold flex items-center gap-2">
          <Bell className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{lastLiveAlert}</span>
        </div>
      )}

      {statusFeedback && (
        <div
          className={`p-3 rounded-2xl text-xs font-bold border ${
            statusFeedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-amber-50 text-amber-900 border-amber-200'
          }`}
        >
          {statusFeedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Option 1: Lock-screen 24/7 Push via ntfy */}
        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#0284C7]" />
              <h4 className="font-extrabold text-sm text-slate-900">
                {isRtl
                  ? '1. إشعارات 24/24 والمنصة مغلقة (تطبيق ntfy المجاني)'
                  : '1. Push mobile 24h/24 (app gratuite ntfy)'}
              </h4>
            </div>
          </div>

          <div className="bg-white/90 border border-sky-200 rounded-xl p-3 space-y-1.5 text-xs text-slate-700 leading-relaxed">
            <p className="font-bold text-slate-900">
              {isRtl ? 'طريقة التفعيل في دقيقة واحدة (مرة واحدة فقط):' : 'Activation en 1 minute (une seule fois) :'}
            </p>
            <p>
              <span className="font-extrabold text-[#0284C7]">{isRtl ? '1. ' : '1. '}</span>
              {isRtl
                ? 'اضغط على الزر البرتقالي «تفعيل إشعارات الهاتف الآن» بالأسفل.'
                : 'Appuyez sur « Activer les alertes » ci-dessous.'}
            </p>
            <p>
              <span className="font-extrabold text-[#0284C7]">{isRtl ? '2. ' : '2. '}</span>
              {isRtl
                ? 'انسخ اسم قناتك بالزر الأسود ثم ثبّت تطبيق ntfy المجاني على هاتفك وافتحه، واضغط علامة (+) وألصق الاسم ثم Subscribe.'
                : 'Copiez votre canal, installez l’app ntfy, appuyez sur (+), collez le nom et validez.'}
            </p>
            <p>
              <span className="font-extrabold text-[#0284C7]">{isRtl ? '3. ' : '3. '}</span>
              {isRtl
                ? 'اضغط «تجربة إشعار الآن» للتأكد أنه يظهر على شاشة هاتفك.'
                : 'Cliquez sur « Tester » pour vérifier la réception sur votre mobile.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 block">
              {isRtl ? 'اسم قناتك السرية الخاصة (انسخه والصقه في تطبيق ntfy):' : 'Nom de votre canal privé (à coller dans ntfy) :'}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                dir="ltr"
                value={topicDraft}
                onChange={(e) => setTopicDraft(e.target.value)}
                placeholder="darcom-tn-xxxxxxxx"
                className="flex-1 px-3 py-2 rounded-xl border border-sky-200 bg-white font-mono text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
              />
              <button
                type="button"
                onClick={handleCopyTopic}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              >
                {copiedTopic ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedTopic ? (isRtl ? 'نُسخ!' : 'Copié') : isRtl ? 'نسخ' : 'Copier'}</span>
              </button>
              <button
                type="button"
                title={isRtl ? 'توليد اسم قناة جديد' : 'Nouveau canal'}
                onClick={() => setTopicDraft(generateDefaultNtfyTopic())}
                className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {!isAdminVerified ? (
              <button
                type="button"
                onClick={() => void signInWithGoogleResilient()}
                className="px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>
                  {isRtl ? '1. دخول Google الإدارة للتفعيل' : '1. Connexion Google Admin'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSaveCloudAlerts(!config.enabled)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors ${
                  config.enabled
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-orange-600 hover:bg-orange-700 text-white'
                }`}
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>
                  {isSaving
                    ? isRtl
                      ? 'جاري الحفظ...'
                      : 'Enregistrement...'
                    : config.enabled
                      ? isRtl
                        ? 'مفعّل ✓ (اضغط لإيقافه)'
                        : 'Activé ✓ (pause)'
                      : isRtl
                        ? '1. تفعيل إشعارات الهاتف الآن'
                        : '1. Activer les alertes'}
                </span>
              </button>
            )}

            <a
              href="https://play.google.com/store/apps/details?id=io.heckel.ntfy"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{isRtl ? '2. تنزيل تطبيق ntfy (Play Store)' : '2. Installer ntfy'}</span>
            </a>

            <button
              type="button"
              disabled={isTesting}
              onClick={() => void handleSendTestPush()}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isTesting ? (isRtl ? 'جاري الإرسال...' : 'Envoi...') : isRtl ? '3. تجربة إشعار الآن' : '3. Tester'}</span>
            </button>
          </div>
        </div>

        {/* Option 2: Direct Browser / App Live Alerts */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-orange-600" />
              <h4 className="font-extrabold text-sm text-slate-900">
                {isRtl
                  ? '2. إشعارات التطبيق المباشرة وصوت التنبيه'
                  : '2. Notifications directes & alerte sonore'}
              </h4>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isRtl
                ? 'عندما يكون تطبيق داركم مفتوحاً أو في الخلفية على هاتفك، يعرض إشعاراً على شريط الهاتف مع رنّة خفيفة فور حدوث أي تسجيل جديد.'
                : 'Lorsque DARCOM est ouvert ou réduit, affiche une notification système avec un signal sonore à chaque inscription.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => void handleEnableBrowserAlerts()}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors ${
                permissionState === 'granted'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>
                {permissionState === 'granted'
                  ? isRtl
                    ? 'إشعارات المتصفح مسموح بها ✓'
                    : 'Notifications autorisées ✓'
                  : isRtl
                    ? 'تفعيل إشعارات المتصفح'
                    : 'Autoriser notifications'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = { ...config, soundEnabled: !config.soundEnabled };
                setConfig(next);
                void saveAlertConfigToCloud(next);
                if (next.soundEnabled) playNotificationChime();
              }}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              {config.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#0284C7]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>
                {config.soundEnabled
                  ? isRtl
                    ? 'الصوت: مفعّل'
                    : 'Son : activé'
                  : isRtl
                    ? 'الصوت: صامت'
                    : 'Son : muet'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
