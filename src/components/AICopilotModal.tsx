import React, { useState } from 'react';
import { Language } from '../types/marketplace';
import { translations } from '../i18n/translations';
import { diagnoseHomeIssue } from '../services/geminiService';
import { X, Sparkles, Send, Bot, User, Wrench, ShieldCheck } from 'lucide-react';

interface AICopilotModalProps {
  language: Language;
  onClose: () => void;
  onOpenRequestModalWithCategory: (catId: any, track: any) => void;
}

export const AICopilotModal: React.FC<AICopilotModalProps> = ({
  language,
  onClose,
  onOpenRequestModalWithCategory,
}) => {
  const t = translations[language];
  const isRtl = language === 'ar';

  const [inputQuery, setInputQuery] = useState('');
  const [messages, setMessages] = useState<Array<{ sender: 'ai' | 'user'; text: string; action?: any }>>([
    {
      sender: 'ai',
      text: language === 'ar' 
        ? 'مرحباً! أنا مساعد جيميني الذكي لخدمات الصيانة والبناء في تونس. صِف لي أي عطل منزلي أو مشروع بناء، وسأحدد لك التكلفة التقنية بالدينار التونسي والخطوات المطلوبة.' 
        : 'Bonjour ! Je suis votre assistant Gemini pour l’habitat et la construction en Tunisie. Décrivez votre problème ou projet pour obtenir une estimation en TND.'
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim() || isLoading) return;

    const userMsg = inputQuery;
    setInputQuery('');
    setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const diagnosis = await diagnoseHomeIssue(userMsg, 'plumbing', language);

      let aiReply = diagnosis.summary[language];
      if (diagnosis.estimatedRangeTND) {
        aiReply += `\n\n${language === 'ar' ? 'نطاق التكلفة التقديري:' : 'Estimation:'} ${diagnosis.estimatedRangeTND.min} - ${diagnosis.estimatedRangeTND.max} TND.`;
      }

      setMessages(prev => [...prev, { sender: 'ai', text: aiReply, action: diagnosis.track }]);
    } catch (err) {
      const errMsg =
        err instanceof Error && err.message
          ? err.message
          : language === 'ar'
          ? 'تعذر الاتصال بالمساعد الذكي حالياً.'
          : 'Impossible de contacter l’assistant IA.';
      setMessages(prev => [...prev, { sender: 'ai', text: errMsg }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-100 flex flex-col h-[600px] my-8">
        
        {/* Header */}
        <div className="bg-[#0F172A] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/30">
              <Sparkles className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold text-lg">{t.aiAssistantTitle}</h3>
              <p className="text-xs text-indigo-300">Gemini 4 AI • {language === 'ar' ? 'تونس' : 'Tunisie'}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex items-start space-x-3 rtl:space-x-reverse ${msg.sender === 'user' ? 'flex-row-reverse rtl:flex-row' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.sender === 'ai' ? 'bg-indigo-600 text-white shadow-md' : 'bg-orange-600 text-white'
              }`}>
                {msg.sender === 'ai' ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>
              <div className={`max-w-md rounded-2xl px-4 py-3 text-sm shadow-sm whitespace-pre-wrap ${
                msg.sender === 'ai' ? 'bg-white text-slate-800 border border-slate-200' : 'bg-orange-600 text-white'
              }`}>
                <p>{msg.text}</p>
                {msg.action && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end">
                    <button
                      onClick={() => {
                        onClose();
                        onOpenRequestModalWithCategory('plumbing', msg.action);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm"
                    >
                      {language === 'ar' ? 'بدء طلب خدمة بهذا التشخيص' : 'Créer une demande'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-center space-x-2 rtl:space-x-reverse text-slate-400 text-xs p-2">
              <Sparkles className="w-4 h-4 animate-spin text-indigo-600" />
              <span>{language === 'ar' ? 'جاري التحليل وصياغة التوصيات...' : 'Analyse en cours...'}</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-200 flex items-center gap-2">
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder={language === 'ar' ? 'اسأل جيميني عن أعطال السباكة، تكلفة البناء، العزل...' : 'Posez votre question à Gemini...'}
            className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-slate-50"
          />
          <button
            type="submit"
            disabled={isLoading || !inputQuery.trim()}
            className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center shadow-md disabled:opacity-50 transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

      </div>
    </div>
  );
};
