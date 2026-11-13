import { api } from './api';

export type Consent = { essential: true; analytics: boolean; maps: boolean; at: number };
const KEY = 'halfway.consent.v1';
const ANON = 'halfway.anon.v1';

export const getConsent = (): Consent | null => { try { const r = window.localStorage.getItem(KEY); return r ? (JSON.parse(r) as Consent) : null; } catch { return null; } };
export const setConsent = (c: Consent) => { try { window.localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* ignore */ } };

/** Writes the choice to the server's consent log (a random id, no personal data). Failures are ignored on purpose. */
export function logConsent(analytics: boolean, maps: boolean) {
  let id = '';
  try { id = window.localStorage.getItem(ANON) ?? ''; if (!id) { id = crypto.randomUUID().replace(/-/g, ''); window.localStorage.setItem(ANON, id); } } catch { id = 'anon' + Math.random().toString(16).slice(2, 12); }
  api.post('/consent', { anonId: id, analytics, maps }).catch(() => undefined);
}
