'use client';

import { useEffect, useState } from 'react';
import { Shell, useFetch, useAction, Field, NumberInput, Empty } from '@/components/admin/kit';
import { admin } from '@/lib/api';
import { Icon } from '@/components/Icon';

interface Table { id: string; label: string; qrToken: string; seats: number; area: string }

function QR({ id, label }: { id: string; label: string }) {
  const [svg, setSvg] = useState(''); const [url, setUrl] = useState('');
  useEffect(() => { admin.get<{ svg: string; url: string }>(`/tables/${id}/qr`).then((r) => { setSvg(r.svg); setUrl(r.url); }).catch(() => undefined); }, [id]);
  return (
    <div className="qrcard"><b>Table {label}</b><div dangerouslySetInnerHTML={{ __html: svg || '<svg></svg>' }} /><small className="muted" style={{ wordBreak: 'break-all', fontSize: 10.5 }}>{url}</small></div>
  );
}

function Body() {
  const { data, reload } = useFetch<Table[]>('/tables');
  const act = useAction();
  const [label, setLabel] = useState(''); const [seats, setSeats] = useState<number | null>(4); const [area, setArea] = useState('inside');
  return (
    <>
      <div className="panel noprint" style={{ marginBottom: 16 }}>
        <h2>Add a table</h2>
        <form className="toolbar" style={{ marginBottom: 0 }} onSubmit={async (e) => { e.preventDefault(); const r = await act(() => admin.post('/tables', { label, seats: seats ?? 4, area }), 'Table added'); if (r) { setLabel(''); reload(); } }}>
          <Field label="Number or name"><input className="input" value={label} maxLength={6} onChange={(e) => setLabel(e.target.value)} required /></Field>
          <Field label="Seats"><div style={{ width: 90 }}><NumberInput value={seats} onChange={setSeats} min={1} max={30} /></div></Field>
          <Field label="Area"><select className="select" value={area} onChange={(e) => setArea(e.target.value)}><option value="inside">Inside</option><option value="terrace">Terrace</option></select></Field>
          <button className="btn btn--sm btn--accent" type="submit" style={{ alignSelf: 'end' }}><Icon name="plus" />Add</button>
          <button type="button" className="btn btn--sm btn--ghost grow" style={{ alignSelf: 'end' }} onClick={() => window.print()}><Icon name="print" />Print all QR codes</button>
        </form>
        <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Each QR opens the menu with the table number already filled in. Stick it on the table, guests order from their phone and the order lands on your board.</p>
      </div>
      <div className="qrgrid">{(data ?? []).map((t) => (
        <div key={t.id} style={{ display: 'grid', gap: 6 }}><QR id={t.id} label={t.label} />
          <div className="noprint" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span className="muted">{t.seats} seats · {t.area}</span><button className="btn btn--xs btn--ghost" onClick={async () => { if (!window.confirm(`Delete table ${t.label}?`)) return; if (await act(() => admin.del(`/tables/${t.id}`), 'Table deleted')) reload(); }}>Delete</button></div></div>))}</div>
      {(data ?? []).length === 0 && <Empty>No tables yet.</Empty>}
    </>
  );
}

export default function Page() { return <Shell title="Tables and QR codes" area="people"><Body /></Shell>; }
