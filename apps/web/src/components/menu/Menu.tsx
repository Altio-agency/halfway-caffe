'use client';

import { useEffect, useMemo, useState } from 'react';
import { useI18n, useUI } from '../AppProviders';
import { Icon } from '../Icon';
import { Media } from '../Media';
import { LocLink } from '../LocLink';
import { bag, useQty } from '@/lib/store';
import { t3, type CatId, type MenuItem, type Period } from '@/data/menu';
import { useLive } from '../DataProvider';
import { nowInCafe, parseHM } from '@/data/config';

/* ------------------------------------------------------------------ option modal */
export function OptionModal({ item, onClose }: { item: MenuItem; onClose: () => void }) {
  const { t, L, money, locale } = useI18n();
  const { toast } = useUI();
  const { sizes, milks, extras } = useLive();
  const hasSize = item.options?.includes('size');
  const hasMilk = item.options?.includes('milk');
  const hasExtras = item.options?.includes('extras');
  const [size, setSize] = useState(hasSize ? 'regular' : '');
  const [milk, setMilk] = useState(hasMilk ? 'whole' : '');
  const [ex, setEx] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, [onClose]);

  const unit = item.price + (sizes.find((s) => s.id === size)?.delta ?? 0) + (milks.find((m) => m.id === milk)?.delta ?? 0) + ex.reduce((n, id) => n + (extras.find((e) => e.id === id)?.delta ?? 0), 0);

  const submit = () => {
    const pick = (lang: 'en' | 'fr' | 'ar') => [
      hasSize && sizes.find((s) => s.id === size)?.name[lang],
      hasMilk && milks.find((m) => m.id === milk)?.name[lang],
      ...ex.map((id) => extras.find((e) => e.id === id)?.name[lang]),
    ].filter(Boolean).join(' · ');
    bag.add({
      key: `${item.id}|${size}|${milk}|${ex.slice().sort().join(',')}|${note}`, kind: 'menu', itemId: item.id, unit, qty,
      name: item.name, labels: t3(pick('en'), pick('fr'), pick('ar')), note: note || undefined, img: item.img,
      api: { kind: 'menu', item: item.id, size: hasSize ? size : undefined, milk: hasMilk ? milk : undefined, extras: ex.length ? ex : undefined, note: note || undefined },
    });
    toast(t('home.menu.added', { name: L(item.name) }));
    onClose();
  };

  const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend className="label" style={{ marginBottom: 8 }}>{title}</legend><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{children}</div></fieldset>
  );

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={L(item.name)}>
      <div className="scrim" onClick={onClose} />
      <div className="modal__panel optmodal">
        <button className="modal__x" onClick={onClose} aria-label={t('ui.close')}><Icon name="x" /></button>
        <div className="optmodal__img"><Media name={item.img} sizes="(max-width: 800px) 100vw, 420px" /></div>
        <div className="optmodal__body">
          <h2 className="h3">{L(item.name)}</h2>
          <p className="muted" style={{ marginTop: 6 }}>{L(item.desc)}</p>
          {hasSize && <Group title={t('home.menu.modal.size')}>{sizes.map((s) => (
            <button key={s.id} type="button" className="chip" aria-pressed={size === s.id} onClick={() => setSize(s.id)}>{L(s.name)}{s.delta ? <small>+{s.delta}</small> : null}</button>))}</Group>}
          {hasMilk && <Group title={t('home.menu.modal.milk')}>{milks.map((m) => (
            <button key={m.id} type="button" className="chip" aria-pressed={milk === m.id} onClick={() => setMilk(m.id)}>{L(m.name)}{m.delta ? <small>+{m.delta}</small> : null}</button>))}</Group>}
          {hasExtras && <Group title={t('home.menu.modal.extras')}>{extras.map((e) => (
            <button key={e.id} type="button" className="chip" aria-pressed={ex.includes(e.id)} onClick={() => setEx((x) => (x.includes(e.id) ? x.filter((y) => y !== e.id) : [...x, e.id]))}>{L(e.name)}<small>+{e.delta}</small></button>))}</Group>}
          <div className="field" style={{ marginTop: 18 }}>
            <label htmlFor="note">{t('home.menu.modal.note')} <span className="muted">({t('ui.optional')})</span></label>
            <input id="note" className="input" maxLength={140} placeholder={t('home.menu.modal.notePh')} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="optmodal__foot">
            <div className="stepper" role="group" aria-label={t('bag.qty')}>
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−"><Icon name="minus" width={14} height={14} /></button>
              <output>{qty}</output>
              <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="+"><Icon name="plus" width={14} height={14} /></button>
            </div>
            <button type="button" className="btn btn--accent" style={{ flex: 1 }} onClick={submit}>{t('home.menu.modal.add')} · <span className="num">{money(unit * qty)}</span></button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ card */
