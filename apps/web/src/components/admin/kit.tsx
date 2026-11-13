'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import images from '@/data/images.json';
import { admin, ApiError, setCsrf } from '@/lib/api';
import { cafeParts, fmtDate as fmtD, fmtTime as fmtT, setCafeOffset } from '@/lib/format';
import { Icon, Mark, type IconName } from '../Icon';
import { Media } from '../Media';

/* ------------------------------------------------------------------ session + toasts */
export interface Me { id: string; email: string; name: string; role: string; totpEnabled: boolean }
interface Ctx { me: Me; toast: (m: string, bad?: boolean) => void; counts: { open: number; messages: number; requests: number }; reloadCounts: () => void; can: (area: 'orders' | 'today' | 'content' | 'people' | 'settings' | 'staff') => boolean }
const AdminCtx = createContext<Ctx | null>(null);
export const useAdmin = () => { const c = useContext(AdminCtx); if (!c) throw new Error('AdminCtx'); return c; };

const ALLOW = { orders: ['owner', 'manager', 'barista', 'server'], today: ['owner', 'manager', 'barista'], content: ['owner', 'manager'], people: ['owner', 'manager'], settings: ['owner', 'manager'], staff: ['owner'] } as const;

const NAV: Array<{ g: string; items: Array<{ href: string; label: string; icon: IconName; area: keyof typeof ALLOW }> }> = [
  { g: 'Operations', items: [
    { href: '/admin/', label: 'Dashboard', icon: 'menu', area: 'orders' }, { href: '/admin/board/', label: 'Order board', icon: 'bolt', area: 'orders' }, { href: '/admin/orders/', label: 'Orders', icon: 'bag', area: 'orders' },
    { href: '/admin/today/', label: 'Today and stock', icon: 'clock', area: 'today' } ] },
  { g: 'Catalogue', items: [
    { href: '/admin/menu/', label: 'Menu', icon: 'cup', area: 'content' }, { href: '/admin/beans/', label: 'Beans and plans', icon: 'bean', area: 'content' }, { href: '/admin/events/', label: 'Cuppings', icon: 'calendar', area: 'people' },
    { href: '/admin/content/', label: 'Journal and FAQ', icon: 'info', area: 'content' } ] },
  { g: 'People', items: [
    { href: '/admin/bookings/', label: 'Table bookings', icon: 'table', area: 'people' }, { href: '/admin/tables/', label: 'Tables and QR', icon: 'qr', area: 'people' }, { href: '/admin/club/', label: 'Club members', icon: 'star', area: 'people' },
    { href: '/admin/inbox/', label: 'Inbox and privacy', icon: 'mail', area: 'people' } ] },
  { g: 'Settings', items: [
    { href: '/admin/settings/business/', label: 'Business and hours', icon: 'pin', area: 'settings' }, { href: '/admin/settings/ordering/', label: 'Ordering and pickup', icon: 'phone', area: 'settings' },
    { href: '/admin/settings/legal/', label: 'Legal and privacy', icon: 'lock', area: 'settings' }, { href: '/admin/settings/brand/', label: 'Brand and languages', icon: 'globe', area: 'settings' },
    { href: '/admin/settings/staff/', label: 'Staff and roles', icon: 'user', area: 'staff' }, { href: '/admin/settings/account/', label: 'My account', icon: 'lock', area: 'orders' } ] },
];

