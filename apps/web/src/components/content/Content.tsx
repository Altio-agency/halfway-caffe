'use client';

import { waLink } from '@/lib/whatsapp';
import { useEffect, useMemo, useState } from 'react';
import { useI18n, useUI } from '../AppProviders';
import { Icon } from '../Icon';
import { LocLink } from '../LocLink';
import { ClubJoin, StampCard } from '../home/HomeParts';
import type { FaqGroup } from '@/data/content';
import { useLive } from '../DataProvider';
import { api, errText } from '@/lib/api';
import { addDays, fmtDate, isEmail, isMoroccanPhone, normPhone } from '@/lib/format';
import { brand } from '@/data/config';
import { TAKEN, markTaken, sendForm, tableKey, tableSlots } from '@/lib/closing';

const OFFLINE = { en: 'We could not reach the server. Please try again.', fr: 'Impossible de joindre le serveur. Réessayez.', ar: 'تعذر الاتصال بالخادم. حاول مرة أخرى.' } as const;
const parseHM = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

/* ------------------------------------------------------------------ club page widgets */
export function ClubPageBox() {
  const { t, locale } = useI18n();
  const [phone, setPhone] = useState('');
  const [res, setRes] = useState<null | { n: number } | 'none' | 'error'>(null);
  const [joined, setJoined] = useState('');
  return (
    <div className="clubpage">
      <div className="card">
        <h2 className="h3">{t('home.club.join')}</h2>
        <div style={{ marginTop: 14 }}><ClubJoin onJoined={setJoined} /></div>
        {joined !== '' && <p className="nocard" style={{ marginTop: 10 }}><Icon name="check" />{t('home.club.joined')}</p>}
      </div>
      <div className="card card--soft">
        <h2 className="h3">{t('content.club.checkT')}</h2>
        <form style={{ display: 'grid', gap: 10, marginTop: 14 }} onSubmit={(e) => { e.preventDefault(); if (!brand.acceptOrders) { setRes(joined && normPhone(joined) === normPhone(phone) ? { n: 0 } : 'none'); return; } api.get<{ stamps: number }>(`/club/stamps?phone=${encodeURIComponent(phone)}`).then((m) => setRes({ n: m.stamps })).catch((x) => setRes(x?.status === 404 ? 'none' : 'error')); }}>
          <div className="phone"><span>+212</span><input aria-label={t('home.club.phone')} type="tel" inputMode="tel" placeholder="6 12 34 56 78" value={phone} onChange={(e) => { setPhone(e.target.value); setRes(null); }} /></div>
          <button className="btn btn--ink" type="submit" disabled={!isMoroccanPhone(phone)}>{t('content.club.checkBtn')}</button>
        </form>
        <div aria-live="polite" style={{ marginTop: 12 }}>
          {res === 'none' && <p className="field-error">{t('content.club.none')}</p>}
          {res === 'error' && <p className="field-error">{OFFLINE[locale]}</p>}
          {res && res !== 'none' && res !== 'error' && (<><p><b>{t('content.club.result', { n: res.n, left: 8 - res.n })}</b></p><div style={{ marginTop: 14 }}><StampCard stamps={res.n} animate={false} phone={`•••• ${phone.replace(/\D/g, '').slice(-2)}`} name="" /></div></>)}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ gift card */
const designs = [
  { id: 'd1', bg: 'linear-gradient(135deg,#f2b233,#f7d27a)', fg: '#1c1612' },
  { id: 'd2', bg: 'linear-gradient(135deg,#1c1612,#3a2f25)', fg: '#f2b233' },
  { id: 'd3', bg: 'linear-gradient(135deg,#f5f0e8,#e6dccb)', fg: '#1c1612' },
];
export function GiftForm() {
  const { t, money, locale } = useI18n();
  const { toast } = useUI();
  const [amount, setAmount] = useState(200);
  const [d, setD] = useState(designs[0]);
  const [to, setTo] = useState(''); const [msg, setMsg] = useState(''); const [by, setBy] = useState(''); const [phone, setPhone] = useState('');
  const [day, setDay] = useState(2);
  const [errs, setErrs] = useState<Record<string, string>>({}); const [done, setDone] = useState<string | null>(null); const [hp, setHp] = useState('');
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);
  const dates = today ? [1, 2, 3, 4, 5, 6, 7].map((n) => addDays(n, today)) : [];
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!to.trim()) er.to = t('content.gift.errTo'); if (!by.trim()) er.by = t('content.gift.errName'); if (!isMoroccanPhone(phone)) er.phone = t('content.gift.errPhone');
    setErrs(er); if (Object.keys(er).length) return;
    const when = fmtDate(dates[day - 1] ?? new Date(), locale);
    if (!brand.acceptOrders) { setErrs({ form: TAKEN.day[locale] }); return; }
    api.post('/gift-cards', { amount, design: d.id, to: to.trim(), message: msg || undefined, by: by.trim(), phone, day, hp }).then(() => { setDone(t('content.gift.ok', { date: when })); toast(t('content.gift.ok', { date: when })); }).catch((x) => setErrs({ form: errText(x, OFFLINE[locale]) }));
  };
  return (
    <div className="giftgrid">
      <form className="card" onSubmit={submit} noValidate style={{ display: 'grid', gap: 18 }}>
        <div className="field"><span className="label">{t('content.gift.amount')}</span>
          <div className="mfilters__chips" role="group">{[100, 200, 300, 500].map((a) => (<button key={a} type="button" className="chip" aria-pressed={amount === a} onClick={() => setAmount(a)}>{money(a)}</button>))}</div></div>
        <div className="field"><span className="label">{t('content.gift.design')}</span>
          <div className="mfilters__chips" role="group">{designs.map((x) => (<button key={x.id} type="button" className="chip" aria-pressed={d.id === x.id} onClick={() => setD(x)}><i style={{ width: 16, height: 16, borderRadius: '50%', background: x.bg, border: '1px solid #0002', display: 'inline-block' }} />{t(`content.gift.${x.id}`)}</button>))}</div></div>
        <div className="row row--2">
          <div className="field"><label htmlFor="g-to">{t('content.gift.to')}</label><input id="g-to" className="input" placeholder={t('content.gift.toPh')} value={to} onChange={(e) => setTo(e.target.value)} aria-invalid={!!errs.to} />{errs.to && <p className="field-error">{errs.to}</p>}</div>
          <div className="field"><label htmlFor="g-d">{t('content.gift.collect')}</label><select id="g-d" className="select" value={day} onChange={(e) => setDay(Number(e.target.value))}>{dates.map((x, i) => (<option key={i} value={i + 1}>{fmtDate(x, locale, { weekday: 'long', day: 'numeric', month: 'short' })}</option>))}</select></div>
        </div>
        <div className="field"><label htmlFor="g-m">{t('content.gift.msg')} <span className="muted">({t('ui.optional')})</span></label><textarea id="g-m" className="textarea" maxLength={140} placeholder={t('content.gift.msgPh')} value={msg} onChange={(e) => setMsg(e.target.value)} /></div>
        <div className="row row--2">
          <div className="field"><label htmlFor="g-by">{t('content.gift.yourName')}</label><input id="g-by" className="input" autoComplete="name" value={by} onChange={(e) => setBy(e.target.value)} aria-invalid={!!errs.by} />{errs.by && <p className="field-error">{errs.by}</p>}</div>
          <div className="field"><label htmlFor="g-p">{t('content.gift.yourPhone')}</label><div className="phone"><span>+212</span><input id="g-p" type="tel" inputMode="tel" placeholder="6 12 34 56 78" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errs.phone} /></div>{errs.phone && <p className="field-error">{errs.phone}</p>}</div>
        </div>
        <button className="btn btn--accent" type="submit" disabled={!!done}>{t('content.gift.place')} · <span className="num">{money(amount)}</span></button>
        <input tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" style={{ position: 'absolute', left: -9999, opacity: 0, height: 0 }} value={hp} onChange={(e) => setHp(e.target.value)} />
        {errs.form && <p className="field-error" role="alert">{errs.form}</p>}
        {done && <p className="nocard"><Icon name="check" />{done}</p>}
        <p className="muted" style={{ fontSize: 13 }}>{t('content.gift.pay')}</p>
      </form>
      <div className="giftside">
        <p className="eyebrow" style={{ marginBottom: 10 }}>{t('content.gift.preview')}</p>
        <div className="giftcard" style={{ background: d.bg, color: d.fg }}>
          <div className="giftcard__top"><span className="logo" style={{ fontSize: 20, color: 'inherit' }}><span className="logo__mark" style={{ width: 20, height: 20 }} />halfway</span><Icon name="gift" /></div>
          <div className="giftcard__amt num">{money(amount)}</div>
          <div className="giftcard__bot"><span>{t('content.gift.card')}</span><b>{to ? t('content.gift.for', { name: to }) : t('content.gift.valid')}</b></div>
          {msg && <p className="giftcard__msg">“{msg}”</p>}
        </div>
        <div className="card card--soft" style={{ marginTop: 16 }}>
          <b>{t('content.gift.how')}</b>
          <ul style={{ display: 'grid', gap: 8, marginTop: 10, fontSize: 14.5 }}>{['h1', 'h2', 'h3'].map((k) => (<li key={k} style={{ display: 'flex', gap: 10 }}><Icon name="check" width={16} height={16} style={{ marginTop: 4, flex: 'none' }} />{t(`content.gift.${k}`)}</li>))}</ul>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ table booking */
