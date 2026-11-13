import crypto from 'node:crypto';
import { z } from 'zod';
import { env } from '../env.js';

export class HttpError extends Error {
  constructor(public status: number, message: string, public code = 'error', public extra?: Record<string, unknown>) { super(message); }
}
export const bad = (msg: string, code = 'bad_request', extra?: Record<string, unknown>) => new HttpError(400, msg, code, extra);
export const notFound = (msg = 'Not found') => new HttpError(404, msg, 'not_found');
export const forbidden = (msg = 'Forbidden') => new HttpError(403, msg, 'forbidden');
export const conflict = (msg: string, code = 'conflict', extra?: Record<string, unknown>) => new HttpError(409, msg, code, extra);

/** Moroccan mobile/landline to +212XXXXXXXXX, or null. Accepts 06 12 34 56 78, +212 612345678, 00212612345678. */
export function normPhone(raw: string): string | null {
  const d = raw.replace(/[\s.()-]/g, '').replace(/^(\+212|00212|0)/, '');
  return /^[5-7]\d{8}$/.test(d) ? `+212${d}` : null;
}
export const maskPhone = (p: string) => p.replace(/^(\+212)(\d)(\d+)(\d{2})$/, (_m, a, b, mid, e) => `${a} ${b}${'•'.repeat(mid.length)}${e}`);

export const phoneSchema = z.string().trim().min(8).max(20).transform((v, ctx) => {
  const n = normPhone(v);
  if (!n) { ctx.addIssue({ code: 'custom', message: 'Invalid Moroccan phone number' }); return z.NEVER; }
  return n;
});

export const lt = z.object({ en: z.string().max(2000), fr: z.string().max(2000).optional(), ar: z.string().max(2000).optional() });
export const slugSchema = z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase letters, numbers and dashes');

export const randomToken = (bytes = 24) => crypto.randomBytes(bytes).toString('base64url');
export const sha256 = (v: string) => crypto.createHash('sha256').update(v).digest('hex');
export const hashIp = (ip: string) => crypto.createHash('sha256').update(env.ipSalt + ip).digest('hex').slice(0, 32);
export const safeEqual = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export const csv = (v: string | null | undefined) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);
export const joinCsv = (v: string[] | undefined) => (v ?? []).join(',');

/** Escape a cell for CSV exports and neutralise spreadsheet formula injection. */
export const csvCell = (v: unknown) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export function parse<T extends z.ZodTypeAny>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data);
  if (!r.success) throw new HttpError(400, 'Invalid input', 'validation', { issues: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
  return r.data;
}
