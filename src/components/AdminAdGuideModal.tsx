import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { BackButton } from './BackButton';
import {
  X,
  BookOpen,
  Sparkles,
  Image as ImageIcon,
  PenTool,
  Share2,
  Users,
  BarChart3,
  AlertTriangle,
  Copy,
  Check,
  ArrowUpRight,
} from 'lucide-react';

interface AdminAdGuideModalProps {
  language: Language;
  platformUrl: string;
  onClose: () => void;
  onUseTemplate?: (text: string) => void;
}

export const AdminAdGuideModal: React.FC<AdminAdGuideModalProps> = ({
  language,
  platformUrl,
  onClose,
  onUseTemplate,
}) => {
  const isRtl = language === 'ar';
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    try {
      navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const quickTemplates = isRtl
    ? [
        {
          id: 'tpl-customers',
          title: 'قالب جذب الزبائن (الصيانة السريعة)',
          body: `عطل طارئ في السباكة، الكهرباء، أو المكيف؟ 🏠✨\nفي منصة داركم DARCOM نوفر لك أقرب حرفي معتمد ومضمون في ولايتك خلال وقت قياسي وبأسعار واضحة.\n🔗 اطلب خدمتك الآن عبر الرابط:\n${platformUrl}`,
        },
        {
          id: 'tpl-pros',
          title: 'قالب استقطاب الحرفيين والمقاولين',
          body: `حرفي أو مقاول محترف في تونس؟ 🛠️🇹🇳\nانضم الآن إلى منصة داركم DARCOM واستقبل طلبات زبائن حقيقيين في ولايتك، مع رصيد ترحيبي مجاني عند التسجيل!\n🔗 سجّل من هنا:\n${platformUrl}`,
        },
        {
          id: 'tpl-btp',
          title: 'قالب مشاريع البناء والترميم (Devis)',
          body: `تخطّط لبناء أو ترميم منزلك في تونس؟ 🏗️\nاحصل عبر داركم DARCOM على معاينة فنية وعرض سعر مفصّل (Devis) من مقاولين موثوقين.\n🔗 اكتشف العروض والخدمات:\n${platformUrl}`,
        },
      ]
    : [
        {
          id: 'tpl-customers',
          title: 'Modèle Clients (Dépannage rapide)',
          body: `Besoin d'un plombier, électricien ou frigoriste fiable en Tunisie ? 🏠✨\nSur DARCOM, réservez un artisan vérifié près de chez vous en quelques clics.\n🔗 Accéder à la plateforme :\n${platformUrl}`,
        },
        {
          id: 'tpl-pros',
          title: 'Modèle Recrutement Artisans & Pros',
          body: `Artisan ou entrepreneur en Tunisie ? 🛠️🇹🇳\nRejoignez DARCOM, recevez de vraies demandes clients dans votre gouvernorat et profitez d'un bonus de bienvenue !\n🔗 Inscription directe :\n${platformUrl}`,
        },
        {
          id: 'tpl-btp',
          title: 'Modèle Travaux & Devis Construction',
          body: `Un projet de rénovation ou construction en Tunisie ? 🏗️\nObtenez une visite technique et un devis détaillé avec des entrepreneurs qualifiés via DARCOM.\n🔗 Découvrir DARCOM :\n${platformUrl}`,
        },
      ];

  const guideSections = isRtl
    ? [
        {
          icon: ImageIcon,
          accent: 'bg-sky-50 text-[#0284C7] border-sky-200',
          title: '1. القاعدة الذهبية للصورة الإشهارية',
          points: [
            'اختر صورة واضحة وعالية الجودة تُظهر شعار داركم أو نتيجة عمل حقيقي (قبل / بعد).',
            'حافظ على بساطة التصميم ولا تملأ الصورة بالنصوص الكثيرة حتى تقبلها خوارزميات فيسبوك وإنستغرام وتصل لجمهور أوسع.',
            'جدّد صورة الإعلان كل 7 إلى 10 أيام للحفاظ على انتباه المتابعين وتفادي ملل الجمهور.',
          ],
        },
        {
          icon: PenTool,
          accent: 'bg-orange-50 text-orange-600 border-orange-200',
          title: '2. صياغة نص إعلاني يُقنع ويُحوّل المشاهد إلى زبون',
          points: [
            'السطر الأول هو الأهم: ابدأ بسؤال مباشر يلامس حاجة الزبون أو بميزة فورية (السرعة، الضمان، السعر الواضح).',
            'اذكر التغطية الجغرافية (تونس الكبرى، الساحل، صفاقس، وكل الولايات) لتعزيز الثقة الفورية.',
            'انهِ النص دائماً بدعوة واضحة للفعل (CTA) مثل: "اطلب خدمتك الآن" متبوعة بالرابط المباشر في سطر مستقل.',
          ],
        },
        {
          icon: Share2,
          accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          title: '3. أسرار النشر حسب كل منصة تواصل',
          points: [
            'فيسبوك والمجموعات المحلية: أنشر صباحاً (09:00–11:00) أو مساءً (19:00–22:00). يفضّل أحياناً رفع الصورة مع نص قصير ووضع الرابط في النص أو التعليق الأول.',
            'حالات واتساب (Status) والرسائل: انشر صورة الإعلان في الحالة، واعتمد على رسالة الترحيب التلقائية في واتساب لتوجيه كل من يتواصل معك نحو المنصة.',
            'تيك توك وإنستغرام (Reels): المقاطع القصيرة (15–45 ثانية) التي تشرح الخدمة بصوت واضح تجلب أعلى نسبة مشاهدة مجانية.',
          ],
        },
        {
          icon: Users,
          accent: 'bg-violet-50 text-violet-700 border-violet-200',
          title: '4. توازن الحملات بين الزبائن والحرفيين',
          points: [
            'لا تنشر إعلاناً واحداً للجميع: خصّص منشورات للزبائن (راحة البال والسرعة) ومنشورات مستقلة للحرفيين (فرص شغل + رصيد ترحيبي).',
            'ركّز في البداية على 3 خدمات عالية الطلب مثل السباكة، الكهرباء، وصيانة المكيفات لجلب أول موجة من الزبائن.',
          ],
        },
        {
          icon: BarChart3,
          accent: 'bg-sky-50 text-[#0369A1] border-sky-200',
          title: '5. القراءة الذكية لإحصائيات الزوار في لوحة الإدارة',
          points: [
            'راقب قسم «إحصائيات زوار المنصة المباشرة» يومياً لتعرف أي منصة (فيسبوك، واتساب، الرابط المختصر، تيليغرام) تجلب أكبر عدد زيارات.',
            'ضاعف النشر في القناة التي تحقق أعلى زيارات، واختبر تغيير العنوان الافتتاحي للإعلان إذا انخفض التفاعل.',
          ],
        },
        {
          icon: AlertTriangle,
          accent: 'bg-amber-50 text-amber-700 border-amber-200',
          title: '6. أخطاء شائعة تضعف نتائج الإعلان',
          points: [
            'تجنّب النصوص الطويلة المتلاصقة بدون فواصل أو رموز تنظيمية.',
            'تجنّب نشر روابط متعددة ومختلفة داخل نفس المنشور لأنها تشتّت الزائر.',
            'لا تنسَ اختبار فتح الرابط من هاتفك قبل إطلاق أي حملة للتأكد من سرعة التحميل وسلامة المعاينة.',
          ],
        },
      ]
    : [
        {
          icon: ImageIcon,
          accent: 'bg-sky-50 text-[#0284C7] border-sky-200',
          title: '1. La règle d’or du visuel publicitaire',
          points: [
            'Utilisez des images nettes mettant en valeur le logo DARCOM ou des réalisations réelles (avant/après).',
            'Évitez de surcharger l’image de texte afin d’obtenir une meilleure portée sur Facebook et Instagram.',
            'Renouvelez votre visuel tous les 7 à 10 jours pour éviter la lassitude de l’audience.',
          ],
        },
        {
          icon: PenTool,
          accent: 'bg-orange-50 text-orange-600 border-orange-200',
          title: '2. Rédiger un texte qui convertit',
          points: [
            'Soignez la première ligne avec un besoin concret (urgence plomberie, clim, devis gratuit).',
            'Mentionnez la couverture en Tunisie pour rassurer immédiatement le lecteur.',
            'Terminez par un appel à l’action clair accompagné du lien direct sur une ligne dédiée.',
          ],
        },
        {
          icon: Share2,
          accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          title: '3. Bonnes pratiques par réseau social',
          points: [
            'Facebook : publiez entre 9h–11h ou 19h–22h avec une image forte et un texte aéré.',
            'WhatsApp : partagez l’affiche en Statut et profitez du message d’accueil automatique incluant le lien.',
            'TikTok & Instagram Reels : les vidéos courtes (15–45s) avec voix off claire génèrent la meilleure portée organique.',
          ],
        },
        {
          icon: BarChart3,
          accent: 'bg-sky-50 text-[#0369A1] border-sky-200',
          title: '4. Suivre et optimiser via vos statistiques',
          points: [
            'Consultez les statistiques des visiteurs dans l’Admin pour identifier les canaux les plus performants.',
            'Concentrez vos efforts sur les sources (Facebook, WhatsApp, Lien court) qui apportent le plus de visites qualifiées.',
          ],
        },
      ];

  const fullGuidePlainText = guideSections
    .map((sec) => `${sec.title}\n${sec.points.map((p) => `- ${p}`).join('\n')}`)
    .join('\n\n');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-sky-200">
        {/* Document Header */}
        <div className="bg-gradient-to-r from-[#0369A1] to-[#0284C7] text-white px-5 sm:px-7 py-5 flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-amber-200 text-[10px] font-extrabold mb-1">
                <Sparkles className="w-3 h-3" />
                <span>{isRtl ? 'وثيقة الإدارة الرسمية' : 'Document Officiel Admin'}</span>
              </span>
              <h3 className="font-extrabold text-base sm:text-xl leading-snug">
                {isRtl
                  ? 'دليل الإشهار الناجح والفعّال لمنصة داركم'
                  : 'Guide Pratique pour une Publicité Efficace — DARCOM'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy('full-guide', fullGuidePlainText)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold cursor-pointer transition-colors"
            >
              {copiedId === 'full-guide' ? (
                <Check className="w-4 h-4 text-emerald-300" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>
                {copiedId === 'full-guide'
                  ? isRtl
                    ? 'تم نسخ الدليل!'
                    : 'Copié !'
                  : isRtl
                    ? 'نسخ الدليل كاملاً'
                    : 'Copier le guide'}
              </span>
            </button>
            <BackButton
              language={language}
              variant="glass"
              compact
              onClick={onClose}
            />
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
              aria-label={isRtl ? 'إغلاق الدليل' : 'Fermer'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Document Body */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-6 bg-slate-50/70">
          {/* Tips Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {guideSections.map((sec) => {
              const Icon = sec.icon;
              return (
                <article
                  key={sec.title}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center flex-shrink-0 ${sec.accent}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <h4 className="font-extrabold text-sm text-slate-900 leading-snug">
                      {sec.title}
                    </h4>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    {sec.points.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0284C7] mt-1.5 flex-shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>

          {/* Ready-to-Use Winning Ad Copy Templates */}
          <div className="bg-white rounded-2xl p-5 border border-sky-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-extrabold text-sm sm:text-base text-slate-900">
                  {isRtl
                    ? 'نماذج نصوص إشهارية مجرّبة وجاهزة للتطبيق الفوري'
                    : 'Modèles d’annonces prêts à l’emploi'}
                </h4>
                <p className="text-xs text-slate-500">
                  {isRtl
                    ? 'انسخ أي نموذج أو اضغط «تطبيق في الاستوديو» لوضعه مباشرة في مساحة إعلانك.'
                    : 'Copiez un modèle ou appliquez-le directement dans votre studio d’annonce.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {quickTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <h5 className="font-extrabold text-xs text-[#0284C7]">{tpl.title}</h5>
                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                      {tpl.body}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => handleCopy(tpl.id, tpl.body)}
                      className="flex-1 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedId === tpl.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedId === tpl.id
                          ? isRtl
                            ? 'نُسخ!'
                            : 'Copié !'
                          : isRtl
                            ? 'نسخ'
                            : 'Copier'}
                      </span>
                    </button>
                    {onUseTemplate && (
                      <button
                        type="button"
                        onClick={() => {
                          onUseTemplate(tpl.body);
                          onClose();
                        }}
                        className="flex-1 px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'تطبيق في الإعلان' : 'Utiliser'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-7 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3 flex-shrink-0">
          <span className="text-[11px] text-slate-500">
            {isRtl
              ? 'متاح حصرياً داخل لوحة الإدارة لتعزيز نجاح حملات داركم.'
              : 'Disponible exclusivement dans l’espace Admin DARCOM.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold cursor-pointer"
          >
            {isRtl ? 'إغلاق الوثيقة' : 'Fermer le guide'}
          </button>
        </div>
      </div>
    </div>
  );
};
