import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { Icon } from '@/components/Icon';
import { StampCard } from '@/components/home/HomeParts';
import { ClubPageBox } from '@/components/content/Content';

export const generateMetadata = pageMeta('nav.club', 'content.club.lead', '/club');

export default async function ClubPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  return (
    <>
      <div className="clubsec">
        <PageHead locale={locale} trail={[{ label: t('nav.club') }]} eyebrow={t('content.club.eyebrow')} title={t('content.club.t1')} mk={t('content.club.mk')} lead={t('content.club.lead')}>
          <div className="clubsec__card" data-reveal="scale" style={{ width: 'min(380px,100%)' }}><StampCard /></div>
        </PageHead>
        <section className="section--tight" style={{ paddingBottom: 80 }}><div className="container"><ClubPageBox /></div></section>
      </div>
      <section className="section">
        <div className="container">
          <h2 className="h2" data-reveal>{t('content.club.howT')}</h2>
          <ol className="steps">{(['s1', 's2', 's3'] as const).map((k, i) => (<li key={k} className="card" data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}><span className="steps__n">{i + 1}</span><b>{t(`content.club.${k}`)}</b><p className="muted">{t(`content.club.${k}d`)}</p></li>))}</ol>
          <div className="card card--ink rewards" data-reveal>
            <h3 className="h3">{t('content.club.rewards')}</h3>
            <ul>{(['r1', 'r2', 'r3', 'r4'] as const).map((k) => (<li key={k}><Icon name="star" className="ico--fill" style={{ color: 'var(--accent)' }} />{t(`content.club.${k}`)}</li>))}</ul>
            <p className="muted" style={{ fontSize: 13 }}>{t('content.club.terms')}</p>
          </div>
        </div>
      </section>
    </>
  );
}
