'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Shell, useAdmin, useAction, fmtTime, mad, L3 } from '@/components/admin/kit';
import { admin, API_BASE } from '@/lib/api';
import { Icon } from '@/components/Icon';

interface OrderRow {
  id: string; code: string; status: string; type: string; slotStart: string; name: string; phone: string; note?: string | null; tableNo?: string | null; address?: string | null; total: number; fee: number; payMethod: string;
  lines: Array<{ id: string; kind: string; name: { en: string }; labels?: { en: string } | null; note?: string | null; qty: number; unit: number }>;
}

const NEXT: Record<string, Array<{ to: string; label: string; kind: string }>> = {
  received: [{ to: 'preparing', label: 'Start', kind: 'btn--ink' }, { to: 'rejected', label: 'Reject', kind: 'btn--ghost' }],
  accepted: [{ to: 'preparing', label: 'Start', kind: 'btn--ink' }, { to: 'rejected', label: 'Reject', kind: 'btn--ghost' }],
  preparing: [{ to: 'ready', label: 'Mark ready', kind: 'btn--accent' }, { to: 'cancelled', label: 'Cancel', kind: 'btn--ghost' }],
};

function beep() { try { const c = new AudioContext(); const o = c.createOscillator(); const g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.3, c.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5); o.start(); o.stop(c.currentTime + 0.5); } catch { /* audio blocked */ } }

function OrderCard({ o, onAct, fresh, compact = false }: { o: OrderRow; onAct: (id: string, to: string) => void; fresh?: boolean; compact?: boolean }) {
  const actions = [...(NEXT[o.status] ?? [])];
  if (o.status === 'ready') actions.push(o.type === 'delivery' ? { to: 'out', label: 'Out for delivery', kind: 'btn--accent' } : { to: 'collected', label: 'Collected + paid', kind: 'btn--accent' }, ...(o.type === 'delivery' ? [] : [{ to: 'no_show', label: 'No-show', kind: 'btn--ghost' }]));
  if (o.status === 'out') actions.push({ to: 'collected', label: 'Delivered + paid', kind: 'btn--accent' });
  return (
    <article className={`ocard ${fresh ? 'is-new' : ''}`}>
      <div className="ocard__top"><b>{o.code}</b><span>{fmtTime(o.slotStart)}</span></div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}><span className="pill">{o.type}</span>{o.tableNo && <span className="pill pill--soft">Table {o.tableNo}</span>}<span style={{ fontWeight: 700 }}>{o.name}</span><small className="mono" dir="ltr">{o.phone}</small></div>
      <ul>{o.lines.map((l) => (<li key={l.id}><b>{l.qty}×</b> {L3(l.name)}{l.labels ? <small> · {L3(l.labels)}</small> : null}{l.note ? <small> “{l.note}”</small> : null}</li>))}</ul>
      {o.note && <div className="note">⚠ {o.note}</div>}
      {o.address && <small>📍 {o.address}</small>}
      {!compact && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b>{mad(o.total)}</b><small>{o.payMethod === 'cod' ? 'Cash on delivery' : 'Pay at pickup'}</small></div>}
      {actions.length > 0 && <div className="ocard__act">{actions.map((a) => (<button key={a.to} className={`btn btn--xs ${a.kind}`} onClick={() => onAct(o.id, a.to)}>{a.label}</button>))}</div>}
    </article>
  );
}

function Board() {
  const { reloadCounts } = useAdmin();
  const act = useAction();
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [fresh, setFresh] = useState<string[]>([]);
  const [sound, setSound] = useState(true);
  const [live, setLive] = useState(false);
  const known = useRef<Set<string>>(new Set());
  const soundRef = useRef(sound); soundRef.current = sound;

  const load = useCallback(async () => {
    const r = await admin.get<OrderRow[]>('/orders?limit=300').catch(() => null);
    if (!r) return;
    const newOnes = r.filter((o) => o.status === 'received' && !known.current.has(o.id));
    if (known.current.size && newOnes.length) { setFresh((f) => [...f, ...newOnes.map((o) => o.id)]); if (soundRef.current) beep(); window.setTimeout(() => setFresh((f) => f.filter((x) => !newOnes.some((n) => n.id === x))), 6000); }
    r.forEach((o) => known.current.add(o.id));
    setRows(r); reloadCounts();
  }, [reloadCounts]);

  useEffect(() => {
    load();
    const es = new EventSource(`${API_BASE}/api/admin/orders/stream`, { withCredentials: true });
    es.addEventListener('hello', () => setLive(true)); es.addEventListener('order', () => load()); es.onerror = () => setLive(false);
    const poll = window.setInterval(load, 12_000);
    return () => { es.close(); window.clearInterval(poll); };
  }, [load]);

  const move = async (id: string, to: string) => {
    if (['cancelled', 'rejected', 'no_show'].includes(to) && !window.confirm(`Mark this order as ${to.replace('_', ' ')}?`)) return;
    const r = await act(() => admin.post<{ stamps: number }>(`/orders/${id}/status`, { to }), to === 'collected' ? 'Collected, payment recorded' : 'Updated');
    if (r && to === 'collected' && r.stamps) window.setTimeout(() => undefined, 0);
    load();
  };
  const col = (sts: string[]) => rows.filter((o) => sts.includes(o.status));
  const cols = [
    { t: 'New', s: ['received', 'accepted'], icon: 'bolt' }, { t: 'Preparing', s: ['preparing'], icon: 'cup' }, { t: 'Ready', s: ['ready', 'out'], icon: 'check' }, { t: 'Done today', s: ['collected', 'cancelled', 'rejected', 'no_show'], icon: 'clock' },
  ] as const;
  return (
    <>
      <div className="toolbar">
        <span className={`pill ${live ? 'pill--ok' : 'pill--warn'}`}><i className="dot" style={live ? undefined : { background: 'var(--warn)' }} />{live ? 'Live' : 'Refreshing every 12 s'}</span>
        <button className="btn btn--sm btn--ghost" onClick={() => setSound(!sound)}>{sound ? '🔔 Sound on' : '🔕 Sound off'}</button>
        <button className="btn btn--sm btn--ghost grow" onClick={() => window.print()}><Icon name="print" />Print board</button>
      </div>
      <div className="kan">
        {cols.map((c) => { const list = col([...c.s]); return (
          <section key={c.t} className="kan__col"><h2><Icon name={c.icon} width={16} height={16} />{c.t}<span className="pill">{list.length}</span></h2>
            {list.length === 0 && <div className="empty" style={{ padding: 18 }}>Nothing here</div>}
            {list.sort((a, b) => a.slotStart.localeCompare(b.slotStart)).map((o) => (<OrderCard key={o.id} o={o} onAct={move} fresh={fresh.includes(o.id)} compact={c.t === 'Done today'} />))}
          </section>); })}
      </div>
    </>
  );
}

export default function Page() { return <Shell title="Order board"><Board /></Shell>; }
