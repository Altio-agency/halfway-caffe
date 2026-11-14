'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAdmin, useFetch, useAction, Field, LtField, Switch, NumberInput, Chips, Pill, Empty, fmtDT, type LT } from './kit';
import { admin } from '@/lib/api';
import { Icon } from '../Icon';

interface S {
  business: { name: string; legalName: string; address: string; phone: string; whatsapp: string; email: string; timezone: string; currency: string; vat: number; socials: { instagram: string; facebook: string; tiktok: string }; nextRoast: LT };
  hours: { days: Record<string, [string, string]>; lunch: { from: string; to: string; cutoff: string } };
  ordering: { pickup: boolean; delivery: boolean; table: boolean; whatsapp: boolean; slotMinutes: number; perSlot: number; leadMinutes: number; holdMinutes: number; cutoffBeforeClose: number; maxOpenPerPhone: number; noShowBlockAt: number; tableBooking: { maxPerSlot: number; minGuests: number; maxGuests: number; durationMin: number } };
  brand: { accent: string; ink: string; page: string; languages: string[]; defaultLang: string; displayCurrency: string };
  legal: { updated: string; cookieBanner: boolean; dataRequestDays: number };
}

function useGroup<K extends keyof S>(key: K) {
  const { data } = useFetch<S>('/settings');
  const act = useAction();
  const [v, setV] = useState<S[K] | null>(null);
  useEffect(() => { if (data) setV(structuredClone(data[key])); }, [data, key]);
  const save = async (body?: Partial<S[K]>) => { const r = await act(() => admin.put<S[K]>(`/settings/${key}`, body ?? v), 'Settings saved'); if (r) setV(r); };
  return { v, setV, save };
}

const SaveBar = ({ onSave }: { onSave: () => void }) => (<div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}><button className="btn btn--accent" onClick={onSave}>Save changes</button></div>);
const DAYS: Array<[string, string]> = [['1', 'Monday'], ['2', 'Tuesday'], ['3', 'Wednesday'], ['4', 'Thursday'], ['5', 'Friday'], ['6', 'Saturday'], ['0', 'Sunday']];

