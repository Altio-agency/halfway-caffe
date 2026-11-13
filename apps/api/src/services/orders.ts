import { z } from 'zod';
import { prisma, type Tx } from '../db.js';
import { getSettings, type LTextJ } from '../lib/settings.js';
import { bad, conflict, csv, forbidden, maskPhone, notFound, parse, phoneSchema, randomToken } from '../lib/util.js';
import { dayString, parseHM, tzParts } from '../lib/time.js';
import { publish } from '../lib/bus.js';
import { releaseSlot, reserveSlot } from './slots.js';

const slug = z.string().trim().min(1).max(80);
const lineSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('menu'), item: slug, qty: z.number().int().min(1).max(20), size: z.string().max(20).optional(), milk: z.string().max(20).optional(), extras: z.array(z.string().max(20)).max(6).optional(), note: z.string().trim().max(140).optional() }),
  z.object({ kind: z.literal('combo'), sandwich: slug, drink: slug, qty: z.number().int().min(1).max(10) }),
  z.object({ kind: z.literal('bean'), bean: slug, size: z.enum(['250', '1000']), grind: z.string().max(20).default('whole'), mode: z.enum(['collect', 'deliver']).default('collect'), qty: z.number().int().min(1).max(10) }),
]);
export const orderSchema = z.object({
  type: z.enum(['pickup', 'delivery', 'table']),
  slot: z.string().min(10).max(40),
  name: z.string().trim().min(1).max(40),
  phone: phoneSchema,
  note: z.string().trim().max(200).optional(),
  table: z.string().trim().max(6).optional(),
  zone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(200).optional(),
  wantStamp: z.boolean().default(true),
  promo: z.string().trim().max(30).optional(),
  lang: z.enum(['en', 'fr', 'ar']).default('en'),
  lines: z.array(lineSchema).min(1).max(30),
  hp: z.string().max(100).optional(), // honeypot
});
export type OrderInput = z.infer<typeof orderSchema>;

const OPEN = ['received', 'accepted', 'preparing', 'ready', 'out'];
const lt = (a: LTextJ, b: LTextJ, sep = ' · '): LTextJ => ({ en: `${a.en}${sep}${b.en}`, fr: `${a.fr ?? a.en}${sep}${b.fr ?? b.en}`, ar: `${a.ar ?? a.en}${sep}${b.ar ?? b.en}` });

async function dealStock(tx: Tx, itemId: string, qty: number, kind: 'item' | 'bean') {
  const r = kind === 'item'
    ? await tx.item.updateMany({ where: { id: itemId, stock: { gte: qty } }, data: { stock: { decrement: qty } } })
    : await tx.bean.updateMany({ where: { id: itemId, stock: { gte: qty } }, data: { stock: { decrement: qty } } });
  return r.count > 0;
}

