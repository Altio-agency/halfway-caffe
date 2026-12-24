'use client';

import { useEffect, useMemo, useState } from 'react';
import { useI18n, useUI } from '../AppProviders';
import { Icon } from '../Icon';
import { LocLink } from '../LocLink';
import { Media } from '../Media';
import { bag } from '@/lib/store';
import { grinds, type Bean } from '@/data/beans';
import { useLive, type LiveCupping } from '../DataProvider';
import { api, errText } from '@/lib/api';
import { addDays, fmtDate, isMoroccanPhone } from '@/lib/format';
import { t3 } from '@/data/menu';
import { brand } from '@/data/config';
import { TAKEN } from '@/lib/closing';

type Cupping = LiveCupping;
const cupDate = (c: Cupping, base = new Date()) => (c.startsAt ? new Date(c.startsAt) : addDays(c.daysFromNow, base));

/* ------------------------------------------------------------------ pieces */
export function RoastDots({ level }: { level: number }) {
  return <span className="rdots" aria-label={`${level}/5`}>{[1, 2, 3, 4, 5].map((i) => (<i key={i} className={i <= level ? 'on' : ''} />))}</span>;
}

export function Freshness({ bean }: { bean: Bean }) {
  const { t } = useI18n();
  const left = bean.shelfDays - bean.roastDaysAgo;
  return (
    <div className="fresh">
      <div className="bar" data-fill style={{ ['--v' as string]: `${Math.round((left / bean.shelfDays) * 100)}%` }}><i /></div>
      <p className="muted" style={{ fontSize: 13 }}>{t('beans.roasted', { d: bean.roastDaysAgo })} · {t('beans.peak', { d: left })}</p>
    </div>
  );
}

export function BeanCard({ bean, i = 0 }: { bean: Bean; i?: number }) {
  const { t, L, money } = useI18n();
  return (
    <article className="bcard" data-reveal style={{ ['--d' as string]: `${i * 80}ms` }}>
      <LocLink href={`/beans/${bean.id}`} className="bcard__img" aria-label={L(bean.name)}>
        <Media name={bean.img} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 280px" />
        {bean.badge && <span className="tag tag--ink bcard__badge">{L(bean.badge)}</span>}
        <span className="tag bcard__batch">{t('beans.batch', { n: bean.batch })}</span>
      </LocLink>
      <div className="bcard__body">
        <h3>{L(bean.name)}</h3>
        <p className="muted" style={{ fontSize: 14 }}>{L(bean.origin)} · {L(bean.process)}</p>
        <div className="bcard__notes">{bean.notes.map((n, k) => (<span key={k} className="tag tag--line">{L(n)}</span>))}</div>
        <RoastDots level={bean.roast} />
        <div className="bcard__foot"><b className="num">{t('beans.from', { price: money(bean.prices[250]) })}</b><LocLink href={`/beans/${bean.id}`} className="btn btn--ink btn--sm">{t('beans.reserve')}</LocLink></div>
      </div>
    </article>
  );
}

