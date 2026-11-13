'use client';

import { useState } from 'react';
import { Shell, useFetch, useAction, Drawer, Field, LtField, Chips, Switch, NumberInput, ImageField, Pill, Empty, L3, mad, fmtDay, type LT } from '@/components/admin/kit';
import { admin } from '@/lib/api';
import { Media } from '@/components/Media';
import { Icon } from '@/components/Icon';

interface Bean { id: string; slug: string; name: LT; origin: LT; farm: LT; altitude: string; process: LT; variety: string; roast: number; notes: LT[]; batch: number; roastedAt: string; shelfDays: number; price250: number; price1000: number; img: string; badge: LT | null; uses: string; desc: LT; active: boolean; stock: number | null; sort: number }
interface Plan { id: string; name: string; phone: string; beanSlug: string; everyWeeks: number; weekday: number; status: string; createdAt: string }
interface Zone { id: string; key: string; name: LT; fee: number; min: number; active: boolean }
interface Promo { id: string; code: string; percent: number; active: boolean; uses: number }
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const notesText = (n: LT[], k: 'en' | 'fr' | 'ar') => n.map((x) => x[k] ?? x.en).join(', ');
const toNotes = (en: string, fr: string, ar: string): LT[] => en.split(',').map((x, i) => ({ en: x.trim(), fr: (fr.split(',')[i] ?? x).trim(), ar: (ar.split(',')[i] ?? x).trim() })).filter((x) => x.en);
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type BForm = Omit<Bean, 'id' | 'notes' | 'uses' | 'roastedAt'> & { id?: string; notesEn: string; notesFr: string; notesAr: string; uses: string[]; roastedAt: string };
const blank = (): BForm => ({ slug: '', name: { en: '' }, origin: { en: '' }, farm: { en: '' }, altitude: '', process: { en: 'Washed' }, variety: '', roast: 2, batch: 33, roastedAt: new Date().toISOString().slice(0, 10), shelfDays: 21, price250: 90, price1000: 320, img: 'roaster', badge: null, desc: { en: '' }, active: true, stock: null, sort: 9, notesEn: '', notesFr: '', notesAr: '', uses: ['filter'] });

