import { Router, type Request, type RequestHandler } from 'express';
import { memo, clearCache } from '../lib/cache.js';
import { z } from 'zod';
import crypto from 'node:crypto';
import { prisma } from '../db.js';
import { env } from '../env.js';
import { getSettings, type LTextJ } from '../lib/settings.js';
import { bad, conflict, csv, hashIp, notFound, parse, phoneSchema, randomToken } from '../lib/util.js';
import { dayString, hm, isDateString, offsetMinutes, parseHM, tzParts, zonedToUtc } from '../lib/time.js';
import { subscribe } from '../lib/bus.js';
import { limits } from '../security.js';
import { createOrder, customerCancel, publicOrder } from '../services/orders.js';
import { listSlots } from '../services/slots.js';

export const wrap = (fn: (req: Request, res: import('express').Response) => Promise<unknown>): RequestHandler => (req, res, next) => { fn(req, res).catch(next); };
export const pub = Router();

/* ------------------------------------------------------------------ content */
const itemView = (i: { slug: string; category: { slug: string }; name: unknown; desc: unknown; price: number; img: string; periods: string; diet: string; allergens: string; stock: number | null; soldOut: boolean; badge: string | null; options: string; prep: number }) => ({
  id: i.slug, cat: i.category.slug, name: i.name, desc: i.desc, price: i.price, img: i.img, periods: csv(i.periods), diet: csv(i.diet), allergens: csv(i.allergens),
  ...(i.stock !== null ? { stock: i.stock } : {}), soldOut: i.soldOut || (i.stock !== null && i.stock <= 0), ...(i.badge ? { badge: i.badge } : {}), options: csv(i.options), prep: i.prep,
});

pub.get('/menu', wrap(async (_req, res) => {
  const [cats, items, choices, s] = await Promise.all([
    prisma.category.findMany({ where: { active: true }, orderBy: { sort: 'asc' } }),
    prisma.item.findMany({ where: { available: true, category: { active: true } }, include: { category: true }, orderBy: { sort: 'asc' } }),
    prisma.optionChoice.findMany({ where: { active: true }, orderBy: { sort: 'asc' } }),
    getSettings(),
  ]);
  const g = (grp: string) => choices.filter((c) => c.grp === grp).map((c) => ({ id: c.key, name: c.name, delta: c.delta }));
  res.set('Cache-Control', 'no-cache').json({
    categories: cats.map((c) => ({ id: c.slug, name: c.name })), items: items.map(itemView), sizes: g('size'), milks: g('milk'), extras: g('extra'),
    today: { sandwichOfDay: s.today.sandwichOfDay, combo: s.today.combo, kitchen: s.today.kitchen, espresso: s.today.espresso },
  });
}));

pub.get('/beans', wrap(async (_req, res) => {
  const rows = await prisma.bean.findMany({ where: { active: true }, orderBy: { sort: 'asc' } });
  res.set('Cache-Control', 'no-cache').json(rows.map((b) => ({
    id: b.slug, name: b.name, origin: b.origin, farm: b.farm, altitude: b.altitude, process: b.process, variety: b.variety, roast: b.roast, notes: b.notes, batch: b.batch,
    roastDaysAgo: Math.max(0, Math.floor((Date.now() - b.roastedAt.getTime()) / 86_400_000)), shelfDays: b.shelfDays, prices: { 250: b.price250, 1000: b.price1000 },
    img: b.img, badge: b.badge ?? undefined, use: csv(b.uses), desc: b.desc, soldOut: b.stock !== null && b.stock <= 0,
  })));
}));

pub.get('/cuppings', wrap(async (_req, res) => {
  const s = await getSettings(); const tz = s.business.timezone;
  const rows = await prisma.cupping.findMany({ where: { active: true, startsAt: { gte: new Date(Date.now() - 6 * 3600_000) } }, orderBy: { startsAt: 'asc' }, include: { bookings: { where: { waitlist: false, status: { in: ['booked', 'attended'] } } } } });
  const today = dayString(0, tz).date;
  res.set('Cache-Control', 'no-cache').json(rows.map((c) => {
    const p = tzParts(c.startsAt, tz);
    const date = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
    return { id: c.slug, title: c.title, desc: c.desc, startsAt: c.startsAt.toISOString(), date, time: hm(p.hh * 60 + p.mm), daysFromNow: Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000),
      minutes: c.minutes, seats: c.seats, left: Math.max(0, c.seats - c.bookings.reduce((n, b) => n + b.guests, 0)), price: c.price, img: c.img, langs: c.langs, steps: c.steps };
  }));
}));

