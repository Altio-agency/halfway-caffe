import type { LText } from '@/i18n';
import { t3 } from './menu';

/** Whole days between an ISO date (YYYY-MM-DD) and today. Used so a batch's age keeps counting instead of being frozen. */
export const daysSince = (iso: string, now = Date.now()) => Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000));

export interface Bean {
  id: string;
  name: LText;
  origin: LText;
  farm: LText;
  altitude: string;
  process: LText;
  variety: string;
  roast: 1 | 2 | 3 | 4 | 5; // 1 light ... 5 dark
  notes: LText[];
  batch: number;
  roastDaysAgo: number;
  shelfDays: number; // days of peak flavour in total
  prices: { 250: number; 1000: number };
  img: string;
  badge?: LText;
  use: Array<'espresso' | 'filter'>;
  desc: LText;
}

export const beans: Bean[] = [
  {
    id: 'guji', name: t3('Ethiopia Guji', 'Éthiopie Guji', 'إثيوبيا غوجي'), origin: t3('Guji, Ethiopia', 'Guji, Éthiopie', 'غوجي، إثيوبيا'),
    farm: t3('Cooperative of 1,200 smallholders', 'Coopérative de 1 200 petits producteurs', 'تعاونية من 1200 مزارع صغير'), altitude: '2,000 m', process: t3('Washed', 'Lavé', 'مغسول'), variety: 'Heirloom',
    roast: 1, notes: [t3('Apricot', 'Abricot', 'مشمش'), t3('Cascara', 'Cascara', 'كاسكارا'), t3('Jasmine', 'Jasmin', 'ياسمين')], batch: 31, roastDaysAgo: daysSince('2026-11-10'), shelfDays: 21,
    prices: { 250: 95, 1000: 340 }, img: 'roaster', badge: t3('This week', 'Cette semaine', 'هذا الأسبوع'), use: ['filter', 'espresso'],
    desc: t3('Bright and floral. Our espresso of the week and a beautiful filter coffee.', 'Vif et floral. Notre espresso de la semaine et un magnifique café filtre.', 'منعش وزهري. إسبريسو الأسبوع وقهوة مفلترة رائعة.'),
  },
  {
    id: 'huila', name: t3('Colombia Huila', 'Colombie Huila', 'كولومبيا هويلا'), origin: t3('Huila, Colombia', 'Huila, Colombie', 'هويلا، كولومبيا'),
    farm: t3('Finca La Esperanza', 'Finca La Esperanza', 'مزرعة لا إسبيرانزا'), altitude: '1,750 m', process: t3('Washed', 'Lavé', 'مغسول'), variety: 'Caturra, Castillo',
    roast: 2, notes: [t3('Red apple', 'Pomme rouge', 'تفاح أحمر'), t3('Panela', 'Panela', 'بانيلا'), t3('Cocoa', 'Cacao', 'كاكاو')], batch: 31, roastDaysAgo: daysSince('2026-11-10'), shelfDays: 21,
    prices: { 250: 90, 1000: 320 }, img: 'beans-pour', use: ['filter', 'espresso'],
    desc: t3('Sweet and balanced. Easy to love, easy to brew.', 'Doux et équilibré. Facile à aimer, facile à préparer.', 'حلو ومتوازن. سهل المحبة وسهل التحضير.'),
  },
  {
    id: 'house', name: t3('House espresso', 'Espresso maison', 'إسبريسو البيت'), origin: t3('Brazil and Ethiopia', 'Brésil et Éthiopie', 'البرازيل وإثيوبيا'),
    farm: t3('Two lots blended in-house', 'Deux lots assemblés sur place', 'دفعتان تُمزجان لدينا'), altitude: '1,100 to 2,000 m', process: t3('Natural and washed', 'Nature et lavé', 'طبيعي ومغسول'), variety: 'Mixed',
    roast: 3, notes: [t3('Dark chocolate', 'Chocolat noir', 'شوكولاتة داكنة'), t3('Hazelnut', 'Noisette', 'بندق'), t3('Caramel', 'Caramel', 'كراميل')], batch: 30, roastDaysAgo: daysSince('2026-11-07'), shelfDays: 21,
    prices: { 250: 85, 1000: 300 }, img: 'beans-wok', use: ['espresso'],
    desc: t3('The one in your flat white. Rich and sweet with milk.', 'Celui de votre flat white. Riche et doux avec du lait.', 'الموجودة في فلات وايت. غنية وحلوة مع الحليب.'),
  },
  {
    id: 'decaf', name: t3('Decaf, sugarcane', 'Décaféiné, canne à sucre', 'منزوعة الكافيين، قصب السكر'), origin: t3('Tolima, Colombia', 'Tolima, Colombie', 'توليما، كولومبيا'),
    farm: t3('Natural ethyl acetate process', 'Procédé naturel à l’acétate d’éthyle', 'عملية طبيعية بأسيتات الإيثيل'), altitude: '1,800 m', process: t3('Decaf, washed', 'Décaféiné, lavé', 'منزوعة الكافيين، مغسولة'), variety: 'Castillo',
    roast: 3, notes: [t3('Caramel', 'Caramel', 'كراميل'), t3('Red fruit', 'Fruits rouges', 'فواكه حمراء'), t3('Brown sugar', 'Sucre brun', 'سكر بني')], batch: 29, roastDaysAgo: daysSince('2026-11-04'), shelfDays: 21,
    prices: { 250: 92, 1000: 330 }, img: 'beans-gauge', use: ['filter', 'espresso'],
    desc: t3('All the flavour, none of the jitters.', 'Toute la saveur, sans les palpitations.', 'كل النكهة دون التوتر.'),
  },
];

export const grinds = [
  { id: 'whole', name: t3('Whole bean', 'En grains', 'حبوب كاملة') },
  { id: 'espresso', name: t3('Espresso', 'Espresso', 'إسبريسو') },
  { id: 'filter', name: t3('Filter / V60', 'Filtre / V60', 'فلتر / V60') },
  { id: 'moka', name: t3('Moka pot', 'Cafetière italienne', 'موكا بوت') },
  { id: 'press', name: t3('French press', 'Piston', 'الكبس الفرنسي') },
];

export const beanById = (id: string) => beans.find((b) => b.id === id);
