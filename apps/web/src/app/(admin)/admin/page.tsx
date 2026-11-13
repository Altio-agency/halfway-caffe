'use client';

import Link from 'next/link';
import { Shell, useAdmin, useFetch, useAction, fmtTime, mad, Pill, L3 } from '@/components/admin/kit';
import { admin } from '@/lib/api';
import { Icon } from '@/components/Icon';

interface Dash {
  date: string; ordersToday: number; revenue: number; avgPrep: number | null; open: Record<string, number>; hourly: number[]; lowStock: Array<{ slug: string; name: { en: string }; stock: number }>;
  members: number; newMessages: number; openRequests: number; tableBookings: number; kitchen: 'accepting' | 'busy' | 'paused';
  nextPickups: Array<{ id: string; code: string; name: string; slotStart: string; status: string; type: string }>;
}

function Body() {
  const { me, reloadCounts } = useAdmin();
  const { data, reload } = useFetch<Dash>('/dashboard');
  const act = useAction();
  if (!data) return <div className="empty">Loading…</div>;
  const max = Math.max(1, ...data.hourly);
  const peak = data.hourly.indexOf(Math.max(...data.hourly));
  const hours = data.hourly.map((v, h) => ({ v, h })).filter((x) => x.h >= 7 && x.h <= 23);
  const openCount = Object.values(data.open).reduce((a, b) => a + b, 0);
  const setKitchen = async (k: string) => { await act(() => admin.put('/settings/today', { kitchen: k }), `Kitchen is now ${k}`); reload(); };
  return (
    <div className="grid-a">
      <div className="panel" style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <div><h2 style={{ marginBottom: 2, fontSize: 22 }}>Good day, {me.name}</h2><span className="muted">{data.date}. Here is how the bar is doing.</span></div>
        <div style={{ marginInlineStart: 'auto', display: 'grid', gap: 4, justifyItems: 'end' }}>
          <span className="field-hint">Online ordering</span>
          <div className="kitchen-seg">{(['accepting', 'busy', 'paused'] as const).map((k) => (<button key={k} data-k={k} aria-pressed={data.kitchen === k} onClick={() => setKitchen(k)}>{k === 'accepting' ? 'Accepting' : k === 'busy' ? 'Busy +10 min' : 'Paused'}</button>))}</div>
        </div>
      </div>
      <div className="grid-a cols-4">
        <div className="panel stat"><small>Orders today</small><b>{data.ordersToday}</b><span>{openCount} in progress</span></div>
        <div className="panel stat"><small>Revenue collected</small><b>{data.revenue}<span style={{ fontSize: 14 }}> MAD</span></b><span>Cash at the counter and on delivery</span></div>
        <div className="panel stat"><small>Average prep time</small><b>{data.avgPrep ?? '–'}<span style={{ fontSize: 14 }}> min</span></b><span>From order to ready</span></div>
        <div className="panel stat"><small>Club members</small><b>{data.members}</b><span>{data.tableBookings} table booking(s) today</span></div>
      </div>
      <div className="grid-a cols-21">
        <div className="panel">
          <h2>Orders by pickup hour <span className="pill grow">Peak {String(peak).padStart(2, '0')}:00</span></h2>
          <div className="bars" style={{ marginBottom: 22 }}>{hours.map(({ v, h }) => (<div key={h} title={`${v} orders`}><i className={v === Math.max(...data.hourly) && v > 0 ? 'hot' : ''} style={{ height: `${Math.max(3, (v / max) * 100)}%` }} /><small>{h}</small></div>))}</div>
        </div>
        <div className="panel">
          <h2>Next pickups</h2>
          {data.nextPickups.length === 0 ? <div className="empty">Nothing waiting</div> : (
            <ul style={{ display: 'grid', gap: 10 }}>{data.nextPickups.map((o) => (<li key={o.id} style={{ display: 'flex', gap: 10, alignItems: 'center' }}><b className="mono" style={{ minWidth: 52 }}>{fmtTime(o.slotStart)}</b><span style={{ fontWeight: 700 }}>{o.code}</span><span className="muted">{o.name}</span><span style={{ marginInlineStart: 'auto' }}><Pill s={o.status} /></span></li>))}</ul>
          )}
          <Link href="/admin/board/" className="btn btn--sm btn--ink" style={{ marginTop: 14 }}>Open the order board<Icon name="arrow" className="ico--arrow" /></Link>
        </div>
      </div>
      <div className="grid-a cols-3">
        <div className="panel"><h2>Running low</h2>{data.lowStock.length === 0 ? <div className="empty">Stock levels are fine</div> : (<ul style={{ display: 'grid', gap: 8 }}>{data.lowStock.map((i) => (<li key={i.slug} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{L3(i.name)}</span><Pill s={i.stock <= 2 ? 'cancelled' : 'paused'}>{i.stock} left</Pill></li>))}</ul>)}<Link href="/admin/today/" className="btn btn--xs btn--ghost" style={{ marginTop: 12 }}>Edit stock</Link></div>
        <div className="panel"><h2>Inbox</h2><ul style={{ display: 'grid', gap: 8 }}><li style={{ display: 'flex', justifyContent: 'space-between' }}><span>New messages</span><Pill s={data.newMessages ? 'new' : 'done'}>{data.newMessages}</Pill></li><li style={{ display: 'flex', justifyContent: 'space-between' }}><span>Data requests to handle</span><Pill s={data.openRequests ? 'open' : 'done'}>{data.openRequests}</Pill></li></ul><Link href="/admin/inbox/" className="btn btn--xs btn--ghost" style={{ marginTop: 12 }} onClick={reloadCounts}>Open inbox</Link></div>
        <div className="panel"><h2>Shortcuts</h2><div style={{ display: 'grid', gap: 8 }}><Link className="btn btn--sm btn--ghost" href="/admin/menu/">Edit the menu</Link><Link className="btn btn--sm btn--ghost" href="/admin/today/">Today's specials and stock</Link><Link className="btn btn--sm btn--ghost" href="/admin/events/">Cuppings and seats</Link></div></div>
      </div>
    </div>
  );
}

export default function Page() { return <Shell title="Dashboard"><Body /></Shell>; }