pub.get('/journal', wrap(async (_req, res) => {
  const rows = await prisma.post.findMany({ where: { published: true }, orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }] });
  res.set('Cache-Control', 'no-cache').json(rows.map((p) => ({ id: p.slug, title: p.title, excerpt: p.excerpt, img: p.img, author: p.author, minutes: p.minutes, cat: p.cat, date: p.publishedAt.toISOString().slice(0, 10), body: p.body, quote: p.quote, featured: p.featured })));
}));

pub.get('/faq', wrap(async (_req, res) => {
  const rows = await prisma.faq.findMany({ where: { active: true }, orderBy: { sort: 'asc' } });
  res.set('Cache-Control', 'no-cache').json(rows.map((f) => ({ g: f.grp, q: f.q, a: f.a })));
}));

pub.get('/site', wrap(async (_req, res) => {
  const [s, zones] = await Promise.all([getSettings(), prisma.deliveryZone.findMany({ where: { active: true } })]);
  const b = s.business;
  res.set('Cache-Control', 'no-cache').json({
    business: { utcOffset: offsetMinutes(new Date(), b.timezone), name: b.name, address: b.address, phone: b.phone, whatsapp: b.whatsapp, email: b.email, timezone: b.timezone, socials: b.socials, nextRoast: b.nextRoast },
    hours: s.hours, ordering: { pickup: s.ordering.pickup, delivery: s.ordering.delivery, table: s.ordering.table, whatsapp: s.ordering.whatsapp, holdMinutes: s.ordering.holdMinutes, slotMinutes: s.ordering.slotMinutes, leadMinutes: s.ordering.leadMinutes, tableBooking: s.ordering.tableBooking },
    today: s.today, zones: zones.map((z) => ({ id: z.key, name: z.name, fee: z.fee, min: z.min })), brand: s.brand, legal: s.legal,
  });
}));

/* ------------------------------------------------------------------ slots + orders */
pub.get('/slots', limits.read, wrap(async (req, res) => {
  const q = parse(z.object({ type: z.enum(['pickup', 'delivery', 'table']).default('pickup'), day: z.coerce.number().int().min(0).max(3).default(0) }), req.query);
  res.set('Cache-Control', 'no-store').json(await memo(`slots:${q.type}:${q.day}`, 5_000, () => listSlots(q.type, q.day)));
}));

pub.post('/orders', limits.order, wrap(async (req, res) => { const created = await createOrder(req.body); clearCache(); res.status(201).json(created); }));
pub.get('/orders/:ref', limits.lookup, wrap(async (req, res) => { res.set('Cache-Control', 'no-store').json(await publicOrder(String(req.params.ref))); }));
pub.post('/orders/:ref/cancel', limits.lookup, wrap(async (req, res) => { await customerCancel(String(req.params.ref)); res.json({ ok: true }); }));
pub.get('/orders/:ref/stream', limits.lookup, wrap(async (req, res) => {
  const ref = String(req.params.ref);
  const o = await prisma.order.findUnique({ where: { ref }, select: { status: true } });
  if (!o) throw notFound('Order not found');
  if (!subscribe(`order:${ref}`, res, req.ip ?? '')) return;
  res.write(`event: status\ndata: ${JSON.stringify({ status: o.status })}\n\n`);
}));

/* ------------------------------------------------------------------ club */
pub.post('/club/join', limits.form, wrap(async (req, res) => {
  const b = parse(z.object({ phone: phoneSchema, name: z.string().trim().max(40).optional(), birthday: z.string().regex(/^\d{2}-\d{2}$/).optional(), hp: z.string().max(100).optional() }), req.body);
  if (b.hp) throw bad('Rejected', 'spam');
  const c = await prisma.customer.upsert({ where: { phone: b.phone }, create: { phone: b.phone, name: b.name }, update: {} });
  if (c.blocked) throw bad('We cannot add this number. Please message us.', 'blocked');
  const m = await prisma.clubMember.upsert({ where: { customerId: c.id }, create: { customerId: c.id, birthday: b.birthday }, update: {} });
  res.json({ stamps: m.stamps, redeemed: m.redeemed, joined: true });
}));
pub.get('/club/stamps', limits.lookup, wrap(async (req, res) => {
  const b = parse(z.object({ phone: phoneSchema }), req.query);
  const c = await prisma.customer.findUnique({ where: { phone: b.phone }, include: { member: true } });
  if (!c?.member) throw notFound('Not a member');
  res.set('Cache-Control', 'no-store').json({ stamps: c.member.stamps, redeemed: c.member.redeemed });
}));

