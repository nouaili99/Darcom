import { Provider, ServiceCategory, ServiceOrder, AdminStats, WalletTransaction } from '../types/marketplace';

export const MOCK_CATEGORIES: ServiceCategory[] = [
  {
    id: 'plumbing',
    name: { ar: 'سباكة وصحي', fr: 'Plomberie & Sanitaire' },
    icon: 'Wrench',
    track: 'estimated_range',
    estimatedBasePriceTND: { min: 40, max: 180 },
    acceptanceFeeTND: 3.00,
    description: { ar: 'إصلاح تسربات المياه، تركيب خلاطات، صيانة قنوات الصرف الصحي', fr: 'Réparation fuites, installation robinetterie, débouchage canalisations' }
  },
  {
    id: 'electricity',
    name: { ar: 'كهرباء وإنارة', fr: 'Électricité' },
    icon: 'Zap',
    track: 'estimated_range',
    estimatedBasePriceTND: { min: 50, max: 250 },
    acceptanceFeeTND: 3.00,
    description: { ar: 'تركيب لوحات كهربائية، إصلاح أعطال الإضاءة، تأمد التمديدات', fr: 'Tableaux électriques, dépannage éclairage, mise aux normes' }
  },
  {
    id: 'hvac',
    name: { ar: 'تكييف وتدفئة', fr: 'Climatisation & Chauffage' },
    icon: 'AirVent',
    track: 'estimated_range',
    estimatedBasePriceTND: { min: 70, max: 350 },
    acceptanceFeeTND: 5.00,
    description: { ar: 'صيانة وتنظيف المكيفات، تركيب وحدات سبليت، صيانة أجهزة التدفئة المركزية', fr: 'Maintenance climatiseurs, installation split, chauffage central' }
  },
  {
    id: 'tiling_painting',
    name: { ar: 'زليج ودهان', fr: 'Carrelage & Peinture' },
    icon: 'Paintbrush',
    track: 'estimated_range',
    estimatedBasePriceTND: { min: 120, max: 600 },
    acceptanceFeeTND: 10.00,
    description: { ar: 'تركيب البلاط والزليج، دهان الجدران الداخلية والخارجية', fr: 'Pose carrelage et faïence, peinture intérieure et extérieure' }
  },
  {
    id: 'waterproofing',
    name: { ar: 'عزل أسطح', fr: 'Étanchéité' },
    icon: 'ShieldCheck',
    track: 'estimated_range',
    estimatedBasePriceTND: { min: 300, max: 1500 },
    acceptanceFeeTND: 10.00,
    description: { ar: 'عزل الأسطح ضد الرطوبة وتسرب المياه بمواد عالية الجودة', fr: 'Étanchéité toitures et terrasses contre les infiltrations d’eau' }
  },
  {
    id: 'carpentry',
    name: { ar: 'نجارة', fr: 'Menuiserie & Bois' },
    icon: 'Hammer',
    track: 'estimated_range',
    estimatedBasePriceTND: { min: 60, max: 350 },
    acceptanceFeeTND: 5.00,
    description: {
      ar: 'تركيب وإصلاح الأبواب والنوافذ الخشبية، خزائن المطابخ، والأثاث المنزلي',
      fr: 'Pose et réparation de portes, fenêtres en bois, cuisines et mobilier'
    }
  },
  {
    id: 'metalwork',
    name: { ar: 'حدادة', fr: 'Ferronnerie & Soudure' },
    icon: 'Flame',
    track: 'estimated_range',
    estimatedBasePriceTND: { min: 70, max: 450 },
    acceptanceFeeTND: 5.00,
    description: {
      ar: 'تفصيل ولحام الأبواب الحديدية، الشبابيك الواقية، الدرابزين والهياكل المعدنية',
      fr: 'Fabrication et soudure de portails, grilles de sécurité, rampes et structures métalliques'
    }
  },
  {
    id: 'landscaping',
    name: { ar: 'تهيئة حدائق', fr: 'Aménagement de Jardins' },
    icon: 'Trees',
    track: 'estimated_range',
    estimatedBasePriceTND: { min: 80, max: 500 },
    acceptanceFeeTND: 5.00,
    description: {
      ar: 'تهيئة وتنسيق الحدائق المنزلية، زراعة العشب، تقليم الأشجار وشبكات الري',
      fr: 'Création et entretien de jardins, gazon, élagage et arrosage automatique'
    }
  },
  {
    id: 'gros_oeuvre',
    name: { ar: 'بناء عظم وهياكل', fr: 'Gros œuvre & Maçonnerie' },
    icon: 'Building2',
    track: 'inspection_quote',
    acceptanceFeeTND: 15.00,
    description: { ar: 'أشغال البناء الكبرى، الأساسات، الجدران الخرسانية والهياكل', fr: 'Travaux de gros œuvre, fondations, structures en béton armé' }
  },
  {
    id: 'finition',
    name: { ar: 'تشطيبات وديكور', fr: 'Finition & Décoration' },
    icon: 'Home',
    track: 'inspection_quote',
    acceptanceFeeTND: 15.00,
    description: { ar: 'تشطيبات متكاملة، أسقف جبس، ديكورات عصرية وتركيب أرضيات', fr: 'Finitions haut standing, faux plafonds placo, décorations modernes' }
  },
  {
    id: 'renovation_complete',
    name: { ar: 'ترميم شامل', fr: 'Rénovation Complète' },
    icon: 'Hammer',
    track: 'inspection_quote',
    acceptanceFeeTND: 15.00,
    description: { ar: 'ترميم الشقق والمنازل القديمة بشكل كامل مع إشراف هندسي', fr: 'Rénovation intégrale d’appartements et villas avec suivi technique' }
  },
  {
    id: 'interior_design',
    name: { ar: 'هندسة ديكور داخلي', fr: 'Design & Architecture d’Intérieur' },
    icon: 'Sparkles',
    track: 'inspection_quote',
    acceptanceFeeTND: 15.00,
    description: { ar: 'تصميم داخلي ثلاثي الأبعاد، توزيع الأثاث وإشراف على الديكور العصري والمودرن', fr: 'Conception 3D intérieure, agencement mobilier et décoration haut standing' }
  }
];

