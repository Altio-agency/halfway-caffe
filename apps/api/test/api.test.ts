import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/db.js';
import { totpAt } from '../src/auth.js';
import { clearSettingsCache } from '../src/lib/settings.js';

const app = createApp();
const api = (p: string) => `/api/public${p}`;
const adm = (p: string) => `/api/admin${p}`;
let phoneSeq = 100000;
const phone = () => `06${String(++phoneSeq).padStart(8, '0')}`; // 06xxxxxxxx, always a valid Moroccan mobile

async function firstSlot(day = 1, type = 'pickup', skip = 0) {
  const r = await request(app).get(api(`/slots?type=${type}&day=${day}`)).expect(200);
  const free = r.body.slots.filter((s: { left: number }) => s.left > 0);
  expect(free.length).toBeGreaterThan(skip);
  return free[skip] as { ts: string; label: string; left: number };
}
const baseOrder = (slot: string, over: Record<string, unknown> = {}) => ({ type: 'pickup', slot, name: 'Test Customer', phone: phone(), wantStamp: true, lang: 'en', lines: [{ kind: 'menu', item: 'espresso', qty: 1 }], ...over });

async function login(email: string, password: string) {
  const agent = request.agent(app);
  const r = await agent.post(adm('/auth/login')).send({ email, password }).expect(200);
  return { agent, csrf: r.body.csrf as string, body: r.body };
}
const owner = async () => login('owner@test.example', 'Owner-Passw0rd-Test');
const post = (a: { agent: ReturnType<typeof request.agent>; csrf: string }, url: string, body: unknown = {}) => a.agent.post(adm(url)).set('X-CSRF-Token', a.csrf).send(body as object);
const put = (a: { agent: ReturnType<typeof request.agent>; csrf: string }, url: string, body: unknown) => a.agent.put(adm(url)).set('X-CSRF-Token', a.csrf).send(body as object);
const patch = (a: { agent: ReturnType<typeof request.agent>; csrf: string }, url: string, body: unknown) => a.agent.patch(adm(url)).set('X-CSRF-Token', a.csrf).send(body as object);
const del = (a: { agent: ReturnType<typeof request.agent>; csrf: string }, url: string) => a.agent.delete(adm(url)).set('X-CSRF-Token', a.csrf);

beforeAll(async () => { clearSettingsCache(); });

