'use client';

import { useState } from 'react';
import { Shell, useFetch, useAction, fmtDT, fmtTime, mad, Pill, Drawer, Empty, todayStr, L3 } from '@/components/admin/kit';
import { admin, API_BASE } from '@/lib/api';
interface OrderRow {
  id: string; code: string; status: string; type: string; slotStart: string; name: string; phone: string; note?: string | null; tableNo?: string | null; address?: string | null; total: number; fee: number; payMethod: string;
  lines: Array<{ id: string; kind: string; name: { en: string }; labels?: { en: string } | null; note?: string | null; qty: number; unit: number }>;
}

interface Detail extends OrderRow { events: Array<{ id: string; fromStatus: string | null; toStatus: string; actor: string; reason?: string | null; at: string }>; paidAt?: string | null; createdAt: string; promo?: string | null; discount: number; subtotal: number }

function Body() {
  const [day, setDay] = useState(todayStr()); const [status, setStatus] = useState(''); const [type, setType] = useState(''); const [q, setQ] = useState('');
  const query = new URLSearchParams({ ...(q ? { q } : { ...(status ? { status } : { day }) }), ...(type ? { type } : {}), limit: '300' }).toString();
  const { data, reload } = useFetch<OrderRow[]>(`/orders?${query}`);
  const [sel, setSel] = useState<string | null>(null);
  const det = useFetch<Detail>(sel ? `/orders/${sel}` : null, [sel]);
  const act = useAction();
  const rows = data ?? [];
  const total = rows.filter((o) => o.status === 'collected').reduce((n, o) => n + o.total, 0);
  const move = async (to: string) => { if (!sel) return; if (['cancelled', 'rejected', 'no_show'].includes(to) && !window.confirm('Are you sure?')) return; await act(() => admin.post(`/orders/${sel}/status`, { to }), 'Updated'); det.reload(); reload(); };
  const d = det.data;
  const nexts: Record<string, string[]> = { received: ['preparing', 'ready', 'rejected', 'cancelled'], accepted: ['preparing', 'ready', 'cancelled'], preparing: ['ready', 'out', 'cancelled'], ready: ['collected', 'out', 'no_show', 'cancelled'], out: ['collected', 'cancelled'] };
  return (
    <>
      <div className="toolbar">
        <input className="input" type="date" value={day} onChange={(e) => setDay(e.target.value)} disabled={!!q || !!status} aria-label="Day" />
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">All of the day</option>{['received', 'preparing', 'ready', 'out', 'collected', 'cancelled', 'rejected', 'no_show'].map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}</select>
        <select className="select" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type"><option value="">All types</option><option value="pickup">Pickup</option><option value="delivery">Delivery</option><option value="table">Table</option></select>
        <input className="input" placeholder="Search code, name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <a className="btn btn--sm btn--ghost grow" href={`${API_BASE}/api/admin/orders/export.csv`}>Export CSV</a>
      </div>
      <div className="panel">
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Order</th><th>Pickup</th><th>Customer</th><th>Type</th><th>Items</th><th>Status</th><th className="num">Total</th></tr></thead><tbody>
          {rows.map((o) => (<tr key={o.id} className="click" onClick={() => setSel(o.id)}><td><b>{o.code}</b></td><td className="mono">{fmtTime(o.slotStart)}</td><td>{o.name}<br /><small className="muted mono" dir="ltr">{o.phone}</small></td><td>{o.type}</td><td>{o.lines.map((l) => `${l.qty}× ${L3(l.name)}`).join(', ').slice(0, 60)}</td><td><Pill s={o.status} /></td><td className="num"><b>{mad(o.total)}</b></td></tr>))}
        </tbody></table></div>
        {rows.length === 0 && <Empty>No orders match.</Empty>}
        <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>{rows.length} order(s) · {mad(total)} collected</p>
      </div>
      {sel && (
        <Drawer title={d ? `Order ${d.code}` : 'Order'} onClose={() => setSel(null)} footer={d && nexts[d.status] ? nexts[d.status].map((s) => (<button key={s} className={`btn btn--sm ${s === 'collected' ? 'btn--accent' : 'btn--ghost'}`} onClick={() => move(s)}>{s === 'collected' ? 'Collected + paid' : s.replace('_', ' ')}</button>)) : undefined}>
          {!d ? <Empty>Loading…</Empty> : (
            <>
              <div className="panel"><div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><Pill s={d.status} /><span className="pill">{d.type}</span><b style={{ marginInlineStart: 'auto' }}>{mad(d.total)}</b></div>
                <p style={{ marginTop: 10 }}><b>{d.name}</b> · <span className="mono" dir="ltr">{d.phone}</span></p>
                <p className="muted">Pickup {fmtDT(d.slotStart)} · placed {fmtDT(d.createdAt)}</p>
                {d.tableNo && <p>Table {d.tableNo}</p>}{d.address && <p>📍 {d.address}</p>}{d.note && <p className="note" style={{ background: '#fdecc0', borderRadius: 10, padding: '6px 10px', marginTop: 8 }}>⚠ {d.note}</p>}</div>
              <div className="panel"><h2>Items</h2><ul style={{ display: 'grid', gap: 6 }}>{d.lines.map((l) => (<li key={l.id} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{l.qty}× {L3(l.name)}{l.labels ? <small className="muted"> · {L3(l.labels)}</small> : null}{l.note ? <small className="muted"> “{l.note}”</small> : null}</span><b>{mad(l.qty * l.unit)}</b></li>))}</ul>
                {(d.fee > 0 || d.discount > 0) && <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>Subtotal {mad(d.subtotal)}{d.fee > 0 ? ` · delivery ${mad(d.fee)}` : ''}{d.discount > 0 ? ` · promo ${d.promo} −${mad(d.discount)}` : ''}</p>}</div>
              <div className="panel"><h2>Timeline</h2><ul className="timeline-a">{d.events.map((e) => (<li key={e.id}><time>{fmtTime(e.at)}</time><span><b>{e.toStatus.replace('_', ' ')}</b> by {e.actor}{e.reason ? ` (${e.reason})` : ''}</span></li>))}</ul>{d.paidAt && <p className="muted" style={{ marginTop: 8, fontSize: 13 }}>Paid in cash {fmtDT(d.paidAt)}</p>}</div>
            </>
          )}
        </Drawer>
      )}
    </>
  );
}

export default function Page() { return <Shell title="Orders"><Body /></Shell>; }
