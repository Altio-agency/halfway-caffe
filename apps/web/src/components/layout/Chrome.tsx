'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useI18n, useUI } from '../AppProviders';
import { LocLink } from '../LocLink';
import { Icon, Mark } from '../Icon';
import { Media } from '../Media';
import { locales, localeShort, type Locale } from '@/i18n';
import { nav, brand } from '@/data/config';
import { useLive } from '../DataProvider';
import { bag, useBag } from '@/lib/store';
import { getConsent, setConsent, logConsent } from '@/lib/consent';
import { cafeParts } from '@/lib/format';
import { useDialog } from '@/lib/useDialog';

/** Replace the locale segment of the current path, keeping the rest. */
function switchPath(path: string, to: Locale) {
  const parts = path.split('/');
  parts[1] = to;
  return parts.join('/') || `/${to}/`;
}

export function LangSwitch({ className = 'lang' }: { className?: string }) {
  const { locale, t } = useI18n();
  const path = usePathname() || `/${locale}/`;
  const { site } = useLive();
  const enabled = site.brand?.languages ?? [...locales];
  return (
    <nav className={className} aria-label={t('header.language')}>
      {locales.filter((l) => enabled.includes(l) || l === locale).map((l) => (
        <a key={l} href={switchPath(path, l)} hrefLang={l} lang={l} onClick={() => { try { localStorage.setItem('halfway.locale', l); } catch { /* ignore */ } }} aria-current={l === locale ? 'true' : undefined}>{localeShort[l]}</a>
      ))}
    </nav>
  );
}

export function UtilityBar() {
  const { t } = useI18n();
  const { site } = useLive();
  const [st, setSt] = useState<{ open: boolean; closeAt: string } | null>(null);
  useEffect(() => {
    const calc = () => {
      const { wd, mins } = cafeParts();
      const [o, c] = site.hours.days[String(wd)];
      const hm = (s: string) => Number(s.split(':')[0]) * 60 + Number(s.split(':')[1]);
      setSt({ open: mins >= hm(o) && mins < hm(c), closeAt: c });
    };
    calc(); const id = window.setInterval(calc, 60_000); return () => window.clearInterval(id);
  }, [site]);
  const open = st ? st.open : true;
  const close = st ? st.closeAt : '';
  return (
    <div className="util">
      <div className="container">
        <div className="util__l">
          <span><i className={`dot ${open ? 'dot--pulse' : ''}`} style={open ? undefined : { background: '#e08a6b' }} />{open ? <b>{t('utility.open')}</b> : <b>{t('utility.closed')}</b>} {open ? t('utility.until', { time: close }) : ''}</span>
          <span><Icon name="clock" width={14} height={14} />{t('utility.pickup', { n: 8 })}</span>
          <span><Icon name="pin" width={14} height={14} />{t('utility.address')}</span>
        </div>
        <div className="util__r"><LangSwitch /></div>
      </div>
    </div>
  );
}

export function Header() {
  const { t, money, locale } = useI18n();
  const { openBag, navOpen, setNavOpen } = useUI();
  const { count, total } = useBag();
  const path = usePathname() || '';
  const [scrolled, setScrolled] = useState(false);
  const [bumpKey, setBumpKey] = useState(0);
  const mnavRef = useRef<HTMLDivElement>(null);
  useDialog(mnavRef, () => setNavOpen(false), navOpen, false);
  const prev = useRef(0);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => { if (count > prev.current) setBumpKey((k) => k + 1); prev.current = count; }, [count]);
  useEffect(() => { setNavOpen(false); }, [path, setNavOpen]);

  const current = (href: string) => (path.startsWith(`/${locale}${href}`) ? 'page' : undefined);

  return (
    <>
      <header className="hdr" data-scrolled={scrolled}>
        <div className="container">
          <LocLink href="/" className="logo" aria-label={`${brand.name} home`}><Mark />{brand.name}</LocLink>
          <nav className="nav" aria-label={t('header.mainNav')}>
            {nav.map((n) => (<LocLink key={n.href} href={n.href} aria-current={current(n.href)}>{t(n.key)}</LocLink>))}
          </nav>
          <div className="hdr__r">
            <LocLink href="/club" className="hdr__signin"><Icon name="phone" width={16} height={16} />{t('header.clubSignIn')}</LocLink>
            <button type="button" className="bagbtn" onClick={openBag} aria-label={`${t('header.bag')}: ${count}`}>
              <span className="bagbtn__t">{t('header.bag')} · {money(total)}</span><Icon name="bag" className="bagbtn__ico" />
              <span className={`bagbtn__n ${bumpKey ? 'bump' : ''}`} key={bumpKey}>{count}</span>
            </button>
            <button type="button" className="burger" aria-label={navOpen ? t('header.menuClose') : t('header.menuOpen')} aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>
              <Icon name={navOpen ? 'x' : 'menu'} />
            </button>
          </div>
        </div>
      </header>
      {navOpen && (
        <div className="mnav" ref={mnavRef} role="dialog" aria-modal="true" aria-label={t('header.menuTitle')}>
          {[...nav, { href: '/story', key: 'nav.story' }, { href: '/journal', key: 'nav.journal' }, { href: '/faq', key: 'nav.faq' }].map((n) => (
            <LocLink key={n.href} href={n.href} aria-current={current(n.href)}>{t(n.key)}<Icon name="arrow" className="ico--arrow" /></LocLink>
          ))}
          <div className="mnav__foot"><LangSwitch /></div>
        </div>
      )}
    </>
  );
}