export function BeansBrowser() {
  const { t } = useI18n();
  const { beans } = useLive();
  const [f, setF] = useState<'all' | 'filter' | 'espresso'>('all');
  const list = beans.filter((b) => f === 'all' || b.use.includes(f));
  return (
    <div>
      <div className="mfilters__chips" style={{ marginBottom: 24 }} role="group">
        {(['all', 'filter', 'espresso'] as const).map((k) => (<button key={k} type="button" className="chip" aria-pressed={f === k} onClick={() => setF(k)}>{t(`beans.filter.${k}`)}</button>))}
      </div>
      <div className="bgrid">{list.map((b, i) => (<BeanCard key={b.id} bean={b} i={i} />))}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ pickup plan */
export function PlanBuilder() {
  const { t, L, money, locale } = useI18n();
  const { toast } = useUI();
  const { beans } = useLive();
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [err, setErr] = useState('');
  const [bean, setBean] = useState(beans[0].id);
  const [every, setEvery] = useState(2);
  const [day, setDay] = useState(2);
  const days = [2, 4, 6];
  const names = locale === 'ar' ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] : locale === 'fr' ? ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'] : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return (
    <section id="plan" className="card card--ink plan" data-reveal>
      <div>
        <p className="eyebrow">{t('beans.plan.eyebrow')}</p>
        <h2 className="h2" style={{ marginTop: 12, fontSize: 'clamp(30px,3.6vw,48px)' }}>{t('beans.plan.t')}</h2>
        <p className="lead" style={{ marginTop: 14 }}>{t('beans.plan.d')}</p>
      </div>
      <form className="plan__form" onSubmit={(e) => {
        e.preventDefault();
        if (name.trim().length < 2) { setErr(t('beans.c.errName')); return; }
        if (!isMoroccanPhone(phone)) { setErr(t('beans.c.errPhone')); return; }
        setErr('');
        if (!brand.acceptOrders) { setErr(TAKEN.day[locale]); return; }
        api.post('/plans', { name: name.trim(), phone, bean, every, day }).then(() => { toast(t('beans.plan.done').replace(' (demo)', '')); setName(''); setPhone(''); }).catch((x) => setErr(errText(x, 'Server unreachable')));
      }}>
        <div className="field"><label htmlFor="pb">{t('beans.plan.pick')}</label>
          <select id="pb" className="select" value={bean} onChange={(e) => setBean(e.target.value)}>{beans.map((x) => (<option key={x.id} value={x.id}>{L(x.name)} · 250 g · {money(x.prices[250])}</option>))}</select></div>
        <div className="row row--2">
          <div className="field"><span className="label">{t('beans.plan.every')}</span>
            <div className="mfilters__chips" role="group">{[1, 2, 4].map((n) => (<button key={n} type="button" className="chip" aria-pressed={every === n} onClick={() => setEvery(n)}>{t(`beans.plan.w${n}`)}</button>))}</div></div>
          <div className="field"><span className="label">{t('beans.plan.collect')}</span>
            <div className="mfilters__chips" role="group">{days.map((d) => (<button key={d} type="button" className="chip" aria-pressed={day === d} onClick={() => setDay(d)}>{names[d]}</button>))}</div></div>
        </div>
        <div className="row row--2">
          <div className="field"><label htmlFor="pn">{t('beans.c.name')}</label><input id="pn" className="input" autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="field"><label htmlFor="pp">{t('beans.c.phone')}</label><div className="phone"><span>+212</span><input id="pp" type="tel" inputMode="tel" placeholder="6 12 34 56 78" value={phone} onChange={(e) => setPhone(e.target.value)} /></div></div>
        </div>
        {err && <p className="field-error" role="alert">{err}</p>}
        <button className="btn btn--accent" type="submit">{t('beans.plan.cta')}<Icon name="arrow" className="ico--arrow" /></button>
        <p className="muted" style={{ fontSize: 13 }}>{t('beans.plan.note')}</p>
      </form>
    </section>
  );
}

export function DeliveryInfo() {
  const { t, money } = useI18n();
  const { site } = useLive();
  const minFee = site.zones.length ? Math.min(...site.zones.map((z) => z.fee)) : 0;
  return (
    <div className="grid3">
      <div className="card"><Icon name="cup" /><h3 className="h3" style={{ fontSize: 20, margin: '12px 0 6px' }}>{t('beans.delivery.pick')}</h3><p className="muted">{t('beans.delivery.pickD')}</p></div>
      <div className="card"><Icon name="bolt" /><h3 className="h3" style={{ fontSize: 20, margin: '12px 0 6px' }}>{t('beans.delivery.del')}</h3><p className="muted">{t('beans.delivery.delD', { fee: minFee ? money(minFee) : t('ui.free') })}</p><p className="muted" style={{ fontSize: 13, marginTop: 6 }}>{t('beans.delivery.none')}</p></div>
      <div className="card card--soft"><Icon name="leaf" /><h3 className="h3" style={{ fontSize: 20, margin: '12px 0 6px' }}>{t('beans.promise.t')}</h3><p>{t('beans.promise.d')}</p></div>
    </div>
  );
}

