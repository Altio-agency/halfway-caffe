import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { CuppingsHead, CuppingsList } from '@/components/detail/Details';

export const generateMetadata = pageMeta('nav.cuppings', 'beans.c.lead', '/cuppings');

export default async function CuppingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('nav.cuppings') }]} eyebrow={t('beans.c.eyebrow')} title={t('beans.c.t1')} mk={t('beans.c.mk')} lead={t('beans.c.lead')}><CuppingsHead /></PageHead>
      <section className="section--tight" style={{ paddingBottom: 80 }}><div className="container"><CuppingsList /></div></section>
    </>
  );
}
