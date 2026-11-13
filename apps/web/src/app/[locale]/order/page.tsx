import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { OrderStatus } from '@/components/shop/Shop';

export const generateMetadata = pageMeta('shop.order.eyebrow', 'shop.order.sub', '/order', true);

export default async function OrderPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('shop.order.eyebrow') }]} eyebrow={t('shop.order.eyebrow')} title={t('shop.order.eyebrow')} />
      <section className="section--tight" style={{ paddingBottom: 80 }}><div className="container"><OrderStatus /></div></section>
    </>
  );
}
