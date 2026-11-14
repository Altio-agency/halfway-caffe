import { Router } from 'express';
import { z } from 'zod';
import QRCode from 'qrcode';
import { prisma } from '../db.js';
import { env } from '../env.js';
import { COOKIE, ROLES, attemptLogin, audit, checkPassword, createSession, failTotp, hashPassword, makeTicket, newTotpSecret, otpauthUrl, passwordProblems, readTicket, requireAuth, verifyTotp, verifyTotpOnce } from '../auth.js';
import { HttpError, bad, conflict, csvCell, forbidden, hashIp, notFound, parse, phoneSchema, sha256 } from '../lib/util.js';
import { getSettings } from '../lib/settings.js';
import { dayString, offsetMinutes, tzParts, zonedToUtc } from '../lib/time.js';
import { subscribe } from '../lib/bus.js';
import { limits } from '../security.js';
import { TRANSITIONS, changeStatus } from '../services/orders.js';
import { wrap } from './public.js';

export const ops = Router();

/* ================================================================== auth */
const userView = (u: { id: string; email: string; name: string; role: string; totpEnabled: boolean }) => ({ id: u.id, email: u.email, name: u.name, role: u.role, totpEnabled: u.totpEnabled });

ops.post('/auth/login', limits.login, wrap(async (req, res) => {
  const b = parse(z.object({ email: z.string().trim().email().max(120), password: z.string().min(1).max(200) }), req.body);
  const user = await attemptLogin(b.email, b.password);
  if (user.totpEnabled) return void res.json({ needTotp: true, ticket: makeTicket(user.id) });
  await prisma.staffUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const csrf = await createSession(res, user.id, req);
  await prisma.auditLog.create({ data: { actorId: user.id, actorEmail: user.email, action: 'login', entity: 'session', ip: req.ip } });
  res.json({ user: userView(user), csrf });
}));

ops.post('/auth/totp', limits.login, wrap(async (req, res) => {
  const b = parse(z.object({ ticket: z.string().max(300), code: z.string().regex(/^\d{6}$/) }), req.body);
  const id = readTicket(b.ticket);
  if (!id) throw new HttpError(401, 'Your sign-in expired. Start again.', 'ticket_expired');
  const user = await prisma.staffUser.findUnique({ where: { id } });
  if (!user || !user.active || !user.totpSecret) throw new HttpError(401, 'Sign in again', 'bad_credentials');
  if (user.lockedUntil && user.lockedUntil > new Date()) throw new HttpError(423, 'Too many attempts. Try again in a few minutes.', 'locked');
  if (!verifyTotpOnce(user.id, user.totpSecret, b.code)) { await failTotp(user.id); throw new HttpError(401, 'That code is not right', 'bad_code'); }
  await prisma.staffUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date(), failedLogins: 0 } });
  const csrf = await createSession(res, user.id, req);
  await prisma.auditLog.create({ data: { actorId: user.id, actorEmail: user.email, action: 'login', entity: 'session', detail: { totp: true }, ip: req.ip } });
  res.json({ user: userView(user), csrf });
}));

ops.post('/auth/logout', requireAuth(), wrap(async (req, res) => {
  await prisma.session.deleteMany({ where: { id: req.sid } });
  res.clearCookie(COOKIE, { path: '/' }); res.json({ ok: true });
}));

ops.get('/me', requireAuth(), wrap(async (req, res) => { res.set('Cache-Control', 'no-store').json({ user: req.user, csrf: req.csrf, utcOffset: offsetMinutes(new Date(), (await getSettings()).business.timezone) }); }));

ops.post('/me/password', requireAuth(), wrap(async (req, res) => {
  const b = parse(z.object({ current: z.string().max(200), next: z.string().max(200) }), req.body);
  const u = await prisma.staffUser.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await checkPassword(u.passwordHash, b.current))) throw new HttpError(401, 'Your current password is wrong', 'bad_credentials');
  const problem = passwordProblems(b.next); if (problem) throw bad(problem, 'weak_password');
  await prisma.staffUser.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(b.next) } });
  await prisma.session.deleteMany({ where: { userId: u.id, NOT: { id: req.sid } } }); // sign out every other device
  await audit(req, 'password.change', 'staff', u.id);
  res.json({ ok: true });
}));

