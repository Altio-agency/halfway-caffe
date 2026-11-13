import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { Checkout } from '@/components/shop/Shop';

export const generateMetadata = pageMeta('shop.checkout.t1', 'shop.checkout.sub', '/checkout', true);

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <PageHead locale={locale} trail={[{ href: '/menu', label: t('nav.menu') }, { label: t('shop.checkout.t1') }]} title={t('shop.checkout.t1')} lead={t('shop.checkout.sub')} />
      <section className="section--tight" style={{ paddingBottom: 80 }}><div className="container"><Checkout /></div></section>
    </>
  );
}
