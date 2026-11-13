'use client';

import { useMemo, useState } from 'react';
import { Shell, useFetch, useAction, Drawer, Field, LtField, Chips, Switch, NumberInput, ImageField, Pill, Empty, L3, mad, type LT } from '@/components/admin/kit';
import { admin } from '@/lib/api';
import { Media } from '@/components/Media';
import { Icon } from '@/components/Icon';

interface ItemRow { id: string; slug: string; name: LT; desc: LT; price: number; vatRate: number; img: string; available: boolean; soldOut: boolean; stock: number | null; dailyLimit: number | null; badge: string | null; periods: string; diet: string; allergens: string; options: string; prep: number; sort: number; category: { slug: string; name: LT } }
interface Cat { id: string; slug: string; name: LT; sort: number; active: boolean; _count?: { items: number } }
interface Opt { id: string; grp: string; key: string; name: LT; delta: number; sort: number; active: boolean }
const arr = (s: string) => (s ? s.split(',') : []);
type Form = { id?: string; slug: string; category: string; name: LT; desc: LT; price: number; vatRate: number; img: string; available: boolean; soldOut: boolean; stock: number | null; dailyLimit: number | null; badge: string | null; periods: string[]; diet: string[]; allergens: string[]; options: string[]; prep: number; sort: number };
const blank = (cat: string): Form => ({ slug: '', category: cat, name: { en: '' }, desc: { en: '' }, price: 20, vatRate: 0.1, img: 'flat-white', available: true, soldOut: false, stock: null, dailyLimit: null, badge: null, periods: ['morning', 'midday', 'evening'], diet: [], allergens: [], options: [], prep: 5, sort: 99 });
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function Items() {
  const { data, reload } = useFetch<ItemRow[]>('/items');
  const cats = useFetch<Cat[]>('/categories');
  const act = useAction();
  const [f, setF] = useState<Form | null>(null);
  const [q, setQ] = useState(''); const [cat, setCat] = useState('');
  const rows = useMemo(() => (data ?? []).filter((i) => (!cat || i.category.slug === cat) && (!q || (L3(i.name) + i.slug).toLowerCase().includes(q.toLowerCase()))), [data, q, cat]);
  const edit = (i: ItemRow, copy = false) => setF({ id: copy ? undefined : i.id, slug: copy ? `${i.slug}-copy` : i.slug, category: i.category.slug, name: i.name, desc: i.desc, price: i.price, vatRate: i.vatRate, img: i.img, available: i.available, soldOut: i.soldOut, stock: i.stock, dailyLimit: i.dailyLimit, badge: i.badge, periods: arr(i.periods), diet: arr(i.diet), allergens: arr(i.allergens), options: arr(i.options), prep: i.prep, sort: i.sort });
  const save = async () => {
    if (!f) return;
    const { id, ...body } = f;
    const r = await act(() => (id ? admin.put(`/items/${id}`, body) : admin.post('/items', body)), id ? 'Item saved' : 'Item created');
    if (r) { setF(null); reload(); }
  };
  const remove = async (i: ItemRow) => { if (!window.confirm(`Delete “${L3(i.name)}”? Past orders keep their copy.`)) return; await act(() => admin.del(`/items/${i.id}`), 'Item deleted'); reload(); };
  return (
    <>
      <div className="toolbar">
        <input className="input" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="select" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All categories</option>{(cats.data ?? []).map((c) => (<option key={c.id} value={c.slug}>{L3(c.name)}</option>))}</select>
        <button className="btn btn--sm btn--accent grow" onClick={() => setF(blank(cats.data?.[0]?.slug ?? 'coffee'))}><Icon name="plus" />New item</button>
      </div>
      <div className="panel"><div className="tbl-wrap"><table className="tbl"><thead><tr><th /><th>Item</th><th>Category</th><th className="num">Price</th><th>Stock</th><th>Status</th><th /></tr></thead><tbody>
        {rows.map((i) => (<tr key={i.id}><td style={{ width: 56 }}><div style={{ width: 44, height: 44, borderRadius: 12, overflow: 'hidden' }}><Media name={i.img} sizes="44px" /></div></td>
          <td><b>{L3(i.name)}</b><br /><small className="muted">{i.slug}</small></td><td>{L3(i.category.name)}</td><td className="num"><b>{mad(i.price)}</b></td><td>{i.stock === null ? '∞' : i.stock}</td>
          <td>{!i.available ? <Pill s="cancelled">hidden</Pill> : i.soldOut || i.stock === 0 ? <Pill s="paused">sold out</Pill> : <Pill s="active">on sale</Pill>}</td>
          <td style={{ whiteSpace: 'nowrap' }}><button className="btn btn--xs btn--ghost" onClick={() => edit(i)}>Edit</button> <button className="btn btn--xs btn--ghost" onClick={() => edit(i, true)}>Duplicate</button> <button className="btn btn--xs btn--ghost" onClick={() => remove(i)} aria-label="Delete"><Icon name="trash" width={14} height={14} /></button></td></tr>))}
      </tbody></table></div>{rows.length === 0 && <Empty>No items.</Empty>}</div>
      {f && (
        <Drawer title={f.id ? `Edit ${L3(f.name)}` : 'New item'} onClose={() => setF(null)} footer={<><button className="btn btn--ghost btn--sm" onClick={() => setF(null)}>Cancel</button><button className="btn btn--accent btn--sm" onClick={save}>Save</button></>}>
          <div className="form-grid">
            <LtField label="Name" value={f.name} onChange={(v) => setF({ ...f, name: v, slug: f.id || f.slug ? f.slug : slugify(v.en) })} />
            <LtField label="Description" value={f.desc} onChange={(v) => setF({ ...f, desc: v })} multiline />
            <Field label="Slug (used in links, cannot change after orders)"><input className="input" value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} disabled={!!f.id} /></Field>
            <Field label="Category"><select className="select" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{(cats.data ?? []).map((c) => (<option key={c.id} value={c.slug}>{L3(c.name)}</option>))}</select></Field>
            <Field label="Price (MAD, VAT included)"><NumberInput value={f.price} onChange={(v) => setF({ ...f, price: v ?? 0 })} min={0} max={5000} /></Field>
            <Field label="Prep time (minutes)"><NumberInput value={f.prep} onChange={(v) => setF({ ...f, prep: v ?? 5 })} min={1} max={60} /></Field>
            <Field label="Stock (empty = unlimited)"><NumberInput value={f.stock} onChange={(v) => setF({ ...f, stock: v })} nullable min={0} placeholder="Unlimited" /></Field>
            <Field label="Badge"><select className="select" value={f.badge ?? ''} onChange={(e) => setF({ ...f, badge: e.target.value || null })}><option value="">None</option><option value="new">New</option><option value="today">Today only</option></select></Field>
            <Field label="Photo" full><ImageField value={f.img} onChange={(v) => setF({ ...f, img: v })} /></Field>
            <Field label="Served during" full><Chips multi value={f.periods} onChange={(v: string[]) => setF({ ...f, periods: v })} options={[{ v: 'morning', l: 'Morning' }, { v: 'midday', l: 'Midday' }, { v: 'evening', l: 'Evening' }]} /></Field>
            <Field label="Diet" full><Chips multi value={f.diet} onChange={(v: string[]) => setF({ ...f, diet: v })} options={[{ v: 'vegan', l: 'Vegan' }, { v: 'veg', l: 'Vegetarian' }, { v: 'gf', l: 'Gluten free' }]} /></Field>
            <Field label="Allergens" full><Chips multi value={f.allergens} onChange={(v: string[]) => setF({ ...f, allergens: v })} options={['gluten', 'milk', 'egg', 'nuts', 'sesame', 'fish', 'soy'].map((a) => ({ v: a, l: a }))} /></Field>
            <Field label="Customer options" full><Chips multi value={f.options} onChange={(v: string[]) => setF({ ...f, options: v })} options={[{ v: 'size', l: 'Size' }, { v: 'milk', l: 'Milk' }, { v: 'extras', l: 'Extras' }]} /></Field>
            <div className="full" style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}><Switch on={f.available} onChange={(v) => setF({ ...f, available: v })} label="Visible on the site" /><Switch on={f.soldOut} onChange={(v) => setF({ ...f, soldOut: v })} label="Sold out" /></div>
          </div>
        </Drawer>
      )}
    </>
  );
}

