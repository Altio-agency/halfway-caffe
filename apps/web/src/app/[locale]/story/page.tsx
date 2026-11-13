import { loc, pageMeta } from '@/lib/page';
import { PageHead } from '@/components/PageHead';
import { Media } from '@/components/Media';
import { Icon } from '@/components/Icon';

export const generateMetadata = pageMeta('nav.story', 'content.story.p1', '/story');

export default async function StoryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale, t } = await loc(params);
  const tl = ['y2019', 'y2021', 'y2023', 'y2025'] as const;
  return (
    <>
      <PageHead locale={locale} trail={[{ label: t('nav.story') }]} eyebrow={t('content.story.eyebrow')} title={t('content.story.t1')} mk={t('content.story.mk')} />
      <section className="section--tight">
        <div className="container storyhero">
          <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
            <p className="lead" data-reveal style={{ fontSize: 'clamp(18px,1.6vw,22px)', color: 'var(--ink)' }}>{t('content.story.p1')}</p>
            <p className="lead" data-reveal>{t('content.story.p2')}</p>
          </div>
          <div className="storyhero__img arch" data-reveal="scale"><Media name="interior-window" priority sizes="(max-width: 900px) 90vw, 520px" /></div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <h2 className="h2" data-reveal>{t('content.story.timeline')}</h2>
          <ol className="timeline">{tl.map((k, i) => (<li key={k} data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}><b className="timeline__y">{k.slice(1)}</b><h3>{t(`content.story.${k}`)}</h3><p className="muted">{t(`content.story.${k}d`)}</p></li>))}</ol>
        </div>
      </section>
      <section className="section dark">
        <div className="container">
          <h2 className="h2" data-reveal>{t('content.story.origins')}</h2>
          <div className="origins">
            {([['o1', 'roaster'], ['o2', 'beans-pour'], ['o3', 'beans-wok']] as const).map(([k, img], i) => (
              <article key={k} className="origin" data-reveal style={{ ['--d' as string]: `${i * 100}ms` }}><div className="origin__img"><Media name={img} sizes="(max-width: 900px) 90vw, 380px" /></div><h3>{t(`content.story.${k}`)}</h3><p>{t(`content.story.${k}d`)}</p></article>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <h2 className="h2" data-reveal>{t('content.story.values')}</h2>
          <div className="grid3" style={{ marginTop: 28 }}>
            {([['v1', 'heart'], ['v2', 'bolt'], ['v3', 'user']] as const).map(([k, ic], i) => (<div key={k} className="card" data-reveal style={{ ['--d' as string]: `${i * 90}ms` }}><span className="way__ico" style={{ marginBottom: 14 }}><Icon name={ic} /></span><h3 className="h3" style={{ fontSize: 22 }}>{t(`content.story.${k}`)}</h3><p className="muted" style={{ marginTop: 8 }}>{t(`content.story.${k}d`)}</p></div>))}
          </div>
        </div>
      </section>
    </>
  );
}
