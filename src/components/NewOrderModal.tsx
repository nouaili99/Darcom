import React, { useState } from 'react';
import { Language, CategoryId, TunisianGovernorate, ServiceTrack, UrgencyLevel, ServiceOrder } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { MOCK_CATEGORIES } from '../data/mockData';
import { diagnoseHomeIssue } from '../services/geminiService';
import { X, Sparkles, MapPin, Wrench, Calendar, Clock, Phone, CheckCircle2, ArrowRight, ArrowLeft, ShieldCheck, Upload } from 'lucide-react';

interface NewOrderModalProps {
  language: Language;
  onClose: () => void;
  onSubmitOrder: (order: ServiceOrder) => void;
  initialTrack?: ServiceTrack;
  initialCategory?: CategoryId;
  initialDescription?: string;
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({
  language,
  onClose,
  onSubmitOrder,
  initialTrack = 'estimated_range',
  initialCategory = 'plumbing',
  initialDescription = '',
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [track, setTrack] = useState<ServiceTrack>(initialTrack);
  const [categoryId, setCategoryId] = useState<CategoryId>(initialCategory);
  const [governorate, setGovernorate] = useState<TunisianGovernorate>('Tunis');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState(initialDescription);
  const [urgency, setUrgency] = useState<UrgencyLevel>('urgent');
  const [scheduledDateTime, setScheduledDateTime] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  
  // AI State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [issuePhotoPreview, setIssuePhotoPreview] = useState<string | null>(null);
  const [issuePhotoBase64, setIssuePhotoBase64] = useState<string | undefined>(undefined);
  const [issuePhotoMime, setIssuePhotoMime] = useState<string | undefined>(undefined);
  const [aiResult, setAiResult] = useState<{
    summary: { ar: string; fr: string };
    estimatedRangeTND?: { min: number; max: number };
    recommendedAction: { ar: string; fr: string };
    track: ServiceTrack;
  } | null>(null);

  // OTP State
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);

  const governorates: TunisianGovernorate[] = [
    'Tunis', 'Ariana', 'Ben Arous', 'Manouba', 'Nabeul', 'Sousse', 'Sfax', 'Bizerte', 'Monastir', 'Mahdia', 'Gabes'
  ];

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setIssuePhotoPreview(reader.result);
        const match = reader.result.match(/^data:(.*?);base64,(.*)$/);
        if (match) {
          setIssuePhotoMime(match[1]);
          setIssuePhotoBase64(match[2]);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAiDiagnose = async () => {
    if (!description.trim() && !issuePhotoBase64) return;
    setIsAnalyzing(true);
    setAiError(null);
    try {
      const result = await diagnoseHomeIssue(description, categoryId, language, issuePhotoBase64, issuePhotoMime);
      setAiResult(result);
      if (result.track) {
        setTrack(result.track);
      }
    } catch (err) {
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : language === 'ar'
          ? 'تعذر إجراء التشخيص حالياً.'
          : 'Impossible d’effectuer le diagnostic.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSendOTP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !address) return;
    setOtpSent(true);
  };

  const handleVerifyOTP = () => {
    if (otpCode.length === 4 || otpCode === '1234' || otpCode.length > 0) {
      setOtpVerified(true);
      
      const catObj = MOCK_CATEGORIES.find(c => c.id === categoryId);
      const fee = catObj ? catObj.acceptanceFeeTND : (track === 'inspection_quote' ? 15.00 : 3.00);

      const newOrder: ServiceOrder = {
        id: 'ord-' + Math.floor(1000 + Math.random() * 9000),
        customerId: 'cust-current',
        customerName,
        customerPhone,
        governorate,
        address,
        categoryId,
        track,
        urgency,
        scheduledDateTime: urgency === 'scheduled' ? scheduledDateTime : undefined,
        description,
        aiDiagnosis: aiResult || undefined,
        status: 'pending_dispatch',
        acceptanceFeeTND: fee,
        phoneRevealed: false,
        createdAt: new Date().toISOString()
      };

      onSubmitOrder(newOrder);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-100 my-8">
        
        {/* Header */}
        <div className="bg-[#0F172A] text-white px-6 py-4 flex items-center justify-between">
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
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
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
            <span>{language === 'ar' ? 'التفاصيل والذكاء الاصطناعي' : 'Détails & IA'}</span>
          </div>
          <div className="w-12 h-0.5 bg-slate-200"></div>
          <div className={`flex items-center space-x-2 rtl:space-x-reverse ${step >= 3 ? 'text-orange-600' : ''}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-white ${step >= 3 ? 'bg-orange-600' : 'bg-slate-300'}`}>3</span>
            <span>{language === 'ar' ? 'تأكيد الهاتف (OTP)' : 'Validation SMS'}</span>
          </div>
        </div>

        <div className="p-6">
          
          {/* STEP 1: Track & Category & Governorate */}
          {step === 1 && (
            <div className="space-y-6">
              
              {/* Track Switcher */}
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

              {/* Governorate Selector */}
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

              {/* Categories Grid */}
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

              {/* Next Step Button */}
              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center space-x-2 rtl:space-x-reverse shadow-lg shadow-orange-600/30 transition-all"
                >
                  <span>{language === 'ar' ? 'التالي: تفاصيل المشكلة' : 'Suivant: Détails'}</span>
                  {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </button>
              </div>

            </div>
          )}

          {/* STEP 2: Description & AI Diagnoser */}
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

              {/* Optional Issue Photo Upload */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                  <Upload className="w-4 h-4 text-orange-600 flex-shrink-0" />
                  <span>{language === 'ar' ? 'إرفاق صورة للعطل (اختياري لتحليل أدق بالذكاء الاصطناعي)' : 'Joindre une photo du problème (optionnel pour diagnostic IA)'}</span>
                </div>
                <div className="flex items-center gap-2">
                  {issuePhotoPreview && (
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-300">
                      <img src={issuePhotoPreview} alt="Issue" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          setIssuePhotoPreview(null);
                          setIssuePhotoBase64(undefined);
                          setIssuePhotoMime(undefined);
                        }}
                        className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-orange-500 text-xs font-bold text-slate-700 cursor-pointer">
                    {language === 'ar' ? 'اختيار صورة' : 'Choisir photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                  </label>
                </div>
              </div>

              {/* AI Diagnoser Box */}
              <div className="bg-gradient-to-r from-indigo-900 to-slate-900 rounded-2xl p-4 text-white shadow-lg border border-indigo-500/30">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
                    <span className="font-bold text-sm text-indigo-200">{t.aiAssistantTitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAiDiagnose}
                    disabled={isAnalyzing || (!description.trim() && !issuePhotoBase64)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isAnalyzing
                      ? (language === 'ar' ? 'جاري التحليل...' : 'Analyse en cours...')
                      : t.analyzeWithAI}
                  </button>
                </div>

                {aiError && (
                  <div className="mt-2 bg-red-900/50 border border-red-400/40 rounded-xl p-2.5 text-xs text-red-200">
                    {aiError}
                  </div>
                )}

                {aiResult ? (
                  <div className="mt-3 bg-slate-800/80 rounded-xl p-3 border border-indigo-500/20 text-xs space-y-2">
                    <p className="text-slate-200 font-medium">
                      <strong className="text-indigo-400">{language === 'ar' ? 'التشخيص:' : 'Diagnostic :'}</strong> {aiResult.summary[language]}
                    </p>
                    {aiResult.estimatedRangeTND && (
                      <p className="text-emerald-400 font-bold">
                        {t.estimatedPrice}: {aiResult.estimatedRangeTND.min} - {aiResult.estimatedRangeTND.max} {t.tndCurrency}
                      </p>
                    )}
                    <p className="text-slate-300">
                      <strong className="text-orange-400">{language === 'ar' ? 'التوصية:' : 'Recommandation :'}</strong> {aiResult.recommendedAction[language]}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {language === 'ar' ? 'انقر على زر التحليل لكي يمنحك جيميني تشخيصاً فورياً ونطاق السعر التقريبي بالدينار التونسي.' : 'Cliquez sur Analyser pour obtenir un diagnostic instantané et une estimation en TND.'}
                  </p>
                )}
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
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50"
                >
                  {language === 'ar' ? 'السابق' : 'Précédent'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  disabled={!description.trim()}
                  className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center space-x-2 rtl:space-x-reverse shadow-lg shadow-orange-600/30 disabled:opacity-50"
                >
                  <span>{language === 'ar' ? 'التالي: معلومات الاتصال' : 'Suivant: Contact'}</span>
                  {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </button>
              </div>

            </div>
          )}

          {/* STEP 3: Contact Info & OTP SMS Confirmation */}
          {step === 3 && (
            <form onSubmit={handleSendOTP} className="space-y-6">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    {language === 'ar' ? 'الاسم الكامل' : 'Nom complet'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="مثال: محمد بن صالح"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">
                    {language === 'ar' ? 'رقم الهاتف التونسي' : 'Numéro de téléphone'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+216 98 000 000"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm font-tabular"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">
                  {language === 'ar' ? 'العنوان التفصيلي (الشارع، الحي)' : 'Adresse détaillée'}
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="مثال: نهج ابن خلدون، أريانة"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
                />
              </div>

              {/* OTP Simulation Section */}
              {otpSent ? (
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
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="1234"
                      className="w-32 px-4 py-2 text-center font-bold tracking-widest text-lg rounded-xl border border-orange-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyOTP}
                      className="flex-1 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-md"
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
                    className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50"
                  >
                    {language === 'ar' ? 'السابق' : 'Précédent'}
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center space-x-2 rtl:space-x-reverse shadow-lg shadow-orange-600/30"
                  >
                    <span>{t.submitOrder}</span>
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
