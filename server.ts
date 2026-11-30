import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';

const VALID_CATEGORIES = [
  'plumbing',
  'electricity',
  'hvac',
  'tiling_painting',
  'waterproofing',
  'gros_oeuvre',
  'finition',
  'renovation_complete',
  'interior_design',
] as const;

function getAIClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'YOUR_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (retries > 0 && (!status || status >= 500 || status === 429)) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      return withRetry(fn, retries - 1);
    }
    throw err;
  }
}

function formatGeminiError(err: unknown, language: 'ar' | 'fr' = 'ar'): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Unknown AI error');
  const status = (err as { status?: number; statusCode?: number })?.status
    || (err as { statusCode?: number })?.statusCode
    || 500;

  if (rawMessage.includes('GEMINI_API_KEY')) {
    return {
      status: 500,
      message:
        language === 'ar'
          ? 'مفتاح خدمة الذكاء الاصطناعي غير مضبوط في إعدادات الخادم (Settings > Secrets).'
          : 'La clé API Gemini n’est pas configurée dans Settings > Secrets.',
    };
  }

  if (status === 403 || status === 400 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status,
      message:
        language === 'ar'
          ? 'تعذر التحقق من مفتاح Gemini API. يرجى التأكد من المفتاح في لوحة الإعدادات (Settings > Secrets).'
          : 'Clé API Gemini invalide ou refusée. Veuillez vérifier Settings > Secrets.',
    };
  }

  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        language === 'ar'
          ? 'تم بلوغ الحد الأقصى للطلبات حالياً. يرجى المحاولة بعد قليل.'
          : 'Quota temporairement atteint. Veuillez réessayer dans quelques instants.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message:
      language === 'ar'
        ? 'تعذر الاتصال بخدمة الذكاء الاصطناعي حالياً. يرجى المحاولة مرة أخرى.'
        : 'Impossible de joindre le service IA pour le moment. Veuillez réessayer.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, model: GEMINI_MODEL });
  });

  app.post('/api/gemini/assistant', async (req: Request, res: Response) => {
    const language: 'ar' | 'fr' = req.body?.language === 'fr' ? 'fr' : 'ar';
    const role: 'customer' | 'provider' = req.body?.role === 'provider' ? 'provider' : 'customer';
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!query) {
      res.status(400).json({
        error: language === 'ar' ? 'الرجاء كتابة سؤالك أو وصف المشكلة أولاً.' : 'Veuillez saisir votre question.',
      });
      return;
    }

    try {
      const ai = getAIClient();

      const systemInstruction =
        role === 'customer'
          ? `You are DARCOM AI (مساعد داركم الذكي), a warm, knowledgeable, and interactive Tunisian home maintenance & construction advisor on the DARCOM (داركم) platform in Tunisia.
Your goal is to truly converse with customers, understand their exact home issue or building project, ask helpful follow-up questions if needed, give clear step-by-step safety/practical advice, recommend the right service category and track, and provide realistic price estimates in Tunisian Dinars (TND / د.ت) matching Tunisian market rates.
- If language is "ar", respond in clear, natural Arabic (including familiar Tunisian terms like دينار تونسي، سباكة، مكيف، عزل، معاينة/Devis when helpful). If the user writes in French or Tunisian Arabizi, still keep your response helpful and clear.
- If language is "fr", respond in clear, courteous French suited to Tunisia.
- Track rules:
  * "estimated_range": plumbing, electricity, hvac, tiling_painting (quick maintenance with TND estimate).
  * "inspection_quote": waterproofing, gros_oeuvre, finition, renovation_complete, interior_design (larger projects requiring free inspection visit / Devis).
- Always respond directly to what the customer just asked, continuing naturally from prior conversation turns. Keep responses concise, structured, and easy to read (3-6 sentences or crisp bullet points).`
          : `You are DARCOM AI Copilot (مساعد داركم للمحترفين), an expert Tunisian construction & trades consultant helping verified artisans and contractors on DARCOM.
You help craft professional bilingual (Arabic/French) quotes (Devis), estimate Tunisian material and labor costs in TND, structure milestone payment schedules, and draft polite client communications.
Respond directly and practically in ${language === 'ar' ? 'clear Arabic with Tunisian technical terms' : 'clear professional French'}.`;

      const conversationTurns = history
        .slice(-10)
        .filter((m: unknown): m is { sender: string; text: string } => {
          return (
            typeof m === 'object' &&
            m !== null &&
            typeof (m as { text?: unknown }).text === 'string' &&
            ((m as { sender?: unknown }).sender === 'user' || (m as { sender?: unknown }).sender === 'ai')
          );
        })
        .map((m: { sender: string; text: string }) => ({
          role: m.sender === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        }));

      const contents = [
        ...conversationTurns,
        {
          role: 'user',
          parts: [{ text: query }],
        },
      ];

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                response: {
                  type: Type.STRING,
                  description: 'Direct, conversational, helpful answer to the user message in the requested language.',
                },
                category: {
                  type: Type.STRING,
                  description: `Best matching DARCOM category from: ${VALID_CATEGORIES.join(', ')}`,
                },
                track: {
                  type: Type.STRING,
                  description: 'Either "estimated_range" or "inspection_quote"',
                },
                minTND: {
                  type: Type.NUMBER,
                  description: 'Realistic minimum price estimate in Tunisian Dinars (TND).',
                },
                maxTND: {
                  type: Type.NUMBER,
                  description: 'Realistic maximum price estimate in Tunisian Dinars (TND).',
                },
                recommendedAction: {
                  type: Type.STRING,
                  description: 'Short recommended next step for the user.',
                },
                suggestedDescription: {
                  type: Type.STRING,
                  description: 'Clear summary of the issue/project ready to pre-fill a DARCOM service request.',
                },
              },
              required: ['response', 'category', 'track', 'minTND', 'maxTND', 'recommendedAction', 'suggestedDescription'],
            },
          },
        })
      );

      const rawText = (response.text || '').trim();
      const parsed = JSON.parse(rawText);
      const detectedCategory = VALID_CATEGORIES.includes(parsed.category) ? parsed.category : 'plumbing';
      const detectedTrack = parsed.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range';
      const minTND = typeof parsed.minTND === 'number' && parsed.minTND > 0 ? Math.round(parsed.minTND) : undefined;
      const maxTND = typeof parsed.maxTND === 'number' && parsed.maxTND > 0 ? Math.round(parsed.maxTND) : undefined;

      res.json({
        text: parsed.response || rawText,
        detectedCategory,
        detectedTrack,
        estimatedRangeTND:
          minTND && maxTND
            ? { min: Math.min(minTND, maxTND), max: Math.max(minTND, maxTND) }
            : undefined,
        recommendedAction: parsed.recommendedAction || '',
        suggestedDescription: parsed.suggestedDescription || query,
      });
    } catch (err) {
      console.error('Gemini assistant error:', err);
      const formatted = formatGeminiError(err, language);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/gemini/diagnose', async (req: Request, res: Response) => {
    const language: 'ar' | 'fr' = req.body?.language === 'fr' ? 'fr' : 'ar';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const categoryId = typeof req.body?.categoryId === 'string' ? req.body.categoryId : 'plumbing';
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
    const imageMimeType = typeof req.body?.imageMimeType === 'string' ? req.body.imageMimeType : 'image/jpeg';

    if (!description && !imageBase64) {
      res.status(400).json({
        error: language === 'ar' ? 'الرجاء وصف العطل أو إرفاق صورة للتحليل.' : 'Veuillez décrire le problème ou joindre une photo.',
      });
      return;
    }

    try {
      const ai = getAIClient();

      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      if (imageBase64) {
        parts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });
      }
      parts.push({
        text: `Analyze this DARCOM Tunisia home service request:
Category: ${categoryId}
Customer description: "${description || 'Voir photo ci-jointe'}"
Provide a technical diagnosis in both Arabic and French, realistic price range in Tunisian Dinars (TND), recommended immediate action/safety steps, and track ("estimated_range" for maintenance or "inspection_quote" for construction/renovation/waterproofing).`,
      });

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: { parts },
          config: {
            systemInstruction:
              'You are an expert Tunisian technical inspector and building cost estimator. Return accurate, practical diagnostics tailored to Tunisia.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summaryAr: { type: Type.STRING },
                summaryFr: { type: Type.STRING },
                minTND: { type: Type.NUMBER },
                maxTND: { type: Type.NUMBER },
                actionAr: { type: Type.STRING },
                actionFr: { type: Type.STRING },
                track: { type: Type.STRING },
              },
              required: ['summaryAr', 'summaryFr', 'minTND', 'maxTND', 'actionAr', 'actionFr', 'track'],
            },
          },
        })
      );

      const data = JSON.parse((response.text || '{}').trim());
      const track = data.track === 'inspection_quote' ? 'inspection_quote' : 'estimated_range';
      const min = typeof data.minTND === 'number' && data.minTND > 0 ? Math.round(data.minTND) : 50;
      const max = typeof data.maxTND === 'number' && data.maxTND > 0 ? Math.round(data.maxTND) : 200;

      res.json({
        summary: {
          ar: data.summaryAr || description,
          fr: data.summaryFr || description,
        },
        estimatedRangeTND: {
          min: Math.min(min, max),
          max: Math.max(min, max),
        },
        recommendedAction: {
          ar: data.actionAr || 'تدخل فني معتمد',
          fr: data.actionFr || 'Intervention technique recommandée',
        },
        track,
      });
    } catch (err) {
      console.error('Gemini diagnose error:', err);
      const formatted = formatGeminiError(err, language);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/gemini/translate-quote', async (req: Request, res: Response) => {
    const targetLang: 'ar' | 'fr' = req.body?.targetLang === 'ar' ? 'ar' : 'fr';
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : '';

    if (!notes) {
      res.status(400).json({
        error: targetLang === 'ar' ? 'الرجاء كتابة الملاحظات أولاً.' : 'Veuillez saisir vos notes d’abord.',
      });
      return;
    }

    try {
      const ai = getAIClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: `Rewrite, translate, and format the following Tunisian contractor notes into polished, professional ${
            targetLang === 'ar' ? 'Arabic' : 'French'
          } ready to send to a client as a clear quote (Devis) summary:\n\n"${notes}"`,
          config: {
            systemInstruction:
              'You are a professional Tunisian contractor assistant. Output only the clean formatted client-ready quote text without extra commentary.',
          },
        })
      );

      res.json({ text: (response.text || '').trim() });
    } catch (err) {
      console.error('Gemini quote translation error:', err);
      const formatted = formatGeminiError(err, targetLang === 'ar' ? 'fr' : 'ar');
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DARCOM server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DARCOM server:', err);
  process.exit(1);
});
