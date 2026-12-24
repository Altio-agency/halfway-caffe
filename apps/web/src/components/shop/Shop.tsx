'use client';

import { waLink } from '@/lib/whatsapp';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n, useUI } from '../AppProviders';
import { Icon } from '../Icon';
import { LocLink } from '../LocLink';
import { useLive } from '../DataProvider';
import { bag, useBag } from '@/lib/store';
import { API_BASE, ApiError, api, errText } from '@/lib/api';
import { cafeParts, fmtTime, isMoroccanPhone } from '@/lib/format';
import { TAKEN, markTaken, orderSlots } from '@/lib/closing';
import { brand } from '@/data/config';

const parseHM = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const cafeMinutes = (_tz: string) => cafeParts().mins;

export const OFFLINE = { en: 'We could not reach the server. Please try again, or message us on WhatsApp.', fr: 'Impossible de joindre le serveur. Réessayez ou écrivez-nous sur WhatsApp.', ar: 'تعذر الاتصال بالخادم. حاول مرة أخرى أو راسلنا على واتساب.' } as const;

/* ------------------------------------------------------------------ small helpers */
export function KitchenBanner() {
  const { locale } = useI18n();
  const { site } = useLive();
  const k = site.today.kitchen;
  if (k === 'accepting') return null;
  const msg = {
    paused: { en: 'The kitchen is not taking online orders right now. You can still walk in or message us on WhatsApp.', fr: 'La cuisine ne prend plus de commandes en ligne pour le moment. Vous pouvez passer ou nous écrire sur WhatsApp.', ar: 'المطبخ لا يستقبل طلبات عبر الإنترنت حاليًا. يمكنك الحضور أو مراسلتنا على واتساب.' },
    busy: { en: `We are busy: pickup times are about ${site.today.busyMinutes} minutes longer than usual.`, fr: `Nous sommes très sollicités : les retraits prennent environ ${site.today.busyMinutes} minutes de plus.`, ar: `لدينا ضغط حاليًا: أوقات الاستلام أطول بحوالي ${site.today.busyMinutes} دقائق.` },
  }[k];
  return <p className="nocard" style={{ background: k === 'paused' ? '#fbe3cf' : 'var(--soft)', color: k === 'paused' ? 'var(--warn)' : '#6b4a07', marginBottom: 18 }}><Icon name="clock" />{msg[locale]}</p>;
}

export function TableBanner() {
  const { t } = useI18n();
  const [n, setN] = useState<string | null>(null);
  useEffect(() => { setN(new URLSearchParams(window.location.search).get('table')); }, []);
  if (!n) return null;
  return <div className="nocard" style={{ marginBottom: 18, background: 'var(--soft)', color: '#6b4a07' }}><Icon name="qr" />{t('shop.menu.table', { n })} <LocLink href="/menu" style={{ textDecoration: 'underline' }}>{t('shop.menu.tableOff')}</LocLink></div>;
}

