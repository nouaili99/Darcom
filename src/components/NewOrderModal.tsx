import React, { useState } from 'react';
import { ContactMethod, Language, CategoryId, TunisianGovernorate, ServiceTrack, UrgencyLevel, ServiceOrder } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_CATEGORIES } from '../data/mockData';
import { BackButton } from './BackButton';
import {
  X,
  BookOpen,
  MapPin,
  Wrench,
  Calendar,
  Clock,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  MessageSquare,
  Phone,
  AtSign,
} from 'lucide-react';

interface NewOrderModalProps {
  language: Language;
  onClose: () => void;
  onSubmitOrder: (order: ServiceOrder) => void;
  initialTrack?: ServiceTrack;
  initialCategory?: CategoryId;
  initialDescription?: string;
  initialGovernorate?: TunisianGovernorate;
  initialCustomerName?: string;
  initialCustomerPhone?: string;
  initialCustomerContactMethod?: ContactMethod;
  initialCustomerContactHandle?: string;
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({
  language,
  onClose,
  onSubmitOrder,
  initialTrack = 'estimated_range',
  initialCategory = 'plumbing',
  initialDescription = '',
  initialGovernorate = 'Tunis',
  initialCustomerName = '',
  initialCustomerPhone = '',
  initialCustomerContactMethod,
  initialCustomerContactHandle = '',
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [track, setTrack] = useState<ServiceTrack>(initialTrack);
  const [categoryId, setCategoryId] = useState<CategoryId>(initialCategory);
  const [governorate, setGovernorate] = useState<TunisianGovernorate>(initialGovernorate);
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState(initialDescription);
  const [urgency, setUrgency] = useState<UrgencyLevel>('urgent');
  const [scheduledDateTime, setScheduledDateTime] = useState('');
  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [customerPhone, setCustomerPhone] = useState(initialCustomerPhone);
  const [contactMethod, setContactMethod] = useState<ContactMethod>(
    initialCustomerContactMethod || (initialCustomerPhone ? 'phone' : 'in_app_chat')
  );
  const [contactHandle, setContactHandle] = useState(initialCustomerContactHandle);

  // OTP State (only used if user explicitly picks phone verification)
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const governorates: TunisianGovernorate[] = [
    'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Sousse', 'Sfax', 'Bizerte', 'Monastir', 'Mahdia', 'Gabes'
  ];

  const selectedCategoryObj = MOCK_CATEGORIES.find((c) => c.id === categoryId);

  const createAndSubmitOrder = () => {
    const fee = selectedCategoryObj ? selectedCategoryObj.acceptanceFeeTND : track === 'inspection_quote' ? 15.00 : 3.00;

    const newOrder: ServiceOrder = {
      id: 'ord-' + Math.floor(1000 + Math.random() * 9000),
      customerId: 'cust-current',
      customerName: customerName.trim(),
      customerPhone: contactMethod === 'phone' ? customerPhone.trim() : '',
      customerContactMethod: contactMethod,
      customerContactHandle:
        contactMethod === 'telegram' || contactMethod === 'email' ? contactHandle.trim() : undefined,
      governorate,
      address: address.trim(),
      categoryId,
      track,
      urgency,
      scheduledDateTime: urgency === 'scheduled' ? scheduledDateTime : undefined,
      description,
      status: 'pending_dispatch',
      acceptanceFeeTND: fee,
      phoneRevealed: false,
      createdAt: new Date().toISOString()
    };

    onSubmitOrder(newOrder);
  };

  const handleSendOTP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !address.trim()) return;
    if (contactMethod === 'phone') {
      if (!customerPhone.trim()) return;
      setOtpSent(true);
      return;
    }
    if ((contactMethod === 'telegram' || contactMethod === 'email') && !contactHandle.trim()) {
      return;
    }
    createAndSubmitOrder();
  };