export function Shell({ title, children, actions, area = 'orders' }: { title: string; children: React.ReactNode; actions?: React.ReactNode; area?: keyof typeof ALLOW }) {
  const router = useRouter();
  const path = usePathname() ?? '';
  const [me, setMe] = useState<Me | null>(null);
  const [open, setOpen] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: number; m: string; bad?: boolean }>>([]);
  const [counts, setCounts] = useState({ open: 0, messages: 0, requests: 0 });
  const toast = useCallback((m: string, bad?: boolean) => { const id = Date.now() + Math.random(); setToasts((x) => [...x.slice(-2), { id, m, bad }]); window.setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), bad ? 5000 : 2600); }, []);

  useEffect(() => {
    admin.get<{ user: Me; csrf: string; utcOffset?: number }>('/me').then((r) => { setCsrf(r.csrf); setCafeOffset(r.utcOffset); setMe(r.user); }).catch(() => router.replace('/admin/login/'));
  }, [router]);
  const reloadCounts = useCallback(() => { admin.get<{ open: Record<string, number>; newMessages: number; openRequests: number }>('/dashboard').then((d) => setCounts({ open: d.open.received + d.open.accepted, messages: d.newMessages, requests: d.openRequests })).catch(() => undefined); }, []);
  useEffect(() => { if (!me) return; reloadCounts(); const id = window.setInterval(reloadCounts, 45_000); return () => window.clearInterval(id); }, [me, reloadCounts]);
  useEffect(() => { setOpen(false); }, [path]);

  const ctx = useMemo<Ctx | null>(() => (me ? { me, toast, counts, reloadCounts, can: (a) => (ALLOW[a] as readonly string[]).includes(me.role) } : null), [me, toast, counts, reloadCounts]);
  if (!ctx || !me) return <div className="empty" style={{ paddingTop: 120 }}>Loading…</div>;
  const allowed = (ALLOW[area] as readonly string[]).includes(me.role);

  return (
    <AdminCtx.Provider value={ctx}>
      <div className="ad">
        <aside className={`ad__side ${open ? 'open' : ''}`} aria-label="Admin navigation">
          <div className="ad__brand"><Mark />halfway<small>ADMIN</small></div>
          <nav className="ad__nav">
            {NAV.map((g) => {
              const items = g.items.filter((i) => ctx.can(i.area));
              if (!items.length) return null;
              return (<div key={g.g}><div className="ad__grp">{g.g}</div>{items.map((i) => (
                <Link key={i.href} href={i.href} aria-current={path === i.href || path === i.href.slice(0, -1) ? 'page' : undefined}><Icon name={i.icon} />{i.label}
                  {i.href === '/admin/board/' && counts.open > 0 && <span className="badge">{counts.open}</span>}
                  {i.href === '/admin/inbox/' && counts.messages + counts.requests > 0 && <span className="badge">{counts.messages + counts.requests}</span>}</Link>))}</div>);
            })}
          </nav>
          <div className="ad__user"><span className="ad__avatar">{me.name.slice(0, 1).toUpperCase()}</span><div><b>{me.name}</b><span style={{ textTransform: 'capitalize' }}>{me.role}</span></div>
            <button className="btn btn--xs btn--ghost" style={{ marginInlineStart: 'auto', color: '#fff', borderColor: '#4a3d30' }} onClick={async () => { await admin.post('/auth/logout').catch(() => undefined); setCsrf(''); router.replace('/admin/login/'); }}>Sign out</button></div>
        </aside>
        <div className="ad__main">
          <div className="ad__top">
            <button className="btn btn--round btn--ghost burger-a" onClick={() => setOpen(!open)} aria-label="Menu"><Icon name="menu" /></button>
            <h1>{title}</h1>
            {actions}
            <a className="btn btn--sm btn--ghost" href="/en/" target="_blank" rel="noopener noreferrer">View site<Icon name="arrow" className="ico--arrow" /></a>
          </div>
          {allowed ? children : <div className="panel empty"><b>Your role ({me.role}) cannot open this page.</b></div>}
        </div>
      </div>
      <div className="toasts" aria-live="polite">{toasts.map((x) => (<div key={x.id} className="toast" style={x.bad ? { background: 'var(--bad)' } : undefined}><Icon name={x.bad ? 'warning' : 'check'} />{x.m}</div>))}</div>
    </AdminCtx.Provider>
  );
}

/* ------------------------------------------------------------------ data loading */
export function useFetch<T>(path: string | null, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const { toast } = (useContext(AdminCtx) ?? { toast: () => undefined }) as Pick<Ctx, 'toast'>;
  useEffect(() => {
    if (!path) return;
    let dead = false; setLoading(true);
    admin.get<T>(path).then((d) => { if (!dead) { setData(d); setErr(''); } }).catch((e) => { if (!dead) { setErr(e instanceof ApiError ? e.message : 'Failed'); if (e instanceof ApiError && e.status !== 403) toast(e.message, true); } }).finally(() => { if (!dead) setLoading(false); });
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, tick, ...deps]);
  return { data, setData, err, loading, reload: () => setTick((n) => n + 1) };
}

export function useAction() {
  const { toast } = useAdmin();
  return useCallback(async <T,>(fn: () => Promise<T>, ok?: string): Promise<T | null> => {
    try { const r = await fn(); if (ok) toast(ok); return r; } catch (e) { toast(e instanceof ApiError ? e.message : 'Something went wrong', true); return null; }
  }, [toast]);
}

/* ------------------------------------------------------------------ formatting */
export const fmtTime = (d: string | Date) => fmtT(new Date(d), 'en');
export const fmtDay = (d: string | Date) => fmtD(new Date(d), 'en');
export const fmtDT = (d: string | Date) => `${fmtDay(d)} ${fmtTime(d)}`;
export const mad = (n: number) => `${n} MAD`;
export const todayStr = () => cafeParts().date;
export const L3 = (v: { en?: string; fr?: string; ar?: string } | null | undefined) => v?.en ?? '';
export const statusPill = (s: string) => ({ received: 'pill--soft', accepted: 'pill--soft', preparing: 'pill--warn', ready: 'pill--ok', out: 'pill--ok', collected: 'pill--ink', cancelled: 'pill--bad', rejected: 'pill--bad', no_show: 'pill--bad', booked: 'pill--soft', arrived: 'pill--ok', attended: 'pill--ok', new: 'pill--warn', answered: 'pill--ok', spam: 'pill--bad', open: 'pill--warn', verified: 'pill--soft', done: 'pill--ok', rejected_: 'pill--bad', active: 'pill--ok', paused: 'pill--warn' } as Record<string, string>)[s] ?? '';

