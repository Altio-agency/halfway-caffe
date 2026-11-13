'use client';

import { useState } from 'react';
import { Shell, useFetch, useAction, Drawer, Field, LtField, Switch, NumberInput, ImageField, Pill, Empty, L3, mad, fmtDT, type LT } from '@/components/admin/kit';
import { admin } from '@/lib/api';
import { Icon } from '@/components/Icon';

interface Booking { id: string; name: string; phone: string; guests: number; waitlist: boolean; status: string; createdAt: string }
interface Cup { id: string; slug: string; title: LT; desc: LT; startsAt: string; minutes: number; seats: number; price: number; img: string; langs: string; steps: LT[]; active: boolean; booked: number; waiting: number; bookings: Booking[] }
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lines = (s: LT[], k: 'en' | 'fr' | 'ar') => s.map((x) => x[k] ?? x.en).join('\n');
const toSteps = (en: string, fr: string, ar: string): LT[] => en.split('\n').filter((x) => x.trim()).map((x, i) => ({ en: x.trim(), fr: (fr.split('\n')[i] ?? x).trim(), ar: (ar.split('\n')[i] ?? x).trim() }));
type F = Omit<Cup, 'id' | 'steps' | 'booked' | 'waiting' | 'bookings' | 'startsAt'> & { id?: string; date: string; time: string; stepsEn: string; stepsFr: string; stepsAr: string };

