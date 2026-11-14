import type { LText } from '@/i18n';
import { t3 } from './menu';

// TEMPLATE TEXT. Placeholders are in [brackets]. This is not legal advice. The business owner must have every page reviewed for their country.
// Fill the placeholders once in `legal.fields` (data/config.ts); every page below picks them up through fillLegal().
import { legal } from './config';
export interface LegalDoc { slug: string; title: LText; lead: LText; sections: Array<{ h: string; p: string[] }> }

export const legalDocs: LegalDoc[] = [
  {
    slug: 'privacy', title: t3('Privacy policy', 'Politique de confidentialité', 'سياسة الخصوصية'),
    lead: t3('What we collect, why, and the choices you have. Written in plain language.', 'Ce que nous collectons, pourquoi, et vos choix. Rédigé simplement.', 'ما نجمعه ولماذا وما هي خياراتك. مكتوبة بلغة بسيطة.'),
    sections: [
      { h: 'Who we are', p: ['[Legal entity name], [registration number], [address]. We run the halfway cafe and this website. Privacy contact: [privacy email].'] },
      { h: 'What we collect', p: ['When you order: your first name, phone number, order contents, pickup time, and any note you write. For delivery: your address.', 'When you join the club: your phone number and stamp history. When you write to us: your name, email and message.', 'We do not collect payment details. We never take payment on this website.'] },
      { h: 'Why we use it', p: ['To prepare and hand over your order, message you about it (for example on WhatsApp), run the stamp card you asked for, answer your messages, and meet our legal duties such as accounting.'] },
      { h: 'Who sees it', p: ['Our staff, and providers who help us run the service: hosting [provider], messaging [provider], email [provider]. We do not sell your data.'] },
      { h: 'How long we keep it', p: ['Order records: [24] months. Club data: until you leave the club. Contact messages: [12] months. Server logs: [30] days.'] },
      { h: 'Your rights', p: ['You can ask to see, correct, export or delete your data, or object to how we use it. Use the form on Your privacy choices, or write to [privacy email]. We will confirm who you are first, and reply within [30] days.'] },
    ],
  },
  {
    slug: 'terms', title: t3('Terms of use', 'Conditions d’utilisation', 'شروط الاستخدام'),
    lead: t3('The rules for using this website.', 'Les règles d’utilisation de ce site.', 'قواعد استخدام هذا الموقع.'),
    sections: [
      { h: 'Using the site', p: ['You may browse the site, place orders and book events for personal use. Please give accurate details and do not misuse the service, for example by placing fake orders.'] },
      { h: 'Content', p: ['Text, design and the halfway name belong to [Legal entity name] unless stated. Photographs are used under free licences and credited in the CREDITS file; they remain the property of their authors.'] },
      { h: 'Availability', p: ['We try to keep the site available but cannot promise it will never be interrupted. Menu items and stock can change during the day.'] },
      { h: 'Liability', p: ['We are not liable for losses that were not reasonably foreseeable, or for matters outside our control, to the extent the law allows. Nothing here limits rights you cannot waive.'] },
      { h: 'Governing law', p: ['[Moroccan law] applies. Disputes go to the courts of [Tangier], unless the law gives you another right.'] },
    ],
  },
  {
    slug: 'sale', title: t3('Terms of sale', 'Conditions de vente', 'شروط البيع'),
    lead: t3('How ordering, pickup, delivery and payment work.', 'Comment fonctionnent la commande, le retrait, la livraison et le paiement.', 'كيف يعمل الطلب والاستلام والتوصيل والدفع.'),
    sections: [
      { h: 'Orders', p: ['An order is accepted when you see the confirmation page and the order status shows Received. We may refuse or cancel an order if an item is unavailable, and we will tell you why.'] },
      { h: 'Prices and VAT', p: ['Prices are in Moroccan dirhams (MAD) and include VAT. The total shown at checkout is the amount you pay.'] },
      { h: 'Payment', p: ['There is no online payment. For pickup and table orders you pay at the counter when you collect. For delivery you pay the courier in cash. We never ask for card details on this website.'] },
      { h: 'Pickup', p: ['Choose a pickup time at checkout. We hold your order for [15] minutes after that time. After that we may remake or cancel it, and repeated no-shows may need a WhatsApp confirmation for future orders.'] },
      { h: 'Delivery', p: ['Delivery is available only in the zones listed at checkout, with a fee and minimum order per zone. Delivery times are estimates. Please have the cash ready.'] },
      { h: 'Cancellation and problems', p: ['You can cancel from your order page until the kitchen starts. If something is wrong with your order, tell us straight away and we will fix it or refund it in cash.'] },
      { h: 'Beans, gift cards and events', p: ['Beans are roasted on the date printed on the bag. Reserve online, collect and pay at the cafe. Gift cards are collected and paid at the cafe, valid for [12] months. Event seats are paid on arrival and can be cancelled free up to 48 hours before.'] },
    ],
  },
  {
    slug: 'cookies', title: t3('Cookie policy', 'Politique de cookies', 'سياسة ملفات تعريف الارتباط'),
    lead: t3('We only use what the site needs. Everything else is off until you say yes.', 'Nous n’utilisons que le nécessaire. Le reste est désactivé tant que vous ne dites pas oui.', 'نستخدم فقط ما يحتاجه الموقع. كل ما عدا ذلك متوقف حتى توافق.'),
    sections: [
      { h: 'Essential storage', p: ['These keep the site working: your language choice, the items in your bag, your recent order, and your cookie choice. They are not used for tracking and do not need consent.'] },
      { h: 'Optional: analytics', p: ['Off by default. If you accept, we measure visits in a privacy-friendly way [tool name] to improve the site. No analytics runs before you accept.'] },
      { h: 'Optional: maps', p: ['The map on the visit page loads from [map provider] only if you accept. Until then you see a simple map card and a link.'] },
      { h: 'Change your mind', p: ['You can change your choices at any time on Your privacy choices. Clearing your browser storage also resets them.'] },
    ],
  },
  {
    slug: 'allergens', title: t3('Allergens and food safety', 'Allergènes et sécurité alimentaire', 'مسببات الحساسية وسلامة الغذاء'),
    lead: t3('Every item lists its allergens. Ask us if you are unsure.', 'Chaque produit indique ses allergènes. Demandez-nous en cas de doute.', 'كل منتج يعرض مسببات الحساسية فيه. اسألنا إن لم تكن متأكدًا.'),
    sections: [
      { h: 'The main allergens', p: ['We label cereals containing gluten, milk, eggs, tree nuts, peanuts, sesame, fish, crustaceans, molluscs, soy, celery, mustard, lupin and sulphites where they are in a recipe [adapt to local rules].'] },
      { h: 'Cross-contact', p: ['Our kitchen handles gluten, milk, eggs, nuts and sesame every day. We cannot guarantee that any item is completely free of an allergen.'] },
      { h: 'Tell us', p: ['Write your allergy in the note when you order, and tell the barista when you collect. We check every order for notes.'] },
      { h: 'Food safety', p: ['We follow [local food hygiene rules]. Our hygiene rating or registration number: [number].'] },
    ],
  },
  {
    slug: 'accessibility', title: t3('Accessibility statement', 'Déclaration d’accessibilité', 'بيان سهولة الوصول'),
    lead: t3('We want everyone to be able to order. Here is where we stand.', 'Nous voulons que chacun puisse commander. Voici où nous en sommes.', 'نريد أن يتمكن الجميع من الطلب. هذا ما وصلنا إليه.'),
    sections: [
      { h: 'Our goal', p: ['We aim to meet WCAG 2.2 level AA. The site works with a keyboard, has visible focus, labelled forms and sufficient colour contrast, and respects reduced-motion settings.'] },
      { h: 'Known limitations', p: ['[List known issues here after testing with a screen reader and keyboard.] The embedded map is optional and may be harder to use with assistive technology; the address and a directions link are always provided.'] },
      { h: 'In the cafe', p: ['Step-free entrance and an accessible toilet. Staff can take orders in person at any time.'] },
      { h: 'Tell us about a problem', p: ['If something on this site is hard to use, write to [accessibility email] or message us on WhatsApp. We reply within [5] working days.'] },
    ],
  },
  {
    slug: 'notice', title: t3('Legal notice', 'Mentions légales', 'إشعار قانوني'),
    lead: t3('Who runs this website.', 'Qui édite ce site.', 'من يدير هذا الموقع.'),
    sections: [
      { h: 'Publisher', p: ['[Legal entity name], [legal form], share capital [amount], registered at [register] under [number]. Address: [address]. Email: [email]. Phone: [phone]. VAT / tax ID: [number].'] },
      { h: 'Publication director', p: ['[Name].'] },
      { h: 'Hosting', p: ['[Hosting provider name and address].'] },
      { h: 'Credits', p: ['Photographs come from free-licence libraries and are credited in the CREDITS file. Website design and development: [Agency name].'] },
    ],
  },
  {
    slug: 'choices', title: t3('Your privacy choices', 'Vos choix de confidentialité', 'خيارات الخصوصية'),
    lead: t3('Control cookies, and ask to see or delete your data.', 'Gérez les cookies et demandez à voir ou supprimer vos données.', 'تحكم في ملفات الارتباط واطلب الاطلاع على بياناتك أو حذفها.'),
    sections: [],
  },
];
export const legalBySlug = (s: string) => legalDocs.find((d) => d.slug === s);

/** Replace [bracket] placeholders with the values the owner set in data/config.ts (empty values keep the bracket). */
export function fillLegal(text: string): string {
  let out = text;
  for (const [key, value] of Object.entries(legal.fields)) if (value) out = out.split(key).join(value);
  return out;
}