function Categories() {
  const { data, reload } = useFetch<Cat[]>('/categories');
  const act = useAction();
  const [f, setF] = useState<(Omit<Cat, 'id'> & { id?: string }) | null>(null);
  const save = async () => { if (!f) return; const { id, _count, ...b } = f as Cat; const r = await act(() => (id ? admin.put(`/categories/${id}`, b) : admin.post('/categories', b)), 'Saved'); if (r) { setF(null); reload(); } };
  return (
    <>
      <div className="toolbar"><button className="btn btn--sm btn--accent grow" onClick={() => setF({ slug: '', name: { en: '' }, sort: 9, active: true })}><Icon name="plus" />New category</button></div>
      <div className="panel"><table className="tbl"><thead><tr><th>Name</th><th>Slug</th><th>Items</th><th>Order</th><th /></tr></thead><tbody>
        {(data ?? []).map((c) => (<tr key={c.id}><td><b>{L3(c.name)}</b> {!c.active && <Pill s="cancelled">hidden</Pill>}</td><td className="mono">{c.slug}</td><td>{c._count?.items ?? 0}</td><td>{c.sort}</td>
          <td style={{ whiteSpace: 'nowrap' }}><button className="btn btn--xs btn--ghost" onClick={() => setF(c)}>Edit</button> <button className="btn btn--xs btn--ghost" onClick={async () => { if (!window.confirm('Delete this category?')) return; if (await act(() => admin.del(`/categories/${c.id}`), 'Deleted')) reload(); }}>Delete</button></td></tr>))}
      </tbody></table></div>
      {f && (<Drawer title={f.id ? 'Edit category' : 'New category'} onClose={() => setF(null)} footer={<button className="btn btn--accent btn--sm" onClick={save}>Save</button>}>
        <LtField label="Name" value={f.name} onChange={(v) => setF({ ...f, name: v })} />
        <div className="form-grid"><Field label="Slug"><input className="input" value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} disabled={!!f.id} /></Field><Field label="Sort order"><NumberInput value={f.sort} onChange={(v) => setF({ ...f, sort: v ?? 0 })} /></Field></div>
        <Switch on={f.active} onChange={(v) => setF({ ...f, active: v })} label="Visible on the site" />
      </Drawer>)}
    </>
  );
}

