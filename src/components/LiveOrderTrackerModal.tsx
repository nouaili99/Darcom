import React, { useState } from 'react';
import { Language, ServiceOrder } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { LOCAL_PROMO_ASSETS } from '../utils/promoStorage';
import { SafeImage } from './SafeImage';
import { BackButton } from './BackButton';
import { OrderChatPanel } from './OrderChatPanel';
import { X, CheckCircle2, Clock, Phone, Star, ShieldCheck, AlertCircle, Lock, MessageSquare } from 'lucide-react';

interface LiveOrderTrackerModalProps {
  language: Language;
  order: ServiceOrder;
  onClose: () => void;
  onUpdateStatus: (orderId: string, status: ServiceOrder['status'], rating?: number, review?: string) => void;
  onOpenPaymentModal?: (order: ServiceOrder) => void;
}

export const LiveOrderTrackerModal: React.FC<LiveOrderTrackerModalProps> = ({
  language,
  order,
  onClose,
  onUpdateStatus,
  onOpenPaymentModal,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);

  const statuses = ['pending_dispatch', 'accepted', 'in_progress', 'completed'] as const;
  
  const getStatusIndex = (status: ServiceOrder['status']) => {
    switch (status) {
      case 'pending_dispatch': return 0;
      case 'accepted': return 1;
      case 'in_progress': return 2;
      case 'completed': return 3;
      default: return 0;
    }
  };

  const currentIndex = getStatusIndex(order.status);

  const handleCompleteAndReview = () => {
    onUpdateStatus(order.id, 'completed', rating, reviewComment);
    setShowReviewForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100 my-8 max-h-[92vh] overflow-y-auto">
        
        {/* Header */}
        <div className="bg-[#0284C7] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">{language === 'ar' ? 'تتبع الطلب الحي' : 'Suivi en direct'}</h3>
              <p className="text-xs text-sky-100 font-tabular">#{order.id}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <BackButton
              language={language}
              variant="glass"
              compact
              onClick={onClose}
            />
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          
          {/* Warranty Notice Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-blue-900 text-xs flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-blue-600 flex-shrink-0" />
            <p>{t.warrantyNotice}</p>
          </div>

          {/* Status Timeline */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <h4 className="font-bold text-sm text-slate-800 mb-4">
              {language === 'ar' ? 'مراحل إنجاز الطلب' : 'Progression du chantier'}
            </h4>
            <div className="flex items-center justify-between relative">
              {statuses.map((st, idx) => {
                const isPassed = idx <= currentIndex;
                const isCurrent = idx === currentIndex;
                return (
                  <div key={st} className="flex flex-col items-center z-10">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                      isPassed ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30' : 'bg-slate-200 text-slate-500'
                    } ${isCurrent ? 'ring-4 ring-orange-500/20' : ''}`}>
                      {idx + 1}
                    </div>
                    <span className="text-[10px] sm:text-xs text-slate-600 font-medium mt-1.5 text-center">
                      {t.statuses[st]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Order Details */}
          <div className="space-y-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-500">{language === 'ar' ? 'القسم:' : 'Catégorie:'}</span>
              <span className="font-bold text-slate-800">{t.categories[order.categoryId]}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-500">{language === 'ar' ? 'العنوان:' : 'Adresse:'}</span>
              <span className="font-bold text-slate-800">{order.address} ({t.governorates[order.governorate]})</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-500">{language === 'ar' ? 'الوصف:' : 'Description:'}</span>
              <span className="font-medium text-slate-800 text-right rtl:text-right max-w-xs truncate">{order.description}</span>
            </div>
            {order.photoUrl && (
              <div className="pt-2">
                <span className="text-xs text-slate-500 block mb-1.5">
                  {language === 'ar' ? 'صورة المعاينة المرفقة:' : 'Photo jointe :'}
                </span>
                <div className="h-36 rounded-xl overflow-hidden border border-slate-200">
                  <SafeImage src={order.photoUrl} alt={t.categories[order.categoryId]} className="w-full h-full object-cover" />
                </div>
              </div>
            )}
          </div>

          {/* Assigned Provider Card with 3 Objective KPIs */}
          {order.assignedProviderName ? (
            <div className="bg-gradient-to-r from-[#0284C7] to-[#0369A1] rounded-2xl p-4 text-white shadow-xl space-y-4 border border-sky-300/40">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <SafeImage
                    src={order.assignedProviderAvatar || LOCAL_PROMO_ASSETS.avatar}
                    fallbackSrc={LOCAL_PROMO_ASSETS.avatar}
                    alt={order.assignedProviderName}
                    className="w-12 h-12 rounded-xl object-cover border-2 border-amber-300"
                  />
                  <div>
                    <h5 className="font-bold text-sm text-white flex items-center gap-1.5">
                      <span>{order.assignedProviderName}</span>
                      <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    </h5>
                    {order.phoneRevealed && order.escrowPaid && order.assignedProviderPhone ? (
                      <a
                        href={`tel:${order.assignedProviderPhone}`}
                        className="text-xs text-amber-200 flex items-center gap-1 mt-0.5 hover:underline font-tabular"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{order.assignedProviderPhone}</span>
                      </a>
                    ) : order.assignedProviderPhone ? (
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-sky-100 flex items-center gap-1 font-tabular" dir="ltr">
                          <Lock className="w-3 h-3 text-amber-300" />
                          <span>+216 •• ••• •••</span>
                        </span>
                        {onOpenPaymentModal && (
                          <button
                            type="button"
                            onClick={() => onOpenPaymentModal(order)}
                            className="px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-[10px] font-extrabold cursor-pointer shadow-sm"
                          >
                            {language === 'ar'
                              ? 'ادفع لتأكيد الضمان وكشف الرقم'
                              : 'Payer pour révéler le numéro'}
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-emerald-200 flex items-center gap-1 mt-0.5 font-bold">
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>
                          {language === 'ar'
                            ? 'التواصل عبر المراسلة الآمنة بالأسفل (بدون رقم هاتف)'
                            : 'Contact via messagerie sécurisée ci-dessous'}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
                {order.etaMinutes && (
                  <div className="bg-white/15 border border-white/25 px-3 py-1.5 rounded-xl text-center">
                    <span className="text-[10px] text-sky-100 block">{language === 'ar' ? 'وقت الوصول المتوقع' : 'ETA'}</span>
                    <span className="text-xs font-bold text-amber-200 font-tabular">{order.etaMinutes} min</span>
                  </div>
                )}
              </div>

              {/* 3 Objective Behavioral KPIs */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/20 text-center">
                <div className="bg-white/15 p-2 rounded-xl">
                  <span className="text-[10px] text-sky-100 block">{t.responseSpeed}</span>
                  <span className="text-xs font-bold text-white font-tabular">12 min</span>
                </div>
                <div className="bg-white/15 p-2 rounded-xl">
                  <span className="text-[10px] text-sky-100 block">{t.punctuality}</span>
                  <span className="text-xs font-bold text-emerald-200 font-tabular">96%</span>
                </div>
                <div className="bg-white/15 p-2 rounded-xl">
                  <span className="text-[10px] text-sky-100 block">{t.completedJobs}</span>
                  <span className="text-xs font-bold text-amber-200 font-tabular">142</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center space-x-3 rtl:space-x-reverse text-amber-800">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
              <p className="text-xs">
                {language === 'ar'
                  ? 'جاري مطابقة طلبك مع أقرب حرفي معتمد في منطقتك. يمكنك كتابة تفاصيل إضافية في المراسلة بالأسفل فوراً دون مشاركة رقم هاتفك.'
                  : 'Recherche d’un artisan qualifié. Vous pouvez déjà laisser un message sécurisé ci-dessous.'}
              </p>
            </div>
          )}

          {/* In-Platform Private Messaging (No Phone Number Needed) */}
          <OrderChatPanel
            language={language}
            order={order}
            currentRole="customer"
            senderName={order.customerName}
            compact
          />

          {/* Completion & Review Button */}
          {order.status === 'in_progress' && !showReviewForm && (
            <button
              onClick={() => setShowReviewForm(true)}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{language === 'ar' ? 'تأكيد إتمام العمل وتقييم الحرفي' : 'Confirmer la fin & Noter'}</span>
            </button>
          )}

          {showReviewForm && (
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-4">
              <h5 className="font-bold text-sm text-slate-800">
                {language === 'ar' ? 'كيف كانت تجربتك؟' : 'Comment évaluez-vous le service ?'}
              </h5>
              <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1"
                  >
                    <Star className={`w-6 h-6 ${star <= rating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={language === 'ar' ? 'اكتب ملاحظتك أو تقييمك للحرفي...' : 'Votre avis sur la prestation...'}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
              ></textarea>
              <button
                type="button"
                onClick={handleCompleteAndReview}
                className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-md"
              >
                {language === 'ar' ? 'إرسال التقييم وإغلاق الطلب' : 'Envoyer & Clôturer'}
              </button>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
