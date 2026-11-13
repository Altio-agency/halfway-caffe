// Fills the database so the site and the admin look complete: the full catalogue, content, and (in demo mode) sample activity.
//   npm run db:seed -w @halfway/api                 -> catalogue + owner + demo activity
//   npm run db:seed -w @halfway/api -- --catalog    -> catalogue + owner only (use this for production)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import '../src/env.js';
import { env } from '../src/env.js';
import { prisma } from '../src/db.js';
import { hashPassword } from '../src/auth.js';
import { DEFAULTS, putSetting } from '../src/lib/settings.js';
import { dayString, zonedToUtc } from '../src/lib/time.js';
import { menu, categories, sizes, milks, extras } from '../../web/src/data/menu.js';
import { beans } from '../../web/src/data/beans.js';
import { cuppings } from '../../web/src/data/cuppings.js';
import { faq, posts } from '../../web/src/data/content.js';
import { deliveryZones } from '../../web/src/data/config.js';

const catalogOnly = process.argv.includes('--catalog');
const tz = DEFAULTS.business.timezone;
const log = (...a: unknown[]) => console.log('[seed]', ...a);
const pw = () => { const a = 'abcdefghjkmnpqrstuvwxyz', b = 'ABCDEFGHJKLMNPQRSTUVWXYZ', c = '23456789'; const pick = (s: string, n: number) => Array.from({ length: n }, () => s[crypto.randomInt(s.length)]).join(''); return pick(b, 3) + pick(a, 6) + pick(c, 3) + pick(a, 4); };

async function catalogue() {
  await prisma.item.deleteMany(); // items first: they point at categories
  await prisma.category.deleteMany();
  const catIds: Record<string, string> = {};
  for (const [i, c] of categories.entries()) { const r = await prisma.category.create({ data: { slug: c.id, name: c.name, sort: i } }); catIds[c.id] = r.id; }
  for (const [i, m] of menu.entries()) {
    await prisma.item.create({ data: {
      slug: m.id, categoryId: catIds[m.cat], name: m.name, desc: m.desc, price: m.price, img: m.img, soldOut: !!m.soldOut, stock: m.stock ?? null, badge: m.badge ?? null,
      periods: m.periods.join(','), diet: m.diet.join(','), allergens: m.allergens.join(','), options: (m.options ?? []).join(','), prep: m.prep, sort: i,
    } });
  }
  await prisma.optionChoice.deleteMany();
  for (const [grp, list] of [['size', sizes], ['milk', milks], ['extra', extras]] as const) for (const [i, o] of list.entries()) await prisma.optionChoice.create({ data: { grp, key: o.id, name: o.name, delta: o.delta, sort: i } });

  await prisma.bean.deleteMany();
  for (const [i, b] of beans.entries()) {
    await prisma.bean.create({ data: { slug: b.id, name: b.name, origin: b.origin, farm: b.farm, altitude: b.altitude, process: b.process, variety: b.variety, roast: b.roast, notes: b.notes, batch: b.batch,
      roastedAt: new Date(Date.now() - b.roastDaysAgo * 86_400_000), shelfDays: b.shelfDays, price250: b.prices[250], price1000: b.prices[1000], img: b.img, badge: b.badge ?? undefined, uses: b.use.join(','), desc: b.desc, sort: i } });
  }
  await prisma.cupping.deleteMany();
  for (const c of cuppings) {
    await prisma.cupping.create({ data: { slug: c.id, title: c.title, desc: c.desc, startsAt: zonedToUtc(dayString(c.daysFromNow, tz).date, c.time, tz), minutes: c.minutes, seats: c.seats, price: c.price, img: c.img, langs: c.langs, steps: c.steps } });
  }
  await prisma.post.deleteMany();
  for (const p of posts) await prisma.post.create({ data: { slug: p.id, title: p.title, excerpt: p.excerpt, body: p.body, quote: p.quote, img: p.img, author: p.author, minutes: p.minutes, cat: p.cat, featured: !!p.featured, publishedAt: new Date(p.date) } });
  await prisma.faq.deleteMany();
  for (const [i, f] of faq.entries()) await prisma.faq.create({ data: { grp: f.g, q: f.q, a: f.a, sort: i } });
  await prisma.deliveryZone.deleteMany();
  for (const z of deliveryZones) await prisma.deliveryZone.create({ data: { key: z.id, name: z.name, fee: z.fee, min: z.min } });
  await prisma.promo.upsert({ where: { code: 'HALFWAY10' }, create: { code: 'HALFWAY10', percent: 10 }, update: {} });
  await prisma.counter.upsert({ where: { key: 'order' }, create: { key: 'order', n: 27 }, update: {} });
  await prisma.diningTable.deleteMany();
  for (let n = 1; n <= 12; n++) await prisma.diningTable.create({ data: { label: String(n), qrToken: crypto.randomBytes(8).toString('hex'), seats: n > 8 ? 6 : 4, area: n > 9 ? 'terrace' : 'inside' } });
  for (const k of Object.keys(DEFAULTS) as Array<keyof typeof DEFAULTS>) await putSetting(k, DEFAULTS[k]);
  log(`catalogue: ${menu.length} items, ${beans.length} beans, ${cuppings.length} events, ${posts.length} posts, ${faq.length} FAQ`);
}

