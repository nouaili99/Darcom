import { Language } from '../types/marketplace';
import {
  DEFAULT_AD_POSTER_URL,
  PlatformSettings,
  getAdDisplayWhatsAppUrl,
  getPublicShareUrl,
} from './platformSettings';

export interface DailyAdTemplate {
  index: number;
  id: string;
  theme: { ar: string; fr: string };
  badge: { ar: string; fr: string };
  imageUrl: string;
  imageLabel: { ar: string; fr: string };
  headline: { ar: string; fr: string };
  buildCopy: (
    language: Language,
    interactiveUrl: string,
    shortWaUrl: string,
    dateFormatted: string
  ) => string;
}

export const DAILY_AD_ROTATION: DailyAdTemplate[] = [
  {
    index: 0,
    id: 'daily-home-solutions',
    theme: { ar: 'الصيانة المنزلية المضمونة', fr: 'Dépannage & Habitat Garanti' },
    badge: { ar: 'حملة الثقة والجودة', fr: 'Campagne Confiance' },
    imageUrl: DEFAULT_AD_POSTER_URL,
    imageLabel: { ar: 'البوستر الإعلاني الرسمي لداركم', fr: 'Affiche officielle DARCOM' },
    headline: {
      ar: 'إصلاح وصيانة منزلك في تونس بأمان وضمان',
      fr: 'Entretien maison fiable et garanti en Tunisie',
    },
    buildCopy: (lang, interactiveUrl, shortWaUrl, dateFormatted) =>
      lang === 'ar'
        ? `🏠✨ داركم DARCOM (${dateFormatted}) — عطل مفاجئ في المنزل؟ لا تقلق!\nاحجز الآن سباكاً، كهربائياً، فني تكييف أو دهّاناً معتمداً في ولايتك في دقائق، بأسعار واضحة وتحت ضمان داركم.\n\n👆 اضغط على الرابط التفاعلي لطلب الخدمة أو التسجيل:\n🔗 ${interactiveUrl}\n💬 للتواصل الفوري عبر واتساب:\n${shortWaUrl}\n\n#داركم #DARCOM #تونس #خدمات_منزلية #صيانة`
        : `🏠✨ DARCOM Tunisie (${dateFormatted}) — Besoin d’un dépannage rapide à la maison ?\nRéservez un plombier, électricien, frigoriste ou peintre vérifié près de chez vous en quelques clics sous garantie DARCOM.\n\n👆 Cliquez sur le lien interactif :\n🔗 ${interactiveUrl}\n💬 WhatsApp direct :\n${shortWaUrl}\n\n#DARCOM #Tunisie #ServicesMaison #Artisans`,
  },
  {
    index: 1,
    id: 'daily-ac-electricity',
    theme: { ar: 'الكهرباء والتكييف السريع', fr: 'Électricité & Climatisation' },
    badge: { ar: 'حملة التدخل السريع', fr: 'Intervention Express' },
    imageUrl: '/src/assets/images/darcom_promo_services_1796147105736.jpg',
    imageLabel: { ar: 'فني كهرباء وتكييف محترف', fr: 'Technicien clim & électricité' },
    headline: {
      ar: 'صيانة المكيفات وأعطال الكهرباء في كل ولايات تونس',
      fr: 'Maintenance clim et dépannage électrique en Tunisie',
    },
    buildCopy: (lang, interactiveUrl, shortWaUrl, dateFormatted) =>
      lang === 'ar'
        ? `⚡❄️ عرض اليوم (${dateFormatted}) — تكييف ضعيف أو عطل كهربائي في البيت؟\nعبر منصة داركم DARCOM يصلك أقرب فني كهرباء أو تكييف معتمد في ولايتك مع تقدير واضح للتكلفة قبل بدء العمل.\n\n📲 جرّب الطلب التفاعلي الآن:\n🔗 ${interactiveUrl}\n💬 استفسر مباشرة عبر واتساب:\n${shortWaUrl}\n\n#تكييف #كهرباء_تونس #داركم #DARCOM`
        : `⚡❄️ Offre du jour (${dateFormatted}) — Panne électrique ou entretien climatiseur ?\nSur DARCOM, faites appel à un technicien qualifié dans votre gouvernorat avec estimation transparente avant intervention.\n\n📲 Ouvrir la plateforme :\n🔗 ${interactiveUrl}\n💬 Contact WhatsApp :\n${shortWaUrl}\n\n#Climatisation #Electricite #DARCOM #Tunisie`,
  },
  {
    index: 2,
    id: 'daily-plumbing',
    theme: { ar: 'السباكة وكشف التسربات', fr: 'Plomberie & Fuites' },
    badge: { ar: 'حملة السباكة الموثوقة', fr: 'Plomberie Vérifiée' },
    imageUrl: '/src/assets/images/darcom_work_plumbing_1796147107393.jpg',
    imageLabel: { ar: 'أشغال السباكة والصحي', fr: 'Travaux de plomberie' },
    headline: {
      ar: 'إصلاح تسربات المياه والسباكة باحترافية تامة',
      fr: 'Plombier professionnel pour fuites et sanitaires',
    },
    buildCopy: (lang, interactiveUrl, shortWaUrl, dateFormatted) =>
      lang === 'ar'
        ? `🔧💧 إعلان اليوم (${dateFormatted}) — تسريب مياه أو عطل في السباكة والصحّي؟\nاختر أقرب سباك محترف ومقيّم في تونس عبر داركم DARCOM، وتابع وصوله خطوة بخطوة مع حماية كاملة لحقوقك.\n\n👇 رابط الحجز التفاعلي المباشر:\n🔗 ${interactiveUrl}\n💬 واتساب سريع:\n${shortWaUrl}\n\n#سباكة #بلومبي_تونس #داركم #DARCOM`
        : `🔧💧 Sélection du jour (${dateFormatted}) — Fuite d’eau ou problème sanitaire ?\nTrouvez un plombier fiable et noté dans votre ville sur DARCOM avec suivi en direct et protection client.\n\n👇 Lien interactif direct :\n🔗 ${interactiveUrl}\n💬 WhatsApp rapide :\n${shortWaUrl}\n\n#Plomberie #Tunisie #DARCOM`,
  },
  {
    index: 3,
    id: 'daily-construction-btp',
    theme: { ar: 'مقاولات البناء والترميم (Devis)', fr: 'Construction & Rénovation (Devis)' },
    badge: { ar: 'حملة مشاريع البناء', fr: 'Projets & Devis BTP' },
    imageUrl: '/src/assets/images/darcom_promo_construction_1796147106120.jpg',
    imageLabel: { ar: 'مقاولات البناء والتشطيب', fr: 'Chantiers & Bâtiment' },
    headline: {
      ar: 'مشاريع البناء والترميم بمعاينة هندسية وعرض سعر مفصل',
      fr: 'Rénovation & Bâtiment avec visite technique et devis',
    },
    buildCopy: (lang, interactiveUrl, shortWaUrl, dateFormatted) =>
      lang === 'ar'
        ? `🏗️🧱 حملة مشاريع اليوم (${dateFormatted}) — تستعد لبناء أو ترميم منزلك في تونس؟\nمنصة داركم DARCOM تربطك بمقاولين محترفين لمعاينة الموقع وإعداد عرض سعر مفصل (Devis) مع متابعة مضمونة.\n\n🖱️ اطلب معاينة أو عرض سعر عبر الرابط التفاعلي:\n🔗 ${interactiveUrl}\n💬 للتواصل المباشر:\n${shortWaUrl}\n\n#مقاولات #بناء_تونس #ترميم #داركم`
        : `🏗️🧱 Focus BTP du jour (${dateFormatted}) — Un projet de construction ou rénovation en Tunisie ?\nDARCOM vous met en relation avec des entrepreneurs sérieux pour visite technique et devis détaillé.\n\n🖱️ Demander un devis interactif :\n🔗 ${interactiveUrl}\n💬 WhatsApp direct :\n${shortWaUrl}\n\n#BTP #RenovationTunisie #DARCOM`,
  },
  {
    index: 4,
    id: 'daily-waterproofing',
    theme: { ar: 'العزل المائي وحماية الأسطح', fr: 'Étanchéité & Protection Toiture' },
    badge: { ar: 'حملة العزل والحماية', fr: 'Étanchéité Certifiée' },
    imageUrl: '/src/assets/images/darcom_work_waterproofing_1796147108456.jpg',
    imageLabel: { ar: 'أشغال العزل المائي للأسطح', fr: 'Travaux d’étanchéité toiture' },
    headline: {
      ar: 'احمِ سطح منزلك من الرطوبة والأمطار مع خبراء العزل',
      fr: 'Protégez votre toiture contre l’humidité et les infiltrations',
    },
    buildCopy: (lang, interactiveUrl, shortWaUrl, dateFormatted) =>
      lang === 'ar'
        ? `🛡️🏠 نصيحة وعرض اليوم (${dateFormatted}) — لا تنتظر تسرب مياه الأمطار والرطوبة!\nاحجز مختصي العزل المائي والأسطح (Étanchéité) في تونس عبر داركم DARCOM بأعلى معايير الجودة والضمان.\n\n🔗 افتح المنصة مباشرة من هنا:\n${interactiveUrl}\n💬 تواصل عبر واتساب:\n${shortWaUrl}\n\n#عزل_مائي #صيانة_الأسطح #داركم #تونس`
        : `🛡️🏠 Focus du jour (${dateFormatted}) — Protégez votre maison contre l’humidité et les infiltrations !\nRéservez des spécialistes de l’étanchéité en Tunisie via DARCOM en toute confiance.\n\n🔗 Lien direct interactif :\n${interactiveUrl}\n💬 WhatsApp :\n${shortWaUrl}\n\n#Etancheite #Tunisie #DARCOM`,
  },
  {
    index: 5,
    id: 'daily-pro-recruitment',
    theme: { ar: 'انضمام الحرفيين والمقاولين', fr: 'Recrutement Artisans & Pros' },
    badge: { ar: 'حملة الرصيد الترحيبي للحرفيين', fr: 'Bonus Bienvenue Pros' },
    imageUrl: '/src/assets/images/darcom_ad_poster_ar_1796406120215.jpg',
    imageLabel: { ar: 'بوستر استقطاب الحرفيين والمقاولين', fr: 'Affiche recrutement artisans' },
    headline: {
      ar: 'سجّل كحرفي أو مقاول واحصل على رصيد ترحيبي فوري',
      fr: 'Inscrivez-vous comme pro et recevez votre bonus de bienvenue',
    },
    buildCopy: (lang, interactiveUrl, shortWaUrl, dateFormatted) =>
      lang === 'ar'
        ? `🛠️🇹🇳 دعوة اليوم (${dateFormatted}) لكل حرفي ومقاول في تونس!\nانضم الآن إلى شبكة داركم DARCOM واستقبل طلبات زبائن حقيقيين في ولايتك، مع رصيد ترحيبي مجاني فور التسجيل ونظام دفع مضمون.\n\n🚀 سجّل حسابك المهني عبر الرابط التفاعلي:\n🔗 ${interactiveUrl}\n💬 لأي استفسار عبر واتساب:\n${shortWaUrl}\n\n#حرفيين_تونس #مقاولين #فرص_عمل #داركم`
        : `🛠️🇹🇳 Appel du jour (${dateFormatted}) aux artisans et entrepreneurs en Tunisie !\nRejoignez DARCOM, recevez de vraies demandes clients dans votre gouvernorat et profitez d’un bonus de bienvenue dès l’inscription.\n\n🚀 Inscription interactive :\n🔗 ${interactiveUrl}\n💬 WhatsApp :\n${shortWaUrl}\n\n#ArtisansTunisie #Entrepreneurs #DARCOM`,
  },
  {
    index: 6,
    id: 'daily-platform-overview',
    theme: { ar: 'جولة داركم الشاملة كل أسبوع', fr: 'Découverte DARCOM Tunisie' },
    badge: { ar: 'حملة التغطية الشاملة', fr: 'Couverture Nationale' },
    imageUrl: '/src/assets/images/darcom_promo_hero_1796147106796.jpg',
    imageLabel: { ar: 'صورة العرض الشامل لمنصة داركم', fr: 'Visuel complet DARCOM' },
    headline: {
      ar: 'كل خدمات المنزل والبناء في 24 ولاية تونسية بضغطة زر',
      fr: 'Tous les services habitat & bâtiment dans les 24 gouvernorats',
    },
    buildCopy: (lang, interactiveUrl, shortWaUrl, dateFormatted) =>
      lang === 'ar'
        ? `🇹🇳🏡 إعلان اليوم المميز (${dateFormatted}) — منصة داركم DARCOM تجمع الحريف بالمهني المعتمد في جميع ولايات تونس!\n✔ سباكة وكهرباء وتكييف\n✔ دهان وعزل وبناء ومقاولات\n✔ دفع آمن وتتبع مباشر للطلب\n\n👇 ادخل للمنصة الآن عبر الرابط التفاعلي:\n🔗 ${interactiveUrl}\n💬 واتساب الإدارة:\n${shortWaUrl}\n\n#داركم #تونس #خدمات_منزلية #DARCOM`
        : `🇹🇳🏡 Spécial du jour (${dateFormatted}) — DARCOM réunit clients et professionnels vérifiés partout en Tunisie !\n✔ Plomberie, électricité, climatisation\n✔ Peinture, étanchéité, construction & devis\n✔ Paiement garanti et suivi en temps réel\n\n👇 Accédez à la plateforme :\n🔗 ${interactiveUrl}\n💬 WhatsApp :\n${shortWaUrl}\n\n#DARCOM #Tunisie #Habitat`,
  },
];

