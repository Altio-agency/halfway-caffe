'use client';

import { STAMPS_FOR_REWARD } from '@/data/config';
import { useState } from 'react';
import { Shell, useFetch, useAction, Pill, Empty, fmtDay } from '@/components/admin/kit';
import { admin, API_BASE } from '@/lib/api';

interface M { id: string; phone: string; name: string | null; stamps: number; redeemed: number; since: string; noShows: number; blocked: boolean; customerId: string }

function Body() {
  const [q, setQ] = useState('');
  const { data, reload } = useFetch<{ total: number; redeemed: number; rows: M[] }>(`/members?q=${encodeURIComponent(q)}`, [q]);
  const act = useAction();
  const rows = data?.rows ?? [];
  const adj = async (m: M, delta: number) => {
    const reason = window.prompt(delta > 0 ? 'Why add a stamp? (kept in the log)' : 'Why remove a stamp? (kept in the log)', delta > 0 ? 'manual stamp' : 'correction');
    if (!reason) return;
    await act(() => admin.post(`/members/${m.id}/stamps`, { delta, reason }), 'Stamps updated'); reload();
  };
  const full = rows.filter((m) => m.stamps >= STAMPS_FOR_REWARD).length;
  return (
    <>
      <div className="grid-a cols-3" style={{ marginBottom: 16 }}>
        <div className="panel stat"><small>Members</small><b>{data?.total ?? '–'}</b><span>Joined with a phone number</span></div>
        <div className="panel stat"><small>Free drinks given</small><b>{data?.redeemed ?? '–'}</b><span>Redeemed rewards</span></div>
        <div className="panel stat"><small>Ready to redeem</small><b>{full}</b><span>Members with 8 stamps or more</span></div>
      </div>
      <div className="toolbar"><input className="input" placeholder="Search by phone or name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="panel"><div className="tbl-wrap"><table className="tbl"><thead><tr><th>Member</th><th>Stamps</th><th>Free drinks</th><th>Since</th><th>No-shows</th><th /></tr></thead><tbody>
        {rows.map((m) => (<tr key={m.id}><td><b>{m.name ?? 'Member'}</b><br /><small className="muted mono" dir="ltr">{m.phone}</small></td>
          <td><span className="stepper-s"><button aria-label="Remove a stamp" onClick={() => adj(m, -1)}>−</button><output>{m.stamps}</output><button aria-label="Add a stamp" onClick={() => adj(m, 1)}>+</button></span> {m.stamps >= STAMPS_FOR_REWARD && <Pill s="active">free drink ready</Pill>}</td>
          <td>{m.redeemed}</td><td>{fmtDay(m.since)}</td><td>{m.noShows > 0 ? <Pill s={m.blocked ? 'cancelled' : 'paused'}>{m.noShows}{m.blocked ? ' · blocked' : ''}</Pill> : '–'}</td>
          <td style={{ whiteSpace: 'nowrap' }}>{m.stamps >= STAMPS_FOR_REWARD && <button className="btn btn--xs btn--accent" onClick={async () => { await act(() => admin.post(`/members/${m.id}/redeem`), 'Free drink redeemed'); reload(); }}>Redeem</button>} <button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/customers/${m.customerId}`, { blocked: !m.blocked, ...(m.blocked ? { noShows: 0 } : {}) }), m.blocked ? 'Unblocked' : 'Blocked from ordering'); reload(); }}>{m.blocked ? 'Unblock' : 'Block'}</button></td></tr>))}
      </tbody></table></div>{rows.length === 0 && <Empty>No members found.</Empty>}</div>
      <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>Stamps are added automatically when staff mark an order as collected. Every manual change is saved in the activity log.</p>
      <span hidden>{API_BASE}</span>
    </>
  );
}

export default function Page() { return <Shell title="Club members" area="people"><Body /></Shell>; }
