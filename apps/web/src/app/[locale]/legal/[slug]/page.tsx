import { notFound } from 'next/navigation';
import { loc } from '@/lib/page';
import { locales, L, isLocale } from '@/i18n';
import { PageHead } from '@/components/PageHead';
import { LocLink } from '@/components/LocLink';
import { Icon } from '@/components/Icon';
import { CookiePrefs, DataRequestForm } from '@/components/content/LegalForms';
import { legalDocs, legalBySlug, fillLegal } from '@/data/legal';
import { legal } from '@/data/config';

export function generateStaticParams() { return locales.flatMap((locale) => legalDocs.map((d) => ({ locale, slug: d.slug }))); }
export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params; const d = legalBySlug(slug);
  if (!d || !isLocale(locale)) return {};
  return { title: L(d.title, locale), description: L(d.lead, locale), alternates: { languages: Object.fromEntries(locales.map((x) => [x, `/${x}/legal/${slug}/`])) } };
}

export default async function LegalPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { slug } = await params;
  const { locale, t } = await loc(params);
  const d = legalBySlug(slug); if (!d) notFound();
  const id = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('legal.eyebrow') }, { label: L(d.title, locale) }]} eyebrow={t('legal.eyebrow')} title={L(d.title, locale)} lead={L(d.lead, locale)} />
      <section className="section--tight" style={{ paddingBottom: 80 }}>
        <div className="container legalgrid">
          <article className="legal">
            {legal.showReviewNotice && <p className="notice-box"><Icon name="warning" width={16} height={16} />{t('legal.banner')}</p>}
            <p className="muted" style={{ fontSize: 14 }}>{t('legal.updated', { date: legal.updated || '[date]' })}</p>
            {locale !== 'en' && d.sections.length > 0 && <p className="muted" style={{ fontSize: 14 }}>{t('legal.inEnglish')}</p>}
            {d.sections.map((s) => (<section key={s.h} id={id(s.h)}><h2>{s.h}</h2>{s.p.map((x, i) => (<p key={i}>{fillLegal(x)}</p>))}</section>))}
            {slug === 'cookies' && <CookiePrefs />}
            {slug === 'choices' && <><CookiePrefs /><DataRequestForm /></>}
          </article>
          <aside className="legalside">
            {d.sections.length > 0 && <><b>{t('legal.onThisPage')}</b><ul>{d.sections.map((s) => (<li key={s.h}><a href={`#${id(s.h)}`}>{s.h}</a></li>))}</ul></>}
            <b>{t('legal.other')}</b>
            <ul>{legalDocs.filter((x) => x.slug !== slug).map((x) => (<li key={x.slug}><LocLink href={`/legal/${x.slug}`}>{L(x.title, locale)}</LocLink></li>))}</ul>
          </aside>
        </div>
      </section>
    </>
  );
}