/* ------------------------------------------------------------------ detail purchase box */
export function BeanBuy({ bean }: { bean: Bean }) {
  const { t, L, money, locale } = useI18n();
  const { toast, openBag } = useUI();
  const [size, setSize] = useState<250 | 1000>(250);
  const [grind, setGrind] = useState('whole');
  const [qty, setQty] = useState(1);
  const [mode, setMode] = useState<'collect' | 'deliver'>('collect');
  const [when, setWhen] = useState(1);
  const unit = bean.prices[size];
  const dayOpts = [0, 1, 2, 3, 4].map((n) => addDays(n));
  const add = () => {
    const g = grinds.find((x) => x.id === grind)!;
    const w = (l: 'en' | 'fr' | 'ar') => `${size === 250 ? '250 g' : '1 kg'} · ${g.name[l]} · ${mode === 'collect' ? { en: 'Collect', fr: 'Retrait', ar: 'استلام' }[l] : { en: 'Delivery', fr: 'Livraison', ar: 'توصيل' }[l]}`;
    bag.add({ key: `bean|${bean.id}|${size}|${grind}|${mode}`, kind: 'bean', itemId: `bean-${bean.id}`, unit, qty, name: bean.name, labels: t3(w('en'), w('fr'), w('ar')), img: bean.img, api: { kind: 'bean', bean: bean.id, size: String(size) as '250' | '1000', grind, mode } });
    toast(t('beans.d.added', { name: L(bean.name) }));
    openBag();
  };
  return (
    <div className="buy card">
      <div className="field"><span className="label">{t('beans.d.size')}</span>
        <div className="mfilters__chips" role="group">{([250, 1000] as const).map((s) => (<button key={s} type="button" className="chip" aria-pressed={size === s} onClick={() => setSize(s)}>{s === 250 ? '250 g' : '1 kg'} · {money(bean.prices[s])}</button>))}</div></div>
      <div className="field"><span className="label">{t('beans.d.grind')}</span>
        <div className="mfilters__chips" role="group">{grinds.map((g) => (<button key={g.id} type="button" className="chip" aria-pressed={grind === g.id} onClick={() => setGrind(g.id)}>{L(g.name)}</button>))}</div></div>
      <div className="field"><span className="label">{t('beans.d.how')}</span>
        <div className="seg"><button type="button" aria-pressed={mode === 'collect'} onClick={() => setMode('collect')}><b><Icon name="cup" width={18} height={18} />{t('beans.d.collectAt')}</b><span>{t('beans.delivery.pickD')}</span></button>
          <button type="button" aria-pressed={mode === 'deliver'} onClick={() => setMode('deliver')}><b><Icon name="bolt" width={18} height={18} />{t('beans.d.deliverTo')}</b><span>{t('beans.delivery.none')}</span></button></div></div>
      <div className="field"><label htmlFor="when">{t('beans.d.when')}</label>
        <select id="when" className="select" value={when} onChange={(e) => setWhen(Number(e.target.value))}>{dayOpts.map((d, i) => (<option key={i} value={i}>{i === 0 ? t('beans.d.today', { time: '17:00' }) : fmtDate(d, locale, { weekday: 'long', day: 'numeric', month: 'short' })}</option>))}</select></div>
      <div className="buy__foot">
        <div className="stepper"><button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−"><Icon name="minus" width={14} height={14} /></button><output>{qty}</output><button type="button" onClick={() => setQty((q) => Math.min(10, q + 1))} aria-label="+"><Icon name="plus" width={14} height={14} /></button></div>
        <button type="button" className="btn btn--ink" style={{ flex: 1 }} onClick={add}>{t('beans.d.reserveBtn')} · <span className="num">{money(unit * qty)}</span></button>
      </div>
      <p className="muted" style={{ fontSize: 13 }}>{t('home.beans.fine')}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ cuppings */
const useDate = (n: number) => { const [d, setD] = useState<Date | null>(null); useEffect(() => { setD(addDays(n)); }, [n]); return d; };

export function CuppingDate({ n, time, long = false, at }: { n: number; time?: string; long?: boolean; at?: string }) {
  const { locale } = useI18n();
  const d0 = useDate(n);
  const d = at ? new Date(at) : d0;
  if (!d) return <span>…</span>;
  return <span>{fmtDate(d, locale, long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })}{time ? ` · ${time}` : ''}</span>;
}

export function MiniCalendar() {
  const { locale, t } = useI18n();
  const { cuppings } = useLive();
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => { setToday(new Date()); }, []);
  if (!today) return <div className="cal" aria-hidden="true" />;
  const y = today.getFullYear(), m = today.getMonth();
  const first = new Date(y, m, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday first
  const days = new Date(y, m + 1, 0).getDate();
  const evs = cuppings.map((c) => cupDate(c, today)).filter((d) => d.getMonth() === m).map((d) => d.getDate());
  const wk = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : locale, { weekday: 'narrow' }).format(new Date(2024, 0, 1 + i)));
  return (
    <div className="cal" role="group" aria-label={t('beans.c.calendar')}>
      <b className="cal__t">{new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : locale, { month: 'long', year: 'numeric' }).format(today)}</b>
      <div className="cal__g">
        {wk.map((w, i) => (<span key={i} className="cal__w">{w}</span>))}
        {Array.from({ length: startOffset }).map((_, i) => (<span key={`e${i}`} />))}
        {Array.from({ length: days }).map((_, i) => { const d = i + 1; return (<span key={d} className={`cal__d ${d === today.getDate() ? 'is-today' : ''} ${evs.includes(d) ? 'has' : ''}`}>{d}</span>); })}
      </div>
    </div>
  );
}