/* ------------------------------------------------------------------ form pieces */
export function Drawer({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); const p = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { window.removeEventListener('keydown', k); document.body.style.overflow = p; }; }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer-a" role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="btn btn--round btn--ghost" onClick={onClose} aria-label="Close"><Icon name="x" /></button></header>
        <div className="body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </aside>
    </>
  );
}

export function Field({ label, children, hint, full }: { label: string; children: React.ReactNode; hint?: string; full?: boolean }) {
  return <div className={`field ${full ? 'full' : ''}`}><span className="label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</div>;
}

export type LT = { en: string; fr?: string; ar?: string };
export function LtField({ label, value, onChange, multiline = false, full = true }: { label: string; value: LT; onChange: (v: LT) => void; multiline?: boolean; full?: boolean }) {
  const set = (k: 'en' | 'fr' | 'ar', v: string) => onChange({ ...value, [k]: v });
  return (
    <div className={`field ${full ? 'full' : ''}`}>
      <span className="label">{label}</span>
      <div className="lt">{(['en', 'fr', 'ar'] as const).map((k) => (
        <div key={k}><span>{k.toUpperCase()}</span>{multiline
          ? <textarea className="textarea" dir={k === 'ar' ? 'rtl' : 'ltr'} value={value[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
          : <input className="input" dir={k === 'ar' ? 'rtl' : 'ltr'} value={value[k] ?? ''} onChange={(e) => set(k, e.target.value)} />}</div>
      ))}</div>
    </div>
  );
}

export function Chips<T extends string>({ options, value, onChange, multi = false }: { options: ReadonlyArray<{ v: T; l: string }>; value: T[] | T | null; onChange: (v: never) => void; multi?: boolean }) {
  const arr = Array.isArray(value) ? value : value ? [value] : [];
  return <div className="chips-sel" role="group">{options.map((o) => (
    <button key={o.v} type="button" aria-pressed={arr.includes(o.v)} onClick={() => (multi ? (onChange as (v: T[]) => void)(arr.includes(o.v) ? arr.filter((x) => x !== o.v) : [...arr, o.v]) : (onChange as (v: T) => void)(o.v))}>{o.l}</button>))}</div>;
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} className="switch" onClick={() => onChange(!on)}><span className={`toggle ${on ? 'is-on' : ''}`} />{label}</button>;
}

export function NumberInput({ value, onChange, min, max, nullable = false, placeholder }: { value: number | null; onChange: (v: number | null) => void; min?: number; max?: number; nullable?: boolean; placeholder?: string }) {
  return <input className="input" type="number" inputMode="numeric" min={min} max={max} placeholder={placeholder} value={value ?? ''} onChange={(e) => { const v = e.target.value; onChange(v === '' ? (nullable ? null : 0) : Number(v)); }} />;
}

export const PHOTOS = Object.keys(images);
export function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const act = useAction();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="imgpick">
      {value ? <Media name={value} sizes="96px" /> : <div className="media" style={{ width: 96, height: 96 }} />}
      <div style={{ display: 'grid', gap: 8 }}>
        <select className="select" value={PHOTOS.includes(value) ? value : ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">{value.startsWith('u:') ? 'Uploaded photo' : 'Choose a photo from the library'}</option>
          {PHOTOS.map((p) => (<option key={p} value={p}>{p}</option>))}
        </select>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            const fd = new FormData(); fd.append('file', f);
            const r = await act(() => admin.upload<{ name: string }>('/media', fd), 'Photo uploaded and converted to WebP');
            if (r) onChange(r.name); e.target.value = '';
          }} />
          <button type="button" className="btn btn--xs btn--ghost" onClick={() => ref.current?.click()}><Icon name="plus" />Upload photo</button>
          <span className="field-hint">JPG, PNG or WebP, 600 px or wider, up to 8 MB. Converted to WebP.</span>
        </div>
      </div>
    </div>
  );
}

export function useConfirm() { return (msg: string) => window.confirm(msg); }

export function Pill({ s, children }: { s?: string; children?: React.ReactNode }) { return <span className={`pill ${statusPill(s ?? '')}`}>{children ?? (s ?? '').replace('_', ' ')}</span>; }
export function Empty({ children }: { children: React.ReactNode }) { return <div className="empty">{children}</div>; }