export async function createOrder(raw: unknown, now = new Date()) {
  const input = parse(orderSchema, raw);
  if (input.hp) throw bad('Rejected', 'spam'); // bots fill the hidden field
  const s = await getSettings();
  if (s.today.kitchen === 'paused') throw conflict('The kitchen is not taking orders right now', 'paused');
  if (!s.ordering[input.type]) throw bad('This way of ordering is turned off', 'disabled');

  const [items, choices, zones, promoRow] = await Promise.all([
    prisma.item.findMany({ include: { category: true } }),
    prisma.optionChoice.findMany({ where: { active: true } }),
    prisma.deliveryZone.findMany({ where: { active: true } }),
    input.promo ? prisma.promo.findFirst({ where: { code: input.promo.toUpperCase(), active: true } }) : Promise.resolve(null),
  ]);
  const beans = input.lines.some((l) => l.kind === 'bean') ? await prisma.bean.findMany({ where: { active: true } }) : [];
  if (input.promo && !promoRow) throw bad('That promo code is not valid', 'bad_promo');

  // ---- price every line on the server; the client's prices are never trusted
  type Built = { kind: string; itemId: string | null; name: LTextJ; labels?: LTextJ; note?: string; unit: number; qty: number; img?: string; stockItems: Array<{ id: string; qty: number; kind: 'item' | 'bean'; label: string }> };
  const built: Built[] = [];
  const choice = (grp: string, key: string) => choices.find((c) => c.grp === grp && c.key === key);
  for (const l of input.lines) {
    if (l.kind === 'menu') {
      const it = items.find((x) => x.slug === l.item);
      if (!it || !it.available) throw bad(`"${l.item}" is not available`, 'unavailable');
      if (it.soldOut || (it.stock !== null && it.stock < l.qty)) throw conflict(`${(it.name as LTextJ).en} just sold out`, 'sold_out', { item: it.slug });
      const opts = csv(it.options);
      let unit = it.price; let labels: LTextJ | undefined;
      const add = (c: { name: unknown; delta: number }) => { unit += c.delta; labels = labels ? lt(labels, c.name as LTextJ) : (c.name as LTextJ); };
      if (opts.includes('size')) { const c = choice('size', l.size ?? 'regular'); if (!c) throw bad('Unknown size', 'bad_option'); add(c); } else if (l.size) throw bad('Size not available for this item', 'bad_option');
      if (opts.includes('milk')) { const c = choice('milk', l.milk ?? 'whole'); if (!c) throw bad('Unknown milk', 'bad_option'); add(c); } else if (l.milk) throw bad('Milk not available for this item', 'bad_option');
      if (l.extras?.length) { if (!opts.includes('extras')) throw bad('Extras not available for this item', 'bad_option'); for (const k of new Set(l.extras)) { const c = choice('extra', k); if (!c) throw bad('Unknown extra', 'bad_option'); add(c); } }
      built.push({ kind: 'menu', itemId: it.id, name: it.name as LTextJ, labels, note: l.note, unit, qty: l.qty, img: it.img, stockItems: it.stock !== null ? [{ id: it.id, qty: l.qty, kind: 'item', label: (it.name as LTextJ).en }] : [] });
    } else if (l.kind === 'combo') {
      const a = items.find((x) => x.slug === l.sandwich), b = items.find((x) => x.slug === l.drink);
      if (!a || !b || !a.available || !b.available || a.soldOut || b.soldOut) throw bad('Combo items are not available', 'unavailable');
      if (a.category.slug !== 'sandwiches' || !['coffee', 'tea'].includes(b.category.slug)) throw bad('Invalid combo', 'bad_combo');
      const dayStr = dayString(0, s.business.timezone, now);
      const slotParts = tzParts(new Date(input.slot), s.business.timezone);
      const sameDay = `${slotParts.y}-${String(slotParts.m).padStart(2, '0')}-${String(slotParts.d).padStart(2, '0')}` === dayStr.date;
      const p = tzParts(now, s.business.timezone);
      if (sameDay && p.hh * 60 + p.mm >= parseHM(s.hours.lunch.cutoff)) throw conflict('Lunch combos for today closed at ' + s.hours.lunch.cutoff, 'lunch_closed');
      built.push({ kind: 'combo', itemId: `${a.id}|${b.id}`, name: { en: 'Lunch combo', fr: 'Formule déjeuner', ar: 'عرض الغداء' }, labels: lt(a.name as LTextJ, b.name as LTextJ, ' + '), unit: s.today.combo.price, qty: l.qty, img: a.img,
        stockItems: ([{ id: a.id, qty: l.qty, kind: 'item' as const, label: (a.name as LTextJ).en }, { id: b.id, qty: l.qty, kind: 'item' as const, label: (b.name as LTextJ).en }]).filter((x) => items.find((i) => i.id === x.id)!.stock !== null) });
    } else {
      const b = beans.find((x) => x.slug === l.bean);
      if (!b) throw bad('That coffee is not available', 'unavailable');
      if (b.stock !== null && b.stock < l.qty) throw conflict(`${(b.name as LTextJ).en} just sold out`, 'sold_out');
      built.push({ kind: 'bean', itemId: b.id, name: b.name as LTextJ, labels: { en: `${l.size === '250' ? '250 g' : '1 kg'} · ${l.grind}`, fr: `${l.size === '250' ? '250 g' : '1 kg'} · ${l.grind}`, ar: `${l.size === '250' ? '250 غ' : '1 كغ'} · ${l.grind}` }, unit: l.size === '250' ? b.price250 : b.price1000, qty: l.qty, img: b.img,
        stockItems: b.stock !== null ? [{ id: b.id, qty: l.qty, kind: 'bean', label: (b.name as LTextJ).en }] : [] });
    }
  }
  const subtotal = built.reduce((n, l) => n + l.unit * l.qty, 0);
  let fee = 0;
  if (input.type === 'delivery') {
    const z = zones.find((x) => x.key === input.zone);
    if (!z) throw bad('Choose a delivery zone', 'bad_zone');
    if (!input.address || input.address.length < 6) throw bad('Enter your delivery address', 'bad_address');
    if (subtotal < z.min) throw bad(`Minimum order for this zone is ${z.min} MAD`, 'below_min');
    fee = z.fee;
  }
  if (input.type === 'table' && !input.table) throw bad('Enter your table number', 'bad_table');
  const discount = promoRow ? Math.round((subtotal * promoRow.percent) / 100) : 0;
  const total = subtotal - discount + fee;

  const customerPre = await prisma.customer.findUnique({ where: { phone: input.phone } });
  if (customerPre?.blocked) throw forbidden('We cannot take online orders from this number. Please message us on WhatsApp.');
  if (customerPre) {
    const open = await prisma.order.count({ where: { customerId: customerPre.id, status: { in: OPEN } } });
    if (open >= s.ordering.maxOpenPerPhone) throw conflict('You already have open orders. Please collect them first or message us.', 'too_many_open');
  }

  const order = await prisma.$transaction(async (tx) => {
    const slotStart = await reserveSlot(tx, input.type, input.slot, now);
    for (const b of built) for (const st of b.stockItems) {
      const ok = await dealStock(tx, st.id, st.qty, st.kind);
      if (!ok) throw conflict(`${st.label} just sold out`, 'sold_out');
    }
    const customer = await tx.customer.upsert({ where: { phone: input.phone }, create: { phone: input.phone, name: input.name }, update: { name: input.name } });
    const counter = await tx.counter.upsert({ where: { key: 'order' }, create: { key: 'order', n: 28 }, update: { n: { increment: 1 } } });
    if (promoRow) await tx.promo.update({ where: { id: promoRow.id }, data: { uses: { increment: 1 } } });
    return tx.order.create({
      data: {
        ref: randomToken(12), code: `A${counter.n}`, customerId: customer.id, type: input.type, status: 'received', payMethod: input.type === 'delivery' ? 'cod' : 'pickup',
        slotStart, name: input.name, phone: input.phone, note: input.note, tableNo: input.type === 'table' ? input.table : null, address: input.type === 'delivery' ? input.address : null,
        zone: input.type === 'delivery' ? input.zone : null, subtotal, fee, discount, total, promo: promoRow?.code, wantStamp: input.wantStamp, lang: input.lang,
        lines: { create: built.map((b) => ({ kind: b.kind, itemId: b.itemId, name: b.name as object, labels: (b.labels ?? undefined) as object | undefined, note: b.note, unit: b.unit, qty: b.qty, img: b.img })) },
        events: { create: { toStatus: 'received', actor: 'customer' } },
      },
    });
  });
  publish('admin', 'order', { id: order.id, code: order.code, status: order.status, kind: 'new' });
  return { ref: order.ref, code: order.code, status: order.status, total: order.total, slotStart: order.slotStart.toISOString() };
}

