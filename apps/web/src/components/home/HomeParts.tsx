'use client';

import { STAMPS_FOR_REWARD } from '@/data/config';
import { useEffect, useRef, useState } from 'react';
import { useI18n, useUI } from '../AppProviders';
import { Icon, Star8 } from '../Icon';
import { LocLink } from '../LocLink';
import { bag } from '@/lib/store';
import { useLive } from '../DataProvider';
import { brand } from '@/data/config';
import { errText } from '@/lib/api';
import { sendForm } from '@/lib/closing';
import { cafeParts, isMoroccanPhone } from '@/lib/format';

/* ------------------------------------------------------------------ hero live ticket */
export function LiveTicket() {
  const { t, locale, money } = useI18n();
  const [step, setStep] = useState(0); // 0 received, 1 preparing (4,3,2,1 min), 2 ready
  const [mins, setMins] = useState(4);
  useEffect(() => {
    const seq = [{ s: 0, m: 4 }, { s: 1, m: 4 }, { s: 1, m: 3 }, { s: 1, m: 2 }, { s: 1, m: 1 }, { s: 2, m: 0 }, { s: 2, m: 0 }];
    let i = 1;
    const id = window.setInterval(() => { const x = seq[i % seq.length]; setStep(x.s); setMins(x.m); i++; }, 2600);
    setStep(1);
    return () => window.clearInterval(id);
  }, []);
  const stages = [t('home.ticket.received'), t('home.ticket.preparing'), t('home.ticket.done')];
  const cls = (i: number) => (i < step ? 'done' : i === step ? 'now' : '');
  const lines = [
    { n: locale === 'fr' ? 'Flat white · avoine' : locale === 'ar' ? 'فلات وايت · شوفان' : 'Flat white · oat', p: 28 },
    { n: locale === 'fr' ? 'Poulet chermoula' : locale === 'ar' ? 'دجاج بالشرمولة' : 'Chicken chermoula', p: 52 },
  ];
  return (
    <aside className="ticket" aria-label={t('home.ticket.aria')}>
      <div className="ticket__top">
        <span className="mono">{t('home.ticket.label')}</span>
        <span className="mono">{step === 2 ? t('home.ticket.doneTitle') : t('home.ticket.ready')}</span>
      </div>
      <div className="ticket__id">
        <b>#A27</b>
        <b className="ticket__min num" key={`${step}-${mins}`}>{step === 2 ? '✓' : `${mins} ${t('home.ticket.min')}`}</b>
      </div>
      <div className="steps3" aria-live="polite">{stages.map((s, i) => (<div key={s} className={cls(i)}>{s}</div>))}</div>
      <ul className="ticket__lines">
        {lines.map((l) => (<li key={l.n}><span>{l.n}</span><span className="num">{money(l.p)}</span></li>))}
        <li className="ticket__sum"><b>{t('home.ticket.pay')}</b><b className="num">{money(80)}</b></li>
      </ul>
      <div className="ticket__wa"><Icon name="refresh" width={16} height={16} />{t('home.ticket.wa')}</div>
    </aside>
  );
}

/* ------------------------------------------------------------------ lunch rows with + */
export function LunchRows({ numbered = true }: { numbered?: boolean }) {
  const { t, L } = useI18n();
  const { toast } = useUI();
  const { menu } = useLive();
  const [done, setDone] = useState<string | null>(null);
  const rows = menu.filter((m) => m.cat === 'sandwiches' && m.periods.includes('midday')).slice(0, 6);
  return (
    <ol className="lrows">
      {rows.map((m, i) => (
        <li key={m.id} className={`lrow ${m.soldOut ? 'is-out' : ''}`} data-reveal style={{ ['--d' as string]: `${i * 70}ms` }}>
          {numbered && <span className="lrow__n mono">{String(i + 1).padStart(2, '0')}</span>}
          <div className="lrow__t"><h3>{L(m.name)}</h3><p>{L(m.desc)}</p></div>
          <div className="lrow__tags">{m.allergens.slice(0, 3).map((a) => (<span key={a} className="tag tag--dark">{t(`home.menu.al.${a}`)}</span>))}</div>
          <b className="lrow__p num">{m.price}</b>
          <button type="button" className="btn btn--white btn--round" disabled={m.soldOut} aria-label={`${t('ui.add')} ${L(m.name)}`}
            onClick={() => { bag.add({ key: m.id, kind: 'menu', itemId: m.id, unit: m.price, name: m.name, img: m.img, api: { kind: 'menu', item: m.id } }); setDone(m.id); toast(t('home.menu.added', { name: L(m.name) })); window.setTimeout(() => setDone(null), 900); }}>
            <Icon name={done === m.id ? 'check' : 'plus'} />
          </button>
        </li>
      ))}
    </ol>
  );
}

