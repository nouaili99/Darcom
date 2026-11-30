import { CategoryId, ServiceTrack } from '../types/marketplace';

export interface AIChatHistoryItem {
  sender: 'user' | 'ai';
  text: string;
}

export interface AIAssistantResponse {
  text: string;
  detectedCategory?: CategoryId;
  detectedTrack?: ServiceTrack;
  estimatedRangeTND?: { min: number; max: number };
  recommendedAction?: string;
  suggestedDescription?: string;
}

export interface AIDiagnosisResponse {
  summary: { ar: string; fr: string };
  estimatedRangeTND?: { min: number; max: number };
  recommendedAction: { ar: string; fr: string };
  track: ServiceTrack;
}

async function postJson<T>(url: string, body: unknown, fallbackError: string): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' && data.error ? data.error : fallbackError);
  }
  return data as T;
}

export async function diagnoseHomeIssue(
  description: string,
  categoryId: string,
  language: 'ar' | 'fr',
  imageBase64?: string,
  imageMimeType?: string
): Promise<AIDiagnosisResponse> {
  return postJson<AIDiagnosisResponse>(
    '/api/gemini/diagnose',
    { description, categoryId, language, imageBase64, imageMimeType },
    language === 'ar'
      ? 'تعذر إجراء التشخيص حالياً. يرجى المحاولة مجدداً.'
      : 'Impossible d’effectuer le diagnostic pour le moment.'
  );
}

export async function translateAndDraftQuote(notes: string, targetLang: 'ar' | 'fr'): Promise<string> {
  const data = await postJson<{ text: string }>(
    '/api/gemini/translate-quote',
    { notes, targetLang },
    targetLang === 'ar'
      ? 'تعذرت ترجمة أو صياغة العرض حالياً.'
      : 'Impossible de traduire ou formater le devis pour le moment.'
  );
  return data.text;
}

export async function askDarcomAIAssistant(
  query: string,
  role: 'customer' | 'provider',
  language: 'ar' | 'fr',
  history: AIChatHistoryItem[] = []
): Promise<AIAssistantResponse> {
  return postJson<AIAssistantResponse>(
    '/api/gemini/assistant',
    { query, role, language, history },
    language === 'ar'
      ? 'تعذر التواصل مع المساعد الذكي حالياً. يرجى المحاولة مرة أخرى.'
      : 'Impossible de contacter l’assistant IA pour le moment.'
  );
}