export function BookForm() {
  const { t, locale } = useI18n();
  const { toast } = useUI();
  const { site } = useLive();
  const tb = site.ordering.tableBooking;
  const [day, setDay] = useState(0); const [guests, setGuests] = useState(tb.minGuests); const [area, setArea] = useState<'inside' | 'terrace'>('inside'); const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [note, setNote] = useState(''); const [remind, setRemind] = useState(true); const [hp, setHp] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({}); const [done, setDone] = useState(false);
  const [today, setToday] = useState<Date | null>(null);
  const [slots, setSlots] = useState<Array<{ time: string; full: boolean }>>([]);
  useEffect(() => setToday(new Date()), []);
  const dates = today ? Array.from({ length: 14 }, (_, n) => addDays(n, today)) : [];
  useEffect(() => { let dead = false; setTime(null); if (!brand.acceptOrders) { setSlots(tableSlots(site, day)); return; } api.get<{ slots: Array<{ time: string; full: boolean }> }>(`/tables/slots?day=${day}`).then((r) => { if (!dead) setSlots(r.slots); }).catch(() => { if (!dead) setSlots([]); }); return () => { dead = true; }; }, [day, site]);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!time) er.time = t('content.book.errTime'); if (!name.trim()) er.name = t('content.book.errName'); if (!isMoroccanPhone(phone)) er.phone = t('content.book.errPhone');
    setErrs(er); if (Object.keys(er).length) return;
    if (!brand.acceptOrders) { markTaken(tableKey(day, time!)); setSlots(tableSlots(site, day)); setTime(null); setErrs({ time: TAKEN.time[locale], form: TAKEN.time[locale] }); return; }
    api.post('/tables/book', { day, time, guests, area, name: name.trim(), phone, note: note || undefined, remind, hp })
      .then(() => { setDone(true); toast(t('content.book.ok').replace(' (demo)', '')); })
      .catch((x) => { setErrs({ form: errText(x, OFFLINE[locale]) }); if (x?.code === 'slot_full') setDay((d) => d); });
  };
  return (
    <form className="bookgrid" onSubmit={submit} noValidate>
      <div style={{ display: 'grid', gap: 18 }}>
        <section className="co__box">
          <div className="row row--2">
            <div className="field"><label htmlFor="b-d">{t('content.book.date')}</label><select id="b-d" className="select" value={day} onChange={(e) => setDay(Number(e.target.value))}>{dates.map((x, i) => (<option key={i} value={i}>{i === 0 ? t('content.book.today') + ' · ' : ''}{fmtDate(x, locale, { weekday: 'long', day: 'numeric', month: 'short' })}</option>))}</select></div>
            <div className="field"><span className="label">{t('content.book.guests')}</span>
              <div className="stepper"><button type="button" onClick={() => setGuests((g) => Math.max(tb.minGuests, g - 1))} aria-label="−"><Icon name="minus" width={14} height={14} /></button><output>{guests}</output><button type="button" onClick={() => setGuests((g) => Math.min(tb.maxGuests, g + 1))} aria-label="+"><Icon name="plus" width={14} height={14} /></button></div></div>
          </div>
          <div className="field"><span className="label">{t('content.book.area')}</span>
            <div className="seg">{(['inside', 'terrace'] as const).map((a) => (<button key={a} type="button" aria-pressed={area === a} onClick={() => setArea(a)}><b><Icon name={a === 'inside' ? 'seat' : 'leaf'} width={18} height={18} />{t(`content.book.${a}`)}</b></button>))}</div></div>
          <div className="field"><span className="label">{t('content.book.time')}</span>
            <div className="slots" role="group">{slots.map((s) => (<button key={s.time} type="button" className="slot" aria-pressed={time === s.time} aria-disabled={s.full} disabled={s.full} onClick={() => setTime(s.time)}>{s.time}{s.full && <small>{t('content.book.full')}</small>}</button>))}</div>
            {errs.time && <p className="field-error">{errs.time}</p>}</div>
        </section>
        <section className="co__box">
          <h2>{t('content.book.details')}</h2>
          <div className="row row--2">
            <div className="field"><label htmlFor="b-n">{t('content.book.name')}</label><input id="b-n" className="input" autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errs.name} />{errs.name && <p className="field-error">{errs.name}</p>}</div>
            <div className="field"><label htmlFor="b-p">{t('content.book.phone')}</label><div className="phone"><span>+212</span><input id="b-p" type="tel" inputMode="tel" placeholder="6 12 34 56 78" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errs.phone} /></div>{errs.phone && <p className="field-error">{errs.phone}</p>}</div>
          </div>
          <div className="field"><label htmlFor="b-t">{t('content.book.note')}</label><textarea id="b-t" className="textarea" maxLength={300} placeholder={t('content.book.notePh')} value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" style={{ position: 'absolute', left: -9999, opacity: 0, height: 0 }} value={hp} onChange={(e) => setHp(e.target.value)} />
          <label className="check"><input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} />{t('content.book.remind')}</label>
        </section>
      </div>
      <aside className="co__sum">
        <h2>{t('content.book.sum')}</h2>
        <div className="resv">
          <b>{dates[day] ? fmtDate(dates[day], locale, { weekday: 'long', day: 'numeric', month: 'long' }) : '…'}{time ? `, ${time}` : ''}</b>
          <span>{t('content.book.table', { n: guests })} · {t(`content.book.${area}`)}</span>
        </div>
        {errs.form && <p className="field-error" role="alert">{errs.form}</p>}
        <button className="btn btn--accent btn--block" type="submit" disabled={done}>{t('content.book.confirm')}</button>
        {done && <p className="nocard"><Icon name="check" />{t('content.book.ok').replace(' (demo)', '')}</p>}
        <p className="muted" style={{ fontSize: 13 }}>{t('content.book.big')}</p>
        <div className="card card--soft" style={{ padding: 14 }}><b>{t('content.book.policy')}</b><p style={{ fontSize: 13.5, marginTop: 4 }}>{t('content.book.policyD')}</p></div>
        <a className="btn btn--ghost btn--sm" href={waLink(site.business.whatsapp)} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" />WhatsApp</a>
      </aside>
    </form>
  );
}

