import { ContactMethod, Language, OrderChatMessage } from '../types/marketplace';

const ORDER_MESSAGES_STORAGE_KEY = 'darcom_order_messages_v1';
export const ORDER_MESSAGES_UPDATED_EVENT = 'darcom-order-messages-updated';

const SEED_MESSAGES: Record<string, OrderChatMessage[]> = {
  'ord-101': [
    {
      id: 'msg-seed-1',
      orderId: 'ord-101',
      senderRole: 'provider',
      senderName: 'صبري بن علي',
      text: 'مرحباً سليم، استلمت طلبك بخصوص تسرب المياه وأنا جاهز للتدخل خلال 25 دقيقة. يمكنك إرسال أي تفاصيل إضافية هنا.',
      createdAt: '2026-02-28T10:33:00Z',
    },
    {
      id: 'msg-seed-2',
      orderId: 'ord-101',
      senderRole: 'customer',
      senderName: 'سليم الماجري',
      text: 'شكراً صبري! المكان في الطابق الثاني، في انتظارك.',
      createdAt: '2026-02-28T10:35:00Z',
    },
  ],
};

function loadAllMessages(): Record<string, OrderChatMessage[]> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...SEED_MESSAGES };
    }
    const raw = window.localStorage.getItem(ORDER_MESSAGES_STORAGE_KEY);
    if (!raw) {
      return { ...SEED_MESSAGES };
    }
    const parsed = JSON.parse(raw) as Record<string, OrderChatMessage[]>;
    return { ...SEED_MESSAGES, ...parsed };
  } catch {
    return { ...SEED_MESSAGES };
  }
}

function saveAllMessages(map: Record<string, OrderChatMessage[]>): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ORDER_MESSAGES_STORAGE_KEY, JSON.stringify(map));
      window.dispatchEvent(new Event(ORDER_MESSAGES_UPDATED_EVENT));
    }
  } catch {
    // ignore storage errors
  }
}

export function getOrderMessages(orderId: string): OrderChatMessage[] {
  const all = loadAllMessages();
  return Array.isArray(all[orderId]) ? all[orderId] : [];
}

export function getOrderMessageCount(orderId: string): number {
  return getOrderMessages(orderId).length;
}

export function sendOrderMessage(input: {
  orderId: string;
  senderRole: 'customer' | 'provider';
  senderName: string;
  text: string;
}): OrderChatMessage[] {
  const trimmed = input.text.trim().slice(0, 800);
  if (!trimmed) return getOrderMessages(input.orderId);

  const all = loadAllMessages();
  const existing = Array.isArray(all[input.orderId]) ? all[input.orderId] : [];
  const nextMsg: OrderChatMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: input.orderId,
    senderRole: input.senderRole,
    senderName: input.senderName.trim() || (input.senderRole === 'customer' ? 'حريف' : 'حرفي'),
    text: trimmed,
    createdAt: new Date().toISOString(),
  };

  const updated = [...existing, nextMsg];
  all[input.orderId] = updated;
  saveAllMessages(all);
  return updated;
}

export function getContactMethodLabel(
  method: ContactMethod | undefined,
  language: Language
): string {
  const isRtl = language === 'ar';
  switch (method) {
    case 'telegram':
      return isRtl ? 'تيليغرام (بدون إظهار الهاتف)' : 'Telegram (sans n° de tél.)';
    case 'email':
      return isRtl ? 'البريد الإلكتروني' : 'E-mail';
    case 'phone':
      return isRtl ? 'هاتف / واتساب' : 'Téléphone / WhatsApp';
    case 'in_app_chat':
    default:
      return isRtl ? 'مراسلة آمنة داخل داركم' : 'Messagerie sécurisée DARCOM';
  }
}