/* ------------------------------------------------------------------ cuppings, tables, gifts, plans */
pub.post('/cuppings/:slug/book', limits.form, wrap(async (req, res) => {
  const b = parse(z.object({ name: z.string().trim().min(2).max(60), phone: phoneSchema, guests: z.number().int().min(1).max(6), hp: z.string().max(100).optional() }), req.body);
  if (b.hp) throw bad('Rejected', 'spam');
  const out = await prisma.$transaction(async (tx) => {
    const c = await tx.cupping.findFirst({ where: { slug: String(req.params.slug), active: true } });
    if (!c || c.startsAt < new Date()) throw notFound('Event not found');
    const taken = (await tx.cuppingBooking.aggregate({ where: { cuppingId: c.id, waitlist: false, status: { in: ['booked', 'attended'] } }, _sum: { guests: true } }))._sum.guests ?? 0;
    const waitlist = taken + b.guests > c.seats;
    const dup = await tx.cuppingBooking.findFirst({ where: { cuppingId: c.id, phone: b.phone, status: 'booked' } });
    if (dup) throw conflict('This number already has a booking for this event', 'duplicate');
    await tx.cuppingBooking.create({ data: { cuppingId: c.id, name: b.name, phone: b.phone, guests: b.guests, waitlist } });
    return { waitlist, left: Math.max(0, c.seats - taken - (waitlist ? 0 : b.guests)) };
  });
  res.status(201).json(out);
}));

pub.get('/tables/slots', wrap(async (req, res) => {
  const q = parse(z.object({ day: z.coerce.number().int().min(0).max(14).default(0) }), req.query);
  const s = await getSettings(); const tz = s.business.timezone;
  const { date, wd } = dayString(q.day, tz);
  const [o, c] = s.hours.days[String(wd)];
  const p = tzParts(new Date(), tz); const nowMin = q.day === 0 ? p.hh * 60 + p.mm + 60 : -1;
  const bookings = await prisma.tableBooking.findMany({ where: { date, status: { in: ['booked', 'arrived'] } }, select: { time: true } });
  const slots: Array<{ time: string; full: boolean }> = [];
  for (let m = Math.max(parseHM(o), 9 * 60); m <= parseHM(c) - s.ordering.tableBooking.durationMin; m += 30) {
    if (m < nowMin) continue;
    const t = hm(m);
    slots.push({ time: t, full: bookings.filter((x) => x.time === t).length >= s.ordering.tableBooking.maxPerSlot });
  }
  res.set('Cache-Control', 'no-store').json({ date, slots });
}));

pub.post('/tables/book', limits.form, wrap(async (req, res) => {
  const s = await getSettings(); const tb = s.ordering.tableBooking; const tz = s.business.timezone;
  const b = parse(z.object({ day: z.number().int().min(0).max(14), time: z.string().regex(/^\d{2}:\d{2}$/), guests: z.number().int().min(tb.minGuests).max(tb.maxGuests), area: z.enum(['inside', 'terrace']), name: z.string().trim().min(2).max(60), phone: phoneSchema, note: z.string().trim().max(300).optional(), remind: z.boolean().default(true), hp: z.string().max(100).optional() }), req.body);
  if (b.hp) throw bad('Rejected', 'spam');
  const { date, wd } = dayString(b.day, tz);
  const [o, c] = s.hours.days[String(wd)];
  const m = parseHM(b.time);
  if (m < parseHM(o) || m > parseHM(c) - tb.durationMin || m % 30 !== 0) throw bad('We are not open at that time', 'bad_time');
  if (zonedToUtc(date, b.time, tz).getTime() < Date.now() + 30 * 60_000) throw bad('That time has passed', 'bad_time');
  const taken = await prisma.tableBooking.count({ where: { date, time: b.time, status: { in: ['booked', 'arrived'] } } });
  if (taken >= tb.maxPerSlot) throw conflict('That time is fully booked', 'slot_full');
  await prisma.tableBooking.create({ data: { date, time: b.time, guests: b.guests, area: b.area, name: b.name, phone: b.phone, note: b.note, remind: b.remind } });
  res.status(201).json({ ok: true, date, time: b.time });
}));