/* ------------------------------------------------------------------ contact form */
export function ContactForm() {
  const { t } = useI18n();
  const { toast } = useUI();
  const [v, setV] = useState({ name: '', email: '', msg: '', agree: false, hp: '' });
  const [errs, setErrs] = useState<Record<string, string>>({}); const [done, setDone] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!v.name.trim()) er.name = t('content.visit.errName'); if (!isEmail(v.email)) er.email = t('content.visit.errEmail'); if (v.msg.trim().length < 10) er.msg = t('content.visit.errMsg'); if (!v.agree) er.agree = t('content.visit.errAgree');
    setErrs(er); if (Object.keys(er).length || v.hp) return;
    sendForm('/contact', { name: v.name.trim(), email: v.email.trim(), message: v.msg.trim(), agree: true, hp: v.hp }).then(() => { setDone(true); toast(t('content.visit.ok').replace(/ \(demo[^)]*\)/, '')); }).catch((x) => setErrs({ form: errText(x, OFFLINE.en) }));
  };
  return (
    <form className="card" onSubmit={submit} noValidate style={{ display: 'grid', gap: 14 }}>
      <h2 className="h3">{t('content.visit.form')}</h2>
      <div className="row row--2">
        <div className="field"><label htmlFor="c-n">{t('content.visit.name')}</label><input id="c-n" className="input" autoComplete="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} aria-invalid={!!errs.name} />{errs.name && <p className="field-error">{errs.name}</p>}</div>
        <div className="field"><label htmlFor="c-e">{t('content.visit.emailL')}</label><input id="c-e" type="email" className="input" autoComplete="email" placeholder="name@email.com" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} aria-invalid={!!errs.email} />{errs.email && <p className="field-error">{errs.email}</p>}</div>
      </div>
      <div className="field"><label htmlFor="c-m">{t('content.visit.message')}</label><textarea id="c-m" className="textarea" value={v.msg} onChange={(e) => setV({ ...v, msg: e.target.value })} aria-invalid={!!errs.msg} />{errs.msg && <p className="field-error">{errs.msg}</p>}</div>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: -9999, opacity: 0 }} value={v.hp} onChange={(e) => setV({ ...v, hp: e.target.value })} name="website" />
      <label className="check"><input type="checkbox" checked={v.agree} onChange={(e) => setV({ ...v, agree: e.target.checked })} />{t('content.visit.agree')}</label>
      {errs.agree && <p className="field-error">{errs.agree}</p>}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button className="btn btn--accent" type="submit" disabled={done}>{t('content.visit.send')}</button>
        <a className="btn btn--ghost btn--sm" href={waLink(useLive().site.business.whatsapp)} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" />{t('content.visit.wa')}</a>
      </div>
      {errs.form && <p className="field-error" role="alert">{errs.form}</p>}
      {done && <p className="nocard"><Icon name="check" />{t('content.visit.ok').replace(/ \(demo[^)]*\)/, '')}</p>}
    </form>
  );
}

