import type { LText } from '@/i18n';

export const t3 = (en: string, fr: string, ar: string): LText => ({ en, fr, ar });

export type CatId = 'coffee' | 'sandwiches' | 'breakfast' | 'pastry' | 'tea';
export type Diet = 'vegan' | 'veg' | 'gf';
export type Allergen = 'gluten' | 'milk' | 'egg' | 'nuts' | 'sesame' | 'fish' | 'soy';
export type Period = 'morning' | 'midday' | 'evening';

export interface MenuItem {
  id: string;
  cat: CatId;
  name: LText;
  desc: LText;
  price: number; // MAD, VAT included
  img: string;
  periods: Period[];
  diet: Diet[];
  allergens: Allergen[];
  stock?: number; // live stock, shown as "N left" when low
  soldOut?: boolean;
  badge?: 'new' | 'today';
  options?: Array<'size' | 'milk' | 'extras'>;
  prep: number; // minutes
}

export const categories: Array<{ id: CatId; name: LText }> = [
  { id: 'coffee', name: t3('Coffee', 'Café', 'القهوة') },
  { id: 'sandwiches', name: t3('Sandwiches', 'Sandwichs', 'السندويتشات') },
  { id: 'breakfast', name: t3('Breakfast', 'Petit-déjeuner', 'الفطور') },
  { id: 'pastry', name: t3('Pastry', 'Pâtisserie', 'المعجنات') },
  { id: 'tea', name: t3('Tea & cold', 'Thé et froid', 'الشاي والمشروبات الباردة') },
];

const all: Period[] = ['morning', 'midday', 'evening'];