/* ------------------------------------------------------------------ views */
export async function publicOrder(ref: string) {
  const o = await prisma.order.findUnique({ where: { ref }, include: { lines: true } });
  if (!o) throw notFound('Order not found');
  return {
    code: o.code, status: o.status, type: o.type, payMethod: o.payMethod, slotStart: o.slotStart.toISOString(), name: o.name.split(' ')[0], phone: maskPhone(o.phone),
    table: o.tableNo, total: o.total, fee: o.fee, discount: o.discount, stamp: o.wantStamp, createdAt: o.createdAt.toISOString(),
    lines: o.lines.map((l) => ({ id: l.id, name: l.name, labels: l.labels, note: l.note, qty: l.qty, unit: l.unit })),
  };
}

/* ------------------------------------------------------------------ status machine */
export const TRANSITIONS: Record<string, string[]> = {
  received: ['accepted', 'preparing', 'ready', 'cancelled', 'rejected'],
  accepted: ['preparing', 'ready', 'cancelled', 'rejected'],
  preparing: ['ready', 'out', 'cancelled', 'rejected'],
  ready: ['collected', 'out', 'no_show', 'cancelled'],
  out: ['collected', 'cancelled'],
  collected: [], cancelled: [], rejected: [], no_show: [],
};

async function restoreStock(tx: Tx, orderId: string) {
  const lines = await tx.orderLine.findMany({ where: { orderId } });
  for (const l of lines) {
    if (l.kind === 'menu' && l.itemId) await tx.item.updateMany({ where: { id: l.itemId, stock: { not: null } }, data: { stock: { increment: l.qty } } });
    if (l.kind === 'combo' && l.itemId) for (const id of l.itemId.split('|')) await tx.item.updateMany({ where: { id, stock: { not: null } }, data: { stock: { increment: l.qty } } });
    if (l.kind === 'bean' && l.itemId) await tx.bean.updateMany({ where: { id: l.itemId, stock: { not: null } }, data: { stock: { increment: l.qty } } });
  }
}