/* ================================================================== public content + SEO + headers */
describe('public content, SEO and headers', () => {
  it('serves the menu with options, stock and today settings', async () => {
    const r = await request(app).get(api('/menu')).expect(200);
    expect(r.body.items.length).toBe(20);
    expect(r.body.items.find((i: { id: string }) => i.id === 'honey-latte').soldOut).toBe(true);
    expect(r.body.sizes.map((s: { id: string }) => s.id)).toEqual(['small', 'regular', 'large']);
    expect(r.body.today.combo.price).toBe(62);
  });
  it('serves beans, events, journal, FAQ and site settings', async () => {
    expect((await request(app).get(api('/beans')).expect(200)).body).toHaveLength(4);
    const c = (await request(app).get(api('/cuppings')).expect(200)).body;
    expect(c).toHaveLength(3); expect(c[0].left).toBeLessThanOrEqual(c[0].seats);
    expect((await request(app).get(api('/journal')).expect(200)).body[0].featured).toBe(true);
    expect((await request(app).get(api('/faq')).expect(200)).body.length).toBe(15);
    const s = (await request(app).get(api('/site')).expect(200)).body;
    expect(s.business.timezone).toBe('Africa/Casablanca'); expect(s.zones).toHaveLength(3);
    expect([0, 60]).toContain(s.business.utcOffset); // lets browsers with outdated time-zone data show the right cafe time
    expect(JSON.stringify(s)).not.toMatch(/passwordHash|secret/i);
  });
  it('generates a sitemap with hreflang alternates and keeps private pages out of robots', async () => {
    const x = (await request(app).get('/sitemap.xml').expect(200)).text;
    expect(x).toContain('hreflang="ar"'); expect(x).toContain('/en/beans/guji/'); expect(x).toContain('/fr/journal/'); expect(x).not.toContain('/checkout/'); expect(x).not.toContain('/admin');
    const r = (await request(app).get('/robots.txt').expect(200)).text;
    expect(r).toContain('Disallow: /admin/'); expect(r).toContain('Sitemap:');
  });
  it('sets security headers and never exposes the framework', async () => {
    const r = await request(app).get(api('/menu')).expect(200);
    expect(r.headers['content-security-policy']).toContain("default-src 'self'"); expect(r.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(r.headers['x-content-type-options']).toBe('nosniff'); expect(r.headers['x-powered-by']).toBeUndefined(); expect(r.headers['referrer-policy']).toBeDefined();
    expect(r.headers['x-robots-tag']).toContain('noindex');
  });
  it('returns JSON errors without stack traces', async () => {
    const r = await request(app).get('/api/nope').expect(404);
    expect(r.body.error.code).toBe('not_found'); expect(JSON.stringify(r.body)).not.toMatch(/at \w+|node_modules|prisma/i);
    const bad = await request(app).post(api('/orders')).set('Content-Type', 'application/json').send('{broken').expect(400);
    expect(bad.body.error.code).toBe('bad_json');
  });
});

/* ================================================================== slots and orders */
describe('slots and ordering', () => {
  it('lists tomorrow slots at full capacity and rejects bad queries', async () => {
    const r = await request(app).get(api('/slots?type=pickup&day=1')).expect(200);
    expect(r.body.open).toBe(true); expect(r.body.slots[0].left).toBe(6);
    await request(app).get(api('/slots?type=nope')).expect(400);
    await request(app).get(api('/slots?day=9')).expect(400);
  });

  it('creates an order, prices it on the server and hides personal data from the public view', async () => {
    const slot = await firstSlot(1);
    const body = baseOrder(slot.ts, { name: 'Sara Benali', lines: [{ kind: 'menu', item: 'flat-white', qty: 2, milk: 'oat', unit: 1, price: 1, total: 1 }], total: 1, note: '<script>alert(1)</script>' });
    const r = await request(app).post(api('/orders')).send(body).expect(201);
    expect(r.body.total).toBe(2 * (28 + 4 + 3)); // flat white 28 + regular 4 + oat 3, twice. Client prices were ignored.
    expect(r.body.code).toMatch(/^A\d+$/);
    const view = (await request(app).get(api(`/orders/${r.body.ref}`)).expect(200)).body;
    expect(view.name).toBe('Sara'); expect(view.phone).toMatch(/•/); expect(JSON.stringify(view)).not.toContain(body.phone.slice(-6));
    const after = (await request(app).get(api('/slots?type=pickup&day=1')).expect(200)).body.slots.find((s: { ts: string }) => s.ts === slot.ts);
    expect(after.left).toBe(5);
    await request(app).get(api('/orders/not-a-real-ref')).expect(404); // order links are unguessable, ids are not enumerable
  });

  it('rejects invalid, tampered and unavailable orders', async () => {
    const slot = await firstSlot(1, 'pickup', 3);
    const post_ = (o: object) => request(app).post(api('/orders')).send(o);
    expect((await post_(baseOrder(slot.ts, { phone: '12345' })).expect(400)).body.error.code).toBe('validation');
    expect((await post_(baseOrder(slot.ts, { hp: 'bot' })).expect(400)).body.error.code).toBe('spam');
    expect((await post_(baseOrder(slot.ts, { lines: [{ kind: 'menu', item: 'does-not-exist', qty: 1 }] })).expect(400)).body.error.code).toBe('unavailable');
    expect((await post_(baseOrder(slot.ts, { lines: [{ kind: 'menu', item: 'honey-latte', qty: 1 }] })).expect(409)).body.error.code).toBe('sold_out');
    expect((await post_(baseOrder(slot.ts, { lines: [{ kind: 'menu', item: 'flat-white', qty: 1, size: 'huge' }] })).expect(400)).body.error.code).toBe('bad_option');
    expect((await post_(baseOrder(slot.ts, { lines: [{ kind: 'menu', item: 'croissant', qty: 1, milk: 'oat' }] })).expect(400)).body.error.code).toBe('bad_option');
    expect((await post_(baseOrder(slot.ts, { lines: [{ kind: 'menu', item: 'espresso', qty: 99 }] })).expect(400)).body.error.code).toBe('validation');
    expect((await post_(baseOrder('2020-01-01T10:00:00.000Z')).expect(400)).body.error.code).toBe('bad_slot');
    expect((await post_(baseOrder(new Date(Date.parse(slot.ts) + 60_000).toISOString())).expect(400)).body.error.code).toBe('bad_slot'); // not on the slot grid
    expect((await post_(baseOrder(slot.ts, { type: 'delivery' })).expect(400)).body.error.code).toBe('bad_zone');
    expect((await post_(baseOrder(slot.ts, { type: 'delivery', zone: 'center', address: 'Rue de Fès 14' })).expect(400)).body.error.code).toBe('below_min');
    expect((await post_(baseOrder(slot.ts, { type: 'table' })).expect(400)).body.error.code).toBe('bad_table');
    expect((await post_(baseOrder(slot.ts, { promo: 'NOPE' })).expect(400)).body.error.code).toBe('bad_promo');
  });

  it('applies promo codes and delivery fees correctly', async () => {
    const slot = await firstSlot(1, 'delivery');
    const r = await request(app).post(api('/orders')).send(baseOrder(slot.ts, { type: 'delivery', zone: 'malabata', address: 'Rue Moussa Ibn Nousair 3', promo: 'halfway10', lines: [{ kind: 'menu', item: 'chermoula', qty: 2 }] })).expect(201);
    expect(r.body.total).toBe(104 - 10 + 15); // 2 x 52, -10% (rounded), + 15 fee
  });

  it('never oversells a slot: 10 parallel orders for one slot give exactly 6 successes', async () => {
    const slot = await firstSlot(2, 'pickup', 5);
    const results = await Promise.all(Array.from({ length: 10 }, () => request(app).post(api('/orders')).send(baseOrder(slot.ts))));
    const ok = results.filter((r) => r.status === 201), full = results.filter((r) => r.status === 409);
    expect(ok.length).toBe(6); expect(full.length).toBe(4);
    expect(full[0].body.error.code).toBe('slot_full'); expect(Array.isArray(full[0].body.error.next)).toBe(true);
    const row = await prisma.slotUsage.findUnique({ where: { slotStart: new Date(slot.ts) } });
    expect(row?.used).toBe(6);
  });

  it('never oversells limited stock: 8 parallel orders for 5 msemen give exactly 5 successes', async () => {
    const day3 = await request(app).get(api('/slots?type=pickup&day=3')).expect(200);
    const slots = day3.body.slots.slice(0, 8);
    const before = (await prisma.item.findUnique({ where: { slug: 'khlii' } }))!.stock!;
    const results = await Promise.all(slots.map((s: { ts: string }) => request(app).post(api('/orders')).send(baseOrder(s.ts, { lines: [{ kind: 'menu', item: 'khlii', qty: 1 }] }))));
    expect(results.filter((r) => r.status === 201).length).toBe(before);
    expect(results.filter((r) => r.status === 409).every((r) => r.body.error.code === 'sold_out')).toBe(true);
    expect((await prisma.item.findUnique({ where: { slug: 'khlii' } }))!.stock).toBe(0);
    await prisma.item.update({ where: { slug: 'khlii' }, data: { stock: 5 } });
  });

  it('limits open orders per phone', async () => {
    const p = phone();
    const a = await firstSlot(1, 'pickup', 6), b = await firstSlot(1, 'pickup', 7), c = await firstSlot(1, 'pickup', 8);
    await request(app).post(api('/orders')).send(baseOrder(a.ts, { phone: p })).expect(201);
    await request(app).post(api('/orders')).send(baseOrder(b.ts, { phone: p })).expect(201);
    expect((await request(app).post(api('/orders')).send(baseOrder(c.ts, { phone: p })).expect(409)).body.error.code).toBe('too_many_open');
  });

  it('lets a customer cancel only before the kitchen starts, and frees the slot and stock', async () => {
    const slot = await firstSlot(1, 'pickup', 9);
    const before = (await prisma.item.findUnique({ where: { slug: 'tartine' } }))!.stock!;
    const o = (await request(app).post(api('/orders')).send(baseOrder(slot.ts, { lines: [{ kind: 'menu', item: 'tartine', qty: 2 }] })).expect(201)).body;
    expect((await prisma.item.findUnique({ where: { slug: 'tartine' } }))!.stock).toBe(before - 2);
    await request(app).post(api(`/orders/${o.ref}/cancel`)).expect(200);
    expect((await prisma.item.findUnique({ where: { slug: 'tartine' } }))!.stock).toBe(before);
    expect((await prisma.slotUsage.findUnique({ where: { slotStart: new Date(slot.ts) } }))!.used).toBe(0);
    await request(app).post(api(`/orders/${o.ref}/cancel`)).expect(409);
    const o2 = (await request(app).post(api('/orders')).send(baseOrder(slot.ts)).expect(201)).body;
    const id = (await prisma.order.findUnique({ where: { ref: o2.ref } }))!.id;
    await prisma.order.update({ where: { id }, data: { status: 'preparing' } });
    expect((await request(app).post(api(`/orders/${o2.ref}/cancel`)).expect(409)).body.error.code).toBe('too_late');
  });

  it('builds combos and bean orders on the server', async () => {
    const slot = await firstSlot(1, 'pickup', 10);
    const r = await request(app).post(api('/orders')).send(baseOrder(slot.ts, { lines: [{ kind: 'combo', sandwich: 'tuna', drink: 'mint-tea', qty: 1 }, { kind: 'bean', bean: 'guji', size: '250', grind: 'filter', mode: 'collect', qty: 2 }] })).expect(201);
    expect(r.body.total).toBe(62 + 2 * 95);
    await request(app).post(api('/orders')).send(baseOrder(slot.ts, { lines: [{ kind: 'combo', sandwich: 'flat-white', drink: 'mint-tea', qty: 1 }] })).expect(400);
  });

  it('pausing the kitchen closes slots and orders', async () => {
    const a = await owner();
    await put(a, '/settings/today', { kitchen: 'paused' }).expect(200);
    const slot = await firstSlot(1).catch(() => ({ ts: new Date(Date.now() + 864e5).toISOString() }));
    expect((await request(app).get(api('/slots?type=pickup&day=1')).expect(200)).body.reason).toBe('paused');
    expect((await request(app).post(api('/orders')).send(baseOrder(slot.ts)).expect(409)).body.error.code).toBe('paused');
    await put(a, '/settings/today', { kitchen: 'accepting' }).expect(200);
  });
});

/* ================================================================== admin sign-in security */
describe('admin authentication', () => {
  it('rejects anonymous access and bad credentials without revealing which part was wrong', async () => {
    await request(app).get(adm('/orders')).expect(401);
    await request(app).get(adm('/dashboard')).expect(401);
    const a = await request(app).post(adm('/auth/login')).send({ email: 'owner@test.example', password: 'wrong-password' }).expect(401);
    const b = await request(app).post(adm('/auth/login')).send({ email: 'nobody@test.example', password: 'wrong-password' }).expect(401);
    expect(a.body.error.message).toBe(b.body.error.message);
  });

  it('signs in with an httpOnly cookie, and demands the CSRF token for changes', async () => {
    const r = await request(app).post(adm('/auth/login')).send({ email: 'owner@test.example', password: 'Owner-Passw0rd-Test' }).expect(200);
    const cookie = String(r.headers['set-cookie']);
    expect(cookie).toMatch(/HttpOnly/i); expect(cookie).toMatch(/SameSite=Lax/i); expect(r.body.user.passwordHash).toBeUndefined();
    const agent = request.agent(app); await agent.post(adm('/auth/login')).send({ email: 'owner@test.example', password: 'Owner-Passw0rd-Test' });
    expect((await agent.post(adm('/tables')).send({ label: 'Z1' }).expect(403)).body.error.message).toMatch(/CSRF/);
    expect((await agent.post(adm('/tables')).set('X-CSRF-Token', 'wrong').send({ label: 'Z1' }).expect(403))).toBeTruthy();
    await agent.post(adm('/tables')).set('X-CSRF-Token', r.body.csrf).set('Origin', 'https://evil.example').send({ label: 'Z1' }).expect(403); // wrong origin
    await agent.get(adm('/me')).expect(200);
  });

  it('locks an account after 5 wrong passwords and logs out cleanly', async () => {
    const a = await owner();
    await post(a, '/staff', { email: 'lock@test.example', name: 'Lock', role: 'server', password: 'Server-Passw0rd-1' }).expect(201);
    for (let i = 0; i < 5; i++) await request(app).post(adm('/auth/login')).send({ email: 'lock@test.example', password: 'nope-nope-nope' }).expect(401);
    expect((await request(app).post(adm('/auth/login')).send({ email: 'lock@test.example', password: 'Server-Passw0rd-1' }).expect(423)).body.error.code).toBe('locked');
    const staff = (await a.agent.get(adm('/staff')).expect(200)).body.find((u: { email: string }) => u.email === 'lock@test.example');
    await patch(a, `/staff/${staff.id}`, { unlock: true }).expect(200);
    const s = await login('lock@test.example', 'Server-Passw0rd-1');
    await post(s, '/auth/logout').expect(200);
    await s.agent.get(adm('/me')).expect(401);
  });

  it('enforces two-step sign-in once 2FA is on', async () => {
    const a = await owner();
    await post(a, '/staff', { email: 'twofa@test.example', name: 'Two', role: 'manager', password: 'Manager-Passw0rd-1' }).expect(201);
    const m = await login('twofa@test.example', 'Manager-Passw0rd-1');
    const setup = (await post(m, '/me/2fa/setup').expect(200)).body;
    expect(setup.secret).toMatch(/^[A-Z2-7]{32}$/); expect(setup.qr).toMatch(/^data:image\/png/);
    await post(m, '/me/2fa/enable', { code: '000000' }).expect(400);
    await post(m, '/me/2fa/enable', { code: totpAt(setup.secret) }).expect(200);
    const step1 = await request(app).post(adm('/auth/login')).send({ email: 'twofa@test.example', password: 'Manager-Passw0rd-1' }).expect(200);
    expect(step1.body.needTotp).toBe(true); expect(step1.headers['set-cookie']).toBeUndefined();
    await request(app).post(adm('/auth/totp')).send({ ticket: step1.body.ticket, code: '123456' }).expect(401);
    await request(app).post(adm('/auth/totp')).send({ ticket: 'forged.ticket.value', code: totpAt(setup.secret) }).expect(401);
    const ok = await request(app).post(adm('/auth/totp')).send({ ticket: step1.body.ticket, code: totpAt(setup.secret) }).expect(200);
    expect(ok.body.user.email).toBe('twofa@test.example'); expect(String(ok.headers['set-cookie'])).toMatch(/hw_sid/);
  });

  it('forces strong passwords and signs out other devices on change', async () => {
    const a = await owner();
    await post(a, '/staff', { email: 'weak@test.example', name: 'W', role: 'server', password: 'short' }).expect(400);
    await post(a, '/staff', { email: 'pwchg@test.example', name: 'P', role: 'server', password: 'Server-Passw0rd-2' }).expect(201);
    const s1 = await login('pwchg@test.example', 'Server-Passw0rd-2'), s2 = await login('pwchg@test.example', 'Server-Passw0rd-2');
    await post(s1, '/me/password', { current: 'Server-Passw0rd-2', next: 'password1234' }).expect(400);
    await post(s1, '/me/password', { current: 'wrong', next: 'Brand-New-Passw0rd-3' }).expect(401);
    await post(s1, '/me/password', { current: 'Server-Passw0rd-2', next: 'Brand-New-Passw0rd-3' }).expect(200);
    await s2.agent.get(adm('/me')).expect(401); await s1.agent.get(adm('/me')).expect(200);
  });

  it('applies role permissions', async () => {
    const a = await owner();
    await post(a, '/staff', { email: 'bar@test.example', name: 'B', role: 'barista', password: 'Barista-Passw0rd-1' }).expect(201);
    await post(a, '/staff', { email: 'mgr@test.example', name: 'M', role: 'manager', password: 'Manager-Passw0rd-9' }).expect(201);
    const bar = await login('bar@test.example', 'Barista-Passw0rd-1'), mgr = await login('mgr@test.example', 'Manager-Passw0rd-9');
    await bar.agent.get(adm('/orders')).expect(200);
    await bar.agent.get(adm('/members')).expect(403);
    await bar.agent.get(adm('/staff')).expect(403);
    await put(bar, '/settings/ordering', { perSlot: 3 }).expect(403);
    await put(bar, '/settings/today', { kitchen: 'busy' }).expect(200); await put(bar, '/settings/today', { kitchen: 'accepting' }).expect(200);
    await post(bar, '/items', {}).expect(403);
    const item = (await a.agent.get(adm('/items')).expect(200)).body[0];
    await patch(bar, `/items/${item.id}/stock`, { soldOut: false }).expect(200);
    await mgr.agent.get(adm('/members')).expect(200); await mgr.agent.get(adm('/staff')).expect(403);
    await a.agent.get(adm('/staff')).expect(200); await a.agent.get(adm('/audit')).expect(200);
  });
});

/* ================================================================== kitchen flow, stamps, no-shows */
describe('order lifecycle', () => {
  async function newOrder(over: Record<string, unknown> = {}, skip = 11) {
    const slot = await firstSlot(1, 'pickup', skip);
    const r = await request(app).post(api('/orders')).send(baseOrder(slot.ts, over)).expect(201);
    const row = await prisma.order.findUnique({ where: { ref: r.body.ref } });
    return { ...r.body, id: row!.id, phone: row!.phone, slot };
  }
  it('walks an order through the board, adds stamps once, and blocks illegal moves', async () => {
    const a = await owner();
    const o = await newOrder({ lines: [{ kind: 'menu', item: 'flat-white', qty: 2 }, { kind: 'menu', item: 'croissant', qty: 1 }] });
    const st = (to: string) => post(a, `/orders/${o.id}/status`, { to });
    expect((await st('collected').expect(409)).body.error.code).toBe('bad_transition');
    expect((await st('out').expect(409)).body.error.code).toBe('bad_transition');
    await st('accepted').expect(200); await st('preparing').expect(200); await st('ready').expect(200);
    const done = (await st('collected').expect(200)).body;
    expect(done.stamps).toBe(2); // two coffees, the croissant earns nothing
    await st('collected').expect(409); await st('cancelled').expect(409);
    const m = await prisma.clubMember.findFirst({ where: { customer: { phone: o.phone } } });
    expect(m?.stamps).toBe(2);
    const full = (await a.agent.get(adm(`/orders/${o.id}`)).expect(200)).body;
    expect(full.paidAt).toBeTruthy(); expect(full.events.map((e: { toStatus: string }) => e.toStatus)).toEqual(['received', 'accepted', 'preparing', 'ready', 'collected']);
  });
  it('does not give stamps when the customer opted out, and delivery goes out then collected', async () => {
    const a = await owner();
    const o = await newOrder({ wantStamp: false });
    for (const to of ['preparing', 'ready', 'collected']) await post(a, `/orders/${o.id}/status`, { to }).expect(200);
    expect(await prisma.clubMember.findFirst({ where: { customer: { phone: o.phone } } })).toBeNull();
    const dslot = await firstSlot(1, 'delivery', 2);
    const d = (await request(app).post(api('/orders')).send(baseOrder(dslot.ts, { type: 'delivery', zone: 'center', address: 'Rue de Fès 14, 3e', lines: [{ kind: 'menu', item: 'chermoula', qty: 2 }] })).expect(201)).body;
    const did = (await prisma.order.findUnique({ where: { ref: d.ref } }))!.id;
    for (const to of ['preparing', 'out', 'collected']) await post(a, `/orders/${did}/status`, { to }).expect(200);
  });
  it('counts no-shows, blocks repeat offenders, and lets staff unblock them', async () => {
    const a = await owner();
    const p = phone();
    for (let i = 0; i < 3; i++) {
      const o = await newOrder({ phone: p }, 12 + i);
      for (const to of ['ready', 'no_show']) await post(a, `/orders/${o.id}/status`, { to }).expect(200);
    }
    const slot = await firstSlot(1, 'pickup', 15);
    expect((await request(app).post(api('/orders')).send(baseOrder(slot.ts, { phone: p })).expect(403)).body.error.code).toBe('forbidden');
    const cust = (await prisma.customer.findFirst({ where: { phone: { endsWith: p.slice(1) } } }))!;
    expect(cust.blocked).toBe(true); expect(cust.noShows).toBe(3);
    await patch(a, `/customers/${cust.id}`, { blocked: false, noShows: 0 }).expect(200);
    await request(app).post(api('/orders')).send(baseOrder(slot.ts, { phone: p })).expect(201);
  });
  it('streams status changes to the customer page', async () => {
    const o = await newOrder({}, 16);
    const res = await request(app).get(api(`/orders/${o.ref}/stream`)).buffer(false).parse((r, cb) => { let d = ''; r.on('data', (c: Buffer) => { d += c.toString(); if (d.includes('event: status')) { (r as unknown as { destroy: () => void }).destroy(); cb(null, d); } }); r.on('error', () => cb(null, d)); });
    expect(res.headers['content-type']).toContain('text/event-stream');
  });
  it('shows live numbers on the dashboard and exports safe CSV', async () => {
    const a = await owner();
    const d = (await a.agent.get(adm('/dashboard')).expect(200)).body;
    expect(typeof d.ordersToday).toBe('number'); expect(d.hourly).toHaveLength(24); expect(d.kitchen).toBe('accepting');
    await newOrder({ name: '=HYPERLINK("http://evil")' }, 17);
    const csv = (await a.agent.get(adm('/orders/export.csv')).expect(200)).text;
    expect(csv).toContain(`"'=HYPERLINK(""http://evil"")"`); expect(csv).not.toMatch(/,"=HYPERLINK/);
  });
});

/* ================================================================== admin content management */
describe('admin content management', () => {
  const newItem = (over: Record<string, unknown> = {}) => ({ slug: 'test-latte', category: 'coffee', name: { en: 'Test latte', fr: 'Latte test' }, desc: { en: 'A test drink' }, price: 30, img: 'flat-white', options: ['size', 'milk'], ...over });
  it('creates, edits, hides and deletes menu items; the public menu follows', async () => {
    const a = await owner();
    const created = (await post(a, '/items', newItem()).expect(201)).body;
    expect((await request(app).get(api('/menu'))).body.items.some((i: { id: string }) => i.id === 'test-latte')).toBe(true);
    await post(a, '/items', newItem()).expect(409);
    await post(a, '/items', newItem({ slug: 'Bad Slug!' })).expect(400);
    await post(a, '/items', newItem({ slug: 'x-neg', price: -5 })).expect(400);
    await post(a, '/items', newItem({ slug: 'x-cat', category: 'nope' })).expect(400);
    await put(a, `/items/${created.id}`, { price: 34, available: false }).expect(200);
    expect((await request(app).get(api('/menu'))).body.items.some((i: { id: string }) => i.id === 'test-latte')).toBe(false);
    await del(a, `/items/${created.id}`).expect(200);
    await del(a, `/items/${created.id}`).expect(404);
  });
  it('stores hostile text as plain data, never as markup', async () => {
    const a = await owner();
    const it = (await post(a, '/items', newItem({ slug: 'xss-test', name: { en: '<img src=x onerror=alert(1)>' } })).expect(201)).body;
    const r = await request(app).get(api('/menu'));
    expect(r.headers['content-type']).toContain('application/json'); expect(r.text).toContain('<img src=x'); // returned as JSON string, rendered by React as text
    await del(a, `/items/${it.id}`).expect(200);
  });
  it('manages beans, events, journal and FAQ end to end', async () => {
    const a = await owner();
    const bean = (await post(a, '/beans', { slug: 'test-bean', name: { en: 'Test bean' }, origin: { en: 'Peru' }, farm: { en: 'Farm' }, altitude: '1,900 m', process: { en: 'Washed' }, variety: 'Typica', roast: 2, notes: [{ en: 'Plum' }], batch: 33, roastedAt: new Date().toISOString(), price250: 99, price1000: 350, uses: ['filter'], desc: { en: 'Nice' } }).expect(201)).body;
    expect((await request(app).get(api('/beans'))).body.some((b: { id: string }) => b.id === 'test-bean')).toBe(true);
    await put(a, `/beans/${bean.id}`, { price250: 105 }).expect(200); await del(a, `/beans/${bean.id}`).expect(200);
    const cup = (await post(a, '/cuppings', { slug: 'test-cup', title: { en: 'Test' }, desc: { en: 'x' }, startsAt: new Date(Date.now() + 5 * 864e5).toISOString(), minutes: 60, seats: 2, price: 100, steps: [{ en: 'One' }] }).expect(201)).body;
    const open = (await request(app).get(api('/cuppings'))).body.find((c: { id: string }) => c.id === 'test-cup'); expect(open.left).toBe(2);
    await del(a, `/cuppings/${cup.id}`).expect(200);
    const post1 = (await post(a, '/posts', { slug: 'test-post', title: { en: 'T' }, excerpt: { en: 'E' }, body: [{ en: 'Body' }], quote: { en: 'Q' }, author: 'Salma', minutes: 2, cat: { en: 'Culture' }, featured: true }).expect(201)).body;
    expect((await request(app).get(api('/journal'))).body[0].id).toBe('test-post'); // featured moves to the top and only one post stays featured
    expect((await prisma.post.count({ where: { featured: true } }))).toBe(1);
    await del(a, `/posts/${post1.id}`).expect(200);
    const f = (await post(a, '/faq', { grp: 'order', q: { en: 'Q?' }, a: { en: 'A.' } }).expect(201)).body;
    await put(a, `/faq/${f.id}`, { active: false }).expect(200); await del(a, `/faq/${f.id}`).expect(200);
  });
  it('validates settings and applies them to the public site', async () => {
    const a = await owner();
    await put(a, '/settings/hours', { days: { '1': ['25:00', '22:00'] } }).expect(400);
    await put(a, '/settings/ordering', { slotMinutes: 7 }).expect(400);
    await put(a, '/settings/business', { whatsapp: 'abc' }).expect(400);
    await put(a, '/settings/business', { timezone: 'Mars/Phobos' }).expect(400);
    await put(a, '/settings/nope', {}).expect(404);
    await put(a, '/settings/ordering', { perSlot: 2 }).expect(200);
    const day = await request(app).get(api('/slots?type=pickup&day=1')); expect(Math.max(...day.body.slots.map((x: { left: number }) => x.left))).toBe(2); // capacity now 2 per slot
    await put(a, '/settings/ordering', { perSlot: 6 }).expect(200);
    await put(a, '/settings/business', { phone: '+212 5 39 11 22 33' }).expect(200);
    expect((await request(app).get(api('/site'))).body.business.phone).toBe('+212 5 39 11 22 33');
  });
  it('rejects bad uploads', async () => {
    const a = await owner();
    await a.agent.post(adm('/media')).set('X-CSRF-Token', a.csrf).attach('file', Buffer.from('not an image'), { filename: 'x.png', contentType: 'image/png' }).expect(400);
    await a.agent.post(adm('/media')).set('X-CSRF-Token', a.csrf).attach('file', Buffer.from('<svg/>'), { filename: 'x.svg', contentType: 'image/svg+xml' }).expect(400);
  });
  it('accepts a real image and stores it as WebP', async () => {
    const sharp = (await import('sharp')).default;
    const png = await sharp({ create: { width: 800, height: 600, channels: 3, background: '#d99a1c' } }).png().toBuffer();
    const a = await owner();
    const r = await a.agent.post(adm('/media')).set('X-CSRF-Token', a.csrf).attach('file', png, { filename: 'photo.png', contentType: 'image/png' }).expect(201);
    expect(r.body.name).toMatch(/^u:/);
    const id = r.body.name.slice(2);
    const f = await request(app).get(`/uploads/${id}-480.webp`).expect(200); expect(f.headers['content-type']).toContain('image/webp');
  });
});

/* ================================================================== guests: club, bookings, forms, privacy */
describe('guest features', () => {
  it('club: join, check stamps, adjust and redeem', async () => {
    const p = phone();
    const j = await request(app).post(api('/club/join')).send({ phone: p }).expect(200); expect(j.body.stamps).toBe(0);
    await request(app).post(api('/club/join')).send({ phone: 'abc' }).expect(400);
    await request(app).get(api(`/club/stamps?phone=${p}`)).expect(200);
    await request(app).get(api(`/club/stamps?phone=${phone()}`)).expect(404);
    const a = await owner();
    const m = (await a.agent.get(adm(`/members?q=${p.slice(2)}`)).expect(200)).body.rows[0];
    await post(a, `/members/${m.id}/redeem`).expect(409);
    await post(a, `/members/${m.id}/stamps`, { delta: 9, reason: 'x' }).expect(400);
    await post(a, `/members/${m.id}/stamps`, { delta: -1, reason: 'oops' }).expect(409);
    await post(a, `/members/${m.id}/stamps`, { delta: 8, reason: 'welcome gift' }).expect(200);
    const r = (await post(a, `/members/${m.id}/redeem`).expect(200)).body; expect(r.stamps).toBe(0); expect(r.redeemed).toBe(1);
  });
  it('events: books seats, waitlists overflow, blocks duplicates', async () => {
    const slug = 'latte-art'; const ev = (await request(app).get(api('/cuppings'))).body.find((c: { id: string }) => c.id === slug);
    const p1 = phone(), p2 = phone();
    const r1 = await request(app).post(api(`/cuppings/${slug}/book`)).send({ name: 'Guest One', phone: p1, guests: Math.min(6, ev.left) }).expect(201); expect(r1.body.waitlist).toBe(false);
    const r2 = await request(app).post(api(`/cuppings/${slug}/book`)).send({ name: 'Guest Two', phone: p2, guests: 3 }).expect(201); expect(r2.body.waitlist).toBe(true);
    await request(app).post(api(`/cuppings/${slug}/book`)).send({ name: 'Guest One', phone: p1, guests: 1 }).expect(409);
    await request(app).post(api(`/cuppings/${slug}/book`)).send({ name: 'G', phone: phone(), guests: 1 }).expect(400);
    await request(app).post(api('/cuppings/missing/book')).send({ name: 'Guest', phone: phone(), guests: 1 }).expect(404);
  });
  it('tables: enforces group size, opening hours and per-slot capacity', async () => {
    const slots = (await request(app).get(api('/tables/slots?day=2')).expect(200)).body.slots as Array<{ time: string; full: boolean }>;
    const t = slots[0].time;
    const book = (o: object) => request(app).post(api('/tables/book')).send({ day: 2, time: t, guests: 6, area: 'inside', name: 'Group Host', phone: phone(), ...o });
    expect((await book({ guests: 3 }).expect(400)).body.error.code).toBe('validation');
    await book({ time: '03:00' }).expect(400);
    for (let i = 0; i < 3; i++) await book({}).expect(201);
    expect((await book({}).expect(409)).body.error.code).toBe('slot_full');
    expect((await request(app).get(api('/tables/slots?day=2'))).body.slots[0].full).toBe(true);
  });
  it('gift cards, plans, newsletter, contact, consent and data requests validate input and ignore bots', async () => {
    await request(app).post(api('/gift-cards')).send({ amount: 77, design: 'd1', to: 'A', by: 'B', phone: phone(), day: 2 }).expect(400);
    await request(app).post(api('/gift-cards')).send({ amount: 200, design: 'd1', to: 'Omar', by: 'Sara', phone: phone(), day: 2 }).expect(201);
    await request(app).post(api('/plans')).send({ name: 'Lina', phone: phone(), bean: 'guji', every: 2, day: 2 }).expect(201);
    await request(app).post(api('/plans')).send({ name: 'Lina', phone: phone(), bean: 'nope', every: 2, day: 2 }).expect(404);
    const n1 = await request(app).post(api('/newsletter')).send({ email: 'Reader@Example.com' }).expect(201), n2 = await request(app).post(api('/newsletter')).send({ email: 'reader@example.com' }).expect(201);
    expect(n1.body).toEqual(n2.body); expect(await prisma.subscriber.count({ where: { email: 'reader@example.com' } })).toBe(1);
    await request(app).post(api('/newsletter')).send({ email: 'not-an-email' }).expect(400);
    await request(app).post(api('/contact')).send({ name: 'Amal', email: 'amal@example.com', message: 'Hello, do you cater events?', agree: true }).expect(201);
    await request(app).post(api('/contact')).send({ name: 'Amal', email: 'amal@example.com', message: 'Hello, do you cater events?', agree: false }).expect(400);
    const before = await prisma.contactMessage.count();
    await request(app).post(api('/contact')).send({ name: 'Bot', email: 'bot@example.com', message: 'Buy cheap watches now please', agree: true, hp: 'x' }).expect(201);
    expect(await prisma.contactMessage.count()).toBe(before); // bot post accepted quietly, nothing stored
    await request(app).post(api('/consent')).send({ anonId: 'abcdef123456', analytics: true, maps: false }).expect(201);
    await request(app).post(api('/data-requests')).send({ kind: 'del', phone: phone() }).expect(201);
    await request(app).post(api('/data-requests')).send({ kind: 'steal', phone: phone() }).expect(400);
  });
  it('data requests: staff verify then delete anonymises personal data but keeps order totals', async () => {
    const p = phone();
    const slot = await firstSlot(1, 'pickup', 18);
    const o = (await request(app).post(api('/orders')).send(baseOrder(slot.ts, { phone: p, name: 'Private Person' })).expect(201)).body;
    await request(app).post(api('/club/join')).send({ phone: p }).expect(200);
    await request(app).post(api('/data-requests')).send({ kind: 'del', phone: p }).expect(201);
    const a = await owner();
    const req = (await a.agent.get(adm('/data-requests')).expect(200)).body.find((r: { phone: string }) => r.phone.endsWith(p.slice(1)));
    expect((await post(a, `/data-requests/${req.id}/execute`).expect(409)).body.error.code).toBe('not_verified');
    await patch(a, `/data-requests/${req.id}`, { status: 'verified' }).expect(200);
    await post(a, `/data-requests/${req.id}/execute`).expect(200);
    const row = await prisma.order.findUnique({ where: { ref: o.ref } });
    expect(row!.name).toBe('Deleted'); expect(row!.phone).not.toContain(p.slice(1)); expect(row!.total).toBeGreaterThan(0);
    expect(await prisma.clubMember.count({ where: { customer: { phone: { endsWith: p.slice(1) } } } })).toBe(0);
  });
  it('rate limits sensitive endpoints', async () => {
    process.env.TEST_RATE_LIMIT = '1';
    try {
      const codes: number[] = [];
      for (let i = 0; i < 22; i++) codes.push((await request(app).post(adm('/auth/login')).send({ email: 'rl@test.example', password: 'x' })).status);
      expect(codes).toContain(429);
    } finally { delete process.env.TEST_RATE_LIMIT; }
  });
});