  const handleVerifyOTP = (_codeToVerify?: string | any) => {
    createAndSubmitOrder();
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-100 my-8">

        {/* Header */}
        <div className="bg-[#0284C7] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center">
              <Wrench className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg">{t.requestService}</h3>
              <p className="text-xs text-slate-400">
                {track === 'estimated_range' ? t.trackA : t.trackB}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <BackButton
              language={language}
              variant="glass"
              compact
              onClick={() => {
                if (step > 1) {
                  setStep((step - 1) as 1 | 2);
                } else {
                  onClose();
                }
              }}
            />
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Wizard Steps Bar */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600">
          <div className={`flex items-center space-x-2 rtl:space-x-reverse ${step >= 1 ? 'text-orange-600' : ''}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-white ${step >= 1 ? 'bg-orange-600' : 'bg-slate-300'}`}>1</span>
            <span>{language === 'ar' ? 'الخدمة والمنطقة' : 'Service & Zone'}</span>
          </div>
          <div className="w-12 h-0.5 bg-slate-200"></div>
          <div className={`flex items-center space-x-2 rtl:space-x-reverse ${step >= 2 ? 'text-orange-600' : ''}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-white ${step >= 2 ? 'bg-orange-600' : 'bg-slate-300'}`}>2</span>
            <span>{language === 'ar' ? 'تفاصيل الطلب والموعد' : 'Détails & Créneau'}</span>
          </div>
          <div className="w-12 h-0.5 bg-slate-200"></div>
          <div className={`flex items-center space-x-2 rtl:space-x-reverse ${step >= 3 ? 'text-orange-600' : ''}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-white ${step >= 3 ? 'bg-orange-600' : 'bg-slate-300'}`}>3</span>
            <span>{language === 'ar' ? 'وسيلة التواصل والتأكيد' : 'Contact & Confirmation'}</span>
          </div>
        </div>

        <div className="p-6">

          {/* STEP 1: Track & Category & Governorate */}
          {step === 1 && (
            <div className="space-y-6">

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  {language === 'ar' ? 'اختر مسار الخدمة' : 'Choisir le type de service'}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTrack('estimated_range')}
                    className={`p-4 rounded-xl border text-right rtl:text-right transition-all flex flex-col justify-between ${
                      track === 'estimated_range'
                        ? 'border-orange-600 bg-orange-50/50 shadow-sm ring-2 ring-orange-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-slate-900 block text-sm">{t.trackA}</span>
                      <p className="text-xs text-slate-500 mt-1">{t.trackADesc}</p>
                    </div>
                    <span className="mt-3 inline-block px-2.5 py-1 text-[11px] font-semibold bg-orange-100 text-orange-700 rounded-lg w-fit">
                      {language === 'ar' ? 'تسعير تقديري فوري' : 'Estimation immédiate'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTrack('inspection_quote')}
                    className={`p-4 rounded-xl border text-right rtl:text-right transition-all flex flex-col justify-between ${
                      track === 'inspection_quote'
                        ? 'border-orange-600 bg-orange-50/50 shadow-sm ring-2 ring-orange-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-slate-900 block text-sm">{t.trackB}</span>
                      <p className="text-xs text-slate-500 mt-1">{t.trackBDesc}</p>
                    </div>
                    <span className="mt-3 inline-block px-2.5 py-1 text-[11px] font-semibold bg-blue-100 text-blue-700 rounded-lg w-fit">
                      {language === 'ar' ? 'معاينة هندسية مجانية' : 'Visite technique gratuite'}
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-orange-600" />
                  <span>{t.selectGovernorate}</span>
                </label>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value as TunisianGovernorate)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white text-slate-800 font-medium"
                >
                  {governorates.map((gov) => (
                    <option key={gov} value={gov}>
                      {t.governorates[gov]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  {language === 'ar' ? 'اختر الاختصاص أو القسم' : 'Choisir la catégorie'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-60 overflow-y-auto p-1">
                  {MOCK_CATEGORIES
                    .filter(cat => track === 'estimated_range' ? cat.track === 'estimated_range' : cat.track === 'inspection_quote')
                    .map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategoryId(cat.id)}
                        className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-2 ${
                          categoryId === cat.id
                            ? 'border-orange-600 bg-orange-600 text-white shadow-md'
                            : 'border-slate-200 hover:border-slate-300 bg-slate-50 text-slate-700'
                        }`}
                      >
                        <span className="text-xs font-bold">{cat.name[language]}</span>
                      </button>
                    ))}
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center space-x-2 rtl:space-x-reverse shadow-lg shadow-orange-600/30 transition-all cursor-pointer"
                >
                  <span>{language === 'ar' ? 'التالي: تفاصيل المشكلة' : 'Suivant: Détails'}</span>
                  {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </button>
              </div>

            </div>
          )}

          {/* STEP 2: Description & Service Reference Guide */}
          {step === 2 && (
            <div className="space-y-6">

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  {language === 'ar' ? 'صِف المشكلة أو تفاصيل المشروع باختصار' : 'Décrivez le problème ou le projet'}
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={language === 'ar' ? 'مثال: تسرب مياه تحت المغسلة في الحمام الرئيسي ولا أستطيع إيقاف الصنبور...' : 'Ex: Fuite d’eau sous le lavabo de la salle de bain principale...'}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-800"
                ></textarea>
              </div>

              {/* Quick User Guide & Estimated Price Reference Card */}
              <div className="bg-slate-900 rounded-2xl p-4 text-white shadow-lg border border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-orange-400" />
                    <span className="font-bold text-sm text-orange-300">
                      {language === 'ar' ? 'دليل الطلب والتكلفة التقديرية' : 'Guide & Tarif indicatif'}
                    </span>
                  </div>
                  {selectedCategoryObj?.estimatedBasePriceTND ? (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold font-tabular">
                      {selectedCategoryObj.estimatedBasePriceTND.min} - {selectedCategoryObj.estimatedBasePriceTND.max} {t.tndCurrency}
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-lg bg-blue-500/20 text-blue-300 text-xs font-bold">
                      {t.inspectionVisit}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {language === 'ar'
                    ? 'للحصول على استجابة أسرع من الحرفيين في ولايتك، اذكر طبيعة العطل بدقة (مثلاً: مكان التسريب، الطابق، أو المساحة التقريبية).'
                    : 'Pour une prise en charge rapide, précisez le type de panne, l’étage ou la surface approximative.'}
                </p>
              </div>

              {/* Urgency / Schedule Selector */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  {language === 'ar' ? 'توقيت التدخل المطلوبة' : 'Délai d’intervention'}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setUrgency('urgent')}
                    className={`p-3 rounded-xl border text-center font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                      urgency === 'urgent'
                        ? 'border-red-500 bg-red-50 text-red-700 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Clock className="w-4 h-4 text-red-500" />
                    <span>{t.urgentNow}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setUrgency('scheduled')}
                    className={`p-3 rounded-xl border text-center font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                      urgency === 'scheduled'
                        ? 'border-orange-600 bg-orange-50 text-orange-700 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Calendar className="w-4 h-4 text-orange-600" />
                    <span>{t.scheduledDate}</span>
                  </button>
                </div>

                {urgency === 'scheduled' && (
                  <div className="mt-3">
                    <input
                      type="datetime-local"
                      value={scheduledDateTime}
                      onChange={(e) => setScheduledDateTime(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                    />
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-between pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50 cursor-pointer"
                >
                  {language === 'ar' ? 'السابق' : 'Précédent'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  disabled={!description.trim()}
                  className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center space-x-2 rtl:space-x-reverse shadow-lg shadow-orange-600/30 disabled:opacity-50 cursor-pointer"
                >
                  <span>{language === 'ar' ? 'التالي: معلومات الاتصال' : 'Suivant: Contact'}</span>
                  {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </button>
              </div>

            </div>
          )}

          {/* STEP 3: Privacy-First Contact Channel & Confirmation */}
          {step === 3 && (
            <form onSubmit={handleSendOTP} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    {language === 'ar' ? 'الاسم أو اللقب' : 'Nom ou Pseudo'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={language === 'ar' ? 'مثال: سليم الماجري' : 'Ex: Slim Mejri'}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    {language === 'ar' ? 'المنطقة / الحي (العنوان التقريبي)' : 'Quartier / Adresse'}
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={language === 'ar' ? 'مثال: المنزه 5، أريانة' : 'Ex: El Menzah 5, Ariana'}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                  />
                </div>
              </div>

              {/* Preferred Contact Channel Selector */}
              <div className="bg-sky-50 border border-sky-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>
                      {language === 'ar'
                        ? 'كيف تفضّل أن يتواصل معك الحرفي؟ (خصوصية مضمونة)'
                        : 'Comment préférez-vous communiquer avec le pro ?'}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setContactMethod('in_app_chat');
                      setOtpSent(false);
                    }}
                    className={`p-3 rounded-xl border text-right rtl:text-right flex items-center gap-2 transition-all cursor-pointer ${
                      contactMethod === 'in_app_chat'
                        ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-md'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 flex-shrink-0" />
                    <div>
                      <span className="text-xs font-extrabold block">
                        {language === 'ar' ? 'مراسلة داركم' : 'Chat DARCOM'}
                      </span>
                      <span className={`text-[10px] block ${contactMethod === 'in_app_chat' ? 'text-sky-100' : 'text-slate-500'}`}>
                        {language === 'ar' ? 'بدون رقم هاتف' : 'Sans n° de tél.'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setContactMethod('telegram');
                      setOtpSent(false);
                    }}
                    className={`p-3 rounded-xl border text-right rtl:text-right flex items-center gap-2 transition-all cursor-pointer ${
                      contactMethod === 'telegram' || contactMethod === 'email'
                        ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-md'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    <AtSign className="w-4 h-4 flex-shrink-0" />
                    <div>
                      <span className="text-xs font-extrabold block">
                        {language === 'ar' ? 'تيليغرام / بريد' : 'Telegram / E-mail'}
                      </span>
                      <span className={`text-[10px] block ${contactMethod === 'telegram' || contactMethod === 'email' ? 'text-sky-100' : 'text-slate-500'}`}>
                        {language === 'ar' ? 'معرّف خاص' : 'Contact privé'}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setContactMethod('phone');
                      setOtpSent(false);
                    }}
                    className={`p-3 rounded-xl border text-right rtl:text-right flex items-center gap-2 transition-all cursor-pointer ${
                      contactMethod === 'phone'
                        ? 'bg-orange-600 text-white border-orange-600 shadow-md'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-orange-300'
                    }`}
                  >
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    <div>
                      <span className="text-xs font-extrabold block">
                        {language === 'ar' ? 'رقم هاتف' : 'Téléphone'}
                      </span>
                      <span className={`text-[10px] block ${contactMethod === 'phone' ? 'text-orange-100' : 'text-slate-500'}`}>
                        {language === 'ar' ? 'اختياري' : 'Optionnel'}
                      </span>
                    </div>
                  </button>
                </div>

                {contactMethod === 'in_app_chat' && (
                  <p className="text-xs text-sky-900 bg-white/90 border border-sky-100 rounded-xl p-3 leading-relaxed">
                    {language === 'ar'
                      ? 'سيتم فتح محادثة خاصة ومباشرة بينك وبين الحرفي داخل المنصة فور إرسال الطلب دون الحاجة لمشاركة رقم هاتفك.'
                      : 'Une messagerie sécurisée sera ouverte avec le professionnel dès l’envoi de votre demande, sans partager votre numéro.'}
                  </p>
                )}

                {(contactMethod === 'telegram' || contactMethod === 'email') && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setContactMethod('telegram')}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          contactMethod === 'telegram' ? 'bg-sky-700 text-white' : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      >
                        Telegram (@username)
                      </button>
                      <button
                        type="button"
                        onClick={() => setContactMethod('email')}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          contactMethod === 'email' ? 'bg-sky-700 text-white' : 'bg-white text-slate-600 border border-slate-200'
                        }`}
                      >
                        {language === 'ar' ? 'بريد إلكتروني' : 'E-mail'}
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={contactHandle}
                      onChange={(e) => setContactHandle(e.target.value)}
                      placeholder={contactMethod === 'telegram' ? '@salim_tn' : 'salim@mail.com'}
                      className="w-full px-4 py-2.5 rounded-xl border border-sky-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0284C7] text-sm"
                    />
                  </div>
                )}

                {contactMethod === 'phone' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {language === 'ar' ? 'رقم الهاتف التونسي' : 'Numéro de téléphone'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+216 98 000 000"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm font-tabular"
                    />
                  </div>
                )}
              </div>

              {otpSent && contactMethod === 'phone' ? (
                <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse text-orange-800">
                    <ShieldCheck className="w-5 h-5 text-orange-600" />
                    <span className="font-bold text-sm">{t.enterOTP}</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {language === 'ar' ? 'تم إرسال رمز التأكيد (محاكاة: أدخل أي 4 أرقام أو 1234)' : 'Code envoyé (Simulation: entrez 1234)'}
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={otpCode}
                      onChange={(e) => {
                        const val = e.target.value;
                        setOtpCode(val);
                        if (val.length >= 4) {
                          handleVerifyOTP(val);
                        }
                      }}
                      placeholder="1234"
                      className="w-32 px-4 py-2 text-center font-bold tracking-widest text-lg rounded-xl border border-orange-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOTP}
                      className="flex-1 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-md cursor-pointer"
                    >
                      {t.verifyOTP}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50 cursor-pointer"
                  >
                    {language === 'ar' ? 'السابق' : 'Précédent'}
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center space-x-2 rtl:space-x-reverse shadow-lg shadow-orange-600/30 cursor-pointer"
                  >
                    <span>
                      {contactMethod === 'phone'
                        ? t.submitOrder
                        : language === 'ar'
                          ? 'تأكيد وإرسال الطلب وفتح المراسلة'
                          : 'Confirmer & Ouvrir la messagerie'}
                    </span>
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </form>
          )}

        </div>

      </div>
    </div>
  );
};