function Beans() {
  const { data, reload } = useFetch<Bean[]>('/beans');
  const act = useAction();
  const [f, setF] = useState<BForm | null>(null);
  const edit = (b: Bean) => setF({ ...b, notesEn: notesText(b.notes, 'en'), notesFr: notesText(b.notes, 'fr'), notesAr: notesText(b.notes, 'ar'), uses: b.uses ? b.uses.split(',') : [], roastedAt: b.roastedAt.slice(0, 10) });
  const save = async () => {
    if (!f) return;
    const { id, notesEn, notesFr, notesAr, ...rest } = f;
    const body = { ...rest, notes: toNotes(notesEn, notesFr, notesAr), roastedAt: new Date(`${f.roastedAt}T07:00:00Z`).toISOString() };
    const r = await act(() => (id ? admin.put(`/beans/${id}`, body) : admin.post('/beans', body)), 'Coffee saved');
    if (r) { setF(null); reload(); }
  };
  return (
    <>
      <div className="toolbar"><button className="btn btn--sm btn--accent grow" onClick={() => setF(blank())}><Icon name="plus" />New roast</button></div>
      <div className="panel"><div className="tbl-wrap"><table className="tbl"><thead><tr><th /><th>Coffee</th><th>Batch</th><th>Roasted</th><th className="num">250 g</th><th className="num">1 kg</th><th>Status</th><th /></tr></thead><tbody>
        {(data ?? []).map((b) => { const age = Math.floor((Date.now() - new Date(b.roastedAt).getTime()) / 86_400_000); return (
          <tr key={b.id}><td style={{ width: 56 }}><div style={{ width: 44, height: 44, borderRadius: 12, overflow: 'hidden' }}><Media name={b.img} sizes="44px" /></div></td><td><b>{L3(b.name)}</b><br /><small className="muted">{L3(b.origin)}</small></td><td>{b.batch}</td>
            <td>{fmtDay(b.roastedAt)} <Pill s={age > b.shelfDays ? 'cancelled' : age > b.shelfDays - 5 ? 'paused' : 'active'}>{age}d</Pill></td><td className="num">{mad(b.price250)}</td><td className="num">{mad(b.price1000)}</td>
            <td>{!b.active ? <Pill s="cancelled">hidden</Pill> : b.stock === 0 ? <Pill s="paused">sold out</Pill> : <Pill s="active">on sale</Pill>}</td>
            <td style={{ whiteSpace: 'nowrap' }}><button className="btn btn--xs btn--ghost" onClick={() => edit(b)}>Edit</button> <button className="btn btn--xs btn--ghost" onClick={async () => { if (!window.confirm('Delete this coffee?')) return; if (await act(() => admin.del(`/beans/${b.id}`), 'Deleted')) reload(); }}>Delete</button></td></tr>); })}
      </tbody></table></div></div>
      {f && (
        <Drawer title={f.id ? `Edit ${L3(f.name)}` : 'New roast'} onClose={() => setF(null)} footer={<><button className="btn btn--ghost btn--sm" onClick={() => setF(null)}>Cancel</button><button className="btn btn--accent btn--sm" onClick={save}>Save</button></>}>
          <div className="form-grid">
            <LtField label="Name" value={f.name} onChange={(v) => setF({ ...f, name: v, slug: f.id || f.slug ? f.slug : slugify(v.en) })} />
            <LtField label="Short description" value={f.desc} onChange={(v) => setF({ ...f, desc: v })} multiline />
            <LtField label="Origin" value={f.origin} onChange={(v) => setF({ ...f, origin: v })} />
            <LtField label="Producer" value={f.farm} onChange={(v) => setF({ ...f, farm: v })} />
            <LtField label="Process" value={f.process} onChange={(v) => setF({ ...f, process: v })} />
            <Field label="Slug"><input className="input" value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} disabled={!!f.id} /></Field>
            <Field label="Altitude"><input className="input" value={f.altitude} onChange={(e) => setF({ ...f, altitude: e.target.value })} placeholder="1,800 m" /></Field>
            <Field label="Variety"><input className="input" value={f.variety} onChange={(e) => setF({ ...f, variety: e.target.value })} /></Field>
            <Field label="Roast level (1 light to 5 dark)"><NumberInput value={f.roast} onChange={(v) => setF({ ...f, roast: Math.min(5, Math.max(1, v ?? 2)) })} min={1} max={5} /></Field>
            <Field label="Batch number"><NumberInput value={f.batch} onChange={(v) => setF({ ...f, batch: v ?? 1 })} min={1} /></Field>
            <Field label="Roast date"><input className="input" type="date" value={f.roastedAt} onChange={(e) => setF({ ...f, roastedAt: e.target.value })} /></Field>
            <Field label="Peak flavour days"><NumberInput value={f.shelfDays} onChange={(v) => setF({ ...f, shelfDays: v ?? 21 })} min={7} max={60} /></Field>
            <Field label="Price 250 g (MAD)"><NumberInput value={f.price250} onChange={(v) => setF({ ...f, price250: v ?? 0 })} min={1} /></Field>
            <Field label="Price 1 kg (MAD)"><NumberInput value={f.price1000} onChange={(v) => setF({ ...f, price1000: v ?? 0 })} min={1} /></Field>
            <Field label="Bags in stock (empty = unlimited)"><NumberInput value={f.stock} onChange={(v) => setF({ ...f, stock: v })} nullable min={0} /></Field>
            <Field label="Sort order"><NumberInput value={f.sort} onChange={(v) => setF({ ...f, sort: v ?? 0 })} /></Field>
            <Field label="Tasting notes, comma separated (EN)" full><input className="input" value={f.notesEn} onChange={(e) => setF({ ...f, notesEn: e.target.value })} placeholder="Apricot, Cascara, Jasmine" /></Field>
            <Field label="Notes (FR, same order)" full><input className="input" value={f.notesFr} onChange={(e) => setF({ ...f, notesFr: e.target.value })} /></Field>
            <Field label="Notes (AR, same order)" full><input className="input" dir="rtl" value={f.notesAr} onChange={(e) => setF({ ...f, notesAr: e.target.value })} /></Field>
            <Field label="Best for" full><Chips multi value={f.uses} onChange={(v: string[]) => setF({ ...f, uses: v })} options={[{ v: 'filter', l: 'Filter' }, { v: 'espresso', l: 'Espresso' }]} /></Field>
            <Field label="Photo" full><ImageField value={f.img} onChange={(v) => setF({ ...f, img: v })} /></Field>
            <div className="full"><Switch on={f.active} onChange={(v) => setF({ ...f, active: v })} label="Visible on the site" /></div>
          </div>
        </Drawer>
      )}
    </>
  );
}