export function SideBag() {
  const { t, L, money } = useI18n();
  const { lines, total } = useBag();
  return (
    <div className="shop__side">
      <div className="sidebag">
        <h2>{t('shop.menu.sideTitle')}</h2>
        {lines.length === 0 ? <p className="muted" style={{ fontSize: 14 }}>{t('shop.menu.sideEmpty')}</p> : (
          <>
            <ul>{lines.map((l) => (<li key={l.key}><span>{l.qty} × {L(l.name)}{l.labels && <small>{L(l.labels)}</small>}</span><b className="num">{money(l.qty * l.unit)}</b></li>))}</ul>
            <div className="sidebag__sum"><span>{t('bag.subtotal')}</span><span className="num">{money(total)}</span></div>
            <LocLink href="/checkout" className="btn btn--accent btn--block">{t('bag.checkout')}<Icon name="arrow" className="ico--arrow" /></LocLink>
          </>
        )}
        <p className="muted" style={{ fontSize: 13 }}>{t('shop.menu.sidePay')}</p>
      </div>
      <p className="sidebag__note"><Icon name="warning" width={14} height={14} style={{ display: 'inline', marginInlineEnd: 6 }} />{t('shop.menu.allergy')}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ lunch combo builder */
export function ComboBuilder() {
  const { t, L, money } = useI18n();
  const { toast } = useUI();
  const { menu, site } = useLive();
  const sandwiches = menu.filter((m) => m.cat === 'sandwiches' && !m.soldOut);
  const drinks = menu.filter((m) => (m.cat === 'coffee' || m.cat === 'tea') && !m.soldOut);
  const [s, setS] = useState(site.today.sandwichOfDay);
  const [c, setC] = useState('flat-white');
  const sv = sandwiches.some((x) => x.id === s) ? s : sandwiches[0]?.id;
  const cv = drinks.some((x) => x.id === c) ? c : drinks[0]?.id;
  return (
    <div className="card card--ink combob" data-reveal>
      <h2 className="h3">{t('shop.lunch.builder')}</h2>
      <p className="muted" style={{ fontSize: 14 }}>{t('shop.lunch.includes')}</p>
      <div className="row row--2" style={{ margin: '16px 0' }}>
        <div className="field"><label htmlFor="cs">{t('shop.lunch.sandwich')}</label>
          <select id="cs" className="select" value={sv} onChange={(e) => setS(e.target.value)}>{sandwiches.map((m) => (<option key={m.id} value={m.id}>{L(m.name)}</option>))}</select></div>
        <div className="field"><label htmlFor="cc">{t('shop.lunch.coffee')}</label>
          <select id="cc" className="select" value={cv} onChange={(e) => setC(e.target.value)}>{drinks.map((m) => (<option key={m.id} value={m.id}>{L(m.name)}</option>))}</select></div>
      </div>
      <div className="combob__foot">
        <span><b className="num" style={{ fontSize: 24 }}>{money(site.today.combo.price)}</b> <span className="tag">{t('shop.lunch.save', { n: site.today.combo.saves })}</span></span>
        <button type="button" className="btn btn--accent" disabled={!sv || !cv} onClick={() => {
          const a = menu.find((m) => m.id === sv)!, b = menu.find((m) => m.id === cv)!;
          bag.add({ key: `combo|${sv}|${cv}`, kind: 'combo', itemId: 'combo', unit: site.today.combo.price, name: { en: 'Lunch combo', fr: 'Formule déjeuner', ar: 'عرض الغداء' },
            labels: { en: `${a.name.en} + ${b.name.en}`, fr: `${a.name.fr ?? a.name.en} + ${b.name.fr ?? b.name.en}`, ar: `${a.name.ar ?? a.name.en} + ${b.name.ar ?? b.name.en}` }, img: a.img, api: { kind: 'combo', sandwich: sv!, drink: cv! } });
          toast(t('home.menu.added', { name: t('shop.lunch.builder') }));
        }}>{t('shop.lunch.add')}</button>
      </div>
    </div>
  );
}

export function LunchCutoff() {
  const { t } = useI18n();
  const { site } = useLive();
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    const check = () => setClosed(cafeMinutes(site.business.timezone) >= parseHM(site.hours.lunch.cutoff));
    check();
    const id = window.setInterval(check, 30_000);
    document.addEventListener('visibilitychange', check);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', check); };
  }, [site]);
  return closed
    ? <p className="nocard" style={{ background: '#fbe3cf', color: 'var(--warn)' }}><Icon name="clock" />{t('shop.lunch.closed')}</p>
    : <p className="nocard"><Icon name="clock" />{t('shop.lunch.cutoff', { time: site.hours.lunch.cutoff })}</p>;
}

/* ------------------------------------------------------------------ slots (real capacity from the server) */
export interface Slot { ts: string; label: string; left: number }
interface SlotDay { date: string; open: boolean; reason?: string; slots: Slot[] }

