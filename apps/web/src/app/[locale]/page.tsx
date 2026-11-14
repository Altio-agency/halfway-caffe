import { notFound } from 'next/navigation';
import { waLink } from '@/lib/whatsapp';
import { safeJson } from '@/lib/jsonld';
import { getT, isLocale } from '@/i18n';
import { Media } from '@/components/Media';
import { Icon } from '@/components/Icon';
import { LocLink } from '@/components/LocLink';
import { MenuBrowser } from '@/components/menu/Menu';
import { ClubCardSection } from '@/components/home/ClubCardSection';
import { TodayEyebrow } from '@/components/home/TodayEyebrow';
import { LiveTicket, LunchRows, ComboButton, HoursList, MapCard, FactsStrip, HeroChip } from '@/components/home/HomeParts';
import { lunch, brand, hours as openHours } from '@/data/config';
import { beans } from '@/data/beans';
import { lunchCombo } from '@/data/menu';
import { money } from '@/lib/format';

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getT(locale);
  const guji = beans[0];
  const left = guji.shelfDays - guji.roastDaysAgo;
  const ldr = locale === 'ar' ? 'rtl' : 'ltr';

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const ld = {
    '@context': 'https://schema.org', '@type': 'CafeOrCoffeeShop', name: brand.name, url: `${brand.siteUrl}/${locale}/`, image: `${brand.siteUrl}/images/hero-latte-1200.webp`, telephone: brand.phone, email: brand.email,
    servesCuisine: ['Coffee', 'Sandwiches', 'Pastry'], priceRange: brand.priceRange, menu: `${brand.siteUrl}/${locale}/menu/`, acceptsReservations: `${brand.siteUrl}/${locale}/book/`,
    address: { '@type': 'PostalAddress', streetAddress: brand.street, addressLocality: brand.city, postalCode: brand.postalCode, addressCountry: 'MA' },
    geo: { '@type': 'GeoCoordinates', latitude: brand.geo.lat, longitude: brand.geo.lng },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(brand.address)}`,
    openingHoursSpecification: Object.entries(openHours).map(([d, [o, c]]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: dayNames[Number(d)], opens: o, closes: c })),
    ...(brand.socialUrls.length ? { sameAs: brand.socialUrls } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(ld) }} />
      <link rel="preload" as="image" type="image/webp" href="/images/hero-latte-800.webp" imageSrcSet="/images/hero-latte-480.webp 480w, /images/hero-latte-800.webp 800w, /images/hero-latte-1200.webp 1200w" imageSizes="(max-width: 900px) 100vw, 640px" fetchPriority="high" />
      {/* ============ HERO ============ */}
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <p className="eyebrow" data-reveal="fade">{t('home.hero.eyebrow')}</p>
            <h1 className="h1" data-reveal>
              {t('home.hero.line1')}<br />{t('home.hero.line2')} <span className="mk">{t('home.hero.mk')}</span>
            </h1>
            <p className="lead" data-reveal style={{ ['--d' as string]: '120ms' }}>{t('home.hero.sub')}</p>
            <div className="hero__cta" data-reveal style={{ ['--d' as string]: '220ms' }}>
              <LocLink href="/menu" className="btn btn--accent">{t('home.hero.cta1')}<Icon name="arrow" className="ico--arrow" /></LocLink>
              <LocLink href="/menu#table" className="btn btn--ghost"><Icon name="qr" />{t('home.hero.cta2')}</LocLink>
            </div>
            <ul className="hero__pts" data-reveal style={{ ['--d' as string]: '320ms' }}>
              {[['p1', 'p1d'], ['p2', 'p2d'], ['p3', 'p3d']].map(([a, b]) => (<li key={a}><b>{t(`home.hero.${a}`)}</b><span>{t(`home.hero.${b}`)}</span></li>))}
            </ul>
          </div>
          <div className="hero__visual" data-reveal="scale" style={{ ['--d' as string]: '150ms' }}>
            <div className="hero__frame">
              <Media name="hero-latte" priority sizes="(max-width: 900px) 100vw, 640px" className="hero__img" />
              <HeroChip />
            </div>
            <LiveTicket />
          </div>
        </div>
      </section>

      <FactsStrip />

      {/* ============ MENU ============ */}
      <section className="section" id="menu">
        <div className="container">
          <header className="sechead">
            <div data-reveal>
              <TodayEyebrow />
              <h2 className="h2" style={{ marginTop: 14 }}>{t('home.menu.title')} <span className="mk">{t('home.menu.mk')}</span></h2>
            </div>
            <p className="muted sechead__note" data-reveal style={{ ['--d' as string]: '100ms' }}>{t('home.menu.note')}</p>
          </header>
          <MenuBrowser limit={6} />
        </div>
      </section>

      {/* ============ LUNCH ============ */}
      <section className="lunchsec dark" id="lunch">
        <div className="container lunchsec__grid">
          <div>
            <p className="eyebrow" data-reveal>{t('home.lunch.eyebrow', { from: lunch.from, to: lunch.to })}</p>
            <h2 className="h2" data-reveal style={{ marginTop: 14 }}>{t('home.lunch.t1')}<br />{t('home.lunch.t2')} <span className="mk mk--box">{t('home.lunch.mk')}</span></h2>
            <p className="lead" data-reveal style={{ marginTop: 20 }}>{t('home.lunch.text')}</p>
            <LunchRows />
            <div className="combo" data-reveal>
              <div><b>{t('home.lunch.combo')}</b><span>{t('home.lunch.comboSub', { n: lunchCombo.saves })}</span></div>
              <ComboButton />
            </div>
          </div>
          <div className="lunchsec__visual" data-reveal="scale">
            <div className="arch lunchsec__arch"><Media name="lunch-arch" sizes="(max-width: 900px) 90vw, 520px" /></div>
            <div className="lunchsec__stats">
              <span><Icon name="seat" />{t('home.lunch.seats')}</span><span><Icon name="wifi" />{t('home.lunch.wifi')}</span><span><Icon name="qr" />{t('home.lunch.table')}</span>
            </div>
            <div className="lunchsec__cut"><b>{t('home.lunch.cutoff')}</b><span>{t('home.lunch.ready')}</span><small>{t('home.lunch.pay')}</small></div>
          </div>
        </div>
      </section>

      {/* ============ THREE WAYS ============ */}
      <section className="section" id="ways">
        <div className="container">
          <header className="sechead">
            <div data-reveal>
              <p className="eyebrow">{t('home.ways.eyebrow')}</p>
              <h2 className="h2" style={{ marginTop: 14 }}>{t('home.ways.t1')} <span className="mk">{t('home.ways.mk')}</span></h2>
            </div>
            <p className="muted sechead__note" data-reveal>{t('home.ways.text')}</p>
          </header>
          <div className="ways">
            {([['pickup', 'phone', '/menu', 'dark'], ['table', 'qr', '/book', ''], ['wa', 'whatsapp', '', '']] as const).map(([k, ic, href, tone], i) => (
              <article key={k} className={`way ${tone ? 'way--dark' : ''}`} data-reveal style={{ ['--d' as string]: `${i * 100}ms` }}>
                <span className="way__ico"><Icon name={ic} /></span>
                <span className="tag way__badge">{t(`home.ways.${k}.badge`)}</span>
                <h3>{t(`home.ways.${k}.t`)}</h3>
                <p>{t(`home.ways.${k}.d`)}</p>
                {k === 'wa'
                  ? <a className="btn btn--ghost btn--sm" href={waLink(brand.whatsapp, t('ui.waOrder'))} target="_blank" rel="noopener noreferrer">{t(`home.ways.${k}.cta`)}<Icon name="arrow" className="ico--arrow" /></a>
                  : <LocLink href={href} className={`btn btn--sm ${tone ? 'btn--accent' : 'btn--ghost'}`}>{t(`home.ways.${k}.cta`)}<Icon name="arrow" className="ico--arrow" /></LocLink>}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ============ CLUB ============ */}
      <ClubCardSection />

      {/* ============ BEANS ============ */}
      <section className="section beanssec" id="beans">
        <div className="container beanssec__grid">
          <div className="beanssec__media" data-reveal="scale">
            <div className="beanssec__img"><Media name="roaster" sizes="(max-width: 900px) 100vw, 560px" /></div>
          </div>
          <div>
            <p className="eyebrow" data-reveal>{t('home.beans.eyebrow')}</p>
            <h2 className="h2" data-reveal style={{ marginTop: 14 }}>{t('home.beans.t1')} <span className="mk">{t('home.beans.mk')}</span></h2>
            <p className="lead" data-reveal style={{ marginTop: 18 }}>{t('home.beans.text')}</p>
            <div className="beanssec__tags" data-reveal>
              <span className="tag tag--ink">{t('home.beans.origin')}</span>
              {(['apricot', 'cascara', 'jasmine'] as const).map((k) => (<span key={k} className="tag tag--line">{t(`home.beans.tags.${k}`)}</span>))}
            </div>
            <div className="batch card" data-reveal>
              <div className="batch__top"><b>{t('home.beans.batch', { n: guji.batch, d: guji.roastDaysAgo })}</b><span className="tag tag--ok">{guji.roastDaysAgo}d</span></div>
              <div className="bar" style={{ ['--v' as string]: `${Math.round((left / guji.shelfDays) * 100)}%` }} data-fill><i /></div>
              <p className="muted" style={{ fontSize: 14 }}>{t('home.beans.fresh', { d: left })}</p>
              <div className="batch__cta">
                <LocLink href="/beans/guji" className="btn btn--ink btn--sm">{t('home.beans.buy', { price: money(guji.prices[250], locale) })}</LocLink>
                <LocLink href="/beans#plan" className="btn btn--ghost btn--sm">{t('home.beans.plan')}</LocLink>
              </div>
              <p className="muted" style={{ fontSize: 12.5 }}>{t('home.beans.fine')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============ VISIT ============ */}
      <section className="section visitsec" id="visit">
        <div className="container visitsec__grid">
          <div className="card visitsec__card" data-reveal>
            <p className="eyebrow">{t('home.visit.eyebrow')}</p>
            <h2 className="h2" style={{ marginTop: 14 }}>{t('home.visit.t1')} <span className="mk">{t('home.visit.mk')}</span></h2>
            <p className="lead" style={{ marginTop: 14 }}>{t('home.visit.text')}</p>
            <HoursList />
            <p className="visitsec__addr"><Icon name="pin" />{brand.address}</p>
            <div className="visitsec__cta">
              <a className="btn btn--ink" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(brand.address)}`} target="_blank" rel="noopener noreferrer">{t('home.visit.dir')}<Icon name="arrow" className="ico--arrow" /></a>
              <LocLink href="/book" className="btn btn--ghost">{t('home.visit.book')}</LocLink>
            </div>
          </div>
          <div data-reveal="scale"><MapCard /></div>
        </div>
      </section>

      {/* ============ REVIEWS ============ */}
      <section className="section section--tight" id="reviews">
        <div className="container">
          <header className="sechead">
            <h2 className="h2" data-reveal>{t('home.reviews.t')}</h2>
          </header>
          <div className="quotes">
            {(['1', '2', '3'] as const).map((n, i) => (
              <figure key={n} className="quote card" data-reveal style={{ ['--d' as string]: `${i * 100}ms` }}>
                <div className="stars" aria-label="5 / 5">{Array.from({ length: 5 }).map((_, s) => (<Icon key={s} name="star" className="ico--fill" />))}</div>
                <blockquote>“{t(`home.reviews.q${n}`)}”</blockquote>
                <figcaption className="muted">{t(`home.reviews.a${n}`)}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