/* ------------------------------------------------------------------ business and hours */
export function BusinessSettings() {
  const b = useGroup('business'); const h = useGroup('hours');
  if (!b.v || !h.v) return <Empty>Loading…</Empty>;
  const bv = b.v, hv = h.v;
  return (
    <div className="grid-a">
      <div className="panel"><h2>Business details</h2>
        <div className="form-grid">
          <Field label="Trading name"><input className="input" value={bv.name} onChange={(e) => b.setV({ ...bv, name: e.target.value })} /></Field>
          <Field label="Legal name (for the legal pages)"><input className="input" value={bv.legalName} onChange={(e) => b.setV({ ...bv, legalName: e.target.value })} /></Field>
          <Field label="Address" full><input className="input" value={bv.address} onChange={(e) => b.setV({ ...bv, address: e.target.value })} /></Field>
          <Field label="Phone"><input className="input" dir="ltr" value={bv.phone} onChange={(e) => b.setV({ ...bv, phone: e.target.value })} /></Field>
          <Field label="WhatsApp number (digits only, with country code)" hint="Example: 212612345678. Used by every WhatsApp button."><input className="input" dir="ltr" value={bv.whatsapp} onChange={(e) => b.setV({ ...bv, whatsapp: e.target.value.replace(/\D/g, '') })} /></Field>
          <Field label="Contact email"><input className="input" type="email" value={bv.email} onChange={(e) => b.setV({ ...bv, email: e.target.value })} /></Field>
          <Field label="Time zone"><input className="input" value={bv.timezone} onChange={(e) => b.setV({ ...bv, timezone: e.target.value })} /></Field>
          <Field label="VAT included in prices (%)"><NumberInput value={bv.vat} onChange={(v) => b.setV({ ...bv, vat: v ?? 0 })} min={0} max={30} /></Field>
          <Field label="Instagram"><input className="input" value={bv.socials.instagram} onChange={(e) => b.setV({ ...bv, socials: { ...bv.socials, instagram: e.target.value } })} /></Field>
          <Field label="Facebook"><input className="input" value={bv.socials.facebook} onChange={(e) => b.setV({ ...bv, socials: { ...bv.socials, facebook: e.target.value } })} /></Field>
          <Field label="TikTok"><input className="input" value={bv.socials.tiktok} onChange={(e) => b.setV({ ...bv, socials: { ...bv.socials, tiktok: e.target.value } })} /></Field>
          <LtField label="Next roast (shown in the footer and home page)" value={bv.nextRoast} onChange={(v) => b.setV({ ...bv, nextRoast: v })} />
        </div>
        <SaveBar onSave={() => b.save()} />
      </div>
      <div className="panel"><h2>Opening hours</h2>
        <table className="tbl"><thead><tr><th>Day</th><th>Opens</th><th>Closes</th></tr></thead><tbody>
          {DAYS.map(([k, name]) => (<tr key={k}><td><b>{name}</b></td><td><input className="input" type="time" style={{ width: 130, minHeight: 40 }} value={hv.days[k][0]} onChange={(e) => h.setV({ ...hv, days: { ...hv.days, [k]: [e.target.value, hv.days[k][1]] } })} /></td><td><input className="input" type="time" style={{ width: 130, minHeight: 40 }} value={hv.days[k][1]} onChange={(e) => h.setV({ ...hv, days: { ...hv.days, [k]: [hv.days[k][0], e.target.value] } })} /></td></tr>))}
        </tbody></table>
        <div className="form-grid" style={{ marginTop: 14 }}>
          <Field label="Lunch menu starts"><input className="input" type="time" value={hv.lunch.from} onChange={(e) => h.setV({ ...hv, lunch: { ...hv.lunch, from: e.target.value } })} /></Field>
          <Field label="Lunch menu ends"><input className="input" type="time" value={hv.lunch.to} onChange={(e) => h.setV({ ...hv, lunch: { ...hv.lunch, to: e.target.value } })} /></Field>
          <Field label="Same-day lunch combo cut-off" hint="Combos for today stop being orderable after this time."><input className="input" type="time" value={hv.lunch.cutoff} onChange={(e) => h.setV({ ...hv, lunch: { ...hv.lunch, cutoff: e.target.value } })} /></Field>
        </div>
        <p className="muted" style={{ fontSize: 13 }}>These hours drive the “Open now” badge, the pickup time slots and table bookings.</p>
        <SaveBar onSave={() => h.save()} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ ordering and pickup */
export function OrderingSettings() {
  const o = useGroup('ordering');
  if (!o.v) return <Empty>Loading…</Empty>;
  const v = o.v; const set = (p: Partial<S['ordering']>) => o.setV({ ...v, ...p });
  const num = (label: string, k: keyof S['ordering'], min: number, max: number, hint?: string) => (<Field label={label} hint={hint}><NumberInput value={v[k] as number} onChange={(n) => set({ [k]: n ?? min } as Partial<S['ordering']>)} min={min} max={max} /></Field>);
  const tb = v.tableBooking;
  return (
    <div className="grid-a">
      <div className="panel"><h2>Ways to order</h2>
        <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap' }}>
          <Switch on={v.pickup} onChange={(x) => set({ pickup: x })} label="Pickup" /><Switch on={v.delivery} onChange={(x) => set({ delivery: x })} label="Delivery (cash on delivery)" /><Switch on={v.table} onChange={(x) => set({ table: x })} label="At table (QR)" /><Switch on={v.whatsapp} onChange={(x) => set({ whatsapp: x })} label="WhatsApp ordering" />
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>There is no online payment. Customers pay at the counter or in cash on delivery. Delivery zones and promo codes are under <Link href="/admin/beans/" style={{ textDecoration: 'underline' }}>Beans and plans</Link>.</p>
      </div>
      <div className="panel"><h2>Pickup time slots</h2>
        <div className="form-grid">
          <Field label="Slot length (minutes)"><select className="select" value={v.slotMinutes} onChange={(e) => set({ slotMinutes: Number(e.target.value) })}>{[5, 10, 15, 20, 30].map((n) => (<option key={n} value={n}>{n}</option>))}</select></Field>
          {num('Orders per slot', 'perSlot', 1, 50, 'A slot shows “Full” at this number.')}
          {num('Lead time (minutes)', 'leadMinutes', 0, 120, 'The earliest pickup is now plus this. It is your “ready in 8 minutes” promise.')}
          {num('Hold time (minutes)', 'holdMinutes', 5, 120, 'A ready order is kept this long, then counted as a no-show.')}
          {num('Stop orders before closing (minutes)', 'cutoffBeforeClose', 0, 120)}
          {num('Max open orders per phone', 'maxOpenPerPhone', 1, 10, 'Stops one number from reserving every slot.')}
          {num('Block after this many no-shows', 'noShowBlockAt', 1, 20, 'Blocked numbers must message you on WhatsApp. You can unblock them in Club members.')}
        </div>
        <SaveBar onSave={() => o.save()} />
      </div>
      <div className="panel"><h2>Table bookings</h2>
        <div className="form-grid">
          <Field label="Smallest group"><NumberInput value={tb.minGuests} onChange={(n) => set({ tableBooking: { ...tb, minGuests: n ?? 6 } })} min={2} max={20} /></Field>
          <Field label="Largest group online"><NumberInput value={tb.maxGuests} onChange={(n) => set({ tableBooking: { ...tb, maxGuests: n ?? 14 } })} min={2} max={40} /></Field>
          <Field label="Bookings per time"><NumberInput value={tb.maxPerSlot} onChange={(n) => set({ tableBooking: { ...tb, maxPerSlot: n ?? 3 } })} min={1} max={20} /></Field>
          <Field label="How long a booking lasts (minutes)"><NumberInput value={tb.durationMin} onChange={(n) => set({ tableBooking: { ...tb, durationMin: n ?? 90 } })} min={30} max={300} /></Field>
        </div>
        <SaveBar onSave={() => o.save()} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ legal and privacy */
export function LegalSettings() {
  const l = useGroup('legal');
  if (!l.v) return <Empty>Loading…</Empty>;
  const v = l.v;
  return (
    <div className="grid-a cols-2">
      <div className="panel"><h2>Privacy settings</h2>
        <div style={{ display: 'grid', gap: 14 }}>
          <Switch on={v.cookieBanner} onChange={(x) => l.setV({ ...v, cookieBanner: x })} label="Show the cookie choice banner" />
          <Field label="Days to answer a data request" hint="Shown to visitors and used for the due date in the queue."><NumberInput value={v.dataRequestDays} onChange={(n) => l.setV({ ...v, dataRequestDays: n ?? 30 })} min={1} max={90} /></Field>
          <Field label="Legal pages last reviewed"><input className="input" value={v.updated} onChange={(e) => l.setV({ ...v, updated: e.target.value })} placeholder="e.g. 12 November 2026" /></Field>
        </div>
        <SaveBar onSave={() => l.save()} />
      </div>
      <div className="panel"><h2>Queues and logs</h2>
        <p style={{ marginBottom: 12 }}>Data requests (export, delete, correct) and the cookie consent log live in the inbox.</p>
        <Link className="btn btn--sm btn--ink" href="/admin/inbox/">Open data requests<Icon name="arrow" className="ico--arrow" /></Link>
        <div className="notice-box" style={{ marginTop: 16 }}><Icon name="warning" width={16} height={16} />The legal pages on the site are template text with [brackets]. Replace the placeholders and have them reviewed for your country before you rely on them.</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ brand and languages */
export function BrandSettings() {
  const b = useGroup('brand');
  if (!b.v) return <Empty>Loading…</Empty>;
  const v = b.v;
  const lang = [{ v: 'en', l: 'English' }, { v: 'fr', l: 'Français' }, { v: 'ar', l: 'العربية' }];
  return (
    <div className="grid-a cols-2">
      <div className="panel"><h2>Colours</h2>
        <div className="form-grid">
          {([['accent', 'Accent (buttons, highlights)'], ['ink', 'Ink (text, dark sections)'], ['page', 'Page background']] as const).map(([k, label]) => (
            <Field key={k} label={label}><div style={{ display: 'flex', gap: 8 }}><input type="color" value={v[k]} onChange={(e) => b.setV({ ...v, [k]: e.target.value })} style={{ width: 52, height: 44, border: 0, background: 'none' }} /><input className="input mono" value={v[k]} onChange={(e) => b.setV({ ...v, [k]: e.target.value })} /></div></Field>))}
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Colours apply on the public site right after you save. Check text contrast before choosing a very light accent.</p>
        <SaveBar onSave={() => b.save()} />
      </div>
      <div className="panel"><h2>Languages</h2>
        <Field label="Languages visitors can choose"><Chips multi value={v.languages} onChange={(x: string[]) => b.setV({ ...v, languages: x.length ? x : v.languages })} options={lang} /></Field>
        <Field label="Default language"><Chips value={v.defaultLang} onChange={(x: string) => b.setV({ ...v, defaultLang: x })} options={lang} /></Field>
        <p className="muted" style={{ fontSize: 13 }}>Menu, beans, events and journal text are written in all three languages in their editors. Missing translations fall back to English.</p>
        <SaveBar onSave={() => b.save()} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ staff and roles (owner) */
interface Staff { id: string; email: string; name: string; role: string; active: boolean; totpEnabled: boolean; lastLoginAt: string | null; locked: boolean }
interface Audit { id: string; actorEmail: string; action: string; entity: string; entityId?: string | null; at: string; ip?: string | null }
const PERMS: Array<[string, string[]]> = [['Order board, orders, redeem rewards', ['owner', 'manager', 'barista', 'server']], ['Today: stock and kitchen status', ['owner', 'manager', 'barista']], ['Menu, beans, journal, FAQ', ['owner', 'manager']], ['Bookings, club, gift cards, inbox, events', ['owner', 'manager']], ['Settings and data requests', ['owner', 'manager']], ['Staff accounts, delete data, activity log', ['owner']]];

export function StaffSettings() {
  const { data, reload } = useFetch<Staff[]>('/staff'); const audit = useFetch<Audit[]>('/audit');
  const { me } = useAdmin(); const act = useAction();
  const [f, setF] = useState({ email: '', name: '', role: 'barista', password: '' });
  const [tab, setTab] = useState<'staff' | 'log'>('staff');
  return (
    <div className="grid-a">
      <div className="tabs"><button aria-selected={tab === 'staff'} onClick={() => setTab('staff')}>Staff</button><button aria-selected={tab === 'log'} onClick={() => setTab('log')}>Activity log</button></div>
      {tab === 'staff' ? (
        <>
          <div className="panel"><div className="tbl-wrap"><table className="tbl"><thead><tr><th>Person</th><th>Role</th><th>2-step</th><th>Last sign-in</th><th /></tr></thead><tbody>
            {(data ?? []).map((u) => (<tr key={u.id}><td><b>{u.name}</b> {!u.active && <Pill s="cancelled">off</Pill>} {u.locked && <Pill s="paused">locked</Pill>}<br /><small className="muted">{u.email}</small></td>
              <td><select className="select" style={{ minHeight: 36, padding: '4px 10px', width: 130 }} value={u.role} disabled={u.id === me.id} onChange={async (e) => { await act(() => admin.patch(`/staff/${u.id}`, { role: e.target.value }), 'Role changed. They were signed out.'); reload(); }}>{['owner', 'manager', 'barista', 'server'].map((r) => (<option key={r}>{r}</option>))}</select></td>
              <td>{u.totpEnabled ? <Pill s="active">on</Pill> : <Pill s="paused">off</Pill>}</td><td>{u.lastLoginAt ? fmtDT(u.lastLoginAt) : 'never'}</td>
              <td style={{ whiteSpace: 'nowrap' }}>{u.locked && <button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/staff/${u.id}`, { unlock: true }), 'Unlocked'); reload(); }}>Unlock</button>} <button className="btn btn--xs btn--ghost" onClick={async () => { const p = window.prompt('New password (10+ characters, upper, lower and a number):'); if (!p) return; await act(() => admin.patch(`/staff/${u.id}`, { password: p }), 'Password reset. They were signed out.'); }}>Reset password</button>
                {u.id !== me.id && <> <button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/staff/${u.id}`, { active: !u.active }), u.active ? 'Deactivated' : 'Reactivated'); reload(); }}>{u.active ? 'Deactivate' : 'Reactivate'}</button> <button className="btn btn--xs btn--ghost" onClick={async () => { if (!window.confirm(`Delete ${u.name}?`)) return; if (await act(() => admin.del(`/staff/${u.id}`), 'Deleted')) reload(); }}>Delete</button></>}</td></tr>))}
          </tbody></table></div></div>
          <div className="grid-a cols-2">
            <div className="panel"><h2>Add a team member</h2>
              <div className="form-grid">
                <Field label="Name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
                <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
                <Field label="Role"><select className="select" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>{['manager', 'barista', 'server', 'owner'].map((r) => (<option key={r}>{r}</option>))}</select></Field>
                <Field label="Starting password" hint="10+ characters with upper case, lower case and a number. They should change it."><input className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="off" /></Field>
              </div>
              <button className="btn btn--accent btn--sm" style={{ marginTop: 12 }} onClick={async () => { const r = await act(() => admin.post('/staff', f), 'Team member added'); if (r) { setF({ email: '', name: '', role: 'barista', password: '' }); reload(); } }}>Add</button></div>
            <div className="panel"><h2>What each role can do</h2><table className="tbl"><thead><tr><th /><th>Owner</th><th>Manager</th><th>Barista</th><th>Server</th></tr></thead><tbody>{PERMS.map(([p, roles]) => (<tr key={p}><td>{p}</td>{['owner', 'manager', 'barista', 'server'].map((r) => (<td key={r} style={{ textAlign: 'center' }}>{roles.includes(r) ? '✓' : ''}</td>))}</tr>))}</tbody></table></div>
          </div>
        </>
      ) : (
        <div className="panel"><div className="tbl-wrap"><table className="tbl"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>On</th><th>From</th></tr></thead><tbody>{(audit.data ?? []).map((a) => (<tr key={a.id}><td>{fmtDT(a.at)}</td><td>{a.actorEmail}</td><td><b>{a.action}</b></td><td>{a.entity}</td><td className="mono">{a.ip}</td></tr>))}</tbody></table></div></div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ my account */
export function AccountSettings() {
  const { me } = useAdmin(); const act = useAction();
  const [pw, setPw] = useState({ current: '', next: '' });
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [code, setCode] = useState(''); const [off, setOff] = useState('');
  const [on, setOn] = useState(me.totpEnabled);
  return (
    <div className="grid-a cols-2">
      <div className="panel"><h2>Change password</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          <Field label="Current password"><input className="input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
          <Field label="New password" hint="10+ characters with upper case, lower case and a number. Other devices are signed out."><input className="input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
          <button className="btn btn--accent btn--sm" style={{ justifySelf: 'start' }} onClick={async () => { const r = await act(() => admin.post('/me/password', { current: pw.current, next: pw.next }), 'Password changed'); if (r) setPw({ current: '', next: '' }); }}>Update password</button>
        </div>
      </div>
      <div className="panel"><h2>Two-step sign-in {on ? <Pill s="active">on</Pill> : <Pill s="paused">off</Pill>}</h2>
        <p className="muted" style={{ marginBottom: 12 }}>A 6-digit code from an authenticator app (Google Authenticator, Authy, 1Password) is asked after your password. Strongly recommended for owners and managers.</p>
        {!on && !setup && <button className="btn btn--ink btn--sm" onClick={async () => { const r = await act(() => admin.post<{ secret: string; qr: string }>('/me/2fa/setup')); if (r) setSetup(r); }}>Set up two-step sign-in</button>}
        {setup && !on && (<div style={{ display: 'grid', gap: 12 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr} alt="QR code to scan with your authenticator app" width={180} height={180} style={{ borderRadius: 12, border: '1px solid var(--line)' }} />
          <small className="muted">Cannot scan? Enter this key: <b className="mono">{setup.secret}</b></small>
          <Field label="Enter the 6-digit code to finish"><input className="input" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} style={{ maxWidth: 200, letterSpacing: '0.3em' }} /></Field>
          <button className="btn btn--accent btn--sm" style={{ justifySelf: 'start' }} onClick={async () => { const r = await act(() => admin.post('/me/2fa/enable', { code }), 'Two-step sign-in is on'); if (r) { setOn(true); setSetup(null); setCode(''); } }}>Turn on</button></div>)}
        {on && (<div style={{ display: 'grid', gap: 12 }}><Field label="Your password, to turn it off"><input className="input" type="password" value={off} onChange={(e) => setOff(e.target.value)} /></Field>
          <button className="btn btn--ghost btn--sm" style={{ justifySelf: 'start' }} onClick={async () => { const r = await act(() => admin.post('/me/2fa/disable', { password: off }), 'Two-step sign-in is off'); if (r) { setOn(false); setOff(''); } }}>Turn off</button></div>)}
      </div>
    </div>
  );
}
