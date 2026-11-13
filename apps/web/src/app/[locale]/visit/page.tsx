import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { Icon } from '@/components/Icon';
import { HoursList, MapCard } from '@/components/home/HomeParts';
import { ContactForm } from '@/components/content/Content';
import { brand } from '@/data/config';

export const generateMetadata = pageMeta('footer.contact', 'content.visit.lead', '/visit');

export default async function VisitPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  const info = [['foot', 'pin'], ['parking', 'map'], ['access', 'user'], ['dogs', 'heart']] as const;
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('nav.visit') }]} eyebrow={t('content.visit.eyebrow')} title={t('content.visit.t1')} mk={t('content.visit.mk')} lead={t('content.visit.lead')} />
      <section className="section--tight">
        <div className="container visitsec__grid">
          <div className="card visitsec__card" data-reveal><h2 className="h3">{t('home.visit.hours')}</h2><HoursList /><p className="visitsec__addr"><Icon name="pin" />{brand.address}</p></div>
          <div data-reveal="scale"><MapCard /></div>
        </div>
      </section>
      <section className="section--tight">
        <div className="container">
          <h2 className="h3" style={{ marginBottom: 18 }}>{t('content.visit.getting')}</h2>
          <div className="info4">{info.map(([k, ic], i) => (<div key={k} className="card" data-reveal style={{ ['--d' as string]: `${i * 70}ms` }}><Icon name={ic} /><b style={{ display: 'block', margin: '10px 0 4px', fontFamily: 'var(--font-head)' }}>{t(`content.visit.${k}`)}</b><p className="muted" style={{ fontSize: 14 }}>{t(`content.visit.${k}D`)}</p></div>))}</div>
        </div>
      </section>
      <section className="section--tight">
        <div className="container contactgrid">
          <div className="card"><h2 className="h3">{t('content.visit.contact')}</h2>
            <dl className="contactdl"><div><dt>{t('content.visit.address')}</dt><dd>{brand.address}</dd></div><div><dt>{t('content.visit.phone')}</dt><dd dir="ltr">{brand.phone}</dd></div><div><dt>{t('content.visit.email')}</dt><dd>{brand.email}</dd></div></dl></div>
          <ContactForm />
        </div>
      </section>
      <section className="section--tight" style={{ paddingBottom: 80 }}>
        <div className="container grid3" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}>
          <div className="card card--soft" id="jobs"><h3 className="h3" style={{ fontSize: 22 }}>{t('content.visit.jobsT')}</h3><p style={{ marginTop: 8 }}>{t('content.visit.jobsD')}</p></div>
          <div className="card card--soft" id="wholesale"><h3 className="h3" style={{ fontSize: 22 }}>{t('content.visit.wholesaleT')}</h3><p style={{ marginTop: 8 }}>{t('content.visit.wholesaleD')}</p></div>
        </div>
      </section>
    </>
  );
}