export function SlotPicker({ value, onChange, type, refreshKey = 0 }: { value: Slot | null; onChange: (s: Slot | null) => void; type: 'pickup' | 'delivery' | 'table'; refreshKey?: number }) {
  const { t, locale } = useI18n();
  const { site } = useLive();
  const [day, setDay] = useState(0);
  const [shake, setShake] = useState<string | null>(null);
  const [data, setData] = useState<SlotDay | null>(null);
  const [err, setErr] = useState('');
  const cb = useRef(onChange); cb.current = onChange;
  useEffect(() => {
    let dead = false; setData(null); setErr('');
    if (!brand.acceptOrders) { setData(orderSlots(site, type, day)); cb.current(null); return; }
    api.get<SlotDay>(`/slots?type=${type}&day=${day}`).then((d) => { if (!dead) { setData(d); cb.current(null); } }).catch((e) => { if (!dead) setErr(errText(e, OFFLINE[locale])); });
    return () => { dead = true; };
  }, [day, type, refreshKey, locale, site]);
  const free = data?.slots.find((s) => s.left > 0);
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="mperiods" style={{ margin: 0 }}>
        <button type="button" className="chip" aria-pressed={day === 0} onClick={() => setDay(0)}>{t('shop.checkout.today')}</button>
        <button type="button" className="chip" aria-pressed={day === 1} onClick={() => setDay(1)}>{t('shop.checkout.tomorrow')}</button>
        {free && <span className="muted" style={{ fontSize: 13 }}>{t('shop.checkout.earliest', { time: free.label })}</span>}
      </div>
      {err ? <p className="field-error" role="alert">{err}</p> : !data ? <p className="muted">{t('ui.loading')}…</p> : data.slots.length === 0 ? <p className="muted">{t('shop.checkout.noSlots')}</p> : (
        <div className="slots" role="group" aria-label={t('shop.checkout.s2')}>
          {data.slots.map((s) => (
            <button key={s.ts} type="button" className={`slot ${shake === s.ts ? 'shake' : ''}`} aria-pressed={value?.ts === s.ts} aria-disabled={s.left === 0}
              onClick={() => { if (s.left === 0) { setShake(s.ts); window.setTimeout(() => setShake(null), 400); return; } onChange(s); }}>
              {s.label}<small>{s.left === 0 ? t('shop.checkout.full') : t('shop.checkout.slotsLeft', { n: s.left })}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ checkout */
export function Checkout() {
  const { t, L, money, locale } = useI18n();
  const { lines, total } = useBag();
  const { site } = useLive();
  const router = useRouter();
  const [mode, setMode] = useState<'pickup' | 'delivery' | 'table'>('pickup');
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [note, setNote] = useState('');
  const [table, setTable] = useState(''); const [zone, setZone] = useState(''); const [addr, setAddr] = useState('');
  const [club, setClub] = useState(true); const [promo, setPromo] = useState(''); const [promoOk, setPromoOk] = useState<boolean | null>(null); const [promoPct, setPromoPct] = useState(0);
  const [hp, setHp] = useState('');
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false); const [refresh, setRefresh] = useState(0);

  useEffect(() => { const q = new URLSearchParams(window.location.search).get('table'); if (q) { setMode('table'); setTable(q); } }, []);
  useEffect(() => { if (!zone && site.zones[0]) setZone(site.zones[0].id); }, [site.zones, zone]);

  const z = site.zones.find((x) => x.id === zone) ?? site.zones[0];
  const fee = mode === 'delivery' && z ? z.fee : 0;
  const disc = promoOk ? Math.round((total * promoPct) / 100) : 0;
  const due = total - disc + fee;
  const pay = mode === 'delivery' ? 'cod' : 'pickup';
  const enabled = { pickup: site.ordering.pickup, delivery: site.ordering.delivery, table: site.ordering.table };
  const paused = site.today.kitchen === 'paused';

  if (lines.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 60, display: 'grid', gap: 14, justifyItems: 'center' }}>
        <Icon name="bag" width={44} height={44} style={{ color: 'var(--line)' }} />
        <h2 className="h3">{t('shop.checkout.empty')}</h2><p className="muted">{t('shop.checkout.emptyText')}</p>
        <LocLink href="/menu" className="btn btn--accent">{t('shop.checkout.toMenu')}<Icon name="arrow" className="ico--arrow" /></LocLink>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!name.trim()) er.name = t('shop.checkout.errName');
    if (!isMoroccanPhone(phone)) er.phone = t('shop.checkout.errPhone');
    if (!slot) er.slot = t('shop.checkout.errSlot');
    if (mode === 'table' && !table.trim()) er.table = t('shop.checkout.errTable');
    if (mode === 'delivery' && addr.trim().length < 6) er.addr = t('shop.checkout.errAddr');
    if (mode === 'delivery' && z && total < z.min) er.zone = t('shop.checkout.errMin', { n: z.min });
    if (brand.acceptOrders && lines.some((l) => !l.api)) { bag.clear(); er.form = OFFLINE[locale]; }
    setErrs(er);
    if (Object.keys(er).length) { document.getElementById(`f-${Object.keys(er)[0]}`)?.focus(); return; }
    setBusy(true);
    if (!brand.acceptOrders) {
      window.setTimeout(() => {
        setBusy(false); markTaken(slot!.ts); setSlot(null); setRefresh((n) => n + 1); setErrs({ slot: TAKEN.time[locale], form: TAKEN.time[locale] });
      }, 600);
      return;
    }
    try {
      const r = await api.post<{ ref: string }>('/orders', {
        type: mode, slot: slot!.ts, name: name.trim(), phone, note: note || undefined, table: mode === 'table' ? table : undefined, zone: mode === 'delivery' ? zone : undefined, address: mode === 'delivery' ? addr : undefined,
        wantStamp: club, promo: promoOk ? promo : undefined, lang: locale, hp, lines: lines.map((l) => ({ ...l.api, qty: l.qty })),
      });
      bag.clear();
      router.push(`/${locale}/order/?ref=${encodeURIComponent(r.ref)}`);
    } catch (x) {
      setBusy(false);
      if (x instanceof ApiError && x.code === 'slot_full') { setSlot(null); setRefresh((n) => n + 1); setErrs({ slot: x.message }); }
      else setErrs({ form: errText(x, OFFLINE[locale]) });
    }
  };

  const Err = ({ k }: { k: string }) => (errs[k] ? <p className="field-error" role="alert">{errs[k]}</p> : null);

  return (
    <form className="co" onSubmit={submit} noValidate>
      <div className="co__main">
        <KitchenBanner />
        <section className="co__box">
          <h2><span className="co__num">1</span>{t('shop.checkout.s1')}</h2>
          <div className="seg" role="group">
            {([['pickup', 'phone'], ['delivery', 'bolt'], ['table', 'qr']] as const).filter(([k]) => enabled[k]).map(([k, ic]) => (
              <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}><b><Icon name={ic} width={18} height={18} />{t(`shop.checkout.${k}`)}</b><span>{t(`shop.checkout.${k}D`)}</span></button>
            ))}
          </div>
        </section>

        <section className="co__box">
          <h2><span className="co__num">2</span>{mode === 'delivery' ? t('shop.checkout.s2del') : t('shop.checkout.s2d')}</h2>
          <SlotPicker value={slot} onChange={setSlot} type={mode} refreshKey={refresh} />
          <Err k="slot" />
        </section>

        <section className="co__box">
          <h2><span className="co__num">3</span>{t('shop.checkout.s3')}</h2>
          <div className="row row--2">
            <div className="field"><label htmlFor="f-name">{t('shop.checkout.name')}</label><input id="f-name" className="input" autoComplete="given-name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errs.name} /><Err k="name" /></div>
            <div className="field"><label htmlFor="f-phone">{t('shop.checkout.phone')}</label><div className="phone"><span>+212</span><input id="f-phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="6 12 34 56 78" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errs.phone} /></div><Err k="phone" /><p className="field-hint">{t('shop.checkout.phoneHelp')}</p></div>
          </div>
          {mode === 'table' && <div className="field"><label htmlFor="f-table">{t('shop.checkout.tableNo')}</label><input id="f-table" className="input" inputMode="numeric" maxLength={3} value={table} onChange={(e) => setTable(e.target.value)} aria-invalid={!!errs.table} style={{ maxWidth: 160 }} /><Err k="table" /><p className="field-hint">{t('shop.checkout.tableHelp')}</p></div>}
          {mode === 'delivery' && (
            <div className="row row--2">
              <div className="field"><label htmlFor="f-zone">{t('shop.checkout.zone')}</label><select id="f-zone" className="select" value={zone} onChange={(e) => setZone(e.target.value)}>{site.zones.map((x) => (<option key={x.id} value={x.id}>{L(x.name)} · {x.fee ? money(x.fee) : t('ui.free')} · min {money(x.min)}</option>))}</select><Err k="zone" /></div>
              <div className="field"><label htmlFor="f-addr">{t('shop.checkout.address')}</label><input id="f-addr" className="input" autoComplete="street-address" maxLength={200} placeholder={t('shop.checkout.addressPh')} value={addr} onChange={(e) => setAddr(e.target.value)} aria-invalid={!!errs.addr} /><Err k="addr" /></div>
            </div>
          )}
          <div className="field"><label htmlFor="f-note">{t('shop.checkout.note')} <span className="muted">({t('ui.optional')})</span></label><textarea id="f-note" className="textarea" maxLength={200} placeholder={t('shop.checkout.notePh')} value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" style={{ position: 'absolute', left: -9999, opacity: 0, height: 0 }} value={hp} onChange={(e) => setHp(e.target.value)} />
          <label className="check"><input type="checkbox" checked={club} onChange={(e) => setClub(e.target.checked)} /><span><b>{t('shop.checkout.club')}</b><br /><span className="muted">{t('shop.checkout.clubHelp')}</span></span></label>
        </section>

        <section className="co__box">
          <h2><span className="co__num">4</span>{t('shop.checkout.s4')}</h2>
          {mode !== 'delivery'
            ? <label className="payopt"><input type="radio" name="pay" checked onChange={() => undefined} /><div><b>{t('shop.checkout.payPickup')}</b><span>{t('shop.checkout.payPickupD', { n: site.ordering.holdMinutes })}</span></div></label>
            : <label className="payopt"><input type="radio" name="pay" checked onChange={() => undefined} /><div><b>{t('shop.checkout.payCod')}</b><span>{t('shop.checkout.payCodD')}</span></div></label>}
          <p className="nocard"><Icon name="lock" width={16} height={16} />{t('shop.checkout.noCard')}</p>
        </section>
      </div>

      <aside className="co__sum" aria-label={t('shop.checkout.sum')}>
        <h2>{t('shop.checkout.sum')}</h2>
        {lines.map((l) => (<div key={l.key} className="co__line"><span>{l.qty} × {L(l.name)}{l.labels && <small>{L(l.labels)}</small>}</span><b className="num">{money(l.qty * l.unit)}</b></div>))}
        <div className="co__line" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}><span>{t('shop.checkout.sub1')}</span><b className="num">{money(total)}</b></div>
        {fee > 0 && <div className="co__line"><span>{t('shop.checkout.fee')}</span><b className="num">{money(fee)}</b></div>}
        {disc > 0 && <div className="co__line" style={{ color: 'var(--ok)' }}><span>{t('shop.checkout.disc')}</span><b className="num">−{money(disc)}</b></div>}
        <div className="field" style={{ marginTop: 4 }}>
          <label htmlFor="promo">{t('shop.checkout.promo')}</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input id="promo" className="input" style={{ minHeight: 44 }} maxLength={30} value={promo} onChange={(e) => { setPromo(e.target.value); setPromoOk(null); }} placeholder={t('shop.checkout.promoHint')} />
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => { if (!brand.acceptOrders) { const ok = promo.trim().toUpperCase() === 'HALFWAY10'; setPromoPct(ok ? 10 : 0); setPromoOk(ok); return; } api.get<{ percent: number }>(`/promo?code=${encodeURIComponent(promo.trim())}`).then((r) => { setPromoPct(r.percent); setPromoOk(true); }).catch(() => setPromoOk(false)); }}>{t('shop.checkout.promoApply')}</button>
          </div>
          {promoOk === true && <p className="field-hint" style={{ color: 'var(--ok)' }}>{t('shop.checkout.promoOk').replace('10%', `${promoPct}%`)}</p>}
          {promoOk === false && <p className="field-error">{t('shop.checkout.promoBad')}</p>}
        </div>
        <div className="co__tot"><span style={{ fontSize: 15, fontWeight: 700 }}>{t('shop.checkout.total', { when: pay === 'cod' ? t('shop.checkout.whenCod') : t('shop.checkout.whenPickup') })}</span><span className="num">{money(due)}</span></div>
        <small className="muted">{t('bag.vat')}.{mode === 'delivery' ? ` ${t('shop.checkout.deliveryNote')}` : ''}</small>
        {errs.form && <p className="field-error" role="alert">{errs.form}</p>}
        <button className="btn btn--accent btn--block" type="submit" disabled={busy || paused}>{busy ? t('shop.checkout.placing') : t('shop.checkout.place')}<Icon name="arrow" className="ico--arrow" /></button>
        <small className="muted">{t('shop.checkout.terms')} <LocLink href="/legal/sale" style={{ textDecoration: 'underline' }}>{t('shop.checkout.termsLink')}</LocLink>.</small>
      </aside>
    </form>
  );
}

