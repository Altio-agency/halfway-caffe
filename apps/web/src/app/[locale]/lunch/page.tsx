import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { Media } from '@/components/Media';
import { LunchRows } from '@/components/home/HomeParts';
import { ComboBuilder, LunchCutoff } from '@/components/shop/Shop';

export const generateMetadata = pageMeta('nav.lunch', 'shop.lunch.lead', '/lunch');

export default async function LunchPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <div className="dark">
        <PageHead locale={locale} trail={[{ label: t('nav.lunch') }]} eyebrow={t('shop.lunch.eyebrow')} title={t('shop.lunch.t1')} mk={t('shop.lunch.mk')} lead={t('shop.lunch.lead')} />
        <section className="section--tight" style={{ paddingBottom: 90 }}>
          <div className="container lunchsec__grid">
            <div style={{ display: 'grid', gap: 24 }}>
              <LunchCutoff />
              <LunchRows />
              <ComboBuilder />
            </div>
            <div className="lunchsec__visual" data-reveal="scale">
              <div className="arch lunchsec__arch"><Media name="lunch-arch" sizes="(max-width: 900px) 90vw, 520px" /></div>
              <div className="lunchsec__cut"><b>{t('shop.lunch.cooking')}</b><span>~8 {t('ui.min')}</span><small>{t('home.lunch.pay')}</small></div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
