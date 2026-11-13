import { Router } from 'express';
import { z } from 'zod';
import multer from 'multer';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { prisma } from '../db.js';
import { env } from '../env.js';
import { ROLES, audit, hashPassword, passwordProblems, requireAuth } from '../auth.js';
import { bad, conflict, forbidden, joinCsv, lt, notFound, parse, randomToken, slugSchema, csv } from '../lib/util.js';
import { SETTING_KEYS, getSettings, putSetting, type SettingKey } from '../lib/settings.js';
import { zonedToUtc } from '../lib/time.js';
import { wrap } from './public.js';

export const content = Router();
const edit = requireAuth([...ROLES.content]);
const idOf = (req: { params: Record<string, unknown> }) => String(req.params.id);
const oneOf = <T extends string>(vals: readonly T[]) => z.array(z.enum(vals as [T, ...T[]])).max(vals.length);
const imgName = z.string().trim().max(120).regex(/^[a-zA-Z0-9_.:-]*$/, 'letters, numbers, dashes');
const nullableInt = z.number().int().min(0).max(100000).nullable();

/* ================================================================== menu */
content.get('/categories', edit, wrap(async (_req, res) => { res.json(await prisma.category.findMany({ orderBy: { sort: 'asc' }, include: { _count: { select: { items: true } } } })); }));
const catSchema = z.object({ slug: slugSchema, name: lt, sort: z.number().int().min(0).max(999).default(0), active: z.boolean().default(true) });
content.post('/categories', edit, wrap(async (req, res) => {
  const b = parse(catSchema, req.body);
  if (await prisma.category.findUnique({ where: { slug: b.slug } })) throw conflict('That slug is already used', 'duplicate');
  const c = await prisma.category.create({ data: { ...b, name: b.name as object } }); await audit(req, 'category.create', 'category', c.id); res.status(201).json(c);
}));
content.put('/categories/:id', edit, wrap(async (req, res) => {
  const b = parse(catSchema.partial(), req.body);
  const c = await prisma.category.update({ where: { id: idOf(req) }, data: { ...b, name: b.name as object | undefined } }).catch(() => null); if (!c) throw notFound();
  await audit(req, 'category.update', 'category', c.id); res.json(c);
}));
content.delete('/categories/:id', edit, wrap(async (req, res) => {
  if (await prisma.item.count({ where: { categoryId: idOf(req) } })) throw conflict('Move or delete the items in this category first', 'in_use');
  await prisma.category.delete({ where: { id: idOf(req) } }).catch(() => { throw notFound(); }); await audit(req, 'category.delete', 'category', idOf(req)); res.json({ ok: true });
}));