/* ------------------------------------------------------------------ order status (live) */
interface OrderView {
  code: string; status: string; type: 'pickup' | 'delivery' | 'table'; payMethod: string; slotStart: string; name: string; phone: string; table: string | null; total: number; fee: number; discount: number; stamp: boolean;
  lines: Array<{ id: string; name: { en: string; fr?: string; ar?: string }; labels?: { en: string; fr?: string; ar?: string } | null; note?: string | null; qty: number; unit: number }>;
}

export function OrderStatus() {
  const { t, L, money, locale } = useI18n();
  const { toast } = useUI();
  const { site } = useLive();
  const [order, setOrder] = useState<OrderView | null | undefined>(undefined);
  const [ref, setRef] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback((r: string) => api.get<OrderView>(`/orders/${encodeURIComponent(r)}`).then(setOrder).catch((e) => { if (e instanceof ApiError && e.status === 404) setOrder(null); else setErr(errText(e, OFFLINE[locale])); }), [locale]);

  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get('ref') ?? '';
    setRef(r);
    if (!r) { setOrder(null); return; }
    load(r);
    let es: EventSource | null = null;
    try {
      es = new EventSource(`${API_BASE}/api/public/orders/${encodeURIComponent(r)}/stream`);
      es.addEventListener('status', (ev) => { try { const s = JSON.parse((ev as MessageEvent).data).status as string; setOrder((o) => (o ? { ...o, status: s } : o)); } catch { /* ignore */ } });
    } catch { /* no SSE */ }
    const poll = window.setInterval(() => load(r), 10_000); // safety net if the stream drops
    return () => { es?.close(); window.clearInterval(poll); };
  }, [load]);

  if (order === undefined) return <p className="muted">{err || `${t('ui.loading')}…`}</p>;
  if (order === null) return (<div className="card" style={{ textAlign: 'center', padding: 50, display: 'grid', gap: 14, justifyItems: 'center' }}><p>{t('shop.order.none')}</p><LocLink href="/menu" className="btn btn--accent">{t('shop.checkout.toMenu')}</LocLink></div>);

  const delivery = order.type === 'delivery';
  const closed = ['cancelled', 'rejected', 'no_show'].includes(order.status);
  const idx = order.status === 'received' || order.status === 'accepted' ? 0 : order.status === 'preparing' ? 1 : 2;
  const finished = order.status === 'collected';
  const time = fmtTime(new Date(order.slotStart), locale);
  const stages = [t('shop.order.received'), t('shop.order.preparing'), delivery ? t('shop.order.out') : t('shop.order.ready')];
  const reached = (i: number) => (finished ? true : i < idx);
  const closedText = { cancelled: { en: 'This order was cancelled.', fr: 'Cette commande a été annulée.', ar: 'تم إلغاء هذا الطلب.' }, rejected: { en: 'The kitchen could not make this order. Please message us.', fr: 'La cuisine n’a pas pu préparer cette commande. Écrivez-nous.', ar: 'لم يتمكن المطبخ من تحضير هذا الطلب. راسلنا.' }, no_show: { en: 'This order was not collected in time.', fr: 'Cette commande n’a pas été récupérée à temps.', ar: 'لم يتم استلام هذا الطلب في الوقت المناسب.' } } as const;

  return (
    <div className="os">
      <div style={{ display: 'grid', gap: 18 }}>
        <div>
          <h2 className="h2" style={{ fontSize: 'clamp(30px,4vw,52px)' }}>{t('shop.order.thanks', { name: order.name })} <span className="mk">✓</span></h2>
          <p className="lead" style={{ marginTop: 12 }}>{delivery ? t('shop.order.subDel', { time }) : t('shop.order.sub', { time })}</p>
        </div>
        <div className="os__prog">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <b className="h3">{t('shop.order.progress')}</b><span className="tag tag--ink mono">{t('shop.order.code', { code: order.code })}</span>
          </div>
          <div className="steps3" aria-live="polite">{stages.map((s, i) => (<div key={s} className={closed ? '' : reached(i) ? 'done' : i === idx ? 'now' : ''}>{s}</div>))}</div>
          {closed ? <p className="nocard" style={{ background: '#fbe3cf', color: 'var(--warn)' }}>{closedText[order.status as keyof typeof closedText][locale]}</p>
            : finished ? <p className="nocard"><Icon name="check" />{locale === 'ar' ? 'تم الاستلام. شكرًا لك!' : locale === 'fr' ? 'Récupérée. Merci !' : 'Collected. Thank you!'}</p>
            : idx === 2 ? <p className="nocard"><Icon name="check" />{t('shop.order.readyNow')}</p> : <p className="muted" style={{ fontSize: 14 }}>{t('shop.order.hold', { n: site.ordering.holdMinutes })}</p>}
          <div className="os__lines">
            <b>{t('shop.order.items')}</b>
            {order.lines.map((l) => (<li key={l.id}><span>{l.qty} × {L(l.name)}{l.labels ? ` · ${L(l.labels)}` : ''}</span><span className="num">{money(l.qty * l.unit)}</span></li>))}
            {order.fee > 0 && <li><span>{t('shop.checkout.fee')}</span><span className="num">{money(order.fee)}</span></li>}
            {order.discount > 0 && <li><span>{t('shop.checkout.disc')}</span><span className="num">−{money(order.discount)}</span></li>}
            <li style={{ fontWeight: 800, borderTop: '1px solid var(--line)', paddingTop: 8 }}><span>{t('shop.order.toPay')} {delivery ? t('shop.order.atDoor') : t('shop.order.at')}</span><span className="num">{money(order.total)}</span></li>
          </div>
          {order.stamp && !closed && <div className="stampnote"><Icon name="star" className="ico--fill" style={{ color: 'var(--accent-deep)' }} />{t('shop.order.stamp')}</div>}
        </div>
      </div>
      <div style={{ display: 'grid', gap: 16 }}>
        <div className="os__clock">
          <span className="mono" style={{ fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#a89b89' }}>{delivery ? t('shop.order.timeDel') : t('shop.order.time')}</span>
          <div className="os__time num">{time}</div>
          <span style={{ color: '#cdbfae' }}>{order.name}{order.table ? ` · ${t('shop.checkout.tableNo')} ${order.table}` : ''}</span>
        </div>
        <div className="card">
          <h3 className="h3" style={{ fontSize: 20 }}>{t('shop.order.help')}</h3>
          <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
            <a className="btn btn--ghost btn--sm" href={waLink(site.business.whatsapp, t('ui.waAbout', { code: order.code }))} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" />{t('shop.order.wa')}</a>
            <button type="button" className="btn btn--ghost btn--sm" disabled={!['received', 'accepted'].includes(order.status)} onClick={async () => {
              try { await api.post(`/orders/${encodeURIComponent(ref)}/cancel`); toast(closedText.cancelled[locale]); load(ref); } catch (e) { toast(errText(e, OFFLINE[locale])); }
            }}>{t('shop.order.cancel')}</button>
            <p className="muted" style={{ fontSize: 13 }}>{t('shop.order.changeD')}</p>
          </div>
        </div>
        <LocLink href="/menu" className="btn btn--accent">{t('shop.order.another')}<Icon name="arrow" className="ico--arrow" /></LocLink>
      </div>
    </div>
  );
}
