'use client';

import { useI18n } from '../AppProviders';
import { Icon } from '../Icon';
import { ClubJoin, StampCard } from './HomeParts';

export function ClubCardSection() {
  const { t } = useI18n();
  const pts = [['p1', 'p1d', 'phone'], ['p2', 'p2d', 'star'], ['p3', 'p3d', 'refresh'], ['p4', 'p4d', 'gift']] as const;
  return (
    <section className="section clubsec" id="club">
      <div className="container clubsec__grid">
        <div>
          <p className="eyebrow" data-reveal>{t('home.club.eyebrow')}</p>
          <h2 className="h2" data-reveal style={{ marginTop: 14 }}>{t('home.club.t1')}<br /><span className="mk mk--box">{t('home.club.mk')}</span></h2>
          <ul className="clubsec__pts">
            {pts.map(([a, b, ic], i) => (
              <li key={a} className="card" data-reveal style={{ ['--d' as string]: `${i * 80}ms` }}>
                <i><Icon name={ic} /></i><div><b>{t(`home.club.${a}`)}</b><span>{t(`home.club.${b}`)}</span></div>
              </li>
            ))}
          </ul>
          <ClubJoin />
        </div>
        <div className="clubsec__card" data-reveal="scale"><StampCard /></div>
      </div>
    </section>
  );
}