const itemSchema = z.object({
  slug: slugSchema, category: slugSchema, name: lt, desc: lt, price: z.number().int().min(0).max(5000), vatRate: z.number().min(0).max(0.3).default(0.1), img: imgName.default(''),
  available: z.boolean().default(true), soldOut: z.boolean().default(false), stock: nullableInt.default(null), dailyLimit: nullableInt.default(null), badge: z.enum(['new', 'today']).nullable().default(null),
  periods: oneOf(['morning', 'midday', 'evening'] as const).default(['morning', 'midday', 'evening']), diet: oneOf(['vegan', 'veg', 'gf'] as const).default([]),
  allergens: oneOf(['gluten', 'milk', 'egg', 'nuts', 'sesame', 'fish', 'soy'] as const).default([]), options: oneOf(['size', 'milk', 'extras'] as const).default([]),
  prep: z.number().int().min(1).max(60).default(5), sort: z.number().int().min(0).max(999).default(0),
});
const itemData = async (b: z.infer<typeof itemSchema> | Partial<z.infer<typeof itemSchema>>) => {
  const { category, periods, diet, allergens, options, name, desc, ...rest } = b as z.infer<typeof itemSchema>;
  const data: Record<string, unknown> = { ...rest };
  if (name) data.name = name; if (desc) data.desc = desc;
  if (periods) data.periods = joinCsv(periods); if (diet) data.diet = joinCsv(diet); if (allergens) data.allergens = joinCsv(allergens); if (options) data.options = joinCsv(options);
  if (category) { const c = await prisma.category.findUnique({ where: { slug: category } }); if (!c) throw bad('Unknown category', 'bad_category'); data.categoryId = c.id; }
  return data;
};
content.get('/items', requireAuth([...ROLES.today]), wrap(async (_req, res) => { res.set('Cache-Control', 'no-store').json(await prisma.item.findMany({ orderBy: [{ sort: 'asc' }], include: { category: { select: { slug: true, name: true } } } })); }));
content.post('/items', edit, wrap(async (req, res) => {
  const b = parse(itemSchema, req.body);
  if (await prisma.item.findUnique({ where: { slug: b.slug } })) throw conflict('That slug is already used', 'duplicate');
  const it = await prisma.item.create({ data: (await itemData(b)) as never }); await audit(req, 'item.create', 'item', it.id, { slug: it.slug }); res.status(201).json(it);
}));
content.put('/items/:id', edit, wrap(async (req, res) => {
  const b = parse(itemSchema.partial(), req.body);
  const it = await prisma.item.update({ where: { id: idOf(req) }, data: (await itemData(b)) as never }).catch((e) => { if (e instanceof Error && /Unknown|category/i.test(e.message)) throw e; return null; });
  if (!it) throw notFound(); await audit(req, 'item.update', 'item', it.id, b); res.json(it);
}));
content.delete('/items/:id', edit, wrap(async (req, res) => { await prisma.item.delete({ where: { id: idOf(req) } }).catch(() => { throw notFound(); }); await audit(req, 'item.delete', 'item', idOf(req)); res.json({ ok: true }); }));
// Baristas can flip stock and sold-out on the Today screen without full menu rights.
content.patch('/items/:id/stock', requireAuth([...ROLES.today]), wrap(async (req, res) => {
  const b = parse(z.object({ stock: nullableInt.optional(), soldOut: z.boolean().optional(), delta: z.number().int().min(-100).max(100).optional() }), req.body);
  const cur = await prisma.item.findUnique({ where: { id: idOf(req) } }); if (!cur) throw notFound();
  const data: Record<string, unknown> = {};
  if (b.soldOut !== undefined) data.soldOut = b.soldOut;
  if (b.stock !== undefined) data.stock = b.stock;
  if (b.delta !== undefined) data.stock = Math.max(0, (cur.stock ?? 0) + b.delta);
  const it = await prisma.item.update({ where: { id: cur.id }, data }); await audit(req, 'item.stock', 'item', it.id, b); res.json(it);
}));

content.get('/options', edit, wrap(async (_req, res) => { res.json(await prisma.optionChoice.findMany({ orderBy: [{ grp: 'asc' }, { sort: 'asc' }] })); }));
const optSchema = z.object({ grp: z.enum(['size', 'milk', 'extra']), key: slugSchema, name: lt, delta: z.number().int().min(-50).max(100).default(0), sort: z.number().int().min(0).max(99).default(0), active: z.boolean().default(true) });
content.post('/options', edit, wrap(async (req, res) => {
  const b = parse(optSchema, req.body);
  if (await prisma.optionChoice.findUnique({ where: { grp_key: { grp: b.grp, key: b.key } } })) throw conflict('That option exists', 'duplicate');
  const o = await prisma.optionChoice.create({ data: { ...b, name: b.name as object } }); await audit(req, 'option.create', 'option', o.id); res.status(201).json(o);
}));
content.put('/options/:id', edit, wrap(async (req, res) => { const b = parse(optSchema.partial().omit({ grp: true, key: true }), req.body); const o = await prisma.optionChoice.update({ where: { id: idOf(req) }, data: { ...b, name: b.name as object | undefined } }).catch(() => null); if (!o) throw notFound(); await audit(req, 'option.update', 'option', o.id); res.json(o); }));
content.delete('/options/:id', edit, wrap(async (req, res) => { await prisma.optionChoice.delete({ where: { id: idOf(req) } }).catch(() => { throw notFound(); }); res.json({ ok: true }); }));

