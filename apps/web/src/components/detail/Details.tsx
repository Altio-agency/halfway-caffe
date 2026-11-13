'use client';

import { usePathname } from 'next/navigation';
import { useI18n } from '../AppProviders';
import { useLive } from '../DataProvider';
import { PageHead } from '../PageHead';
import { Media } from '../Media';
import { LocLink } from '../LocLink';
import { Icon } from '../Icon';
import { BeanBuy, BeanCard, CuppingBooking, CuppingCard, CuppingDate, Freshness, MiniCalendar, RoastDots } from '../beans/Beans';
import { ShareButton } from '../content/Content';

/** Slug from the page props, or (for the generic "_" page that serves new items) from the URL. */
function useSlug(prop: string) {
  const path = usePathname() ?? '';
  if (prop !== '_') return prop;
  return path.split('/').filter(Boolean).pop() ?? '_';
}

const NotFoundBox = ({ back, label }: { back: string; label: string }) => (
  <section className="section"><div className="container" style={{ textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center' }}><p className="lead">404</p><LocLink href={back} className="btn btn--accent">{label}</LocLink></div></section>
);

/* ------------------------------------------------------------------ beans */
export function BeansPageList() {
  return null;
}

export function BeanDetail({ slug: prop }: { slug: string }) {
  const { t, L, locale } = useI18n();
  const { beans } = useLive();
  const slug = useSlug(prop);
  const b = beans.find((x) => x.id === slug);
  if (!b) return <NotFoundBox back="/beans" label={t('beans.d.back')} />;
  const left = b.shelfDays - b.roastDaysAgo;
  void left;
  const facts: Array<[string, string]> = [[t('beans.d.origin'), L(b.origin)], [t('beans.d.farm'), L(b.farm)], [t('beans.d.altitude'), b.altitude], [t('beans.d.process'), L(b.process)], [t('beans.d.variety'), b.variety]];
  const guide = b.use.includes('filter')
    ? [[t('beans.d.dose'), '15 g'], [t('beans.d.water'), '250 g'], [t('beans.d.time'), '2:45'], [t('beans.d.temp'), '94 °C']]
    : [[t('beans.d.dose'), '18 g'], [t('beans.d.water'), '36 g'], [t('beans.d.time'), '0:28'], [t('beans.d.temp'), '93 °C']];
  return (
    <>
      <PageHead locale={locale} trail={[{ href: '/beans', label: t('nav.beans') }, { label: L(b.name) }]} eyebrow={`${t('beans.batch', { n: b.batch })} · ${t('beans.roasted', { d: b.roastDaysAgo })}`} title={L(b.name)} lead={L(b.desc)} />
      <section className="section--tight">
        <div className="container beand">
          <div className="beand__media" data-reveal="scale">
            <div className="beand__img"><Media name={b.img} priority sizes="(max-width: 900px) 100vw, 560px" /></div>
            <div className="card beand__facts">
              <dl>{facts.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
                <div><dt>{t('beans.d.roast')}</dt><dd><RoastDots level={b.roast} /> {t(`beans.d.roastLevels.${b.roast}`)}</dd></div>
                <div><dt>{t('beans.d.best')}</dt><dd>{b.use.map((u) => t(`beans.d.use.${u}`)).join(' · ')}</dd></div>
              </dl>
            </div>
          </div>
          <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
            <div className="bcard__notes">{b.notes.map((n, k) => (<span key={k} className="tag tag--ink">{L(n)}</span>))}</div>
            <Freshness bean={b} />
            <BeanBuy bean={b} />
            <div className="card"><h2 className="h3" style={{ fontSize: 20 }}>{t('beans.d.brew')}</h2>
              <p className="muted" style={{ fontSize: 13, margin: '4px 0 12px' }}>{b.use.includes('filter') ? t('beans.d.filterGuide') : t('beans.d.espGuide')}</p>
              <div className="guide">{guide.map(([k, v]) => (<div key={k}><small>{k}</small><b className="num">{v}</b></div>))}</div></div>
            <div className="card card--soft"><h2 className="h3" style={{ fontSize: 18 }}>{t('beans.d.returns')}</h2><p style={{ marginTop: 6, fontSize: 14.5 }}>{t('beans.d.returnsText')}</p></div>
          </div>
        </div>
      </section>
      <section className="section--tight" style={{ paddingBottom: 80 }}>
        <div className="container"><h2 className="h3" style={{ marginBottom: 20 }}>{t('beans.d.more')}</h2><div className="bgrid">{beans.filter((x) => x.id !== b.id).slice(0, 3).map((x, i) => (<BeanCard key={x.id} bean={x} i={i} />))}</div></div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ cuppings */
export function CuppingsList() {
  const { cuppings } = useLive();
  return <div className="clist">{cuppings.map((c, i) => (<CuppingCard key={c.id} c={c} i={i} />))}</div>;
}

export function CuppingDetail({ slug: prop }: { slug: string }) {
  const { t, L, locale } = useI18n();
  const { cuppings } = useLive();
  const slug = useSlug(prop);
  const c = cuppings.find((x) => x.id === slug);
  if (!c) return <NotFoundBox back="/cuppings" label={t('beans.c.detailBack')} />;
  return (
    <>
      <PageHead locale={locale} trail={[{ href: '/cuppings', label: t('nav.cuppings') }, { label: L(c.title) }]} eyebrow={t('beans.c.eyebrow')} title={L(c.title)} lead={L(c.desc)} />
      <section className="section--tight" style={{ paddingBottom: 80 }}>
        <div className="container cdet">
          <div style={{ display: 'grid', gap: 22 }}>
            <div className="cdet__img" data-reveal="scale"><Media name={c.img} priority sizes="(max-width: 900px) 100vw, 700px" /></div>
            <div className="cdet__meta">
              <span><Icon name="calendar" /><CuppingDate n={c.daysFromNow} at={c.startsAt} time={c.time} /></span>
              <span><Icon name="clock" />{t('beans.c.min', { n: c.minutes })}</span>
              <span><Icon name="user" />{t('beans.c.up', { n: c.seats })}</span>
              <span><Icon name="globe" />{c.langs}</span>
            </div>
            <div className="card"><h2 className="h3">{t('beans.c.what')}</h2>
              <ol className="cdet__steps">{c.steps.map((s, i) => (<li key={i}><span className="mono">{String(i + 1).padStart(2, '0')}</span>{L(s)}</li>))}</ol></div>
            <div className="card card--soft"><h2 className="h3" style={{ fontSize: 20 }}>{t('beans.c.good')}</h2>
              <p style={{ marginTop: 8 }}><b>{t('beans.c.cancelT')}.</b> {t('beans.c.cancelD')}</p></div>
          </div>
          <div className="cdet__side"><CuppingBooking c={c} /></div>
        </div>
      </section>
    </>
  );
}

export function CuppingsHead() {
  return <div data-reveal="scale"><MiniCalendar /></div>;
}

/* ------------------------------------------------------------------ journal */
export function JournalList() {
  const { t, L, locale } = useI18n();
  const { posts } = useLive();
  const [feat, ...rest] = [...posts].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  if (!feat) return null;
  return (
    <>
      <section className="section--tight">
        <div className="container">
          <article className="jfeat" data-reveal>
            <LocLink href={`/journal/${feat.id}`} className="jfeat__img" aria-label={L(feat.title)}><Media name={feat.img} priority sizes="(max-width: 900px) 100vw, 640px" /></LocLink>
            <div className="jfeat__body">
              <span className="tag">{t('content.journal.featured')}</span><span className="muted mono" style={{ fontSize: 12 }}>{L(feat.cat)} · {t('content.journal.min', { n: feat.minutes })}</span>
              <h2 className="h2" style={{ fontSize: 'clamp(30px,3.4vw,46px)' }}>{L(feat.title)}</h2>
              <p className="lead">{L(feat.excerpt)}</p>
              <LocLink href={`/journal/${feat.id}`} className="btn btn--ink">{t('content.journal.read')}<Icon name="arrow" className="ico--arrow" /></LocLink>
            </div>
          </article>
        </div>
      </section>
      <section className="section--tight" style={{ paddingBottom: 80 }}>
        <div className="container jgrid">
          {rest.map((p, i) => (
            <article key={p.id} className="jcard" data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}>
              <LocLink href={`/journal/${p.id}`} className="jcard__img" aria-label={L(p.title)}><Media name={p.img} sizes="(max-width: 700px) 100vw, 400px" /></LocLink>
              <span className="muted mono" style={{ fontSize: 12 }}>{L(p.cat)} · {t('content.journal.min', { n: p.minutes })}</span>
              <h3>{L(p.title)}</h3><p className="muted">{L(p.excerpt)}</p>
              <LocLink href={`/journal/${p.id}`} className="btn btn--ghost btn--sm">{t('content.journal.read')}<Icon name="arrow" className="ico--arrow" /></LocLink>
            </article>
          ))}
        </div>
      </section>
      <span hidden>{locale}</span>
    </>
  );
}

export function PostView({ slug: prop }: { slug: string }) {
  const { t, L, locale } = useI18n();
  const { posts } = useLive();
  const slug = useSlug(prop);
  const p = posts.find((x) => x.id === slug);
  if (!p) return <NotFoundBox back="/journal" label={t('content.journal.back')} />;
  const date = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(p.date));
  return (
    <>
      <PageHead locale={locale} trail={[{ href: '/journal', label: t('nav.journal') }, { label: L(p.title) }]} eyebrow={`${L(p.cat)} · ${t('content.journal.min', { n: p.minutes })}`} title={L(p.title)} lead={L(p.excerpt)} />
      <article className="section--tight">
        <div className="container">
          <div className="post__cover" data-reveal="scale"><Media name={p.img} priority sizes="(max-width: 900px) 100vw, 1100px" /></div>
          <div className="post">
            <p className="post__by muted">{t('content.journal.by', { author: p.author })} · {date}</p>
            {p.body.slice(0, 2).map((x, i) => (<p key={i}>{L(x)}</p>))}
            <blockquote className="post__quote">{L(p.quote)}</blockquote>
            {p.body.slice(2).map((x, i) => (<p key={i}>{L(x)}</p>))}
            <div className="post__foot"><ShareButton title={L(p.title)} /><LocLink href="/journal" className="btn btn--ghost btn--sm">{t('content.journal.back')}</LocLink></div>
          </div>
          <aside className="card card--ink tryit"><div><b className="h3">{t('content.journal.try')}</b><p className="muted" style={{ marginTop: 4 }}>{t('content.journal.tryD')}</p></div><LocLink href="/beans" className="btn btn--accent">{t('content.journal.shop')}<Icon name="arrow" className="ico--arrow" /></LocLink></aside>
        </div>
      </article>
      <section className="section--tight" style={{ paddingBottom: 80 }}>
        <div className="container"><h2 className="h3" style={{ marginBottom: 18 }}>{t('content.journal.related')}</h2>
          <div className="jgrid">{posts.filter((x) => x.id !== p.id).slice(0, 3).map((x) => (<article key={x.id} className="jcard"><LocLink href={`/journal/${x.id}`} className="jcard__img" aria-label={L(x.title)}><Media name={x.img} sizes="(max-width: 700px) 100vw, 400px" /></LocLink><h3>{L(x.title)}</h3></article>))}</div></div>
      </section>
    </>
  );
}