ops.post('/me/2fa/setup', requireAuth(), wrap(async (req, res) => {
  const secret = newTotpSecret();
  await prisma.staffUser.update({ where: { id: req.user!.id }, data: { totpSecret: secret, totpEnabled: false } });
  const url = otpauthUrl(req.user!.email, secret);
  res.json({ secret, otpauth: url, qr: await QRCode.toDataURL(url, { margin: 1, width: 220 }) });
}));
ops.post('/me/2fa/enable', requireAuth(), wrap(async (req, res) => {
  const b = parse(z.object({ code: z.string().regex(/^\d{6}$/) }), req.body);
  const u = await prisma.staffUser.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!u.totpSecret || !verifyTotp(u.totpSecret, b.code)) throw bad('That code is not right', 'bad_code');
  await prisma.staffUser.update({ where: { id: u.id }, data: { totpEnabled: true } });
  await audit(req, '2fa.enable', 'staff', u.id); res.json({ ok: true });
}));
ops.post('/me/2fa/disable', requireAuth(), wrap(async (req, res) => {
  const b = parse(z.object({ password: z.string().max(200) }), req.body);
  const u = await prisma.staffUser.findUniqueOrThrow({ where: { id: req.user!.id } });
  if (!(await checkPassword(u.passwordHash, b.password))) throw new HttpError(401, 'Your password is wrong', 'bad_credentials');
  await prisma.staffUser.update({ where: { id: u.id }, data: { totpEnabled: false, totpSecret: null } });
  await audit(req, '2fa.disable', 'staff', u.id); res.json({ ok: true });
}));

/* ================================================================== orders */
const orderView = (o: Awaited<ReturnType<typeof prisma.order.findFirst>> & { lines?: unknown[]; events?: unknown[] }) => o;

ops.get('/orders/stream', requireAuth([...ROLES.orders]), (req, res) => { if (subscribe('admin', res, req.ip ?? '', true)) res.write('event: hello\ndata: {}\n\n'); });

ops.get('/orders', requireAuth([...ROLES.orders]), wrap(async (req, res) => {
  const q = parse(z.object({ status: z.string().max(200).optional(), type: z.enum(['pickup', 'delivery', 'table']).optional(), q: z.string().max(60).optional(), day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), limit: z.coerce.number().int().min(1).max(500).default(200) }), req.query);
  const s = await getSettings(); const tz = s.business.timezone;
  const where: Record<string, unknown> = {};
  if (q.status) where.status = { in: q.status.split(',') };
  if (q.type) where.type = q.type;
  if (q.q) where.OR = [{ code: { contains: q.q } }, { name: { contains: q.q } }, { phone: { contains: q.q.replace(/\s/g, '') } }];
  const dayStr = q.day ?? dayString(0, tz).date;
  if (!q.q && !q.status) where.slotStart = { gte: zonedToUtc(dayStr, '00:00', tz), lt: new Date(zonedToUtc(dayStr, '00:00', tz).getTime() + 86_400_000) };
  const rows = await prisma.order.findMany({ where, orderBy: { slotStart: 'asc' }, take: q.limit, include: { lines: true } });
  res.set('Cache-Control', 'no-store').json(rows);
}));

ops.get('/orders/export.csv', requireAuth([...ROLES.settings]), wrap(async (req, res) => {
  const rows = await prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 5000, include: { lines: true } });
  const head = ['code', 'created', 'slot', 'type', 'status', 'name', 'phone', 'total', 'pay', 'items'];
  const out = [head.join(',')].concat(rows.map((o) => [o.code, o.createdAt.toISOString(), o.slotStart.toISOString(), o.type, o.status, o.name, o.phone, o.total, o.payMethod, o.lines.map((l) => `${l.qty}x ${(l.name as { en: string }).en}`).join('; ')].map(csvCell).join(',')));
  await audit(req, 'export', 'orders', undefined, { rows: rows.length });
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="orders.csv"' }).send('﻿' + out.join('\r\n'));
}));

ops.get('/orders/:id', requireAuth([...ROLES.orders]), wrap(async (req, res) => {
  const o = await prisma.order.findUnique({ where: { id: String(req.params.id) }, include: { lines: true, events: { orderBy: { at: 'asc' } } } });
  if (!o) throw notFound('Order not found'); res.json(orderView(o));
}));

ops.post('/orders/:id/status', requireAuth([...ROLES.orders]), wrap(async (req, res) => {
  const b = parse(z.object({ to: z.enum(['accepted', 'preparing', 'ready', 'out', 'collected', 'cancelled', 'rejected', 'no_show']), reason: z.string().trim().max(200).optional() }), req.body);
  const r = await changeStatus(String(req.params.id), b.to, req.user!.email, b.reason);
  await audit(req, `order.${b.to}`, 'order', r.order.id, { code: r.order.code });
  res.json({ ok: true, status: r.order.status, stamps: r.stamps, next: TRANSITIONS[r.order.status] });
}));