export function StickyBag() {
  const { t, money } = useI18n();
  const { openBag } = useUI();
  const { count, total } = useBag();
  const path = usePathname() || '';
  const hide = /\/(checkout|order)\/?$/.test(path);
  return (
    <div className="stickybag" data-show={count > 0 && !hide}>
      <button type="button" onClick={openBag}><span>{t('header.bag')} · {count}</span><b>{money(total)}</b></button>
    </div>
  );
}

export function BagDrawer() {
  const { t, L, money, locale } = useI18n();
  const { bagOpen, closeBag } = useUI();
  const { lines, count, total } = useBag();
  const drawerRef = useRef<HTMLElement>(null);
  useDialog(drawerRef, closeBag, bagOpen);
  if (!bagOpen) return null;
  return (
    <>
      <div className="scrim" onClick={closeBag} />
      <aside className="drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-label={t('bag.title')}>
        <div className="bag__head">
          <h2>{t('bag.title')}</h2>
          <button type="button" className="btn btn--round btn--ghost" onClick={closeBag} aria-label={t('bag.close')}><Icon name="x" /></button>
        </div>
        {lines.length === 0 ? (
          <div className="bag__empty"><Icon name="bag" /><b>{t('bag.empty')}</b><span>{t('bag.emptyHint')}</span>
            <LocLink href="/menu" className="btn btn--accent btn--sm" onClick={closeBag}>{t('nav.menu')}<Icon name="arrow" className="ico--arrow" /></LocLink></div>
        ) : (
          <ul className="bag__list">
            {lines.map((l) => (
              <li key={l.key} className="bag__item">
                {l.img ? <Media name={l.img} sizes="64px" /> : <div className="media" />}
                <div>
                  <h3>{L(l.name)}</h3>
                  {l.labels && <small>{L(l.labels)}</small>}
                  {l.note && <small>“{l.note}”</small>}
                  <div className="stepper" role="group" aria-label={t('bag.qty')}>
                    <button type="button" onClick={() => bag.setQty(l.key, l.qty - 1)} aria-label="−"><Icon name="minus" width={14} height={14} /></button>
                    <output>{l.qty}</output>
                    <button type="button" onClick={() => bag.setQty(l.key, l.qty + 1)} aria-label="+"><Icon name="plus" width={14} height={14} /></button>
                  </div>
                </div>
                <div><div className="bag__price num">{money(l.unit * l.qty)}</div><button type="button" className="bag__x" onClick={() => bag.remove(l.key)}>{t('bag.remove')}</button></div>
              </li>
            ))}
          </ul>
        )}
        {lines.length > 0 && (
          <div className="bag__foot">
            <div className="bag__sum"><span>{t('bag.subtotal')} <small>· {count === 1 ? t('bag.item') : t('bag.items', { n: count })}</small></span><span className="num">{money(total)}</span></div>
            <small className="muted">{t('bag.vat')}. {t('bag.payNote')}</small>
            <LocLink href="/checkout" className="btn btn--accent btn--block" onClick={closeBag}>{t('bag.checkout')}<Icon name="arrow" className="ico--arrow" /></LocLink>
            <button type="button" className="btn btn--ghost btn--block btn--sm" onClick={closeBag}>{t('bag.continue')}</button>
          </div>
        )}
      </aside>
    </>
  );
}

export function ConsentBanner() {
  const { t, locale } = useI18n();
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(!getConsent()); }, []);
  if (!show) return null;
  const save = (all: boolean) => { setConsent({ essential: true, analytics: all, maps: all, at: Date.now() }); logConsent(all, all); setShow(false); };
  return (
    <div className="consent" role="dialog" aria-label={t('consent.title')}>
      <h3>{t('consent.title')}</h3>
      <p>{t('consent.text')}</p>
      <div className="consent__a">
        <button type="button" className="btn btn--ink btn--sm" onClick={() => save(true)}>{t('consent.accept')}</button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => save(false)}>{t('consent.essential')}</button>
        <LocLink href="/legal/cookies" className="btn btn--sm" style={{ textDecoration: 'underline' }}>{t('consent.prefs')}</LocLink>
      </div>
    </div>
  );
}

/** Adds .in to [data-reveal] elements as they enter the viewport, and re-scans after route changes. */
export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    document.documentElement.classList.add('js');
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not(.in)'));
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [path]);
  return null;
}