export const MOCK_PROVIDERS: Provider[] = [
  {
    id: 'prov-1',
    name: 'صبري بن علي',
    avatar: '/src/assets/images/darcom_pro_avatar_1796147107625.jpg',
    phone: '+21698123456',
    governorate: 'Tunis',
    categories: ['plumbing', 'waterproofing'],
    track: 'estimated_range',
    isVerified: true,
    isAvailableNow: true,
    isBoosted: true,
    kpis: {
      avgResponseMinutes: 8,
      punctualityRate: 98,
      completedJobsCount: 234,
      rating: 4.9
    },
    bio: {
      ar: 'أخصائي سباكة وعزل معتمد بخبرة تتجاوز 12 عاماً في تونس الكبرى.',
      fr: 'Plombier qualifié et spécialiste en étanchéité avec plus de 12 ans d’expérience.'
    },
    portfolio: [
      { id: 'p1', title: 'إصلاح شبكة مياه في العرس', image: '/src/assets/images/darcom_work_plumbing_1796147107393.jpg', date: '2026-02-10' },
      { id: 'p2', title: 'عزل سطح بناية في المنزه', image: '/src/assets/images/darcom_work_waterproofing_1796147108456.jpg', date: '2026-01-15' }
    ],
    leadCredits: 15,
    walletBalanceTND: 35.00,
    tier: 'pro',
    falseCancellationFlagsCount: 0
  }
];

export const MOCK_ORDERS: ServiceOrder[] = [
  {
    id: 'ord-101',
    customerId: 'cust-1',
    customerName: 'سليم الماجري',
    customerPhone: '+216 20 111 222',
    governorate: 'Tunis',
    address: 'شارع الحبيب بورقيبة، تونس',
    categoryId: 'plumbing',
    track: 'estimated_range',
    urgency: 'urgent',
    description: 'تسرب مياه تحت حوض المطبخ مع تلف في الأنابيب البلاستيكية.',
    photoUrl: '/src/assets/images/darcom_work_plumbing_1796147107393.jpg',
    aiDiagnosis: {
      summary: {
        ar: 'تسرب في وصلة الصرف تحت الحوض يتطلب استبدال الكوع وربط الأنابيب.',
        fr: 'Fuite au niveau du siphon sous évier nécessitant le remplacement du raccord.'
      },
      estimatedRangeTND: { min: 60, max: 120 },
      recommendedAction: {
        ar: 'طلب سباك فوري مع إحضار أنابيب PVC قطر 40 مم.',
        fr: 'Demander un plombier urgent avec tuyaux PVC 40mm.'
      }
    },
    status: 'in_progress',
    acceptanceFeeTND: 3.00,
    phoneRevealed: false,
    escrowPaid: false,
    assignedProviderId: 'prov-1',
    assignedProviderName: 'صبري بن علي',
    assignedProviderPhone: '+216 98 123 456',
    assignedProviderAvatar: '/src/assets/images/darcom_pro_avatar_1796147107625.jpg',
    etaMinutes: 25,
    createdAt: '2026-02-28T10:30:00Z',
    acceptedAt: '2026-02-28T10:32:00Z'
  },
  {
    id: 'ord-102',
    customerId: 'cust-2',
    customerName: 'أمينة الشارني',
    customerPhone: '+216 93 444 555',
    governorate: 'Sousse',
    address: 'سوسة سيدي عبد الحميد',
    categoryId: 'gros_oeuvre',
    track: 'inspection_quote',
    urgency: 'scheduled',
    scheduledDateTime: '2026-03-02T14:00:00Z',
    description: 'مشروع بناء طابق إضافي مساحة 120 متر مربع مع تشطيبات.',
    status: 'pending_dispatch',
    acceptanceFeeTND: 15.00,
    phoneRevealed: false,
    escrowPaid: false,
    createdAt: '2026-02-28T09:15:00Z'
  }
];

export const MOCK_TRANSACTIONS: WalletTransaction[] = [
  {
    id: 'tx-1',
    providerId: 'prov-1',
    type: 'welcome_bonus',
    amountTND: 20.00,
    status: 'completed',
    createdAt: '2026-02-01T08:00:00Z'
  }
];

export const MOCK_ADMIN_STATS: AdminStats = {
  totalGMVTND: 142500,
  activeOrdersCount: 18,
  registeredProvidersCount: 64,
  satisfactionRate: 97.4,
  pendingVerificationsCount: 4,
  pendingTopupsCount: 2,
  disputesCount: 1,
  defaultWelcomeBonusTND: 20.00
};