function Body() {
  const { data, reload } = useFetch<Cup[]>('/cuppings');
  const act = useAction();
  const [f, setF] = useState<F | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const cur = (data ?? []).find((c) => c.id === sel);
  const edit = (c?: Cup) => {
    const d = c ? new Date(c.startsAt) : new Date(Date.now() + 7 * 864e5);
    const local = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Casablanca', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
    setF(c ? { ...c, date: local, time, stepsEn: lines(c.steps, 'en'), stepsFr: lines(c.steps, 'fr'), stepsAr: lines(c.steps, 'ar') } : { slug: '', title: { en: '' }, desc: { en: '' }, minutes: 90, seats: 10, price: 120, img: 'beans-pour', langs: 'EN · FR', active: true, date: local, time: '10:30', stepsEn: '', stepsFr: '', stepsAr: '' });
  };
  const save = async () => {
    if (!f) return;
    const { id, date, time, stepsEn, stepsFr, stepsAr, ...rest } = f;
    const body = { ...rest, date, time, steps: toSteps(stepsEn, stepsFr, stepsAr) }; // the server converts cafe-local time to UTC
    const r = await act(() => (id ? admin.put(`/cuppings/${id}`, body) : admin.post('/cuppings', body)), 'Event saved');
    if (r) { setF(null); reload(); }
  };
  return (
    <>
      <div className="toolbar"><button className="btn btn--sm btn--accent grow" onClick={() => edit()}><Icon name="plus" />New event</button></div>
      <div className="panel"><div className="tbl-wrap"><table className="tbl"><thead><tr><th>Event</th><th>When</th><th>Seats</th><th className="num">Price</th><th>Status</th><th /></tr></thead><tbody>
        {(data ?? []).map((c) => (<tr key={c.id}><td><b>{L3(c.title)}</b><br /><small className="muted">{c.langs} · {c.minutes} min</small></td><td>{fmtDT(c.startsAt)}</td>
          <td><b>{c.booked}</b> / {c.seats} {c.waiting > 0 && <Pill s="paused">{c.waiting} waiting</Pill>}</td><td className="num">{mad(c.price)}</td><td>{!c.active ? <Pill s="cancelled">hidden</Pill> : new Date(c.startsAt) < new Date() ? <Pill s="done">past</Pill> : c.booked >= c.seats ? <Pill s="paused">full</Pill> : <Pill s="active">open</Pill>}</td>
          <td style={{ whiteSpace: 'nowrap' }}><button className="btn btn--xs btn--ink" onClick={() => setSel(c.id)}>Bookings</button> <button className="btn btn--xs btn--ghost" onClick={() => edit(c)}>Edit</button> <button className="btn btn--xs btn--ghost" onClick={async () => { if (!window.confirm('Delete this event and its bookings?')) return; if (await act(() => admin.del(`/cuppings/${c.id}`), 'Deleted')) reload(); }}>×</button></td></tr>))}
      </tbody></table></div>{(data ?? []).length === 0 && <Empty>No events yet.</Empty>}</div>

      {cur && (
        <Drawer title={`Bookings · ${L3(cur.title)}`} onClose={() => setSel(null)}>
          <p className="muted">{cur.booked} of {cur.seats} seats taken · {cur.waiting} on the waiting list</p>
          <div className="panel" style={{ padding: 0 }}><table className="tbl"><thead><tr><th>Guest</th><th>Seats</th><th>Status</th><th /></tr></thead><tbody>
            {cur.bookings.map((b) => (<tr key={b.id}><td><b>{b.name}</b><br /><small className="muted mono" dir="ltr">{b.phone}</small></td><td>{b.guests}</td><td><Pill s={b.waitlist && b.status === 'booked' ? 'paused' : b.status}>{b.waitlist && b.status === 'booked' ? 'waiting list' : b.status.replace('_', ' ')}</Pill></td>
              <td style={{ whiteSpace: 'nowrap' }}>{b.waitlist && b.status === 'booked' && <button className="btn btn--xs btn--ink" onClick={async () => { await act(() => admin.patch(`/cupping-bookings/${b.id}`, { waitlist: false }), 'Moved to the list'); reload(); }}>Give a seat</button>}
                {b.status === 'booked' && <> <button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/cupping-bookings/${b.id}`, { status: 'attended' }), 'Marked attended'); reload(); }}>Attended</button> <button className="btn btn--xs btn--ghost" onClick={async () => { await act(() => admin.patch(`/cupping-bookings/${b.id}`, { status: 'cancelled' }), 'Cancelled'); reload(); }}>Cancel</button></>}</td></tr>))}
          </tbody></table>{cur.bookings.length === 0 && <Empty>No bookings yet.</Empty>}</div>
        </Drawer>
      )}

      {f && (
        <Drawer title={f.id ? 'Edit event' : 'New event'} onClose={() => setF(null)} footer={<><button className="btn btn--ghost btn--sm" onClick={() => setF(null)}>Cancel</button><button className="btn btn--accent btn--sm" onClick={save}>Save</button></>}>
          <div className="form-grid">
            <LtField label="Title" value={f.title} onChange={(v) => setF({ ...f, title: v, slug: f.id || f.slug ? f.slug : slugify(v.en) })} />
            <LtField label="Description" value={f.desc} onChange={(v) => setF({ ...f, desc: v })} multiline />
            <Field label="Slug"><input className="input" value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} disabled={!!f.id} /></Field>
            <Field label="Languages spoken"><input className="input" value={f.langs} onChange={(e) => setF({ ...f, langs: e.target.value })} /></Field>
            <Field label="Date"><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Start time (cafe time)"><input className="input" type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
            <Field label="Duration (minutes)"><NumberInput value={f.minutes} onChange={(v) => setF({ ...f, minutes: v ?? 60 })} min={15} /></Field>
            <Field label="Seats"><NumberInput value={f.seats} onChange={(v) => setF({ ...f, seats: v ?? 1 })} min={1} max={60} /></Field>
            <Field label="Price per person (MAD)"><NumberInput value={f.price} onChange={(v) => setF({ ...f, price: v ?? 0 })} min={0} /></Field>
            <Field label="Program, one step per line (EN)" full><textarea className="textarea" value={f.stepsEn} onChange={(e) => setF({ ...f, stepsEn: e.target.value })} /></Field>
            <Field label="Program (FR, same order)" full><textarea className="textarea" value={f.stepsFr} onChange={(e) => setF({ ...f, stepsFr: e.target.value })} /></Field>
            <Field label="Program (AR, same order)" full><textarea className="textarea" dir="rtl" value={f.stepsAr} onChange={(e) => setF({ ...f, stepsAr: e.target.value })} /></Field>
            <Field label="Photo" full><ImageField value={f.img} onChange={(v) => setF({ ...f, img: v })} /></Field>
            <div className="full"><Switch on={f.active} onChange={(v) => setF({ ...f, active: v })} label="Visible on the site" /></div>
          </div>
        </Drawer>
      )}
    </>
  );
}

export default function Page() { return <Shell title="Cuppings" area="people"><Body /></Shell>; }