async function staff() {
  const out: string[] = [];
  const make = async (email: string, name: string, role: string, password: string) => {
    const e = await prisma.staffUser.findUnique({ where: { email } });
    if (e) return;
    await prisma.staffUser.create({ data: { email, name, role, passwordHash: await hashPassword(password) } });
    out.push(`${role.padEnd(8)} ${email}  ${password}`);
  };
  await make(env.adminEmail.toLowerCase(), env.adminName, 'owner', env.adminPassword || pw());
  if (!catalogOnly) { await make('manager@halfway.example', 'Youssef', 'manager', pw()); await make('barista@halfway.example', 'Imane', 'barista', pw()); }
  if (out.length) {
    const file = path.join(env.root, '.first-login.txt');
    if (!env.isTest) fs.writeFileSync(file, `First sign-in details (delete this file after you have changed the passwords)\n\n${out.join('\n')}\n`, { mode: 0o600 });
    log(`created ${out.length} staff account(s). Details written to ${file}`);
  } else log('staff accounts already exist, left untouched');
}

async function demoActivity() {
  const items = await prisma.item.findMany({ include: { category: true } });
  const by = (s: string) => items.find((i) => i.slug === s)!;
  const people = [['Sara', '+212612345678'], ['Omar', '+212661234567'], ['Yasmine', '+212677777778'], ['Hamza', '+212655443322'], ['Lina', '+212699887766'], ['Karim', '+212644556677'], ['Nadia', '+212633221100'], ['Reda', '+212688990011']];
  await prisma.orderEvent.deleteMany(); await prisma.orderLine.deleteMany(); await prisma.order.deleteMany(); await prisma.stampEvent.deleteMany(); await prisma.clubMember.deleteMany(); await prisma.customer.deleteMany(); await prisma.slotUsage.deleteMany();
  const customers: Awaited<ReturnType<typeof prisma.customer.create>>[] = [];
  for (const [n, p] of people) customers.push(await prisma.customer.create({ data: { phone: p, name: n } }));
  const combos: Array<Array<[string, number]>> = [[['flat-white', 1], ['croissant', 1]], [['chermoula', 1], ['mint-tea', 1]], [['cappuccino', 2]], [['tartine', 1], ['flat-white', 1]], [['halloumi', 1], ['cold-brew', 1]], [['tuna', 1], ['iced-latte', 1]], [['espresso', 2], ['almond', 1]]];
  let seq = 0;
  const mk = async (dayOffset: number, hh: number, mm: number, status: string, cust: typeof customers[number], combo: Array<[string, number]>, type = 'pickup') => {
    seq++;
    const slot = zonedToUtc(dayString(dayOffset, tz).date, `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, tz);
    const lines = combo.map(([s, q]) => ({ kind: 'menu', itemId: by(s).id, name: by(s).name as object, unit: by(s).price, qty: q, img: by(s).img }));
    const subtotal = lines.reduce((n, l) => n + l.unit * l.qty, 0);
    const fee = type === 'delivery' ? 15 : 0;
    const created = new Date(slot.getTime() - 25 * 60_000);
    const o = await prisma.order.create({ data: {
      ref: crypto.randomBytes(9).toString('base64url'), code: `A${seq}`, customerId: cust.id, type, status, payMethod: type === 'delivery' ? 'cod' : 'pickup', slotStart: slot, name: cust.name!, phone: cust.phone,
      tableNo: type === 'table' ? String(1 + (seq % 8)) : null, address: type === 'delivery' ? 'Rue de Fès 14, 3e étage' : null, zone: type === 'delivery' ? 'center' : null, subtotal, fee, total: subtotal + fee,
      wantStamp: true, stampGranted: status === 'collected', paidAt: status === 'collected' ? slot : null, collectedAt: status === 'collected' ? slot : null, createdAt: created, lines: { create: lines },
      events: { create: [{ toStatus: 'received', actor: 'customer', at: created }, ...(status !== 'received' ? [{ fromStatus: 'received', toStatus: status === 'collected' ? 'ready' : status, actor: 'seed', at: new Date(created.getTime() + 6 * 60_000) }] : [])] },
    } });
    if (!['cancelled', 'rejected', 'no_show'].includes(status) && slot > new Date()) await prisma.slotUsage.upsert({ where: { slotStart: slot }, create: { slotStart: slot, used: 1 }, update: { used: { increment: 1 } } });
    return o;
  };
  // last 6 days of finished orders
  for (let d = -6; d <= -1; d++) for (let k = 0; k < 4 + ((d * -1) % 3); k++) await mk(d, 8 + ((k * 3 + 2) % 12), (k * 20) % 60, 'collected', customers[(k + -d) % customers.length], combos[(k + -d) % combos.length], k % 5 === 4 ? 'table' : 'pickup');
  await mk(-2, 19, 10, 'no_show', customers[7], combos[0]); await mk(-3, 12, 30, 'cancelled', customers[6], combos[1]);
  // today: finished, plus a live queue that makes the order board look real
  const now = new Date();
  const tp = dayString(0, tz); void tp;
  const base = new Date(now.getTime());
  const t = (mins: number) => { const d = new Date(base.getTime() + mins * 60_000); const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d); const g = (x: string) => Number(p.find((y) => y.type === x)!.value) % 24; const m = Math.round(g('minute') / 10) * 10; return [g('hour') + (m === 60 ? 1 : 0), m === 60 ? 0 : m] as const; };
  const [h1, m1] = t(-90); await mk(0, h1, m1, 'collected', customers[0], combos[0]);
  const [h2, m2] = t(-45); await mk(0, h2, m2, 'collected', customers[1], combos[1]);
  const [h3, m3] = t(-8); await mk(0, h3, m3, 'ready', customers[2], combos[3]);
  const [h4, m4] = t(10); await mk(0, h4, m4, 'preparing', customers[3], combos[2]);
  const [h5, m5] = t(20); await mk(0, h5, m5, 'received', customers[4], combos[4]);
  const [h6, m6] = t(30); await mk(0, h6, m6, 'received', customers[5], combos[5], 'delivery');
  await prisma.counter.update({ where: { key: 'order' }, data: { n: Math.max(27, seq) } });

  for (const [i, c] of customers.slice(0, 6).entries()) {
    const m = await prisma.clubMember.create({ data: { customerId: c.id, stamps: [5, 2, 8, 3, 6, 1][i], redeemed: i === 0 ? 2 : 0 } });
    await prisma.stampEvent.create({ data: { memberId: m.id, delta: [5, 2, 8, 3, 6, 1][i], actor: 'seed', reason: 'order collected' } });
  }
  const date0 = dayString(0, tz).date, date1 = dayString(1, tz).date, date2 = dayString(2, tz).date;
  await prisma.tableBooking.deleteMany();
  await prisma.tableBooking.createMany({ data: [
    { date: date0, time: '19:00', guests: 8, area: 'inside', name: 'Meryem B.', phone: '+212611223344', note: 'Birthday, cake incoming' },
    { date: date0, time: '20:30', guests: 6, area: 'terrace', name: 'Anas K.', phone: '+212622334455' },
    { date: date1, time: '12:30', guests: 10, area: 'inside', name: 'Atelier Rif', phone: '+212633445566', note: 'Team lunch, two vegetarians' },
    { date: date2, time: '18:00', guests: 6, area: 'inside', name: 'Salwa T.', phone: '+212644556677' },
  ] });
  const cups = await prisma.cupping.findMany(); await prisma.cuppingBooking.deleteMany();
  await prisma.cuppingBooking.createMany({ data: [
    { cuppingId: cups[0].id, name: 'Imad L.', phone: '+212655667788', guests: 2 }, { cuppingId: cups[0].id, name: 'Zineb R.', phone: '+212666778899', guests: 3 }, { cuppingId: cups[1].id, name: 'Sofia M.', phone: '+212677889900', guests: 3 },
    { cuppingId: cups[2].id, name: 'Walid H.', phone: '+212688990011', guests: 6 }, { cuppingId: cups[2].id, name: 'Hanane S.', phone: '+212699001122', guests: 4 }, { cuppingId: cups[2].id, name: 'Driss A.', phone: '+212611002233', guests: 2, waitlist: true },
  ] });
  await prisma.giftCard.deleteMany();
  await prisma.giftCard.createMany({ data: [
    { code: 'GC-7F3A21-90BC4E', amount: 200, design: 'd1', toName: 'Omar', message: 'Happy birthday!', byName: 'Sara', phone: '+212612345678', collectOn: new Date(Date.now() + 2 * 86_400_000) },
    { code: 'GC-1B9D70-44AA10', amount: 500, design: 'd2', toName: 'Maman', byName: 'Reda', phone: '+212688990011', collectOn: new Date(Date.now() - 86_400_000), paidAt: new Date(Date.now() - 86_400_000) },
  ] });
  await prisma.pickupPlan.deleteMany();
  await prisma.pickupPlan.createMany({ data: [{ name: 'Lina', phone: '+212699887766', beanSlug: 'guji', everyWeeks: 2, weekday: 2 }, { name: 'Karim', phone: '+212644556677', beanSlug: 'house', everyWeeks: 1, weekday: 4 }] });
  await prisma.contactMessage.deleteMany();
  await prisma.contactMessage.createMany({ data: [
    { name: 'Amal', email: 'amal@example.com', message: 'Do you take group orders for a 30-person meeting next Thursday?' },
    { name: 'Yassine', email: 'yassine@example.com', message: 'Great flat white. Any chance of oat milk with the honey latte?', status: 'answered' },
    { name: 'Hotel Medina', email: 'buyer@example.com', message: 'We would like wholesale prices for the house espresso, 5 kg a week.' },
  ] });
  await prisma.subscriber.deleteMany(); await prisma.subscriber.createMany({ data: ['a@example.com', 'b@example.com', 'c@example.com'].map((email) => ({ email })) });
  await prisma.dataRequest.deleteMany(); await prisma.dataRequest.create({ data: { kind: 'export', phone: '+212612345678', details: 'Please send a copy of my data', dueAt: new Date(Date.now() + 25 * 86_400_000) } });
  await prisma.consentLog.deleteMany(); await prisma.consentLog.createMany({ data: Array.from({ length: 12 }, (_, i) => ({ anonId: crypto.randomBytes(8).toString('hex'), analytics: i % 3 === 0, maps: i % 2 === 0, ipHash: 'seed' })) });
  log(`demo activity: ${seq} orders, ${customers.length} customers, 6 members, bookings, gift cards, messages`);
}

(async () => {
  await catalogue();
  await staff();
  if (!catalogOnly) await demoActivity();
  await prisma.$disconnect();
  log('done');
})().catch((e) => { console.error(e); process.exit(1); });
