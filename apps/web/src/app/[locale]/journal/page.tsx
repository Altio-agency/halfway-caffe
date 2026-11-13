import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { JournalList } from '@/components/detail/Details';

export const generateMetadata = pageMeta('nav.journal', 'content.journal.lead', '/journal');

export default async function JournalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('nav.journal') }]} eyebrow={t('content.journal.eyebrow')} title={t('content.journal.t1')} mk={t('content.journal.mk')} lead={t('content.journal.lead')} />
      <JournalList />
    </>
  );
}