export const menu: MenuItem[] = [
  { id: 'flat-white', cat: 'coffee', name: t3('Flat white', 'Flat white', 'فلات وايت'), desc: t3('Double ristretto, silky milk, thin microfoam. Our house coffee.', 'Double ristretto, lait soyeux, fine microfoam. Notre café maison.', 'ريستريتو مزدوج وحليب ناعم ورغوة رقيقة. قهوة البيت.'), price: 28, img: 'flat-white', periods: all, diet: ['veg'], allergens: ['milk'], options: ['size', 'milk', 'extras'], prep: 4 },
  { id: 'cappuccino', cat: 'coffee', name: t3('Cappuccino', 'Cappuccino', 'كابتشينو'), desc: t3('Single origin espresso, thick velvet foam, cocoa on request.', 'Espresso mono-origine, mousse épaisse et veloutée, cacao sur demande.', 'إسبريسو أحادي المنشأ ورغوة كثيفة مخملية، مع الكاكاو عند الطلب.'), price: 26, img: 'barista-hands', periods: all, diet: ['veg'], allergens: ['milk'], options: ['size', 'milk', 'extras'], prep: 4 },
  { id: 'espresso', cat: 'coffee', name: t3('Espresso', 'Espresso', 'إسبريسو'), desc: t3('Ethiopia Guji, washed. Apricot, cascara, jasmine.', 'Éthiopie Guji, lavé. Abricot, cascara, jasmin.', 'إثيوبيا غوجي، مغسول. مشمش وكاسكارا وياسمين.'), price: 16, img: 'filter-coffee', periods: all, diet: ['vegan'], allergens: [], options: ['extras'], prep: 2 },
  { id: 'cortado', cat: 'coffee', name: t3('Cortado', 'Cortado', 'كورتادو'), desc: t3('Equal parts espresso and warm milk. Small, strong, balanced.', 'Parts égales d’espresso et de lait chaud. Petit, fort, équilibré.', 'كمية متساوية من الإسبريسو والحليب الدافئ. صغير وقوي ومتوازن.'), price: 24, img: 'pour-yellow', periods: all, diet: ['veg'], allergens: ['milk'], options: ['milk', 'extras'], prep: 3 },
  { id: 'honey-latte', cat: 'coffee', name: t3('Spiced honey latte', 'Latte miel et épices', 'لاتيه العسل والتوابل'), desc: t3('Orange blossom honey, cinnamon, a pinch of ginger. Seasonal.', 'Miel de fleur d’oranger, cannelle, une pointe de gingembre. De saison.', 'عسل زهر البرتقال وقرفة ولمسة زنجبيل. موسمي.'), price: 32, img: 'honey-latte', periods: all, diet: ['veg'], allergens: ['milk'], soldOut: true, options: ['size', 'milk'], prep: 5 },
  { id: 'filter', cat: 'coffee', name: t3('Filter coffee (V60)', 'Café filtre (V60)', 'قهوة مفلترة (V60)'), desc: t3('Hand-poured, one origin at a time. Ask what is on today.', 'Versé à la main, une origine à la fois. Demandez celle du jour.', 'تُحضَّر يدويًا، منشأ واحد في كل مرة. اسأل عن قهوة اليوم.'), price: 30, img: 'pour-over', periods: all, diet: ['vegan'], allergens: [], options: ['size'], prep: 6 },

  { id: 'chermoula', cat: 'sandwiches', name: t3('Chicken chermoula', 'Poulet chermoula', 'دجاج بالشرمولة'), desc: t3('Grilled chicken, chermoula, pickled onion, herbs, warm baguette.', 'Poulet grillé, chermoula, oignon mariné, herbes, baguette chaude.', 'دجاج مشوي وشرمولة وبصل مخلل وأعشاب في خبز باغيت دافئ.'), price: 52, img: 'sandwich-baguette', periods: ['midday', 'evening'], diet: [], allergens: ['gluten'], badge: 'today', prep: 7 },
  { id: 'tuna', cat: 'sandwiches', name: t3('Tuna & preserved lemon', 'Thon et citron confit', 'تونة وليمون معمر'), desc: t3('Line-caught tuna, preserved lemon, capers, rocket, ciabatta.', 'Thon pêché à la ligne, citron confit, câpres, roquette, ciabatta.', 'تونة مصيدة بالصنارة وليمون معمر وكابريس وجرجير في خبز تشاباتا.'), price: 46, img: 'sandwich-ciabatta', periods: ['midday', 'evening'], diet: [], allergens: ['gluten', 'fish'], prep: 6 },
  { id: 'halloumi', cat: 'sandwiches', name: t3('Halloumi & roasted pepper', 'Halloumi et poivron rôti', 'حلوم وفلفل مشوي'), desc: t3('Grilled halloumi, roasted peppers, mint, harissa honey, seeded bread.', 'Halloumi grillé, poivrons rôtis, menthe, miel à la harissa, pain aux graines.', 'حلوم مشوي وفلفل محمص ونعناع وعسل بالهريسة في خبز بالبذور.'), price: 48, img: 'sandwich-seeded', periods: ['midday', 'evening'], diet: ['veg'], allergens: ['gluten', 'milk', 'sesame'], prep: 6 },
  { id: 'khlii', cat: 'sandwiches', name: t3('Khlii & egg msemen', 'Msemen khlii et œuf', 'مسمن بالخليع والبيض'), desc: t3('Folded msemen, slow-cooked khlii, fried egg, tomato jam.', 'Msemen plié, khlii mijoté, œuf au plat, confiture de tomate.', 'مسمن مطوي وخليع مطهو ببطء وبيض مقلي ومربى الطماطم.'), price: 38, img: 'wrap', periods: ['morning', 'midday'], diet: [], allergens: ['gluten', 'egg'], stock: 5, prep: 6 },
  { id: 'falafel', cat: 'sandwiches', name: t3('Vegan falafel wrap', 'Wrap falafel vegan', 'لفافة فلافل نباتية'), desc: t3('Crisp falafel, tahini-free garlic sauce, pickles, shredded cabbage.', 'Falafel croustillant, sauce à l’ail sans tahini, cornichons, chou.', 'فلافل مقرمشة وصلصة ثوم بدون طحينة ومخللات وملفوف.'), price: 42, img: 'wrap', periods: ['midday', 'evening'], diet: ['vegan'], allergens: ['gluten'], prep: 6 },

  { id: 'tartine', cat: 'breakfast', name: t3('Avocado tartine', 'Tartine d’avocat', 'تارتين الأفوكادو'), desc: t3('Sourdough, smashed avocado, poached egg, lemon, chilli flakes.', 'Pain au levain, avocat écrasé, œuf poché, citron, piment.', 'خبز مخمر وأفوكادو مهروس وبيض مسلوق وليمون وفلفل حار.'), price: 48, img: 'tartine', periods: ['morning', 'midday'], diet: ['veg'], allergens: ['gluten', 'egg'], stock: 6, prep: 7 },
  { id: 'plate', cat: 'breakfast', name: t3('Halfway breakfast plate', 'Assiette petit-déjeuner halfway', 'طبق فطور halfway'), desc: t3('Scrambled eggs, avocado, a sweet pancake, olives and mint tea.', 'Œufs brouillés, avocat, crêpe sucrée, olives et thé à la menthe.', 'بيض مخفوق وأفوكادو وفطيرة حلوة وزيتون وشاي بالنعناع.'), price: 54, img: 'breakfast', periods: ['morning'], diet: ['veg'], allergens: ['gluten', 'egg', 'milk'], prep: 9 },

  { id: 'croissant', cat: 'pastry', name: t3('Butter croissant', 'Croissant au beurre', 'كرواسان بالزبدة'), desc: t3('Baked every morning, 27 layers, crisp outside and soft inside.', 'Cuit chaque matin, 27 couches, croustillant dehors et moelleux dedans.', 'يُخبز كل صباح، 27 طبقة، مقرمش من الخارج وطري من الداخل.'), price: 16, img: 'croissant', periods: ['morning', 'midday'], diet: ['veg'], allergens: ['gluten', 'milk', 'egg'], badge: 'new', prep: 1 },
  { id: 'almond', cat: 'pastry', name: t3('Almond croissant', 'Croissant aux amandes', 'كرواسان باللوز'), desc: t3('Filled with almond cream, topped with toasted flakes.', 'Fourré à la crème d’amande, garni d’amandes grillées.', 'محشو بكريمة اللوز ومغطى برقائق اللوز المحمصة.'), price: 22, img: 'croissant-2', periods: ['morning', 'midday'], diet: ['veg'], allergens: ['gluten', 'milk', 'egg', 'nuts'], stock: 4, prep: 1 },
  { id: 'cardamom', cat: 'pastry', name: t3('Cardamom knot', 'Nœud à la cardamome', 'عقدة الهيل'), desc: t3('Soft laminated dough, cardamom sugar, a little orange zest.', 'Pâte feuilletée moelleuse, sucre à la cardamome, zeste d’orange.', 'عجين مورق طري وسكر بالهيل وقليل من قشر البرتقال.'), price: 18, img: 'croissant-2', periods: ['morning', 'midday', 'evening'], diet: ['veg'], allergens: ['gluten', 'milk', 'egg'], prep: 1 },

  { id: 'mint-tea', cat: 'tea', name: t3('Mint tea, Tangier style', 'Thé à la menthe, façon Tanger', 'شاي بالنعناع على طريقة طنجة'), desc: t3('Gunpowder green tea, fresh spearmint, served in a glass with the sugar on the side.', 'Thé vert gunpowder, menthe fraîche, servi en verre avec le sucre à part.', 'شاي أخضر صيني ونعناع طازج، يُقدَّم في كأس مع السكر جانبًا.'), price: 22, img: 'mint-tea', periods: all, diet: ['vegan'], allergens: [], prep: 3 },
  { id: 'teapot', cat: 'tea', name: t3('Tea pot for two', 'Théière pour deux', 'إبريق شاي لشخصين'), desc: t3('A full silver pot, two glasses, fresh mint. Made to share.', 'Une théière en argent, deux verres, menthe fraîche. À partager.', 'إبريق فضي كامل وكأسان ونعناع طازج. للمشاركة.'), price: 38, img: 'teapot', periods: ['midday', 'evening'], diet: ['vegan'], allergens: [], prep: 4 },
  { id: 'cold-brew', cat: 'tea', name: t3('Cold brew', 'Cold brew', 'القهوة الباردة'), desc: t3('Steeped for 16 hours, served over ice. Smooth and low in acid.', 'Infusé 16 heures, servi sur glace. Rond et peu acide.', 'منقوعة 16 ساعة وتُقدَّم على الثلج. ناعمة وقليلة الحموضة.'), price: 30, img: 'cold-brew', periods: ['midday', 'evening'], diet: ['vegan'], allergens: [], options: ['size'], prep: 2 },
  { id: 'iced-latte', cat: 'tea', name: t3('Iced latte', 'Latte glacé', 'لاتيه مثلج'), desc: t3('Double espresso over ice and cold milk. Add a pump of syrup if you like.', 'Double espresso sur glace et lait froid. Ajoutez un sirop si vous voulez.', 'إسبريسو مزدوج على الثلج والحليب البارد. أضف شرابًا إن شئت.'), price: 30, img: 'iced-coffee', periods: ['midday', 'evening'], diet: ['veg'], allergens: ['milk'], options: ['size', 'milk', 'extras'], prep: 3 },
];