/* ------------------------------------------------------------------ FAQ */
export function FaqList() {
  const { t, L } = useI18n();
  const { faq, site } = useLive();
  const [q, setQ] = useState(''); const [g, setG] = useState<FaqGroup | 'all'>('all'); const [open, setOpen] = useState<number | null>(0);
  const groups: FaqGroup[] = ['order', 'pay', 'allergy', 'beans', 'club', 'privacy'];
  const list = faq.map((x, i) => ({ ...x, i })).filter((x) => (g === 'all' || x.g === g) && (!q || (L(x.q) + ' ' + L(x.a)).toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="faqgrid">
      <aside className="faqside">
        <div className="search"><Icon name="search" width={18} height={18} /><input aria-label={t('content.faq.search')} placeholder={t('content.faq.search')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="faqside__list" role="group">
          <button type="button" className="chip" aria-pressed={g === 'all'} onClick={() => setG('all')}>{t('content.faq.all')}</button>
          {groups.map((x) => (<button key={x} type="button" className="chip" aria-pressed={g === x} onClick={() => setG(x)}>{t(`content.faq.g.${x}`)}</button>))}
        </div>
      </aside>
      <div>
        {list.length === 0 ? (<div className="card"><p>{t('content.faq.none')}</p><a className="btn btn--ghost btn--sm" style={{ marginTop: 12 }} href={waLink(site.business.whatsapp)} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" />WhatsApp</a></div>) : list.map((x) => (
          <div key={x.i} className="acc" data-open={open === x.i}>
            <h2><button type="button" className="acc__q" aria-expanded={open === x.i} aria-controls={`faq-${x.i}`} onClick={() => setOpen(open === x.i ? null : x.i)}>{L(x.q)}<Icon name="plus" /></button></h2>
            <div className="acc__a" id={`faq-${x.i}`} role="region"><div><p>{L(x.a)}</p></div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShareButton({ title }: { title: string }) {
  const { t } = useI18n();
  const { toast } = useUI();
  return (
    <button type="button" className="btn btn--ghost btn--sm" onClick={async () => {
      try { if (navigator.share) { await navigator.share({ title, url: location.href }); return; } await navigator.clipboard.writeText(location.href); toast(t('content.journal.copied')); } catch { /* cancelled */ }
    }}><Icon name="share" />{t('content.journal.share')}</button>
  );
}
