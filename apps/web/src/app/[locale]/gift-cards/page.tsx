import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { GiftForm } from '@/components/content/Content';

export const generateMetadata = pageMeta('nav.gift', 'content.gift.lead', '/gift-cards');

export default async function GiftPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('nav.gift') }]} eyebrow={t('content.gift.eyebrow')} title={t('content.gift.t1')} mk={t('content.gift.mk')} lead={t('content.gift.lead')} />
      <section className="section--tight" style={{ paddingBottom: 80 }}><div className="container"><GiftForm /></div></section>
    </>
  );
}