export const sizes = [
  { id: 'small', name: t3('Small', 'Petit', 'صغير'), delta: 0 },
  { id: 'regular', name: t3('Regular', 'Moyen', 'وسط'), delta: 4 },
  { id: 'large', name: t3('Large', 'Grand', 'كبير'), delta: 8 },
];
export const milks = [
  { id: 'whole', name: t3('Whole milk', 'Lait entier', 'حليب كامل'), delta: 0 },
  { id: 'oat', name: t3('Oat', 'Avoine', 'الشوفان'), delta: 3 },
  { id: 'almond', name: t3('Almond', 'Amande', 'اللوز'), delta: 3 },
  { id: 'soy', name: t3('Soy', 'Soja', 'الصويا'), delta: 3 },
  { id: 'lf', name: t3('Lactose-free', 'Sans lactose', 'خالٍ من اللاكتوز'), delta: 2 },
];
export const extras = [
  { id: 'shot', name: t3('Extra shot', 'Shot en plus', 'جرعة إضافية'), delta: 6 },
  { id: 'vanilla', name: t3('Vanilla syrup', 'Sirop de vanille', 'شراب الفانيلا'), delta: 4 },
  { id: 'honey', name: t3('Honey', 'Miel', 'عسل'), delta: 3 },
];

export const byId = (id: string) => menu.find((m) => m.id === id);
export const sandwichOfDay = 'chermoula';
export const lunchCombo = { price: 62, saves: 10 };
export const lunchItems = ['chermoula', 'tuna', 'halloumi', 'khlii', 'falafel'];
