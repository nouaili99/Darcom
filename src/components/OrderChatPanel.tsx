import React, { useEffect, useRef, useState } from 'react';
import { Language, OrderChatMessage, ServiceOrder } from '../types/marketplace';
import {
  ORDER_MESSAGES_UPDATED_EVENT,
  getContactMethodLabel,
  getOrderMessages,
  sendOrderMessage,
} from '../utils/orderMessages';
import { Lock, MessageSquare, Send, ShieldCheck, Mail, ExternalLink } from 'lucide-react';

interface OrderChatPanelProps {
  language: Language;
  order: ServiceOrder;
  currentRole: 'customer' | 'provider';
  senderName: string;
  compact?: boolean;
}

export const OrderChatPanel: React.FC<OrderChatPanelProps> = ({
  language,
  order,
  currentRole,
  senderName,
  compact = false,
}) => {
  const isRtl = language === 'ar';
  const [messages, setMessages] = useState<OrderChatMessage[]>(() => getOrderMessages(order.id));
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sync = () => setMessages(getOrderMessages(order.id));
    sync();
    window.addEventListener(ORDER_MESSAGES_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ORDER_MESSAGES_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [order.id]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const handleSend = (textToSend?: string) => {
    const content = (textToSend ?? draft).trim();
    if (!content) return;
    const next = sendOrderMessage({
      orderId: order.id,
      senderRole: currentRole,
      senderName,
      text: content,
    });
    setMessages(next);
    if (!textToSend) {
      setDraft('');
    }
  };

  const quickReplies =
    currentRole === 'customer'
      ? isRtl
        ? ['متى يمكنك الحضور؟', 'ما هو السعر التقديري؟', 'شكراً، سأنتظرك في الموعد']
        : ['Quand pouvez-vous passer ?', 'Quel est le tarif estimé ?', 'Merci, à bientôt']
      : isRtl
        ? ['مرحباً، أنا متاح اليوم', 'ما هي تفاصيل العمل الإضافية؟', 'في طريقي إليك الآن']
        : ['Bonjour, je suis disponible', 'Pouvez-vous préciser les détails ?', 'En route vers vous'];

  const handleClean = (order.customerContactHandle || '').trim();
  const telegramSlug = handleClean.replace(/^@/, '');

  const formatTime = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString(isRtl ? 'ar-TN' : 'fr-TN', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="bg-slate-50 border border-sky-200/80 rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Privacy Banner Header */}
      <div className="bg-gradient-to-r from-[#0284C7] to-blue-600 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-amber-300 flex-shrink-0" />
          <div>
            <h5 className="font-extrabold text-xs">
              {isRtl
                ? 'المراسلة الآمنة داخل داركم (بدون كشف الهاتف)'
                : 'Messagerie sécurisée DARCOM (sans numéro)'}
            </h5>
            <p className="text-[10px] text-sky-100 flex items-center gap-1">
              <Lock className="w-2.5 h-2.5 text-emerald-300" />
              <span>
                {isRtl
                  ? 'تواصل مباشرة للاتفاق على السعر والموعد بخصوصية تامة'
                  : 'Échangez librement sur le devis et le créneau en toute confidentialité'}
              </span>
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/15 text-[10px] font-bold">
          <ShieldCheck className="w-3 h-3 text-emerald-300" />
          <span>{getContactMethodLabel(order.customerContactMethod, language)}</span>
        </span>
      </div>

      {/* Optional Non-Phone Contact Shortcut (Telegram / Email) if provided */}
      {order.customerContactMethod === 'telegram' && telegramSlug && (
        <div className="px-4 py-2 bg-sky-50 border-b border-sky-100 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-700 font-semibold">
            {isRtl ? `حساب تيليغرام البديل: @${telegramSlug}` : `Telegram alternatif : @${telegramSlug}`}
          </span>
          <a
            href={`https://t.me/${encodeURIComponent(telegramSlug)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold"
          >
            <span>Telegram</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {order.customerContactMethod === 'email' && handleClean && (
        <div className="px-4 py-2 bg-sky-50 border-b border-sky-100 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-700 font-semibold truncate">{handleClean}</span>
          <a
            href={`mailto:${handleClean}`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold flex-shrink-0"
          >
            <Mail className="w-3 h-3" />
            <span>{isRtl ? 'إرسال بريد' : 'E-mail'}</span>
          </a>
        </div>
      )}

      {/* Messages List */}
      <div
        className={`p-3.5 space-y-2.5 overflow-y-auto bg-white ${
          compact ? 'max-h-48' : 'max-h-60'
        }`}
      >
        {messages.length === 0 ? (
          <div className="text-center py-4 text-xs text-slate-400">
            {isRtl
              ? 'ابدأ المحادثة هنا! رقم هاتفك وهويتك محميان بالكامل.'
              : 'Démarrez la discussion ici ! Votre numéro reste privé.'}
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderRole === currentRole;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm ${
                    isMine
                      ? 'bg-[#0284C7] text-white rounded-ee-sm'
                      : 'bg-slate-100 text-slate-800 border border-slate-200 rounded-es-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-0.5 text-[10px] opacity-80 font-bold">
                    <span>
                      {msg.senderRole === 'provider'
                        ? isRtl
                          ? `الحرفي: ${msg.senderName}`
                          : `Pro : ${msg.senderName}`
                        : isRtl
                          ? `الحريف: ${msg.senderName}`
                          : `Client : ${msg.senderName}`}
                    </span>
                    <span className="font-tabular">{formatTime(msg.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* 1-Tap Quick Replies */}
      <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-1.5">
        {quickReplies.map((reply) => (
          <button
            key={reply}
            type="button"
            onClick={() => handleSend(reply)}
            className="px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-bold transition-colors cursor-pointer"
          >
            {reply}
          </button>
        ))}
      </div>

      {/* Composer */}
      <div className="p-2.5 bg-slate-100 border-t border-slate-200 flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder={
            isRtl
              ? 'اكتب رسالتك هنا للتواصل بدون رقم هاتف...'
              : 'Écrivez votre message ici sans numéro...'
          }
          className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
        />
        <button
          type="button"
          onClick={() => handleSend()}
          disabled={!draft.trim()}
          className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer transition-colors"
        >
          <Send className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
          <span>{isRtl ? 'إرسال' : 'Envoyer'}</span>
        </button>
      </div>
    </div>
  );
};