export function ComboButton() {
  const { t, L, money } = useI18n();
  const { toast } = useUI();
  const { site, menu } = useLive();
  const sand = menu.find((m) => m.id === site.today.sandwichOfDay) ?? menu.find((m) => m.cat === 'sandwiches' && !m.soldOut);
  const add = () => {
    if (!sand) return;
    bag.add({ key: `combo|${sand.id}|flat-white`, kind: 'combo', itemId: 'combo', unit: site.today.combo.price, name: { en: 'Lunch combo', fr: 'Formule déjeuner', ar: 'عرض الغداء' },
      labels: { en: `${sand.name.en} + Flat white`, fr: `${L(sand.name)} + Flat white`, ar: `${L(sand.name)} + فلات وايت` }, img: sand.img, api: { kind: 'combo', sandwich: sand.id, drink: 'flat-white' } });
    toast(t('home.menu.added', { name: t('home.lunch.combo').split(':')[0] }));
  };
  return <button type="button" className="btn btn--accent btn--sm" onClick={add}>{t('home.lunch.comboBtn')} · {money(site.today.combo.price)}</button>;
}

/* ------------------------------------------------------------------ club */
export function StampCard({ stamps = 5, name = 'Yasmine', phone = '•••• 78', animate = true }: { stamps?: number; name?: string; phone?: string; animate?: boolean }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(!animate);
  useEffect(() => {
    if (!animate || !ref.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [animate]);
  return (
    <div className="clubcard" ref={ref}>
      <div className="clubcard__head"><span className="logo" style={{ fontSize: 18 }}><span className="logo__mark" style={{ width: 18, height: 18, boxShadow: 'inset 0 0 0 2px #fff', background: 'linear-gradient(90deg,#fff 50%,var(--accent) 50%)' }} />{t('home.club.card')}</span><span className="tag tag--dark">{t('home.club.tag')}</span></div>
      <div className="clubcard__m"><small>{t('home.club.member')}</small><b>{name} · <span className="mono">{phone}</span></b></div>
      <div className="stamps" aria-label={t('home.club.of', { n: stamps })}>
        {Array.from({ length: STAMPS_FOR_REWARD }).map((_, i) => (
          <span key={i} className={`stamp ${i < stamps && on ? 'is-on' : ''} ${i === STAMPS_FOR_REWARD - 1 ? 'is-gift' : ''}`} style={{ ['--i' as string]: i }}>
            {i === STAMPS_FOR_REWARD - 1 ? <Icon name="gift" width={18} height={18} /> : <Star8 />}
          </span>
        ))}
      </div>
      <div className="clubcard__row"><b>{t('home.club.of', { n: stamps })}</b><span className="muted">{t('home.club.free')}</span></div>
      <ul className="clubcard__last">
        <li><span>{t('home.club.lv1')}</span><span className="muted">{t('home.club.lv1d')}</span></li>
        <li><span>{t('home.club.lv2')}</span><span className="muted">{t('home.club.lv2d')}</span></li>
      </ul>
    </div>
  );
}

export function ClubJoin({ onJoined, dark = false }: { onJoined?: (phone: string) => void; dark?: boolean }) {
  const { t } = useI18n();
  const { toast } = useUI();
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const msgs = { offline: { en: 'We could not reach the server. Please try again.', fr: 'Impossible de joindre le serveur. Réessayez.', ar: 'تعذر الاتصال بالخادم. حاول مرة أخرى.' }, phone: { en: 'Enter a valid Moroccan mobile number, like 06 12 34 56 78.', fr: 'Entrez un numéro mobile marocain valide, par exemple 06 12 34 56 78.', ar: 'أدخل رقم هاتف مغربيًا صحيحًا مثل 06 12 34 56 78.' } };
  const { locale } = useI18n();
  return (
    <form noValidate className="clubjoin" onSubmit={(e) => {
      e.preventDefault();
      if (!isMoroccanPhone(v)) { setErr(msgs.phone[locale]); return; }
      setErr('');
      sendForm('/club/join', { phone: v }).then(() => { toast(t('home.club.joined')); onJoined?.(v); setV(''); }).catch((x) => setErr(errText(x, msgs.offline[locale])));
    }}>
      <label className="sr-only" htmlFor="club-phone">{t('home.club.phone')}</label>
      <div className="clubjoin__row">
        <div className="phone"><span>+212</span><input id="club-phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="6 12 34 56 78" value={v} onChange={(e) => setV(e.target.value)} aria-invalid={!!err} aria-describedby="club-err" /></div>
        <button className="btn btn--ink" type="submit">{t('home.club.join')}</button>
      </div>
      <p id="club-err" className="field-error" role="alert">{err}</p>
      <p className="clubjoin__note">{t('home.club.note')}</p>
    </form>
  );
}

/* ------------------------------------------------------------------ opening hours with today highlighted */
export function HoursList({ compact = false }: { compact?: boolean }) {
  const { t, locale } = useI18n();
  const { site } = useLive();
  const [day, setDay] = useState<number | null>(null);
  useEffect(() => { setDay(cafeParts().wd); }, [site.business.utcOffset]);
  const order = [1, 2, 3, 4, 5, 6, 0];
  const name = (d: number) => new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : locale, { weekday: 'long' }).format(new Date(2024, 0, 7 + d)); // 7 Jan 2024 was a Sunday
  const groups: Array<{ days: number[]; h: [string, string] }> = [];
  for (const d of order) {
    const h = site.hours.days[String(d)];
    const last = groups[groups.length - 1];
    if (last && last.h[0] === h[0] && last.h[1] === h[1]) last.days.push(d); else groups.push({ days: [d], h });
  }
  return (
    <dl className="hours">
      {groups.map((g) => (
        <div key={g.days.join()} className={`hours__row ${day !== null && g.days.includes(day) ? 'is-today' : ''}`}>
          <dt>{g.days.length === 1 ? name(g.days[0]) : `${name(g.days[0])} – ${name(g.days[g.days.length - 1])}`}{day !== null && g.days.includes(day) && <span className="tag tag--ok" style={{ marginInlineStart: 10 }}>{t('home.visit.today')}</span>}</dt>
          <dd className="num" dir="ltr">{g.h[0]} – {g.h[1]}</dd>
        </div>
      ))}
      {!compact && <div className="hours__row"><dt>{t('home.visit.lunchHours')}</dt><dd className="num" dir="ltr">{site.hours.lunch.from} – {site.hours.lunch.to}</dd></div>}
    </dl>
  );
}

/** The "today" strip under the hero: live sandwich of the day, roast and combo. */
export function FactsStrip() {
  const { t, L } = useI18n();
  const { site, menu } = useLive();
  const sand = menu.find((m) => m.id === site.today.sandwichOfDay);
  const items = [
    ['slot', 'clock', t('home.facts.slotV')], ['sand', 'cup', sand ? L(sand.name) : t('home.facts.sandV')],
    ['roast', 'bean', L(site.business.nextRoast)], ['combo', 'bolt', t('home.lunch.comboSub', { n: site.today.combo.saves }).split('.')[0]],
  ] as const;
  return (
    <section className="facts" aria-label="Today at halfway">
      <div className="container facts__grid">
        {items.map(([k, ic, v], i) => (
          <div key={k} className="fact" data-reveal style={{ ['--d' as string]: `${i * 80}ms` }}>
            <i><Icon name={ic} /></i>
            <div><small className="mono">{k === 'roast' ? t('footer.nextRoast') : t(`home.facts.${k}`)}</small><b>{v}</b></div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function HeroChip() {
  const { t, L } = useI18n();
  const { site } = useLive();
  const txt = t('home.hero.chip').split(':')[0] + ': ' + L(site.today.espresso);
  return <span className="hero__chip"><i className="hero__chipico"><Icon name="cup" width={16} height={16} /></i>{txt}</span>;
}

/* ------------------------------------------------------------------ small "map" card (no third-party embed until consent) */
export function MapCard() {
  const { t } = useI18n();
  return (
    <div className="mapcard" role="img" aria-label={t('home.visit.map')}>
      <svg viewBox="0 0 600 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="600" height="440" fill="#efe6d4" />
        <path d="M0 330C120 300 190 360 320 330S520 250 600 280V440H0Z" fill="#cfe3e6" opacity=".7" />
        <g fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round"><path d="M-10 120L610 60" /><path d="M120 -10L220 450" /><path d="M360 -10L330 450" /><path d="M-10 250L610 210" /></g>
        <g fill="none" stroke="#e2d6bf" strokeWidth="6" strokeLinecap="round"><path d="M40 30L560 380" /><path d="M470 -10L520 450" /><path d="M-10 180L610 160" /></g>
        <g fill="#d9ead2"><rect x="380" y="90" width="90" height="70" rx="16" /><rect x="40" y="260" width="70" height="60" rx="14" /></g>
        <text x="410" y="132" fontSize="14" fill="#5b7a4c" fontWeight="700">Grand Socco</text>
      </svg>
      <div className="mapcard__pin"><span className="mapcard__dot"><Icon name="cup" width={20} height={20} /></span><b>halfway</b></div>
      <a className="btn btn--white btn--sm mapcard__btn" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(brand.address)}`} target="_blank" rel="noopener noreferrer">
        <Icon name="map" />{t('home.visit.open')}
      </a>
    </div>
  );
}
