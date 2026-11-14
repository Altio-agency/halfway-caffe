import { loc, pageMeta } from '@/lib/page';
import { safeJson } from '@/lib/jsonld';
import { PageHead } from '@/components/PageHead';
import { FaqList } from '@/components/content/Content';
import { faq } from '@/data/content';
import { L } from '@/i18n';

export const generateMetadata = pageMeta('nav.faq', 'content.faq.lead', '/faq');

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((x) => ({ '@type': 'Question', name: L(x.q, locale), acceptedAnswer: { '@type': 'Answer', text: L(x.a, locale) } })) };
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('nav.faq') }]} eyebrow={t('content.faq.eyebrow')} title={t('content.faq.t1')} mk={t('content.faq.mk')} lead={t('content.faq.lead')} />
      <section className="section--tight" style={{ paddingBottom: 80 }}><div className="container"><FaqList /></div></section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(ld) }} />
    </>
  );
}
