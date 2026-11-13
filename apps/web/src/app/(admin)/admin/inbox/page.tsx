'use client';

import { useState } from 'react';
import { Shell, useAdmin, useFetch, useAction, Pill, Empty, fmtDT, fmtDay, mad } from '@/components/admin/kit';
import { admin } from '@/lib/api';

interface Msg { id: string; name: string; email: string; message: string; status: string; createdAt: string }
interface Gift { id: string; code: string; amount: number; design: string; toName: string; message?: string | null; byName: string; phone: string; collectOn: string; paidAt: string | null; redeemedAt: string | null }
interface Sub { id: string; email: string; createdAt: string }
interface Req { id: string; kind: string; phone: string; email?: string | null; details?: string | null; status: string; dueAt: string; createdAt: string }
interface Consent { total: number; analytics: number; maps: number; rows: Array<{ id: string; analytics: boolean; maps: boolean; at: string; who: string }> }

function Messages() {
  const { data, reload } = useFetch<Msg[]>('/messages'); const act = useAction(); const { reloadCounts } = useAdmin();
  return (
    <div className="grid-a">{(data ?? []).map((m) => (
      <div key={m.id} className="panel"><div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><b>{m.name}</b><a className="muted" href={`mailto:${m.email}`}>{m.email}</a><Pill s={m.status} /><small className="muted" style={{ marginInlineStart: 'auto' }}>{fmtDT(m.createdAt)}</small></div>
        <p style={{ margin: '10px 0', whiteSpace: 'pre-wrap' }}>{m.message}</p>
        <div style={{ display: 'flex', gap: 8 }}><a className="btn btn--xs btn--ink" href={`mailto:${m.email}?subject=Re: your message to halfway`}>Reply by email</a>{m.status !== 'answered' && <button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/messages/${m.id}`, { status: 'answered' }), 'Marked answered'); reload(); reloadCounts(); }}>Mark answered</button>}{m.status !== 'spam' && <button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/messages/${m.id}`, { status: 'spam' }), 'Marked as spam'); reload(); reloadCounts(); }}>Spam</button>}</div></div>))}
      {(data ?? []).length === 0 && <Empty>No messages.</Empty>}</div>
  );
}

function Gifts() {
  const { data, reload } = useFetch<Gift[]>('/gift-cards'); const act = useAction();
  return (
    <div className="panel"><div className="tbl-wrap"><table className="tbl"><thead><tr><th>Code</th><th>Amount</th><th>For</th><th>Ordered by</th><th>Collect on</th><th>Status</th><th /></tr></thead><tbody>
      {(data ?? []).map((g) => (<tr key={g.id}><td className="mono"><b>{g.code}</b></td><td><b>{mad(g.amount)}</b></td><td>{g.toName}{g.message ? <><br /><small className="muted">“{g.message}”</small></> : null}</td><td>{g.byName}<br /><small className="muted mono" dir="ltr">{g.phone}</small></td><td>{fmtDay(g.collectOn)}</td>
        <td>{g.redeemedAt ? <Pill s="done">redeemed</Pill> : g.paidAt ? <Pill s="active">paid, active</Pill> : <Pill s="paused">waiting for payment</Pill>}</td>
        <td style={{ whiteSpace: 'nowrap' }}>{!g.paidAt && <button className="btn btn--xs btn--accent" onClick={async () => { await act(() => admin.patch(`/gift-cards/${g.id}`, { paid: true }), 'Marked as paid. The card is active.'); reload(); }}>Paid at counter</button>}{g.paidAt && !g.redeemedAt && <button className="btn btn--xs btn--ink" onClick={async () => { if (!window.confirm('Mark this card as fully used?')) return; await act(() => admin.patch(`/gift-cards/${g.id}`, { redeemed: true }), 'Redeemed'); reload(); }}>Redeem</button>}</td></tr>))}
    </tbody></table></div>{(data ?? []).length === 0 && <Empty>No gift cards.</Empty>}</div>
  );
}

function Subscribers() {
  const { data } = useFetch<Sub[]>('/subscribers');
  const csv = () => { const t = `email,joined\n${(data ?? []).map((s) => `"${s.email.replace(/"/g, '""')}",${s.createdAt.slice(0, 10)}`).join('\n')}`; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'subscribers.csv'; a.click(); };
  return (<div className="panel"><h2>{(data ?? []).length} subscriber(s) <button className="btn btn--xs btn--ghost grow" onClick={csv}>Export CSV</button></h2><ul style={{ display: 'grid', gap: 6 }}>{(data ?? []).map((s) => (<li key={s.id} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{s.email}</span><small className="muted">{fmtDay(s.createdAt)}</small></li>))}</ul></div>);
}