function Plans() {
  const { data, reload } = useFetch<Plan[]>('/plans');
  const act = useAction();
  return (
    <div className="panel"><h2>Pickup plans (subscriptions)</h2><div className="tbl-wrap"><table className="tbl"><thead><tr><th>Customer</th><th>Coffee</th><th>Rhythm</th><th>Collect on</th><th>Status</th><th /></tr></thead><tbody>
      {(data ?? []).map((p) => (<tr key={p.id}><td><b>{p.name}</b><br /><small className="muted mono" dir="ltr">{p.phone}</small></td><td>{p.beanSlug}</td><td>Every {p.everyWeeks === 4 ? 'month' : p.everyWeeks === 1 ? 'week' : `${p.everyWeeks} weeks`}</td><td>{days[p.weekday]}</td><td><Pill s={p.status} /></td>
        <td style={{ whiteSpace: 'nowrap' }}>{['active', 'paused', 'cancelled'].filter((s) => s !== p.status).map((s) => (<button key={s} className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/plans/${p.id}`, { status: s }), 'Plan updated'); reload(); }}>{s === 'active' ? 'Resume' : s === 'paused' ? 'Pause' : 'Cancel'}</button>))}</td></tr>))}
    </tbody></table></div>{(data ?? []).length === 0 && <Empty>No plans yet.</Empty>}</div>
  );
}

function Delivery() {
  const zones = useFetch<Zone[]>('/zones'); const promos = useFetch<Promo[]>('/promos');
  const act = useAction();
  const [z, setZ] = useState<(Omit<Zone, 'id'> & { id?: string }) | null>(null);
  const [p, setP] = useState<{ code: string; percent: number; active: boolean } | null>(null);
  return (
    <div className="grid-a cols-2">
      <div className="panel"><h2>Delivery zones <button className="btn btn--xs btn--accent grow" onClick={() => setZ({ key: '', name: { en: '' }, fee: 15, min: 80, active: true })}>Add zone</button></h2>
        <table className="tbl"><thead><tr><th>Zone</th><th className="num">Fee</th><th className="num">Minimum</th><th /></tr></thead><tbody>{(zones.data ?? []).map((x) => (<tr key={x.id}><td><b>{L3(x.name)}</b> {!x.active && <Pill s="cancelled">off</Pill>}</td><td className="num">{mad(x.fee)}</td><td className="num">{mad(x.min)}</td><td><button className="btn btn--xs btn--ghost" onClick={() => setZ(x)}>Edit</button> <button className="btn btn--xs btn--ghost" onClick={async () => { if (!window.confirm('Delete zone?')) return; if (await act(() => admin.del(`/zones/${x.id}`), 'Deleted')) zones.reload(); }}>×</button></td></tr>))}</tbody></table>
        <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Delivery is cash on delivery inside these zones only. No shipping outside Tangier.</p></div>
      <div className="panel"><h2>Promo codes <button className="btn btn--xs btn--accent grow" onClick={() => setP({ code: '', percent: 10, active: true })}>Add code</button></h2>
        <table className="tbl"><thead><tr><th>Code</th><th className="num">Discount</th><th className="num">Used</th><th /></tr></thead><tbody>{(promos.data ?? []).map((x) => (<tr key={x.id}><td><b className="mono">{x.code}</b> {!x.active && <Pill s="cancelled">off</Pill>}</td><td className="num">{x.percent}%</td><td className="num">{x.uses}</td><td style={{ whiteSpace: 'nowrap' }}><button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.put(`/promos/${x.id}`, { active: !x.active }), 'Updated'); promos.reload(); }}>{x.active ? 'Turn off' : 'Turn on'}</button> <button className="btn btn--xs btn--ghost" onClick={async () => { if (await act(() => admin.del(`/promos/${x.id}`), 'Deleted')) promos.reload(); }}>×</button></td></tr>))}</tbody></table></div>
      {z && (<Drawer title={z.id ? 'Edit zone' : 'New zone'} onClose={() => setZ(null)} footer={<button className="btn btn--accent btn--sm" onClick={async () => { const { id, ...b } = z as Zone; const r = await act(() => (id ? admin.put(`/zones/${id}`, { name: b.name, fee: b.fee, min: b.min, active: b.active }) : admin.post('/zones', b)), 'Saved'); if (r) { setZ(null); zones.reload(); } }}>Save</button>}>
        <LtField label="Name" value={z.name} onChange={(v) => setZ({ ...z, name: v, key: z.id || z.key ? z.key : slugify(v.en) })} />
        <div className="form-grid"><Field label="Key"><input className="input" value={z.key} onChange={(e) => setZ({ ...z, key: slugify(e.target.value) })} disabled={!!z.id} /></Field><Field label="Delivery fee (MAD)"><NumberInput value={z.fee} onChange={(v) => setZ({ ...z, fee: v ?? 0 })} min={0} /></Field><Field label="Minimum order (MAD)"><NumberInput value={z.min} onChange={(v) => setZ({ ...z, min: v ?? 0 })} min={0} /></Field></div>
        <Switch on={z.active} onChange={(v) => setZ({ ...z, active: v })} label="Active" /></Drawer>)}
      {p && (<Drawer title="New promo code" onClose={() => setP(null)} footer={<button className="btn btn--accent btn--sm" onClick={async () => { const r = await act(() => admin.post('/promos', p), 'Code created'); if (r) { setP(null); promos.reload(); } }}>Create</button>}>
        <div className="form-grid"><Field label="Code (letters and numbers)"><input className="input mono" value={p.code} onChange={(e) => setP({ ...p, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} /></Field><Field label="Discount (%)"><NumberInput value={p.percent} onChange={(v) => setP({ ...p, percent: v ?? 1 })} min={1} max={100} /></Field></div></Drawer>)}
    </div>
  );
}

export default function Page() {
  const [tab, setTab] = useState<'beans' | 'plans' | 'delivery'>('beans');
  return (
    <Shell title="Beans and plans" area="content">
      <div className="tabs" role="tablist">{([['beans', 'Roasts'], ['plans', 'Pickup plans'], ['delivery', 'Delivery and promos']] as const).map(([k, l]) => (<button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>))}</div>
      {tab === 'beans' ? <Beans /> : tab === 'plans' ? <Plans /> : <Delivery />}
    </Shell>
  );
}
