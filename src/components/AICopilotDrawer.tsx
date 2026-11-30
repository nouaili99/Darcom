import React, { useState, useEffect, useRef } from 'react';
import { Language, UserRole, CategoryId, ServiceTrack } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { askDarcomAIAssistant, AIAssistantResponse, AIChatHistoryItem } from '../services/geminiService';
import {
  X,
  Sparkles,
  Send,
  Bot,
  User,
  Wrench,
  DollarSign,
  FileText,
  Languages,
  Calculator,
  ArrowRight,
  ArrowLeft,
  Copy,
  Check,
  RotateCcw,
  Lightbulb,
  AlertCircle
} from 'lucide-react';

interface AICopilotDrawerProps {
  language: Language;
  currentRole: UserRole;
  onClose: () => void;
  onOpenRequestModalWithDetails?: (track: ServiceTrack, categoryId: CategoryId, description: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  responseMeta?: AIAssistantResponse;
  timestamp: string;
  isError?: boolean;
  retryQuery?: string;
}

function getGreeting(language: Language, currentRole: UserRole): string {
  if (language === 'ar') {
    return currentRole === 'provider'
      ? 'أهلاً بك يا مقاول / يا معلّم! أنا مساعدك الذكي لصياغة عروض الأسعار (Devis)، احتساب تكاليف المواد، وترجمة ملاحظات الزبائن بين العربية والفرنسية.'
      : 'مرحباً بك في داركم! أنا مساعدك الذكي المتخصص في الصيانة، الترميم، والبناء في تونس. صِف لي أي عطل منزلي أو اطلب تقدير تكلفة بالدينار التونسي وسأساعدك في تجهيز طلبك فوراً.';
  }
  return currentRole === 'provider'
    ? 'Bienvenue Artisan / Entrepreneur ! Je suis votre copilote IA pour rédiger vos devis, calculer vos coûts de matériaux et traduire vos notes techniques.'
    : 'Bienvenue sur DARCOM ! Je suis votre assistant expert pour l’habitat et la construction en Tunisie. Décrivez votre problème ou demandez une estimation en TND pour lancer votre chantier.';
}

export const AICopilotDrawer: React.FC<AICopilotDrawerProps> = ({
  language,
  currentRole,
  onClose,
  onOpenRequestModalWithDetails,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'msg-init',
      sender: 'ai',
      text: getGreeting(language, currentRole),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Sync initial greeting if user switches language or role before sending messages
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id.startsWith('msg-')) {
        return [{ ...prev[0], text: getGreeting(language, currentRole) }];
      }
      return prev;
    });
  }, [language, currentRole]);

  // Keyboard Esc listener for accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Auto-scroll on new messages
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (queryToSend?: string) => {
    const query = (queryToSend || inputQuery).trim();
    if (!query || isLoading) return;

    const historySnapshot: AIChatHistoryItem[] = messages
      .filter((m) => !m.isError && !m.id.startsWith('msg-'))
      .map((m) => ({ sender: m.sender, text: m.text }));

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!queryToSend) setInputQuery('');
    setIsLoading(true);

    try {
      const responseMeta = await askDarcomAIAssistant(
        query,
        currentRole === 'provider' ? 'provider' : 'customer',
        language,
        historySnapshot
      );

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: responseMeta.text,
        responseMeta,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errText =
        err instanceof Error && err.message
          ? err.message
          : language === 'ar'
          ? 'تعذر الاتصال بالمساعد الذكي حالياً، يرجى المحاولة مجدداً.'
          : 'Une erreur est survenue lors de la connexion à l’assistant IA.';

      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'ai',
        text: errText,
        isError: true,
        retryQuery: query,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyText = (msgId: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(msgId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `msg-reset-${Date.now()}`,
        sender: 'ai',
        text: getGreeting(language, currentRole),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const customerQuickPrompts = [
    {
      icon: Wrench,
      label: t.aiPromptDiagnose,
      sampleQuery: t.aiPromptDiagnoseSample,
      color: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100',
    },
    {
      icon: DollarSign,
      label: t.aiPromptEstimate,
      sampleQuery: t.aiPromptEstimateSample,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
    },
    {
      icon: FileText,
      label: t.aiPromptAutoFill,
      sampleQuery: t.aiPromptAutoFillSample,
      color: 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100',
    },
  ];

  const providerQuickPrompts = [
    {
      icon: FileText,
      label: t.aiPromptDraftDevis,
      sampleQuery: t.aiPromptDraftDevisSample,
      color: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
    },
    {
      icon: Languages,
      label: t.aiPromptTranslateNotes,
      sampleQuery: t.aiPromptTranslateNotesSample,
      color: 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
    },
    {
      icon: Calculator,
      label: t.aiPromptCostTips,
      sampleQuery: t.aiPromptCostTipsSample,
      color: 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
    },
  ];

  const currentPrompts = currentRole === 'provider' ? providerQuickPrompts : customerQuickPrompts;

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden animate-fade-in">
      <div
        className="bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-2xl h-[88vh] sm:h-[650px] flex flex-col border border-slate-200 overflow-hidden transform transition-all duration-300"
        role="dialog"
        aria-modal="true"
      >
        {/* Drawer Header */}
        <div className="bg-[#0F172A] text-white px-5 sm:px-6 py-4 flex items-center justify-between border-b border-slate-800 shadow-md">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="relative">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-[#0F172A] rounded-full" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-white tracking-tight">
                  {t.aiDrawerTitle}
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 rounded-full font-mono">
                  Gemini 4 AI
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate max-w-xs sm:max-w-md">
                {currentRole === 'provider' ? t.aiDrawerSubtitleProvider : t.aiDrawerSubtitleCustomer}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearChat}
              title={t.clearChat}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close Drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick Context-Aware Suggestions */}
        <div className="bg-slate-100/90 px-4 sm:px-6 py-2.5 border-b border-slate-200 overflow-x-auto scrollbar-none flex items-center gap-2 flex-shrink-0">
          <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1 whitespace-nowrap">
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            {language === 'ar' ? 'مقترحات سريعة:' : 'Suggestions :'}
          </span>
          {currentPrompts.map((p, idx) => {
            const IconComponent = p.icon;
            return (
              <button
                type="button"
                key={idx}
                disabled={isLoading}
                onClick={() => handleSendMessage(p.sampleQuery)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border transition-all whitespace-nowrap cursor-pointer shadow-xs disabled:opacity-50 ${p.color}`}
              >
                <IconComponent className="w-3.5 h-3.5" />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50/70">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.sender === 'user' ? 'flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${
                  msg.isError
                    ? 'bg-red-600 text-white'
                    : msg.sender === 'ai'
                    ? 'bg-gradient-to-tr from-indigo-600 to-violet-600 text-white'
                    : 'bg-orange-600 text-white'
                }`}
              >
                {msg.isError ? (
                  <AlertCircle className="w-4 h-4" />
                ) : msg.sender === 'ai' ? (
                  <Bot className="w-4 h-4" />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-md rounded-2xl p-4 text-xs sm:text-sm shadow-sm whitespace-pre-wrap leading-relaxed ${
                  msg.isError
                    ? 'bg-red-50 text-red-900 border border-red-200'
                    : msg.sender === 'ai'
                    ? 'bg-white text-slate-900 border border-slate-200/90'
                    : 'bg-orange-600 text-white font-medium'
                }`}
              >
                <p>{msg.text}</p>

                {msg.isError && msg.retryQuery && (
                  <div className="mt-3 pt-2 border-t border-red-200/70 flex justify-end">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleSendMessage(msg.retryQuery)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'إعادة المحاولة' : 'Réessayer'}</span>
                    </button>
                  </div>
                )}

                {msg.responseMeta && (
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                    {msg.responseMeta.estimatedRangeTND && (
                      <div className="flex items-center justify-between bg-slate-50 p-2 rounded-xl border border-slate-200/70 text-xs font-semibold">
                        <span className="text-slate-600">
                          {language === 'ar' ? 'السعر المقدر في تونس:' : 'Estimation moyenne :'}
                        </span>
                        <span className="font-bold text-orange-600 font-tabular text-sm">
                          {msg.responseMeta.estimatedRangeTND.min} - {msg.responseMeta.estimatedRangeTND.max} {t.tndCurrency}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                        title={t.aiCopyResponse}
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">{t.aiResponseCopied}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{t.aiCopyResponse}</span>
                          </>
                        )}
                      </button>

                      {currentRole === 'customer' && onOpenRequestModalWithDetails && msg.responseMeta.detectedCategory && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenRequestModalWithDetails(
                              msg.responseMeta?.detectedTrack || 'estimated_range',
                              msg.responseMeta?.detectedCategory || 'plumbing',
                              msg.responseMeta?.suggestedDescription || msg.text
                            );
                          }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs shadow-md shadow-orange-600/30 transition-all cursor-pointer"
                        >
                          <span>{t.aiStartRequestWithDiagnosis}</span>
                          {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className={`text-[10px] mt-1 text-end ${msg.isError ? 'text-red-500' : msg.sender === 'ai' ? 'text-slate-400' : 'text-orange-200'}`}>
                  {msg.timestamp}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-start gap-3 animate-fade-in">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <Sparkles className="w-4 h-4 animate-spin text-amber-300" />
              </div>
              <div className="bg-white border border-indigo-200 rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-xs font-bold text-indigo-900">
                  {t.aiThinking}
                </span>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-center gap-2 flex-shrink-0"
        >
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            disabled={isLoading}
            placeholder={
              currentRole === 'provider'
                ? t.aiPlaceholderProvider
                : t.aiPlaceholderCustomer
            }
            className="flex-1 px-4 py-3 rounded-2xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs sm:text-sm bg-slate-50 text-slate-900 placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={isLoading || !inputQuery.trim()}
            className="px-4 sm:px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center shadow-lg shadow-indigo-600/30 disabled:opacity-40 transition-all cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