/* ================================================================== dashboard */
ops.get('/dashboard', requireAuth([...ROLES.orders]), wrap(async (_req, res) => {
  const s = await getSettings(); const tz = s.business.timezone;
  const { date } = dayString(0, tz);
  const start = zonedToUtc(date, '00:00', tz), end = new Date(start.getTime() + 86_400_000);
  const [orders, lowItems, members, newMsgs, openReq, bookings, soon] = await Promise.all([
    prisma.order.findMany({ where: { slotStart: { gte: start, lt: end } }, include: { events: true } }),
    prisma.item.findMany({ where: { available: true, stock: { not: null, lte: 6 } }, orderBy: { stock: 'asc' }, take: 6, select: { slug: true, name: true, stock: true } }),
    prisma.clubMember.count(),
    prisma.contactMessage.count({ where: { status: 'new' } }),
    prisma.dataRequest.count({ where: { status: { in: ['open', 'verified'] } } }),
    prisma.tableBooking.count({ where: { date, status: 'booked' } }),
    prisma.order.findMany({ where: { slotStart: { gte: new Date() }, status: { in: ['received', 'accepted', 'preparing', 'ready'] } }, orderBy: { slotStart: 'asc' }, take: 5 }),
  ]);
  const live = orders.filter((o) => !['cancelled', 'rejected'].includes(o.status));
  const revenue = orders.filter((o) => o.status === 'collected').reduce((n, o) => n + o.total, 0);
  const prepTimes = orders.map((o) => { const a = o.events.find((e) => e.toStatus === 'received'), b = o.events.find((e) => e.toStatus === 'ready'); return a && b ? (b.at.getTime() - a.at.getTime()) / 60_000 : null; }).filter((x): x is number => x !== null);
  const hourly = Array.from({ length: 24 }, () => 0);
  for (const o of live) hourly[tzParts(o.slotStart, tz).hh]++;
  const by = (st: string) => orders.filter((o) => o.status === st).length;
  res.set('Cache-Control', 'no-store').json({
    date, ordersToday: live.length, revenue, avgPrep: prepTimes.length ? Math.round((prepTimes.reduce((a, b) => a + b, 0) / prepTimes.length) * 10) / 10 : null,
    open: { received: by('received'), accepted: by('accepted'), preparing: by('preparing'), ready: by('ready'), out: by('out') }, hourly, lowStock: lowItems, members, newMessages: newMsgs, openRequests: openReq, tableBookings: bookings,
    nextPickups: soon.map((o) => ({ id: o.id, code: o.code, name: o.name, slotStart: o.slotStart, status: o.status, type: o.type })), kitchen: s.today.kitchen,
  });
}));

/* ================================================================== bookings, club, gifts, inbox */
ops.get('/table-bookings', requireAuth([...ROLES.people]), wrap(async (req, res) => {
  const q = parse(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }), req.query);
  const date = q.date ?? dayString(0, (await getSettings()).business.timezone).date;
  res.json({ date, rows: await prisma.tableBooking.findMany({ where: { date }, orderBy: { time: 'asc' } }) });
}));
ops.patch('/table-bookings/:id', requireAuth([...ROLES.people]), wrap(async (req, res) => {
  const b = parse(z.object({ status: z.enum(['booked', 'arrived', 'cancelled', 'no_show']).optional(), tableId: z.string().max(40).nullable().optional() }), req.body);
  const r = await prisma.tableBooking.update({ where: { id: String(req.params.id) }, data: b }).catch(() => null);
  if (!r) throw notFound(); await audit(req, 'booking.update', 'table-booking', r.id, b); res.json(r);
}));

