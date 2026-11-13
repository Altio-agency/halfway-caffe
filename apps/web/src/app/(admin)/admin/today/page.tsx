'use client';

import { useEffect, useState } from 'react';
import { Shell, useFetch, useAction, Field, LtField, NumberInput, Switch, Pill, L3, type LT } from '@/components/admin/kit';
import { admin } from '@/lib/api';

interface Item { id: string; slug: string; name: LT; stock: number | null; soldOut: boolean; available: boolean; category: { slug: string; name: LT } }
interface Settings { today: { sandwichOfDay: string; combo: { price: number; saves: number }; kitchen: 'accepting' | 'busy' | 'paused'; busyMinutes: number; espresso: LT } }

function Body() {
  const { data, setData } = useFetch<Item[]>('/items');
  const st = useFetch<Settings>('/settings');
  const act = useAction();
  const [today, setToday] = useState<Settings['today'] | null>(null);
  useEffect(() => { if (st.data) setToday(st.data.today); }, [st.data]);
  const patch = async (i: Item, body: Record<string, unknown>) => {
    const r = await act(() => admin.patch<Item>(`/items/${i.id}/stock`, body));
    if (r) setData((d) => (d ? d.map((x) => (x.id === i.id ? { ...x, stock: r.stock, soldOut: r.soldOut } : x)) : d));
  };
  const saveToday = async (b: Partial<Settings['today']>, ok = 'Saved') => { const r = await act(() => admin.put<Settings['today']>('/settings/today', b), ok); if (r) setToday(r); };
  const items = data ?? [];
  const sandwiches = items.filter((i) => i.category.slug === 'sandwiches');
  return (
    <div className="grid-a cols-21">
      <div className="panel">
        <h2>Stock and sold-out</h2>
        <p className="muted" style={{ marginBottom: 10, fontSize: 13 }}>Plus and minus change the live stock. “Unlimited” items have no counter. Sold out hides the Add button on the site immediately.</p>
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Item</th><th>Stock</th><th>Sold out</th></tr></thead><tbody>
          {items.filter((i) => i.available).map((i) => (
            <tr key={i.id}><td><b>{L3(i.name)}</b><br /><small className="muted">{L3(i.category.name)}</small></td>
              <td>{i.stock === null ? <button className="btn btn--xs btn--ghost" onClick={() => patch(i, { stock: 10 })}>Set a limit</button> : (
                <span className="stepper-s"><button aria-label="Less" onClick={() => patch(i, { delta: -1 })}>−</button><output>{i.stock}</output><button aria-label="More" onClick={() => patch(i, { delta: 1 })}>+</button><button className="btn btn--xs btn--ghost" style={{ width: 'auto', borderRadius: 999, padding: '0 10px', height: 28 }} onClick={() => patch(i, { stock: null })}>∞</button></span>)}</td>
              <td><Switch on={i.soldOut || i.stock === 0} onChange={(v) => patch(i, { soldOut: v })} label={i.soldOut || i.stock === 0 ? 'Sold out' : 'On sale'} /></td></tr>))}
        </tbody></table></div>
      </div>
      <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
        <div className="panel"><h2>Kitchen status</h2>
          {today && (<><div className="kitchen-seg">{(['accepting', 'busy', 'paused'] as const).map((k) => (<button key={k} data-k={k} aria-pressed={today.kitchen === k} onClick={() => saveToday({ kitchen: k }, `Kitchen: ${k}`)}>{k === 'accepting' ? 'Accepting' : k === 'busy' ? 'Busy' : 'Paused'}</button>))}</div>
            <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>Busy adds {today.busyMinutes} minutes to pickup times. Paused stops new online orders.</p></>)}
        </div>
        <div className="panel"><h2>Sandwich of the day and combo</h2>
          {today && (<div style={{ display: 'grid', gap: 14 }}>
            <Field label="Sandwich of the day"><select className="select" value={today.sandwichOfDay} onChange={(e) => saveToday({ sandwichOfDay: e.target.value }, 'Sandwich of the day updated')}>{sandwiches.map((s) => (<option key={s.slug} value={s.slug}>{L3(s.name)}</option>))}</select></Field>
            <div className="form-grid"><Field label="Combo price (MAD)"><NumberInput value={today.combo.price} onChange={(v) => setToday({ ...today, combo: { ...today.combo, price: v ?? 0 } })} min={1} /></Field>
              <Field label="Shown saving (MAD)"><NumberInput value={today.combo.saves} onChange={(v) => setToday({ ...today, combo: { ...today.combo, saves: v ?? 0 } })} min={0} /></Field></div>
            <button className="btn btn--sm btn--ink" onClick={() => saveToday({ combo: today.combo }, 'Combo saved')}>Save combo</button>
            <LtField label="On espresso today (shown on the home page)" value={today.espresso} onChange={(v) => setToday({ ...today, espresso: v })} />
            <button className="btn btn--sm btn--ink" onClick={() => saveToday({ espresso: today.espresso }, 'Saved')}>Save espresso note</button>
          </div>)}
        </div>
      </div>
    </div>
  );
}

export default function Page() { return <Shell title="Today and stock" area="today"><Body /></Shell>; }