/* ================================================================== beans, plans, zones */
const beanSchema = z.object({
  slug: slugSchema, name: lt, origin: lt, farm: lt, altitude: z.string().trim().max(40), process: lt, variety: z.string().trim().max(60), roast: z.number().int().min(1).max(5), notes: z.array(lt).max(6),
  batch: z.number().int().min(1).max(9999), roastedAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'date'), shelfDays: z.number().int().min(7).max(60).default(21), price250: z.number().int().min(1).max(2000), price1000: z.number().int().min(1).max(6000),
  img: imgName.default(''), badge: lt.nullable().default(null), uses: oneOf(['espresso', 'filter'] as const).min(1), desc: lt, active: z.boolean().default(true), stock: nullableInt.default(null), sort: z.number().int().min(0).max(99).default(0),
});
const beanData = (b: Partial<z.infer<typeof beanSchema>>) => { const { uses, roastedAt, badge, ...r } = b; const d: Record<string, unknown> = { ...r }; if (uses) d.uses = joinCsv(uses); if (roastedAt) d.roastedAt = new Date(roastedAt); if (badge !== undefined) d.badge = badge ?? undefined; return d; };
content.get('/beans', edit, wrap(async (_req, res) => { res.set('Cache-Control', 'no-store').json(await prisma.bean.findMany({ orderBy: { sort: 'asc' } })); }));
content.post('/beans', edit, wrap(async (req, res) => {
  const b = parse(beanSchema, req.body);
  if (await prisma.bean.findUnique({ where: { slug: b.slug } })) throw conflict('That slug is already used', 'duplicate');
  const r = await prisma.bean.create({ data: beanData(b) as never }); await audit(req, 'bean.create', 'bean', r.id); res.status(201).json(r);
}));
content.put('/beans/:id', edit, wrap(async (req, res) => { const b = parse(beanSchema.partial(), req.body); const r = await prisma.bean.update({ where: { id: idOf(req) }, data: beanData(b) as never }).catch(() => null); if (!r) throw notFound(); await audit(req, 'bean.update', 'bean', r.id); res.json(r); }));
content.delete('/beans/:id', edit, wrap(async (req, res) => { await prisma.bean.delete({ where: { id: idOf(req) } }).catch(() => { throw notFound(); }); await audit(req, 'bean.delete', 'bean', idOf(req)); res.json({ ok: true }); }));

const people = requireAuth([...ROLES.people]);
content.get('/plans', people, wrap(async (_req, res) => { res.json(await prisma.pickupPlan.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })); }));
content.patch('/plans/:id', people, wrap(async (req, res) => { const b = parse(z.object({ status: z.enum(['active', 'paused', 'cancelled']) }), req.body); const r = await prisma.pickupPlan.update({ where: { id: idOf(req) }, data: b }).catch(() => null); if (!r) throw notFound(); await audit(req, 'plan.update', 'plan', r.id, b); res.json(r); }));

const zoneSchema = z.object({ key: slugSchema, name: lt, fee: z.number().int().min(0).max(200), min: z.number().int().min(0).max(1000), active: z.boolean().default(true) });
content.get('/zones', edit, wrap(async (_req, res) => { res.json(await prisma.deliveryZone.findMany()); }));
content.post('/zones', edit, wrap(async (req, res) => { const b = parse(zoneSchema, req.body); if (await prisma.deliveryZone.findUnique({ where: { key: b.key } })) throw conflict('That zone key exists', 'duplicate'); const z2 = await prisma.deliveryZone.create({ data: { ...b, name: b.name as object } }); await audit(req, 'zone.create', 'zone', z2.id); res.status(201).json(z2); }));
content.put('/zones/:id', edit, wrap(async (req, res) => { const b = parse(zoneSchema.partial().omit({ key: true }), req.body); const z2 = await prisma.deliveryZone.update({ where: { id: idOf(req) }, data: { ...b, name: b.name as object | undefined } }).catch(() => null); if (!z2) throw notFound(); await audit(req, 'zone.update', 'zone', z2.id); res.json(z2); }));
content.delete('/zones/:id', edit, wrap(async (req, res) => { await prisma.deliveryZone.delete({ where: { id: idOf(req) } }).catch(() => { throw notFound(); }); res.json({ ok: true }); }));