ops.get('/members', requireAuth([...ROLES.people]), wrap(async (req, res) => {
  const q = parse(z.object({ q: z.string().max(40).optional() }), req.query);
  const rows = await prisma.clubMember.findMany({ where: q.q ? { customer: { OR: [{ phone: { contains: q.q.replace(/\s/g, '') } }, { name: { contains: q.q } }] } } : {}, include: { customer: true }, orderBy: { createdAt: 'desc' }, take: 300 });
  const total = await prisma.clubMember.count();
  const redeemed = (await prisma.clubMember.aggregate({ _sum: { redeemed: true } }))._sum.redeemed ?? 0;
  res.json({ total, redeemed, rows: rows.map((m) => ({ id: m.id, phone: m.customer.phone, name: m.customer.name, stamps: m.stamps, redeemed: m.redeemed, since: m.createdAt, noShows: m.customer.noShows, blocked: m.customer.blocked, customerId: m.customerId })) });
}));
ops.post('/members/:id/stamps', requireAuth([...ROLES.people]), wrap(async (req, res) => {
  const b = parse(z.object({ delta: z.number().int().min(-8).max(8).refine((n) => n !== 0), reason: z.string().trim().min(2).max(100) }), req.body);
  const m = await prisma.$transaction(async (tx) => {
    const cur = await tx.clubMember.findUnique({ where: { id: String(req.params.id) } });
    if (!cur) throw notFound('Member not found');
    if (cur.stamps + b.delta < 0) throw conflict('Stamps cannot go below zero', 'bad_stamps');
    await tx.stampEvent.create({ data: { memberId: cur.id, delta: b.delta, actor: req.user!.email, reason: b.reason } });
    return tx.clubMember.update({ where: { id: cur.id }, data: { stamps: { increment: b.delta } } });
  });
  await audit(req, 'stamps.adjust', 'member', m.id, b); res.json({ stamps: m.stamps });
}));
ops.post('/members/:id/redeem', requireAuth([...ROLES.orders]), wrap(async (req, res) => {
  const m = await prisma.$transaction(async (tx) => {
    const cur = await tx.clubMember.findUnique({ where: { id: String(req.params.id) } });
    if (!cur) throw notFound('Member not found');
    if (cur.stamps < 8) throw conflict('This member has fewer than 8 stamps', 'not_enough_stamps');
    await tx.stampEvent.create({ data: { memberId: cur.id, delta: -8, actor: req.user!.email, reason: 'free drink redeemed' } });
    return tx.clubMember.update({ where: { id: cur.id }, data: { stamps: { decrement: 8 }, redeemed: { increment: 1 } } });
  });
  await audit(req, 'stamps.redeem', 'member', m.id); res.json({ stamps: m.stamps, redeemed: m.redeemed });
}));
ops.patch('/customers/:id', requireAuth([...ROLES.people]), wrap(async (req, res) => {
  const b = parse(z.object({ blocked: z.boolean().optional(), noShows: z.number().int().min(0).max(50).optional() }), req.body);
  const c = await prisma.customer.update({ where: { id: String(req.params.id) }, data: b }).catch(() => null);
  if (!c) throw notFound(); await audit(req, 'customer.update', 'customer', c.id, b); res.json({ ok: true });
}));

ops.get('/gift-cards', requireAuth([...ROLES.people]), wrap(async (_req, res) => { res.json(await prisma.giftCard.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })); }));
ops.patch('/gift-cards/:id', requireAuth([...ROLES.people]), wrap(async (req, res) => {
  const b = parse(z.object({ paid: z.boolean().optional(), redeemed: z.boolean().optional() }), req.body);
  const data: Record<string, unknown> = {};
  if (b.paid !== undefined) data.paidAt = b.paid ? new Date() : null;
  if (b.redeemed !== undefined) data.redeemedAt = b.redeemed ? new Date() : null;
  const g = await prisma.giftCard.findUnique({ where: { id: String(req.params.id) } });
  if (!g) throw notFound();
  if (b.redeemed && !g.paidAt && !data.paidAt) throw conflict('Mark the card as paid before redeeming it', 'unpaid');
  const r = await prisma.giftCard.update({ where: { id: g.id }, data }); await audit(req, 'giftcard.update', 'giftcard', g.id, b); res.json(r);
}));

ops.get('/messages', requireAuth([...ROLES.people]), wrap(async (_req, res) => { res.json(await prisma.contactMessage.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })); }));
ops.patch('/messages/:id', requireAuth([...ROLES.people]), wrap(async (req, res) => {
  const b = parse(z.object({ status: z.enum(['new', 'answered', 'spam']) }), req.body);
  const r = await prisma.contactMessage.update({ where: { id: String(req.params.id) }, data: b }).catch(() => null); if (!r) throw notFound(); res.json(r);
}));
ops.get('/subscribers', requireAuth([...ROLES.people]), wrap(async (_req, res) => { res.json(await prisma.subscriber.findMany({ orderBy: { createdAt: 'desc' }, take: 1000 })); }));