function Requests() {
  const { data, reload } = useFetch<Req[]>('/data-requests'); const act = useAction(); const { me, reloadCounts } = useAdmin();
  const label: Record<string, string> = { export: 'Copy of data', del: 'Delete data', fix: 'Correct data', object: 'Stop club use' };
  const run = async (r: Req) => {
    if (r.kind === 'del' && !window.confirm('This permanently removes the person and anonymises their orders. Continue?')) return;
    const res = await act(() => admin.post<{ export?: unknown }>(`/data-requests/${r.id}/execute`), 'Done');
    if (res?.export) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(res.export, null, 2)], { type: 'application/json' })); a.download = `data-export.json`; a.click(); }
    reload(); reloadCounts();
  };
  return (
    <div className="panel"><p className="muted" style={{ marginBottom: 10, fontSize: 13 }}>Steps: confirm the person's identity by WhatsApp, set the request to “verified”, then run it (owner). Respect the due date.</p>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Request</th><th>From</th><th>Due</th><th>Status</th><th /></tr></thead><tbody>
        {(data ?? []).map((r) => (<tr key={r.id}><td><b>{label[r.kind]}</b>{r.details ? <><br /><small className="muted">{r.details}</small></> : null}</td><td className="mono" dir="ltr">{r.phone}</td><td><Pill s={new Date(r.dueAt) < new Date() && r.status !== 'done' ? 'cancelled' : ''}>{fmtDay(r.dueAt)}</Pill></td><td><Pill s={r.status} /></td>
          <td style={{ whiteSpace: 'nowrap' }}>{r.status === 'open' && <button className="btn btn--xs btn--ink" onClick={async () => { await act(() => admin.patch(`/data-requests/${r.id}`, { status: 'verified' }), 'Marked verified'); reload(); }}>Identity verified</button>}{r.status === 'verified' && me.role === 'owner' && r.kind !== 'fix' && <button className="btn btn--xs btn--accent" onClick={() => run(r)}>Run request</button>}{['open', 'verified'].includes(r.status) && <> <button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/data-requests/${r.id}`, { status: 'done' }), 'Marked done'); reload(); reloadCounts(); }}>Mark done</button> <button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/data-requests/${r.id}`, { status: 'rejected' }), 'Rejected'); reload(); reloadCounts(); }}>Reject</button></>}</td></tr>))}
      </tbody></table></div>{(data ?? []).length === 0 && <Empty>No requests.</Empty>}</div>
  );
}

function ConsentLog() {
  const { data } = useFetch<Consent>('/consent-log');
  return (
    <div className="grid-a"><div className="grid-a cols-3"><div className="panel stat"><small>Choices recorded</small><b>{data?.total ?? '–'}</b></div><div className="panel stat"><small>Accepted analytics</small><b>{data?.analytics ?? '–'}</b></div><div className="panel stat"><small>Accepted maps</small><b>{data?.maps ?? '–'}</b></div></div>
      <div className="panel"><h2>Latest choices</h2><table className="tbl"><thead><tr><th>When</th><th>Visitor</th><th>Analytics</th><th>Maps</th></tr></thead><tbody>{(data?.rows ?? []).map((r) => (<tr key={r.id}><td>{fmtDT(r.at)}</td><td className="mono">{r.who}…</td><td>{r.analytics ? 'yes' : 'no'}</td><td>{r.maps ? 'yes' : 'no'}</td></tr>))}</tbody></table></div></div>
  );
}

export default function Page() {
  const [tab, setTab] = useState<'msg' | 'gift' | 'news' | 'req' | 'consent'>('msg');
  const { data } = useFetch<{ newMessages: number; openRequests: number }>('/dashboard');
  return (
    <Shell title="Inbox and privacy" area="people">
      <div className="tabs" role="tablist">{([['msg', `Messages${data?.newMessages ? ` (${data.newMessages})` : ''}`], ['gift', 'Gift cards'], ['news', 'Newsletter'], ['req', `Data requests${data?.openRequests ? ` (${data.openRequests})` : ''}`], ['consent', 'Cookie choices']] as const).map(([k, l]) => (<button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>))}</div>
      {tab === 'msg' ? <Messages /> : tab === 'gift' ? <Gifts /> : tab === 'news' ? <Subscribers /> : tab === 'req' ? <Requests /> : <ConsentLog />}
    </Shell>
  );
}
