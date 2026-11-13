import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { Media } from '@/components/Media';
import { BeansBrowser, DeliveryInfo, PlanBuilder } from '@/components/beans/Beans';

export const generateMetadata = pageMeta('nav.beans', 'beans.lead', '/beans');

export default async function BeansPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('nav.beans') }]} eyebrow={t('beans.eyebrow')} title={t('beans.t1')} mk={t('beans.mk')} lead={t('beans.lead')}>
        <div className="beanshead" data-reveal="scale"><Media name="roaster" sizes="(max-width: 900px) 90vw, 380px" /></div>
      </PageHead>
      <section className="section--tight"><div className="container"><BeansBrowser /></div></section>
      <section className="section--tight"><div className="container"><PlanBuilder /></div></section>
      <section className="section--tight" style={{ paddingBottom: 80 }}><div className="container"><DeliveryInfo /></div></section>
    </>
  );
}