/* ---- privacy: data requests + consent log */
ops.get('/data-requests', requireAuth([...ROLES.settings]), wrap(async (_req, res) => { res.json(await prisma.dataRequest.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })); }));
ops.patch('/data-requests/:id', requireAuth([...ROLES.settings]), wrap(async (req, res) => {
  const b = parse(z.object({ status: z.enum(['open', 'verified', 'done', 'rejected']) }), req.body);
  const r = await prisma.dataRequest.update({ where: { id: String(req.params.id) }, data: b }).catch(() => null); if (!r) throw notFound();
  await audit(req, 'datarequest.update', 'data-request', r.id, b); res.json(r);
}));
/** Carries out an export or a delete request after the owner has verified identity by WhatsApp. */
ops.post('/data-requests/:id/execute', requireAuth([...ROLES.staff]), wrap(async (req, res) => {
  const r = await prisma.dataRequest.findUnique({ where: { id: String(req.params.id) } });
  if (!r) throw notFound();
  if (r.status !== 'verified') throw conflict('Verify the identity first (set status to verified)', 'not_verified');
  const c = await prisma.customer.findUnique({ where: { phone: r.phone }, include: { member: { include: { events: true } }, orders: { include: { lines: true } } } });
  if (r.kind === 'export') {
    await prisma.dataRequest.update({ where: { id: r.id }, data: { status: 'done' } }); await audit(req, 'datarequest.export', 'data-request', r.id);
    return void res.json({ export: c ?? { note: 'No data found for this number' } });
  }
  if (r.kind === 'del' || r.kind === 'object') {
    if (c) {
      if (r.kind === 'object') await prisma.clubMember.deleteMany({ where: { customerId: c.id } });
      else {
        await prisma.clubMember.deleteMany({ where: { customerId: c.id } });
        // order records are kept for accounting but anonymised
        await prisma.order.updateMany({ where: { customerId: c.id }, data: { name: 'Deleted', phone: '+212000000000', note: null, address: null } });
        await prisma.customer.update({ where: { id: c.id }, data: { phone: `deleted-${sha256(c.id).slice(0, 12)}`, name: null, email: null } });
      }
    }
    await prisma.dataRequest.update({ where: { id: r.id }, data: { status: 'done' } }); await audit(req, `datarequest.${r.kind}`, 'data-request', r.id);
    return void res.json({ ok: true });
  }
  throw bad('Corrections are done by hand in Club members / Orders, then mark the request as done', 'manual');
}));
ops.get('/consent-log', requireAuth([...ROLES.settings]), wrap(async (_req, res) => {
  const [rows, total, analytics, maps] = await Promise.all([prisma.consentLog.findMany({ orderBy: { at: 'desc' }, take: 100 }), prisma.consentLog.count(), prisma.consentLog.count({ where: { analytics: true } }), prisma.consentLog.count({ where: { maps: true } })]);
  res.json({ total, analytics, maps, rows: rows.map((r) => ({ id: r.id, analytics: r.analytics, maps: r.maps, at: r.at, who: r.anonId.slice(0, 6) })) });
}));

/* ================================================================== tables + QR */
ops.get('/tables', requireAuth([...ROLES.people]), wrap(async (_req, res) => { res.json(await prisma.diningTable.findMany({ orderBy: { label: 'asc' } })); }));
ops.post('/tables', requireAuth([...ROLES.people]), wrap(async (req, res) => {
  const b = parse(z.object({ label: z.string().trim().min(1).max(6), seats: z.number().int().min(1).max(30).default(4), area: z.enum(['inside', 'terrace']).default('inside') }), req.body);
  if (await prisma.diningTable.findUnique({ where: { label: b.label } })) throw conflict('That table number exists', 'duplicate');
  const t = await prisma.diningTable.create({ data: { ...b, qrToken: sha256(b.label + Date.now()).slice(0, 16) } }); await audit(req, 'table.create', 'table', t.id); res.status(201).json(t);
}));
ops.delete('/tables/:id', requireAuth([...ROLES.people]), wrap(async (req, res) => { await prisma.diningTable.delete({ where: { id: String(req.params.id) } }).catch(() => { throw notFound(); }); await audit(req, 'table.delete', 'table', String(req.params.id)); res.json({ ok: true }); }));
ops.get('/tables/:id/qr', requireAuth([...ROLES.people]), wrap(async (req, res) => {
  const t = await prisma.diningTable.findUnique({ where: { id: String(req.params.id) } }); if (!t) throw notFound();
  const url = `${env.siteOrigin}/en/menu/?table=${encodeURIComponent(t.label)}`;
  res.json({ url, svg: await QRCode.toString(url, { type: 'svg', margin: 1, width: 240 }) });
}));

export { forbidden, phoneSchema, hashIp };