export function CuppingCard({ c, i = 0 }: { c: Cupping; i?: number }) {
  const { t, L, money } = useI18n();
  const full = c.left === 0;
  return (
    <article className="ccard" data-reveal style={{ ['--d' as string]: `${i * 80}ms` }}>
      <LocLink href={`/cuppings/${c.id}`} className="ccard__img" aria-label={L(c.title)}><Media name={c.img} sizes="(max-width: 700px) 100vw, 200px" /></LocLink>
      <div className="ccard__date"><b><CuppingDate n={c.daysFromNow} at={c.startsAt} /></b><span className="muted">{c.time} · {t('beans.c.min', { n: c.minutes })}</span></div>
      <div className="ccard__t"><h3>{L(c.title)}</h3><p className="muted">{t('beans.c.up', { n: c.seats })} · {c.langs}</p></div>
      <div className="ccard__p"><b className="num">{money(c.price)}</b>{full ? <span className="tag tag--warn">{t('beans.c.full')}</span> : <span className={`tag ${c.left <= 3 ? 'tag--warn' : 'tag--ok'}`}>{t('beans.c.seats', { n: c.left })}</span>}</div>
      <LocLink href={`/cuppings/${c.id}`} className={`btn btn--sm ${full ? 'btn--ghost' : 'btn--ink'}`}>{full ? t('beans.c.waiting') : t('beans.c.reserve')}</LocLink>
    </article>
  );
}

export function CuppingBooking({ c }: { c: Cupping }) {
  const { t, money, locale } = useI18n();
  const { toast } = useUI();
  const [guests, setGuests] = useState(1);
  const [hp, setHp] = useState(''); const [fail, setFail] = useState('');
  const [name, setName] = useState(''); const [phone, setPhone] = useState('');
  const [errs, setErrs] = useState<{ name?: string; phone?: string }>({});
  const [done, setDone] = useState(false);
  const full = c.left === 0;
  const max = full ? 6 : Math.min(c.left, 6);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof errs = {};
    if (name.trim().length < 2) er.name = t('beans.c.errName');
    if (!isMoroccanPhone(phone)) er.phone = t('beans.c.errPhone');
    setErrs(er); if (Object.keys(er).length) return;
    if (!brand.acceptOrders) { setFail(TAKEN.seat[locale]); return; }
    api.post<{ waitlist: boolean }>(`/cuppings/${c.id}/book`, { name: name.trim(), phone, guests, hp }).then((r) => { setDone(true); setFail(''); toast(r.waitlist ? t('beans.c.okWl').replace(' (demo)', '') : t('beans.c.ok').replace(' (demo)', '')); }).catch((x) => setFail(errText(x, 'Server unreachable')));
  };
  return (
    <form className="card booking" onSubmit={submit} noValidate>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><b className="num" style={{ font: '800 34px var(--font-head)' }}>{money(c.price)}</b><span className="muted">/ {t('beans.c.guestsL').toLowerCase()}</span></div>
      <div className="field"><span className="label">{t('beans.c.date')}</span><div className="input" style={{ display: 'flex', alignItems: 'center', background: 'var(--page)' }}><CuppingDate n={c.daysFromNow} at={c.startsAt} time={c.time} long /></div></div>
      <div className="field"><span className="label">{t('beans.c.guestsL')}</span>
        <div className="stepper"><button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label="−"><Icon name="minus" width={14} height={14} /></button><output>{guests}</output><button type="button" onClick={() => setGuests((g) => Math.min(max, g + 1))} aria-label="+"><Icon name="plus" width={14} height={14} /></button></div></div>
      <div className="field"><label htmlFor="bn">{t('beans.c.name')}</label><input id="bn" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errs.name} />{errs.name && <p className="field-error">{errs.name}</p>}</div>
      <div className="field"><label htmlFor="bp">{t('beans.c.phone')}</label><div className="phone"><span>+212</span><input id="bp" type="tel" inputMode="tel" placeholder="6 12 34 56 78" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errs.phone} /></div>{errs.phone && <p className="field-error">{errs.phone}</p>}</div>
      <div className="co__tot" style={{ fontSize: 20 }}><span style={{ fontSize: 14, fontWeight: 700 }}>{t('beans.c.total')}</span><span className="num">{money(c.price * guests)}</span></div>
      <button type="submit" className="btn btn--accent btn--block" disabled={done}>{full ? t('beans.c.wl') : t('beans.c.confirm', { n: guests })}</button>
      <input tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" style={{ position: 'absolute', left: -9999, opacity: 0, height: 0 }} value={hp} onChange={(e) => setHp(e.target.value)} />
      {fail && <p className="field-error" role="alert">{fail}</p>}
      {done && <p className="nocard"><Icon name="check" />{(full ? t('beans.c.okWl') : t('beans.c.ok')).replace(' (demo)', '')}</p>}
      <p className="muted" style={{ fontSize: 13 }}>{t('beans.c.pay')}</p>
    </form>
  );
}