export function MenuCard({ item, eager = false, delay = 0 }: { item: MenuItem; eager?: boolean; delay?: number }) {
  const { t, L, money } = useI18n();
  const { toast } = useUI();
  const qty = useQty(item.id);
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useState(false);
  const hasOptions = !!item.options?.length;

  const add = () => {
    if (hasOptions) { setOpen(true); return; }
    bag.add({ key: item.id, kind: 'menu', itemId: item.id, unit: item.price, name: item.name, img: item.img, api: { kind: 'menu', item: item.id } });
    setFlash(true); window.setTimeout(() => setFlash(false), 900);
    toast(t('home.menu.added', { name: L(item.name) }));
  };
  const stockLow = item.stock !== undefined && item.stock <= 6 && !item.soldOut;

  return (
    <article className={`mcard ${item.soldOut ? 'is-out' : ''}`} data-reveal style={{ ['--d' as string]: `${delay}ms` }}>
      <div className="mcard__img">
        <Media name={item.img} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 380px" priority={eager} />
        <div className="mcard__badges">
          {item.badge === 'today' && <span className="tag tag--ink">{t('home.lunch.today')}</span>}
          {item.badge === 'new' && <span className="tag">{t('ui.new')}</span>}
          {item.soldOut && <span className="tag tag--ink">{t('ui.soldOut')}</span>}
          {stockLow && <span className="tag tag--warn">{t('ui.left', { n: item.stock! })}</span>}
        </div>
      </div>
      <div className="mcard__body">
        <h3>{L(item.name)}</h3>
        <p>{L(item.desc)}</p>
        <div className="mcard__tags">
          {item.diet.map((d) => (<span key={d} className="tag tag--line">{t(`home.menu.diet.${d}`)}</span>))}
          {item.allergens.map((a) => (<span key={a} className="tag tag--line" title={t('home.menu.allergens')}>{t(`home.menu.al.${a}`)}</span>))}
        </div>
        <div className="mcard__foot">
          <b className="mcard__price num">{item.price}<small> {t('ui.mad')}</small></b>
          {item.soldOut ? (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => toast(t('ui.notify') + ' ✓')}>{t('ui.notify')}</button>
          ) : (
            <div className="mcard__act">
              {qty > 0 && !hasOptions && (
                <div className="stepper" role="group" aria-label={t('bag.qty')}>
                  <button type="button" onClick={() => bag.setQty(item.id, qty - 1)} aria-label="−"><Icon name="minus" width={14} height={14} /></button>
                  <output>{qty}</output>
                  <button type="button" onClick={() => bag.setQty(item.id, qty + 1)} aria-label="+"><Icon name="plus" width={14} height={14} /></button>
                </div>
              )}
              {qty > 0 && hasOptions && <span className="tag tag--ok">{qty} ✓</span>}
              <button type="button" className={`btn btn--ink btn--sm mcard__add ${flash ? 'is-flash' : ''}`} onClick={add} aria-label={`${t('ui.add')} ${L(item.name)}`}>
                {flash ? <Icon name="check" /> : <Icon name="plus" />}{t('ui.add')}
              </button>
            </div>
          )}
        </div>
      </div>
      {open && <OptionModal item={item} onClose={() => setOpen(false)} />}
    </article>
  );
}

/* ------------------------------------------------------------------ browser (chips + grid) */
export function currentPeriod(): Period {
  const { mins } = nowInCafe();
  return mins < parseHM('11:30') ? 'morning' : mins < parseHM('17:30') ? 'midday' : 'evening';
}

export function MenuBrowser({ limit, showPeriods = false, showHeader = true }: { limit?: number; showPeriods?: boolean; showHeader?: boolean }) {
  const { t, L, locale } = useI18n();
  const { menu, categories } = useLive();
  const [cat, setCat] = useState<string>('all');
  const [hide, setHide] = useState(false);
  const [period, setPeriod] = useState<Period | 'all'>('all');
  const [now, setNow] = useState<Period | null>(null);
  useEffect(() => { setNow(currentPeriod()); }, []);

  const list = useMemo(() => menu.filter((m) => (cat === 'all' || m.cat === cat) && (!hide || !m.soldOut) && (period === 'all' || m.periods.includes(period))), [menu, cat, hide, period]);
  const featured = ['flat-white', 'tartine', 'croissant', 'cappuccino', 'mint-tea', 'honey-latte'].map((id) => menu.find((m) => m.id === id)).filter((m): m is MenuItem => !!m);
  const shown = limit && cat === 'all' && period === 'all' && !hide ? featured : list;
  const count = (c: string) => (c === 'all' ? menu.length : menu.filter((m) => m.cat === c).length);

  return (
    <div>
      {showHeader && (
        <div className="mfilters">
          <div className="mfilters__chips" role="group" aria-label="Filter">
            <button type="button" className="chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>{t('home.menu.all')} <small>{count('all')}</small></button>
            {categories.map((c) => (<button key={c.id} type="button" className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{L(c.name)} <small>{count(c.id)}</small></button>))}
          </div>
          <button type="button" role="switch" aria-checked={hide} className="switch" onClick={() => setHide((v) => !v)}>
            <span className="toggle" />{t('home.menu.hideSold')}
          </button>
        </div>
      )}
      {showPeriods && (
        <div className="mperiods" role="group" aria-label={t('home.menu.period')}>
          <span className="muted">{t('home.menu.period')}:</span>
          <button type="button" className="chip" aria-pressed={period === 'all'} onClick={() => setPeriod('all')}>{t('home.menu.all')}</button>
          {(['morning', 'midday', 'evening'] as const).map((p) => (
            <button key={p} type="button" className="chip" aria-pressed={period === p} onClick={() => setPeriod(p)}>{t(`home.menu.periods.${p}`)}{now === p && <i className="dot dot--pulse" />}</button>
          ))}
        </div>
      )}
      {shown.length === 0 ? <p className="muted" style={{ padding: '40px 0' }}>{t('home.menu.empty')}</p> : (
        <div className="mgrid">{shown.map((m, i) => (<MenuCard key={m.id} item={m} delay={(i % 3) * 80} />))}</div>
      )}
      {limit && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 36 }}>
          <LocLink href="/menu" className="btn btn--ghost">{t('home.menu.seeFull', { n: menu.length })}<Icon name="arrow" className="ico--arrow" /></LocLink>
        </div>
      )}
    </div>
  );
}
