'use client';

import { useState } from 'react';
import { Shell, useFetch, useAction, Pill, Empty, todayStr } from '@/components/admin/kit';
import { admin } from '@/lib/api';

interface B { id: string; date: string; time: string; guests: number; area: string; name: string; phone: string; note?: string | null; remind: boolean; status: string; tableId?: string | null }

function Body() {
  const [date, setDate] = useState(todayStr());
  const { data, reload } = useFetch<{ date: string; rows: B[] }>(`/table-bookings?date=${date}`, [date]);
  const tables = useFetch<Array<{ id: string; label: string }>>('/tables');
  const act = useAction();
  const rows = data?.rows ?? [];
  const guests = rows.filter((r) => ['booked', 'arrived'].includes(r.status)).reduce((n, r) => n + r.guests, 0);
  const set = async (b: B, body: Record<string, unknown>, ok: string) => { await act(() => admin.patch(`/table-bookings/${b.id}`, body), ok); reload(); };
  const shift = (n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); setDate(d.toISOString().slice(0, 10)); };
  return (
    <>
      <div className="toolbar">
        <button className="btn btn--sm btn--ghost" onClick={() => shift(-1)}>←</button><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /><button className="btn btn--sm btn--ghost" onClick={() => shift(1)}>→</button>
        <button className="btn btn--sm btn--ghost" onClick={() => setDate(todayStr())}>Today</button>
        <span className="pill grow">{rows.length} booking(s) · {guests} guests expected</span>
      </div>
      <div className="panel"><div className="tbl-wrap"><table className="tbl"><thead><tr><th>Time</th><th>Group</th><th>Guests</th><th>Area</th><th>Table</th><th>Note</th><th>Status</th><th /></tr></thead><tbody>
        {rows.map((b) => (<tr key={b.id}><td className="mono"><b>{b.time}</b></td><td><b>{b.name}</b><br /><small className="muted mono" dir="ltr">{b.phone}</small></td><td>{b.guests}</td><td>{b.area}</td>
          <td><select className="select" style={{ minHeight: 36, padding: '4px 10px', width: 90 }} value={b.tableId ?? ''} onChange={(e) => set(b, { tableId: e.target.value || null }, 'Table set')}><option value="">—</option>{(tables.data ?? []).map((t) => (<option key={t.id} value={t.id}>{t.label}</option>))}</select></td>
          <td style={{ maxWidth: 220 }}>{b.note ?? ''}</td><td><Pill s={b.status} /></td>
          <td style={{ whiteSpace: 'nowrap' }}>{b.status === 'booked' && <><button className="btn btn--xs btn--accent" onClick={() => set(b, { status: 'arrived' }, 'Marked arrived')}>Arrived</button> <button className="btn btn--xs btn--ghost" onClick={() => set(b, { status: 'no_show' }, 'Marked no-show')}>No-show</button> <button className="btn btn--xs btn--ghost" onClick={() => set(b, { status: 'cancelled' }, 'Cancelled')}>Cancel</button> <a className="btn btn--xs btn--ghost" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${b.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${b.name}, your table at halfway is confirmed for ${b.time}.`)}`}>WhatsApp</a></>}</td></tr>))}
      </tbody></table></div>{rows.length === 0 && <Empty>No bookings on this day.</Empty>}</div>
    </>
  );
}

export default function Page() { return <Shell title="Table bookings" area="people"><Body /></Shell>; }