async function grantStamps(tx: Tx, orderId: string, customerId: string, actor: string) {
  const lines = await tx.orderLine.findMany({ where: { orderId } });
  const ids = lines.filter((l) => l.kind === 'menu' && l.itemId).map((l) => l.itemId!);
  const items = ids.length ? await tx.item.findMany({ where: { id: { in: ids } }, include: { category: true } }) : [];
  let drinks = lines.filter((l) => l.kind === 'combo').reduce((n, l) => n + l.qty, 0);
  for (const l of lines) { const it = items.find((i) => i.id === l.itemId); if (it && ['coffee', 'tea'].includes(it.category.slug)) drinks += l.qty; }
  const n = Math.min(4, drinks);
  if (n <= 0) return 0;
  const member = await tx.clubMember.upsert({ where: { customerId }, create: { customerId, stamps: 0 }, update: {} });
  const already = await tx.stampEvent.findFirst({ where: { memberId: member.id, orderId } });
  if (already) return 0; // never twice for the same order
  await tx.clubMember.update({ where: { id: member.id }, data: { stamps: { increment: n } } });
  await tx.stampEvent.create({ data: { memberId: member.id, orderId, delta: n, actor, reason: 'order collected' } });
  return n;
}

export async function changeStatus(id: string, to: string, actor: string, reason?: string) {
  const out = await prisma.$transaction(async (tx) => {
    const o = await tx.order.findUnique({ where: { id } });
    if (!o) throw notFound('Order not found');
    if (!TRANSITIONS[o.status]?.includes(to)) throw conflict(`Cannot move an order from ${o.status} to ${to}`, 'bad_transition');
    if (to === 'out' && o.type !== 'delivery') throw conflict('Only delivery orders go out for delivery', 'bad_transition');
    const data: Record<string, unknown> = { status: to };
    let stamps = 0;
    if (to === 'collected') {
      data.paidAt = new Date(); data.collectedAt = new Date();
      if (o.wantStamp && !o.stampGranted) { stamps = await grantStamps(tx, o.id, o.customerId, actor); data.stampGranted = true; }
    }
    if (['cancelled', 'rejected', 'no_show'].includes(to)) {
      await releaseSlot(tx, o.slotStart);
      await restoreStock(tx, o.id);
      if (to === 'no_show') {
        const c = await tx.customer.update({ where: { id: o.customerId }, data: { noShows: { increment: 1 } } });
        const limit = (await getSettings()).ordering.noShowBlockAt;
        if (c.noShows >= limit) await tx.customer.update({ where: { id: c.id }, data: { blocked: true } });
      }
    }
    const upd = await tx.order.update({ where: { id }, data });
    await tx.orderEvent.create({ data: { orderId: id, fromStatus: o.status, toStatus: to, actor, reason } });
    return { order: upd, stamps };
  });
  publish(`order:${out.order.ref}`, 'status', { status: out.order.status });
  publish('admin', 'order', { id: out.order.id, code: out.order.code, status: out.order.status, kind: 'status' });
  return out;
}

export async function customerCancel(ref: string) {
  const o = await prisma.order.findUnique({ where: { ref } });
  if (!o) throw notFound('Order not found');
  if (!['received', 'accepted'].includes(o.status)) throw conflict('The kitchen has started, please message us to change this order', 'too_late');
  return changeStatus(o.id, 'cancelled', 'customer', 'cancelled by customer');
}
