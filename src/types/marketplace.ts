export type Language = 'ar' | 'fr';

export type UserRole = 'customer' | 'provider' | 'admin';

export type ServiceTrack = 'estimated_range' | 'inspection_quote';

export type CategoryId = 
  | 'plumbing' 
  | 'electricity' 
  | 'hvac' 
  | 'tiling_painting' 
  | 'waterproofing' 
  | 'carpentry'
  | 'metalwork'
  | 'landscaping'
  | 'gros_oeuvre' 
  | 'finition' 
  | 'renovation_complete'
  | 'interior_design';

export type TunisianGovernorate = 
  | 'Tunis' 
  | 'Ariana' 
  | 'Ben Arous' 
  | 'Manouba' 
  | 'Nabeul' 
  | 'Sousse' 
  | 'Sfax' 
  | 'Bizerte' 
  | 'Monastir' 
  | 'Mahdia' 
  | 'Gabes';

export type UrgencyLevel = 'urgent' | 'scheduled';

export type OrderStatus = 
  | 'pending_dispatch' 
  | 'accepted' 
  | 'in_progress' 
  | 'completed' 
  | 'disputed' 
  | 'disputed_cancellation'
  | 'cancelled';

export interface ProviderKPIs {
  avgResponseMinutes: number;
  punctualityRate: number;
  completedJobsCount: number;
  rating: number;
}

export interface WalletTransaction {
  id: string;
  providerId: string;
  type: 'welcome_bonus' | 'topup_gateway' | 'topup_transfer' | 'lead_fee' | 'fee_refund' | 'subscription';
  amountTND: number;
  status: 'pending' | 'completed' | 'rejected';
  referenceCode?: string;
  proofUrl?: string;
  createdAt: string;
}

export type ContactMethod = 'in_app_chat' | 'telegram' | 'email' | 'phone';

export interface OrderChatMessage {
  id: string;
  orderId: string;
  senderRole: 'customer' | 'provider';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface Provider {
  id: string;
  name: string;
  avatar: string;
  phone: string;
  contactMethod?: ContactMethod;
  contactHandle?: string;
  password?: string;
  governorate: TunisianGovernorate;
  categories: CategoryId[];
  track: ServiceTrack;
  isVerified: boolean;
  isAvailableNow: boolean;
  isBoosted: boolean;
  kpis: ProviderKPIs;
  bio: { ar: string; fr: string };
  portfolio: { id: string; title: string; image: string; date: string }[];
  leadCredits: number;
  walletBalanceTND: number;
  tier: 'free' | 'pro' | 'enterprise';
  falseCancellationFlagsCount: number;
}

export interface ServiceCategory {
  id: CategoryId;
  name: { ar: string; fr: string };
  icon: string;
  track: ServiceTrack;
  estimatedBasePriceTND?: { min: number; max: number };
  acceptanceFeeTND: number; // 3, 5, 10, or 15 TND
  description: { ar: string; fr: string };
}

export interface ServiceOrder {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerContactMethod?: ContactMethod;
  customerContactHandle?: string;
  governorate: TunisianGovernorate;
  address: string;
  categoryId: CategoryId;
  track: ServiceTrack;
  urgency: UrgencyLevel;
  scheduledDateTime?: string;
  description: string;
  photoUrl?: string;
  aiDiagnosis?: {
    summary: { ar: string; fr: string };
    estimatedRangeTND?: { min: number; max: number };
    recommendedAction: { ar: string; fr: string };
  };
  status: OrderStatus;
  acceptanceFeeTND: number;
  phoneRevealed: boolean;
  escrowPaid?: boolean;
  paymentRef?: string;
  paymentProofUrl?: string;
  assignedProviderId?: string;
  assignedProviderName?: string;
  assignedProviderPhone?: string;
  assignedProviderAvatar?: string;
  etaMinutes?: number;
  createdAt: string;
  acceptedAt?: string;
  completedAt?: string;
  cancelledBy?: 'customer' | 'provider';
  feeRefunded?: boolean;
  rating?: number;
  reviewComment?: string;
}

export interface AdminStats {
  totalGMVTND: number;
  activeOrdersCount: number;
  registeredProvidersCount: number;
  satisfactionRate: number;
  pendingVerificationsCount: number;
  pendingTopupsCount: number;
  disputesCount: number;
  defaultWelcomeBonusTND: number;
}
