import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { MenuBrowser } from '@/components/menu/Menu';
import { KitchenBanner, SideBag, TableBanner } from '@/components/shop/Shop';

export const generateMetadata = pageMeta('nav.menu', 'shop.menu.lead', '/menu');

export default async function MenuPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('nav.menu') }]} eyebrow={t('shop.menu.eyebrow')} title={t('shop.menu.t1')} mk={t('shop.menu.mk')} lead={t('shop.menu.lead')} />
      <section className="section--tight" id="table">
        <div className="container shop">
          <div><KitchenBanner /><TableBanner /><MenuBrowser showPeriods /></div>
          <SideBag />
        </div>
      </section>
    </>
  );
}
