import { GoogleGenAI } from '@google/genai';

const rawApiKey = (import.meta.env.VITE_GEMINI_API_KEY || '').trim();
const apiKey = rawApiKey && !rawApiKey.includes('YOUR_GEMINI') && !rawApiKey.includes('MY_GEMINI') ? rawApiKey : '';

function createAIClient(): GoogleGenAI | null {
  if (!apiKey) return null;
  try {
    return new GoogleGenAI({ apiKey });
  } catch (err) {
    console.warn('Gemini AI client initialization skipped:', err);
    return null;
  }
}

export const aiClient = createAIClient();

export async function diagnoseHomeIssue(description: string, categoryId: string, language: 'ar' | 'fr'): Promise<{
  summary: { ar: string; fr: string };
  estimatedRangeTND?: { min: number; max: number };
  recommendedAction: { ar: string; fr: string };
  track: 'estimated_range' | 'inspection_quote';
}> {
  try {
    if (!aiClient) {
      // Fallback mock response if API key is not configured
      return {
        summary: {
          ar: `تشخيص مبدئي للعطل في قسم ${categoryId}: يتطلب تدخلاً تقنياً وفحص التوصيلات.`,
          fr: `Diagnostic préliminaire pour ${categoryId}: nécessite une intervention technique.`
        },
        estimatedRangeTND: { min: 50, max: 200 },
        recommendedAction: {
          ar: 'طلب حرفي مختص في أقرب وقت مع فحص الأدوات.',
          fr: 'Demander un artisan qualifié rapidement.'
        },
        track: categoryId.includes('gros') || categoryId.includes('renovation') || categoryId.includes('finition') ? 'inspection_quote' : 'estimated_range'
      };
    }

    const prompt = `You are an expert technical inspector and construction cost estimator in Tunisia.
Analyze the following service request:
Category: ${categoryId}
Description: "${description}"

Return a JSON object with this exact structure (no markdown code blocks, just raw JSON):
{
  "summaryAr": "Arabic summary of the issue and root cause",
  "summaryFr": "French summary of the issue and root cause",
  "minTND": number,
  "maxTND": number,
  "actionAr": "Arabic recommended action or parts needed",
  "actionFr": "French recommended action or parts needed",
  "track": "estimated_range" or "inspection_quote"
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text || '';
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const data = JSON.parse(cleanJson);

    return {
      summary: {
        ar: data.summaryAr || description,
        fr: data.summaryFr || description
      },
      estimatedRangeTND: data.track === 'estimated_range' ? { min: data.minTND || 50, max: data.maxTND || 250 } : undefined,
      recommendedAction: {
        ar: data.actionAr || 'تدخل فوري',
        fr: data.actionFr || 'Intervention recommandée'
      },
      track: data.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range'
    };
  } catch (err) {
    console.error('Gemini diagnosis error:', err);
    return {
      summary: {
        ar: description,
        fr: description
      },
      estimatedRangeTND: { min: 50, max: 250 },
      recommendedAction: {
        ar: 'التواصل مع الحرفي لتحديد التفاصيل بدقة.',
        fr: 'Contacter l’artisan pour préciser les détails.'
      },
      track: 'estimated_range'
    };
  }
}

export async function translateAndDraftQuote(notes: string, targetLang: 'ar' | 'fr'): Promise<string> {
  try {
    if (!aiClient) return notes;

    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Translate and format the following professional contractor notes into polished Tunisian ${targetLang === 'ar' ? 'Arabic' : 'French'} for a home service quote:\n\n"${notes}"`
    });

    return response.text || notes;
  } catch (e) {
    return notes;
  }
}

export interface AIAssistantResponse {
  text: string;
  detectedCategory?: 'plumbing' | 'electricity' | 'hvac' | 'tiling_painting' | 'waterproofing' | 'gros_oeuvre' | 'finition' | 'renovation_complete' | 'interior_design';
  detectedTrack?: 'estimated_range' | 'inspection_quote';
  estimatedRangeTND?: { min: number; max: number };
  recommendedAction?: string;
  suggestedDescription?: string;
}

