import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { BookForm } from '@/components/content/Content';

export const generateMetadata = pageMeta('nav.book', 'content.book.lead', '/book');

export default async function BookPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('nav.book') }]} eyebrow={t('content.book.eyebrow')} title={t('content.book.t1')} mk={t('content.book.mk')} lead={t('content.book.lead')} />
      <section className="section--tight" style={{ paddingBottom: 80 }}><div className="container"><BookForm /></div></section>
    </>
  );
}