const promoSchema = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/), percent: z.number().int().min(1).max(100), active: z.boolean().default(true) });
content.get('/promos', edit, wrap(async (_req, res) => { res.json(await prisma.promo.findMany()); }));
content.post('/promos', edit, wrap(async (req, res) => { const b = parse(promoSchema, req.body); if (await prisma.promo.findUnique({ where: { code: b.code } })) throw conflict('That code exists', 'duplicate'); res.status(201).json(await prisma.promo.create({ data: b })); }));
content.put('/promos/:id', edit, wrap(async (req, res) => { const b = parse(promoSchema.partial().omit({ code: true }), req.body); const p = await prisma.promo.update({ where: { id: idOf(req) }, data: b }).catch(() => null); if (!p) throw notFound(); res.json(p); }));
content.delete('/promos/:id', edit, wrap(async (req, res) => { await prisma.promo.delete({ where: { id: idOf(req) } }).catch(() => { throw notFound(); }); res.json({ ok: true }); }));

/* ================================================================== cuppings */
const cupSchema = z.object({ slug: slugSchema, title: lt, desc: lt, startsAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'date').optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(), minutes: z.number().int().min(15).max(480), seats: z.number().int().min(1).max(60), price: z.number().int().min(0).max(5000), img: imgName.default(''), langs: z.string().trim().max(30).default('EN'), steps: z.array(lt).max(10), active: z.boolean().default(true) });
const cupData = async (b: Partial<z.infer<typeof cupSchema>>) => {
  const { startsAt, date, time, ...r } = b; const d: Record<string, unknown> = { ...r };
  if (date && time) d.startsAt = zonedToUtc(date, time, (await getSettings()).business.timezone); // cafe local time, handles the Ramadan clock change
  else if (startsAt) d.startsAt = new Date(startsAt);
  return d;
};
content.get('/cuppings', people, wrap(async (_req, res) => {
  const rows = await prisma.cupping.findMany({ orderBy: { startsAt: 'desc' }, include: { bookings: true } });
  res.set('Cache-Control', 'no-store').json(rows.map((c) => ({ ...c, booked: c.bookings.filter((b) => !b.waitlist && ['booked', 'attended'].includes(b.status)).reduce((n, b) => n + b.guests, 0), waiting: c.bookings.filter((b) => b.waitlist && b.status === 'booked').length })));
}));
content.post('/cuppings', edit, wrap(async (req, res) => { const b = parse(cupSchema, req.body); if (await prisma.cupping.findUnique({ where: { slug: b.slug } })) throw conflict('That slug is already used', 'duplicate'); if (!b.startsAt && !(b.date && b.time)) throw bad('Choose a date and time', 'validation');
  const c = await prisma.cupping.create({ data: (await cupData(b)) as never }); await audit(req, 'cupping.create', 'cupping', c.id); res.status(201).json(c); }));
content.put('/cuppings/:id', edit, wrap(async (req, res) => { const b = parse(cupSchema.partial(), req.body); const c = await prisma.cupping.update({ where: { id: idOf(req) }, data: (await cupData(b)) as never }).catch(() => null); if (!c) throw notFound(); await audit(req, 'cupping.update', 'cupping', c.id); res.json(c); }));
content.delete('/cuppings/:id', edit, wrap(async (req, res) => { await prisma.cupping.delete({ where: { id: idOf(req) } }).catch(() => { throw notFound(); }); await audit(req, 'cupping.delete', 'cupping', idOf(req)); res.json({ ok: true }); }));
content.patch('/cupping-bookings/:id', people, wrap(async (req, res) => {
  const b = parse(z.object({ status: z.enum(['booked', 'cancelled', 'attended', 'no_show']).optional(), waitlist: z.boolean().optional() }), req.body);
  const r = await prisma.cuppingBooking.update({ where: { id: idOf(req) }, data: b }).catch(() => null); if (!r) throw notFound(); await audit(req, 'cupping-booking.update', 'cupping-booking', r.id, b); res.json(r);
}));