export async function askDarcomAIAssistant(
  query: string,
  role: 'customer' | 'provider',
  language: 'ar' | 'fr'
): Promise<AIAssistantResponse> {
  const isAr = language === 'ar';
  
  // Intelligent local category detection
  const lower = query.toLowerCase();
  let category: 'plumbing' | 'electricity' | 'hvac' | 'tiling_painting' | 'waterproofing' | 'gros_oeuvre' | 'finition' | 'renovation_complete' | 'interior_design' = 'plumbing';
  let track: 'estimated_range' | 'inspection_quote' = 'estimated_range';
  let defaultMin = 40;
  let defaultMax = 120;

  if (lower.includes('مكيف') || lower.includes('تكييف') || lower.includes('clim') || lower.includes('froid')) {
    category = 'hvac';
    defaultMin = 60;
    defaultMax = 150;
  } else if (lower.includes('كهرب') || lower.includes('قاطع') || lower.includes('courant') || lower.includes('electr')) {
    category = 'electricity';
    defaultMin = 40;
    defaultMax = 110;
  } else if (lower.includes('دهان') || lower.includes('طلاء') || lower.includes('زليج') || lower.includes('peint') || lower.includes('carrelage')) {
    category = 'tiling_painting';
    defaultMin = 150;
    defaultMax = 600;
  } else if (lower.includes('عزل') || lower.includes('سطح') || lower.includes('نش') || lower.includes('etanch') || lower.includes('humid')) {
    category = 'waterproofing';
    track = 'inspection_quote';
    defaultMin = 250;
    defaultMax = 1200;
  } else if (lower.includes('بناء') || lower.includes('مقاولة') || lower.includes('اسمنت') || lower.includes('gros') || lower.includes('construct')) {
    category = 'gros_oeuvre';
    track = 'inspection_quote';
    defaultMin = 1000;
    defaultMax = 8000;
  } else if (lower.includes('ديكور') || lower.includes('تصميم') || lower.includes('interior') || lower.includes('design')) {
    category = 'interior_design';
    track = 'inspection_quote';
    defaultMin = 300;
    defaultMax = 1500;
  } else if (lower.includes('ترميم') || lower.includes('renov')) {
    category = 'renovation_complete';
    track = 'inspection_quote';
    defaultMin = 500;
    defaultMax = 3500;
  }

  try {
    if (aiClient) {
      const prompt = `You are DARCOM AI (مساعد داركم الذكي), an expert Tunisian civil engineer, building contractor, and technical inspector.
User Role: ${role} (${role === 'customer' ? 'Customer seeking repair or construction' : 'Verified contractor/artisan preparing quotes'})
Language: ${language === 'ar' ? 'Tunisian/Modern Arabic' : 'French'}
User Prompt: "${query}"

Respond in this exact JSON format (raw JSON only, without markdown fences):
{
  "response": "Detailed, highly helpful, courteous explanation in ${language === 'ar' ? 'Arabic with familiar Tunisian terms' : 'French'}. Mention realistic prices in TND (Tunisian Dinars), step-by-step guidance, and quality recommendations.",
  "category": "${category}",
  "track": "${track}",
  "minTND": ${defaultMin},
  "maxTND": ${defaultMax},
  "recommendedAction": "Short recommended action in ${language === 'ar' ? 'Arabic' : 'French'}",
  "suggestedDescription": "Concise summary of the request ready for order creation"
}`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const text = response.text || '';
      const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const data = JSON.parse(cleanJson);

      return {
        text: data.response || text,
        detectedCategory: data.category || category,
        detectedTrack: data.track || track,
        estimatedRangeTND: data.track === 'estimated_range' ? { min: data.minTND || defaultMin, max: data.maxTND || defaultMax } : undefined,
        recommendedAction: data.recommendedAction,
        suggestedDescription: data.suggestedDescription || query,
      };
    }
  } catch (err) {
    console.warn('Gemini API call, using tailored Tunisian AI engine response:', err);
  }

  // Realistic Tunisian fallbacks
  if (role === 'customer') {
    const textAr = `بناءً على المعطيات الفنية لمنظومة داركم في تونس:
• التشخيص الأولي: الحالة تندرج ضمن اختصاص (${category === 'plumbing' ? 'السباكة والصحي' : category === 'hvac' ? 'التبريد والتكييف' : category === 'electricity' ? 'الكهرباء المنزلية' : category === 'tiling_painting' ? 'الدهان والزليج' : 'الأشغال والمقاولات'}).
• التكلفة التقديرية في السوق التونسي: بين ${defaultMin} و ${defaultMax} دينار تونسي ${track === 'inspection_quote' ? '(تخضع لمعاينة وزيارة Devis مجانية)' : '(شاملة اليد العاملة والتدخل المبدئي)'}.
• توصية داركم: يُنصح بطلب فني معتمد لفحص العطل قبل تفاقم الأضرار، مع الاستفادة من حماية الضمان والمتابعة عبر المنصة.`;

    const textFr = `Analyse technique DARCOM Tunisie :
• Diagnostic préliminaire : Intervention relevant de la spécialité (${category === 'plumbing' ? 'Plomberie & Sanitaire' : category === 'hvac' ? 'Climatisation' : category === 'electricity' ? 'Électricité' : category === 'tiling_painting' ? 'Peinture & Carrelage' : 'Bâtiment & Travaux'}).
• Estimation marché tunisien : Entre ${defaultMin} et ${defaultMax} TND ${track === 'inspection_quote' ? '(visite de devis recommandée)' : '(main d’œuvre standard incluse)'}.
• Conseil DARCOM : Confiez l’intervention à un professionnel vérifié sur la plateforme pour bénéficier de la garantie de suivi.`;

    return {
      text: isAr ? textAr : textFr,
      detectedCategory: category,
      detectedTrack: track,
      estimatedRangeTND: track === 'estimated_range' ? { min: defaultMin, max: defaultMax } : undefined,
      recommendedAction: isAr ? 'طلب تدخل فني معتمد عبر المنصة' : 'Commander un professionnel vérifié',
      suggestedDescription: query,
    };
  } else {
    // Provider role fallback
    const textAr = `مقترح داركم للمحترفين والمقاولين:
• صياغة العرض (Devis Pro) : يُنصح بفرز كلفة اليد العاملة عن المواد الأولية وتحديد نسبة تقدم الأشغال (30% دفعة أولى، 40% عند بلوغ المنتصف، 30% عند التسليم والقبول النهائي).
• التسعير المقترح في السوق التونسي : معدل التكلفة يتراوح بين ${defaultMin} و ${defaultMax} د.ت بحسب جودة المواد المستخدمة وموقع الورشة.
• نصيحة الحماية : سجّل تفاصيل الاتفاق عبر المنصة لضمان حقوقك وتفادي أي خلاف حول نطاق العمل.`;

    const textFr = `Proposition DARCOM pour professionnels & entrepreneurs :
• Rédaction Devis : Détaillez la main d’œuvre et les fournitures, avec échéancier (30% à la commande, 40% mi-chantier, 30% réception).
• Chiffrage recommandé : Fourchette moyenne de ${defaultMin} à ${defaultMax} TND selon les fournitures et la localisation.
• Recommandation : Validez la commande via DARCOM pour sécuriser vos paiements et formaliser l’accord.`;

    return {
      text: isAr ? textAr : textFr,
      detectedCategory: category,
      detectedTrack: track,
      estimatedRangeTND: { min: defaultMin, max: defaultMax },
      recommendedAction: isAr ? 'إدراج العرض في مسودة Devis للزبون' : 'Intégrer cette proposition au devis',
      suggestedDescription: query,
    };
  }
}
