import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { hash, verify } from '@node-rs/argon2';
import { prisma } from './db.js';
import { env } from './env.js';
import { HttpError, forbidden, randomToken, safeEqual, sha256 } from './lib/util.js';

export const COOKIE = 'hw_sid';
const SESSION_HOURS = 12;
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

/* ------------------------------------------------------------------ passwords */
const ARGON = { memoryCost: 19456, timeCost: 2, parallelism: 1 };
export const hashPassword = (pw: string) => hash(pw, ARGON);
export const checkPassword = (h: string, pw: string) => verify(h, pw).catch(() => false);
let dummyHash: string | null = null;

export function passwordProblems(pw: string): string | null {
  if (pw.length < 10) return 'Use at least 10 characters';
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw)) return 'Mix upper case, lower case and a number';
  if (/(password|halfway|123456|qwerty)/i.test(pw)) return 'That password is too easy to guess';
  return null;
}

/* ------------------------------------------------------------------ TOTP (RFC 6238, SHA-1, 30 s, 6 digits) */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function b32encode(buf: Buffer) { let bits = '', out = ''; for (const b of buf) bits += b.toString(2).padStart(8, '0'); for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)]; return out; }
export function b32decode(s: string) { let bits = ''; for (const c of s.replace(/=+$/, '').toUpperCase()) bits += B32.indexOf(c).toString(2).padStart(5, '0'); const bytes: number[] = []; for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(bytes); }
export const newTotpSecret = () => b32encode(crypto.randomBytes(20));
export function totpAt(secret: string, t = Date.now()) {
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(t / 30_000)));
  const h = crypto.createHmac('sha1', b32decode(secret)).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  return String(((h[o] & 0x7f) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1_000_000).padStart(6, '0');
}
export function verifyTotp(secret: string, code: string, t = Date.now()) {
  if (!/^\d{6}$/.test(code)) return false;
  return [-1, 0, 1].some((w) => safeEqual(totpAt(secret, t + w * 30_000), code));
}
// A code that was just accepted cannot be used again inside its 90 s window (stops replay of a shoulder-surfed or phished code).
const usedCodes = new Map<string, number>();
export function verifyTotpOnce(userId: string, secret: string, code: string, t = Date.now()) {
  for (const [k, at] of usedCodes) if (t - at > 120_000) usedCodes.delete(k);
  const key = `${userId}:${code}`;
  if (usedCodes.has(key)) return false;
  if (!verifyTotp(secret, code, t)) return false;
  usedCodes.set(key, t);
  return true;
}
export const otpauthUrl = (email: string, secret: string) => `otpauth://totp/halfway:${encodeURIComponent(email)}?secret=${secret}&issuer=halfway&digits=6&period=30`;

/* ------------------------------------------------------------------ login tickets (password OK, waiting for the 2FA code) */
export function makeTicket(userId: string) {
  const exp = Date.now() + 5 * 60_000;
  const body = `${userId}.${exp}`;
  return `${body}.${crypto.createHmac('sha256', env.sessionSecret).update(body).digest('base64url')}`;
}
export function readTicket(t: string): string | null {
  const [id, exp, sig] = t.split('.');
  if (!id || !exp || !sig) return null;
  const good = crypto.createHmac('sha256', env.sessionSecret).update(`${id}.${exp}`).digest('base64url');
  return safeEqual(good, sig) && Number(exp) > Date.now() ? id : null;
}

/* ------------------------------------------------------------------ sessions */
export async function createSession(res: Response, userId: string, req: Request) {
  const token = randomToken(32);
  const csrf = randomToken(24);
  await prisma.session.create({ data: { id: sha256(token), userId, csrf, ip: req.ip, ua: (req.get('user-agent') ?? '').slice(0, 200), expiresAt: new Date(Date.now() + SESSION_HOURS * 3600_000) } });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: env.cookieSameSite, secure: env.isProd || env.cookieSameSite === 'none', path: '/', maxAge: SESSION_HOURS * 3600_000 });
  return csrf;
}

export async function attemptLogin(email: string, password: string) {
  const user = await prisma.staffUser.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !user.active) {
    dummyHash ??= await hashPassword('dummy-password-for-timing');
    await checkPassword(dummyHash, password); // equalise timing so unknown emails are not detectable
    throw new HttpError(401, 'Wrong email or password', 'bad_credentials');
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) throw new HttpError(423, 'Too many attempts. Try again in a few minutes.', 'locked');
  const ok = await checkPassword(user.passwordHash, password);
  if (!ok) {
    const fails = user.failedLogins + 1;
    await prisma.staffUser.update({ where: { id: user.id }, data: fails >= MAX_FAILS ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } : { failedLogins: fails } });
    throw new HttpError(401, 'Wrong email or password', 'bad_credentials');
  }
  await prisma.staffUser.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  return user;
}

export async function failTotp(userId: string) {
  const u = await prisma.staffUser.update({ where: { id: userId }, data: { failedLogins: { increment: 1 } } });
  if (u.failedLogins >= MAX_FAILS) await prisma.staffUser.update({ where: { id: userId }, data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } });
}

/* ------------------------------------------------------------------ middleware */
declare module 'express-serve-static-core' {
  interface Request { user?: { id: string; email: string; name: string; role: string; totpEnabled: boolean }; csrf?: string; sid?: string }
}

const allowedOrigins = () => new Set([env.siteOrigin, ...env.corsOrigins]);

export async function loadSession(req: Request) {
  const token = req.cookies?.[COOKIE];
  if (!token || typeof token !== 'string') return null;
  const s = await prisma.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || !s.user.active) return null;
  return s;
}

export const requireAuth = (roles?: string[]) => async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const s = await loadSession(req);
    if (!s) throw new HttpError(401, 'Please sign in', 'unauthenticated');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const origin = req.get('origin');
      if (origin && !allowedOrigins().has(origin)) throw forbidden('Bad origin');
      if (!safeEqual(String(req.get('x-csrf-token') ?? ''), s.csrf)) throw forbidden('Missing or wrong CSRF token');
    }
    if (roles && !roles.includes(s.user.role)) throw forbidden('Your role cannot do this');
    req.user = { id: s.user.id, email: s.user.email, name: s.user.name, role: s.user.role, totpEnabled: s.user.totpEnabled };
    req.csrf = s.csrf; req.sid = s.id;
    if (Date.now() - s.lastSeen.getTime() > 60_000) prisma.session.update({ where: { id: s.id }, data: { lastSeen: new Date() } }).catch(() => undefined);
    next();
  } catch (e) { next(e); }
};

/** Who may do what. owner can do everything. */
export const ROLES = {
  orders: ['owner', 'manager', 'barista', 'server'],
  today: ['owner', 'manager', 'barista'],
  content: ['owner', 'manager'],
  people: ['owner', 'manager'],
  settings: ['owner', 'manager'],
  staff: ['owner'],
} as const;

export async function audit(req: Request, action: string, entity: string, entityId?: string, detail?: unknown) {
  await prisma.auditLog.create({ data: { actorId: req.user?.id, actorEmail: req.user?.email ?? 'system', action, entity, entityId, detail: detail as object | undefined, ip: req.ip } }).catch(() => undefined);
}
