import type { LText } from '@/i18n';
import { t3 } from './menu';

export interface Cupping {
  id: string;
  title: LText;
  desc: LText;
  daysFromNow: number;
  time: string;
  minutes: number;
  seats: number;
  left: number;
  price: number;
  img: string;
  langs: string;
  steps: LText[];
}

export const cuppings: Cupping[] = [
  {
    id: 'three-origins', title: t3('Cupping: three origins, side by side', 'Dégustation : trois origines côte à côte', 'تذوق: ثلاثة منشآت جنبًا إلى جنب'),
    desc: t3('Taste three coffees the way roasters do: slurp, compare, argue. You will leave knowing what you like and why.', 'Goûtez trois cafés comme le font les torréfacteurs : aspirer, comparer, débattre. Vous repartez en sachant ce que vous aimez et pourquoi.', 'تذوّق ثلاث قهوات كما يفعل المحمّصون: ارتشف وقارن وناقش. ستغادر وأنت تعرف ما تحب ولماذا.'),
    daysFromNow: 3, time: '10:30', minutes: 90, seats: 12, left: 5, price: 120, img: 'beans-pour', langs: 'EN · FR · AR',
    steps: [t3('Welcome and a short story of each coffee', 'Accueil et courte histoire de chaque café', 'ترحيب ونبذة قصيرة عن كل قهوة'), t3('Smell, slurp and score the three cups', 'Sentir, aspirer et noter les trois tasses', 'شمّ وارتشاف وتقييم الأكواب الثلاثة'), t3('Discuss, compare and pick your favourite', 'Discuter, comparer et choisir votre préféré', 'نقاش ومقارنة واختيار المفضل'), t3('A pastry and a take-home sample', 'Une pâtisserie et un échantillon à emporter', 'معجنات وعينة لتأخذها معك')],
  },
  {
    id: 'latte-art', title: t3('Latte art for beginners', 'Latte art pour débutants', 'فن اللاتيه للمبتدئين'),
    desc: t3('Steam milk, pour a heart, pour a tulip. Small group, one pitcher each, lots of practice.', 'Vaporiser le lait, verser un cœur, puis une tulipe. Petit groupe, un pichet chacun, beaucoup de pratique.', 'بخّر الحليب وارسم قلبًا ثم توليب. مجموعة صغيرة وإبريق لكل شخص وتدريب كثير.'),
    daysFromNow: 10, time: '15:00', minutes: 120, seats: 8, left: 3, price: 180, img: 'barista-hands', langs: 'EN · FR',
    steps: [t3('How espresso and milk work together', 'Comment espresso et lait fonctionnent ensemble', 'كيف يتفاعل الإسبريسو والحليب'), t3('Steaming milk to the right texture', 'Vaporiser le lait à la bonne texture', 'تبخير الحليب بالقوام الصحيح'), t3('Pouring practice: heart, tulip, rosetta', 'Pratique du versé : cœur, tulipe, rosetta', 'تدريب على الصب: قلب وتوليب وروزيتا'), t3('Drink your best cup', 'Buvez votre meilleure tasse', 'اشرب أفضل كوب صنعته')],
  },
  {
    id: 'home-brewing', title: t3('Home brewing masterclass', 'Masterclass infusion maison', 'ورشة التحضير المنزلي'),
    desc: t3('V60, moka pot and French press without the mystery. Bring your own kit or use ours.', 'V60, cafetière italienne et piston sans mystère. Apportez votre matériel ou utilisez le nôtre.', 'V60 وموكا بوت والكبس الفرنسي بلا غموض. أحضر أدواتك أو استعمل أدواتنا.'),
    daysFromNow: 17, time: '11:00', minutes: 120, seats: 10, left: 0, price: 220, img: 'pour-over', langs: 'EN · AR',
    steps: [t3('Grind size, ratio and water explained', 'Mouture, ratio et eau expliqués', 'شرح حجم الطحن والنسبة والماء'), t3('Brew three methods side by side', 'Préparer trois méthodes côte à côte', 'تحضير ثلاث طرق جنبًا إلى جنب'), t3('Troubleshooting sour and bitter cups', 'Corriger les tasses acides ou amères', 'علاج الأكواب الحامضة أو المرّة'), t3('A bag of beans to take home', 'Un sachet de grains à emporter', 'كيس بن لتأخذه معك')],
  },
];
export const cuppingById = (id: string) => cuppings.find((c) => c.id === id);