/* ================================================================== journal + FAQ */
const postSchema = z.object({ slug: slugSchema, title: lt, excerpt: lt, body: z.array(lt).min(1).max(30), quote: lt, img: imgName.default(''), author: z.string().trim().min(1).max(40), minutes: z.number().int().min(1).max(60), cat: lt, featured: z.boolean().default(false), published: z.boolean().default(true), publishedAt: z.string().optional() });
const postData = (b: Partial<z.infer<typeof postSchema>>) => { const { publishedAt, ...r } = b; const d: Record<string, unknown> = { ...r }; if (publishedAt) d.publishedAt = new Date(publishedAt); return d; };
content.get('/posts', edit, wrap(async (_req, res) => { res.set('Cache-Control', 'no-store').json(await prisma.post.findMany({ orderBy: { publishedAt: 'desc' } })); }));
content.post('/posts', edit, wrap(async (req, res) => {
  const b = parse(postSchema, req.body); if (await prisma.post.findUnique({ where: { slug: b.slug } })) throw conflict('That slug is already used', 'duplicate');
  if (b.featured) await prisma.post.updateMany({ data: { featured: false } });
  const p = await prisma.post.create({ data: postData(b) as never }); await audit(req, 'post.create', 'post', p.id); res.status(201).json(p);
}));
content.put('/posts/:id', edit, wrap(async (req, res) => {
  const b = parse(postSchema.partial(), req.body); if (b.featured) await prisma.post.updateMany({ where: { NOT: { id: idOf(req) } }, data: { featured: false } });
  const p = await prisma.post.update({ where: { id: idOf(req) }, data: postData(b) as never }).catch(() => null); if (!p) throw notFound(); await audit(req, 'post.update', 'post', p.id); res.json(p);
}));
content.delete('/posts/:id', edit, wrap(async (req, res) => { await prisma.post.delete({ where: { id: idOf(req) } }).catch(() => { throw notFound(); }); await audit(req, 'post.delete', 'post', idOf(req)); res.json({ ok: true }); }));

const faqSchema = z.object({ grp: z.enum(['order', 'pay', 'allergy', 'beans', 'club', 'privacy']), q: lt, a: lt, sort: z.number().int().min(0).max(999).default(0), active: z.boolean().default(true) });
content.get('/faq', edit, wrap(async (_req, res) => { res.set('Cache-Control', 'no-store').json(await prisma.faq.findMany({ orderBy: { sort: 'asc' } })); }));
content.post('/faq', edit, wrap(async (req, res) => { const b = parse(faqSchema, req.body); const f = await prisma.faq.create({ data: { ...b, q: b.q as object, a: b.a as object } }); await audit(req, 'faq.create', 'faq', f.id); res.status(201).json(f); }));
content.put('/faq/:id', edit, wrap(async (req, res) => { const b = parse(faqSchema.partial(), req.body); const f = await prisma.faq.update({ where: { id: idOf(req) }, data: { ...b, q: b.q as object | undefined, a: b.a as object | undefined } }).catch(() => null); if (!f) throw notFound(); res.json(f); }));
content.delete('/faq/:id', edit, wrap(async (req, res) => { await prisma.faq.delete({ where: { id: idOf(req) } }).catch(() => { throw notFound(); }); res.json({ ok: true }); }));