function Options() {
  const { data, reload } = useFetch<Opt[]>('/options');
  const act = useAction();
  const [f, setF] = useState<(Omit<Opt, 'id'> & { id?: string }) | null>(null);
  const save = async () => { if (!f) return; const { id, grp, key, ...b } = f as Opt; const r = await act(() => (id ? admin.put(`/options/${id}`, b) : admin.post('/options', { grp, key, ...b })), 'Saved'); if (r) { setF(null); reload(); } };
  const label: Record<string, string> = { size: 'Sizes', milk: 'Milks', extra: 'Extras' };
  return (
    <>
      <div className="toolbar"><button className="btn btn--sm btn--accent grow" onClick={() => setF({ grp: 'extra', key: '', name: { en: '' }, delta: 0, sort: 9, active: true })}><Icon name="plus" />New option</button></div>
      <div className="grid-a cols-3">{['size', 'milk', 'extra'].map((g) => (
        <div key={g} className="panel"><h2>{label[g]}</h2><ul style={{ display: 'grid', gap: 8 }}>{(data ?? []).filter((o) => o.grp === g).map((o) => (
          <li key={o.id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span>{L3(o.name)}</span>{!o.active && <Pill s="cancelled">off</Pill>}<small className="muted">{o.delta >= 0 ? '+' : ''}{o.delta} MAD</small>
            <span style={{ marginInlineStart: 'auto' }}><button className="btn btn--xs btn--ghost" onClick={() => setF(o)}>Edit</button> <button className="btn btn--xs btn--ghost" onClick={async () => { if (!window.confirm('Delete this option?')) return; if (await act(() => admin.del(`/options/${o.id}`), 'Deleted')) reload(); }}>×</button></span></li>))}</ul></div>))}</div>
      {f && (<Drawer title={f.id ? 'Edit option' : 'New option'} onClose={() => setF(null)} footer={<button className="btn btn--accent btn--sm" onClick={save}>Save</button>}>
        <LtField label="Name" value={f.name} onChange={(v) => setF({ ...f, name: v })} />
        <div className="form-grid">
          <Field label="Group"><select className="select" value={f.grp} onChange={(e) => setF({ ...f, grp: e.target.value })} disabled={!!f.id}><option value="size">Size</option><option value="milk">Milk</option><option value="extra">Extra</option></select></Field>
          <Field label="Key"><input className="input" value={f.key} onChange={(e) => setF({ ...f, key: slugify(e.target.value) })} disabled={!!f.id} /></Field>
          <Field label="Price change (MAD)"><NumberInput value={f.delta} onChange={(v) => setF({ ...f, delta: v ?? 0 })} min={-50} max={100} /></Field>
          <Field label="Sort order"><NumberInput value={f.sort} onChange={(v) => setF({ ...f, sort: v ?? 0 })} /></Field>
        </div>
        <Switch on={f.active} onChange={(v) => setF({ ...f, active: v })} label="Available to customers" />
      </Drawer>)}
    </>
  );
}

export default function Page() {
  const [tab, setTab] = useState<'items' | 'cats' | 'opts'>('items');
  return (
    <Shell title="Menu" area="content">
      <div className="tabs" role="tablist">{([['items', 'Items'], ['cats', 'Categories'], ['opts', 'Sizes, milks, extras']] as const).map(([k, l]) => (<button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>))}</div>
      {tab === 'items' ? <Items /> : tab === 'cats' ? <Categories /> : <Options />}
    </Shell>
  );
}
