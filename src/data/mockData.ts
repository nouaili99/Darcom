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

export const MOCK_PROVIDERS: Provider[] = [];

export const MOCK_ORDERS: ServiceOrder[] = [];

export const MOCK_TRANSACTIONS: WalletTransaction[] = [];

export const MOCK_ADMIN_STATS: AdminStats = {
  totalGMVTND: 0,
  activeOrdersCount: 0,
  registeredProvidersCount: 0,
  satisfactionRate: 0,
  pendingVerificationsCount: 0,
  pendingTopupsCount: 0,
  disputesCount: 0,
  defaultWelcomeBonusTND: 20.00
};