/* ================================================================== settings */
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const SETTING_SCHEMAS: Record<SettingKey, z.ZodTypeAny> = {
  business: z.object({ name: z.string().max(60), legalName: z.string().max(120), address: z.string().max(200), phone: z.string().max(30), whatsapp: z.string().regex(/^\d{8,15}$/), email: z.string().email().max(120), timezone: z.string().max(60).refine((t) => { try { new Intl.DateTimeFormat('en', { timeZone: t }); return true; } catch { return false; } }, 'timezone'), currency: z.string().max(5), vat: z.number().min(0).max(30),
    socials: z.object({ instagram: z.string().max(60), facebook: z.string().max(60), tiktok: z.string().max(60) }), nextRoast: lt }).partial(),
  hours: z.object({ days: z.record(z.string().regex(/^[0-6]$/), z.tuple([hhmm, hhmm])), lunch: z.object({ from: hhmm, to: hhmm, cutoff: hhmm }) }).partial(),
  ordering: z.object({ pickup: z.boolean(), delivery: z.boolean(), table: z.boolean(), whatsapp: z.boolean(), slotMinutes: z.number().int().refine((n) => [5, 10, 15, 20, 30].includes(n)), perSlot: z.number().int().min(1).max(50), leadMinutes: z.number().int().min(0).max(120), holdMinutes: z.number().int().min(5).max(120), cutoffBeforeClose: z.number().int().min(0).max(120), maxOpenPerPhone: z.number().int().min(1).max(10), noShowBlockAt: z.number().int().min(1).max(20),
    tableBooking: z.object({ maxPerSlot: z.number().int().min(1).max(20), minGuests: z.number().int().min(2).max(20), maxGuests: z.number().int().min(2).max(40), durationMin: z.number().int().min(30).max(300) }).partial() }).partial(),
  today: z.object({ sandwichOfDay: slugSchema, combo: z.object({ price: z.number().int().min(1).max(500), saves: z.number().int().min(0).max(100) }), kitchen: z.enum(['accepting', 'busy', 'paused']), busyMinutes: z.number().int().min(0).max(60), espresso: lt }).partial(),
  brand: z.object({ accent: z.string().regex(/^#[0-9a-fA-F]{6}$/), ink: z.string().regex(/^#[0-9a-fA-F]{6}$/), page: z.string().regex(/^#[0-9a-fA-F]{6}$/), languages: z.array(z.enum(['en', 'fr', 'ar'])).min(1), defaultLang: z.enum(['en', 'fr', 'ar']), displayCurrency: z.string().max(5) }).partial(),
  legal: z.object({ updated: z.string().max(40), cookieBanner: z.boolean(), dataRequestDays: z.number().int().min(1).max(90) }).partial(),
};
content.get('/settings', requireAuth([...ROLES.today]), wrap(async (_req, res) => { res.set('Cache-Control', 'no-store').json(await getSettings()); }));
content.put('/settings/:key', requireAuth([...ROLES.today]), wrap(async (req, res) => {
  const key = String(req.params.key) as SettingKey;
  if (!SETTING_KEYS.includes(key)) throw notFound('Unknown setting group');
  // Baristas may only change the kitchen status on the Today screen.
  if (req.user!.role === 'barista' && !(key === 'today')) throw forbidden('Your role cannot change this');
  const b = parse(SETTING_SCHEMAS[key], req.body) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const cur = (await getSettings())[key] as Record<string, unknown>;
  const next = { ...cur, ...b } as Record<string, unknown>;
  if (key === 'hours' && b.days) next.days = { ...(cur.days as object), ...b.days };
  if (key === 'ordering' && b.tableBooking) next.tableBooking = { ...(cur.tableBooking as object), ...b.tableBooking };
  if (key === 'business' && b.socials) next.socials = { ...(cur.socials as object), ...b.socials };
  await putSetting(key, next); await audit(req, 'settings.update', 'settings', key, b);
  res.json((await getSettings())[key]);
}));

/* ================================================================== staff + audit */
const owner = requireAuth([...ROLES.staff]);
content.get('/staff', owner, wrap(async (_req, res) => { const rows = await prisma.staffUser.findMany({ orderBy: { createdAt: 'asc' } }); res.json(rows.map((u) => ({ id: u.id, email: u.email, name: u.name, role: u.role, active: u.active, totpEnabled: u.totpEnabled, lastLoginAt: u.lastLoginAt, locked: !!u.lockedUntil && u.lockedUntil > new Date() }))); }));
content.post('/staff', owner, wrap(async (req, res) => {
  const b = parse(z.object({ email: z.string().trim().toLowerCase().email().max(120), name: z.string().trim().min(1).max(60), role: z.enum(['manager', 'barista', 'server', 'owner']), password: z.string().max(200) }), req.body);
  const problem = passwordProblems(b.password); if (problem) throw bad(problem, 'weak_password');
  if (await prisma.staffUser.findUnique({ where: { email: b.email } })) throw conflict('That email is already a staff member', 'duplicate');
  const u = await prisma.staffUser.create({ data: { email: b.email, name: b.name, role: b.role, passwordHash: await hashPassword(b.password) } }); await audit(req, 'staff.create', 'staff', u.id, { email: u.email, role: u.role });
  res.status(201).json({ id: u.id });
}));
content.patch('/staff/:id', owner, wrap(async (req, res) => {
  const b = parse(z.object({ role: z.enum(['manager', 'barista', 'server', 'owner']).optional(), active: z.boolean().optional(), name: z.string().trim().min(1).max(60).optional(), password: z.string().max(200).optional(), unlock: z.boolean().optional() }), req.body);
  const id = idOf(req);
  if (id === req.user!.id && (b.active === false || (b.role && b.role !== 'owner'))) throw conflict('You cannot lock yourself out. Ask another owner.', 'self');
  const data: Record<string, unknown> = {};
  if (b.role) data.role = b.role; if (b.active !== undefined) data.active = b.active; if (b.name) data.name = b.name;
  if (b.unlock) { data.lockedUntil = null; data.failedLogins = 0; }
  if (b.password) { const pr = passwordProblems(b.password); if (pr) throw bad(pr, 'weak_password'); data.passwordHash = await hashPassword(b.password); }
  if (data.role && data.role !== 'owner') { const owners = await prisma.staffUser.count({ where: { role: 'owner', active: true, NOT: { id } } }); if (owners === 0) throw conflict('There must be at least one active owner', 'last_owner'); }
  const u = await prisma.staffUser.update({ where: { id }, data }).catch(() => null); if (!u) throw notFound();
  if (b.active === false || b.password || b.role) await prisma.session.deleteMany({ where: { userId: id } });
  await audit(req, 'staff.update', 'staff', id, { ...b, password: b.password ? '***' : undefined }); res.json({ ok: true });
}));
content.delete('/staff/:id', owner, wrap(async (req, res) => {
  const id = idOf(req); if (id === req.user!.id) throw conflict('You cannot delete yourself', 'self');
  const u = await prisma.staffUser.findUnique({ where: { id } }); if (!u) throw notFound();
  if (u.role === 'owner' && (await prisma.staffUser.count({ where: { role: 'owner', active: true, NOT: { id } } })) === 0) throw conflict('There must be at least one active owner', 'last_owner');
  await prisma.staffUser.delete({ where: { id } }); await audit(req, 'staff.delete', 'staff', id, { email: u.email }); res.json({ ok: true });
}));
content.get('/audit', owner, wrap(async (_req, res) => { res.json(await prisma.auditLog.findMany({ orderBy: { at: 'desc' }, take: 200 })); }));

/* ================================================================== media (menu photos, converted to WebP) */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 }, fileFilter: (_r, f, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(f.mimetype)) });
content.post('/media', edit, upload.single('file'), wrap(async (req, res) => {
  if (!req.file) throw bad('Upload a JPG, PNG or WebP image up to 8 MB', 'bad_file');
  const meta = await sharp(req.file.buffer).metadata().catch(() => null);
  if (!meta?.width || !meta.height || meta.width < 600) throw bad('The image must be at least 600 px wide', 'too_small');
  const id = randomToken(9).replace(/[^a-zA-Z0-9]/g, 'x');
  fs.mkdirSync(env.uploads, { recursive: true });
  for (const w of [480, 960, 1440]) if (w <= Math.max(meta.width, 480)) await sharp(req.file.buffer).rotate().resize({ width: Math.min(w, meta.width), withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(env.uploads, `${id}-${w}.webp`)); // EXIF is dropped by default
  await audit(req, 'media.upload', 'media', id);
  res.status(201).json({ name: `u:${id}`, widths: [480, 960, 1440].filter((w) => w <= Math.max(meta.width!, 480)), w: meta.width, h: meta.height });
}));
export { csv };