export function getCalendarDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDayOfYearIndex(date: Date = new Date()): number {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const diffMs = date.getTime() - startOfYear.getTime();
  return Math.max(0, Math.floor(diffMs / 86_400_000));
}

export function formatDailyAdDateLabel(language: Language, date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar-TN' : 'fr-TN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return getCalendarDateKey(date);
  }
}

export interface GeneratedDailyAd {
  dateKey: string;
  dateLabel: string;
  daySlotNumber: number;
  totalSlots: number;
  template: DailyAdTemplate;
  imageUrl: string;
  interactiveUrl: string;
  shortWaUrl: string;
  adText: string;
}

export function getDailyAdForToday(
  language: Language,
  settings: PlatformSettings,
  dayOffset = 0
): GeneratedDailyAd {
  const baseDate = new Date();
  if (dayOffset !== 0) {
    baseDate.setDate(baseDate.getDate() + dayOffset);
  }

  const dayIndex = getDayOfYearIndex(baseDate);
  const slot = ((dayIndex % DAILY_AD_ROTATION.length) + DAILY_AD_ROTATION.length) % DAILY_AD_ROTATION.length;
  const template = DAILY_AD_ROTATION[slot];
  const dateKey = getCalendarDateKey(baseDate);
  const dateLabel = formatDailyAdDateLabel(language, baseDate);
  const interactiveUrl = getPublicShareUrl(settings.promoShareUrl || '');
  const shortWaUrl = getAdDisplayWhatsAppUrl(settings);
  const adText = template.buildCopy(language, interactiveUrl, shortWaUrl, dateLabel);

  return {
    dateKey,
    dateLabel,
    daySlotNumber: slot + 1,
    totalSlots: DAILY_AD_ROTATION.length,
    template,
    imageUrl: template.imageUrl,
    interactiveUrl,
    shortWaUrl,
    adText,
  };
}