pub.post('/gift-cards', limits.form, wrap(async (req, res) => {
  const b = parse(z.object({ amount: z.number().int().refine((n) => [100, 200, 300, 500].includes(n)), design: z.enum(['d1', 'd2', 'd3']), to: z.string().trim().min(1).max(40), message: z.string().trim().max(140).optional(), by: z.string().trim().min(1).max(40), phone: phoneSchema, day: z.number().int().min(1).max(7), hp: z.string().max(100).optional() }), req.body);
  if (b.hp) throw bad('Rejected', 'spam');
  const s = await getSettings();
  const code = `GC-${crypto.randomBytes(3).toString('hex').toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const collectOn = zonedToUtc(dayString(b.day, s.business.timezone).date, '12:00', s.business.timezone);
  await prisma.giftCard.create({ data: { code, amount: b.amount, design: b.design, toName: b.to, message: b.message, byName: b.by, phone: b.phone, collectOn } });
  res.status(201).json({ ok: true, collectOn: collectOn.toISOString() });
}));

pub.post('/plans', limits.form, wrap(async (req, res) => {
  const b = parse(z.object({ name: z.string().trim().min(2).max(60), phone: phoneSchema, bean: z.string().max(80), every: z.number().int().refine((n) => [1, 2, 4].includes(n)), day: z.number().int().min(0).max(6), hp: z.string().max(100).optional() }), req.body);
  if (b.hp) throw bad('Rejected', 'spam');
  if (!(await prisma.bean.findUnique({ where: { slug: b.bean } }))) throw notFound('Coffee not found');
  await prisma.pickupPlan.create({ data: { name: b.name, phone: b.phone, beanSlug: b.bean, everyWeeks: b.every, weekday: b.day } });
  res.status(201).json({ ok: true });
}));

/* ------------------------------------------------------------------ forms + privacy */
pub.post('/contact', limits.form, wrap(async (req, res) => {
  const b = parse(z.object({ name: z.string().trim().min(1).max(80), email: z.string().trim().email().max(120), message: z.string().trim().min(10).max(2000), agree: z.literal(true), hp: z.string().max(100).optional() }), req.body);
  if (b.hp) return res.status(201).json({ ok: true }); // silently drop bot posts
  await prisma.contactMessage.create({ data: { name: b.name, email: b.email, message: b.message } });
  res.status(201).json({ ok: true });
}));
pub.post('/newsletter', limits.form, wrap(async (req, res) => {
  const b = parse(z.object({ email: z.string().trim().email().max(120).transform((e) => e.toLowerCase()) }), req.body);
  await prisma.subscriber.upsert({ where: { email: b.email }, create: { email: b.email }, update: {} });
  res.status(201).json({ ok: true }); // same answer whether or not the address was already on the list
}));
pub.post('/consent', limits.form, wrap(async (req, res) => {
  const b = parse(z.object({ anonId: z.string().min(8).max(64), analytics: z.boolean(), maps: z.boolean() }), req.body);
  await prisma.consentLog.create({ data: { anonId: b.anonId, analytics: b.analytics, maps: b.maps, ipHash: hashIp(req.ip ?? '') } });
  res.status(201).json({ ok: true });
}));
pub.post('/data-requests', limits.form, wrap(async (req, res) => {
  const s = await getSettings();
  const b = parse(z.object({ kind: z.enum(['export', 'del', 'fix', 'object']), phone: phoneSchema, email: z.string().trim().email().max(120).optional().or(z.literal('')), details: z.string().trim().max(1000).optional(), hp: z.string().max(100).optional() }), req.body);
  if (b.hp) throw bad('Rejected', 'spam');
  await prisma.dataRequest.create({ data: { kind: b.kind, phone: b.phone, email: b.email || null, details: b.details, dueAt: new Date(Date.now() + s.legal.dataRequestDays * 86_400_000) } });
  res.status(201).json({ ok: true });
}));

pub.get('/promo', limits.lookup, wrap(async (req, res) => {
  const q = parse(z.object({ code: z.string().trim().min(1).max(30) }), req.query);
  const p = await prisma.promo.findFirst({ where: { code: q.code.toUpperCase(), active: true } });
  if (!p) throw notFound('That code is not valid');
  res.set('Cache-Control', 'no-store').json({ percent: p.percent });
}));

pub.get('/health', wrap(async (_req, res) => { await prisma.$queryRaw`SELECT 1`; res.json({ ok: true, time: new Date().toISOString() }); }));
export { randomToken, env };
