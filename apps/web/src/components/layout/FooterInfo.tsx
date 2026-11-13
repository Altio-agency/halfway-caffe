'use client';

import { useI18n } from '../AppProviders';
import { useLive } from '../DataProvider';

/** Address, hours, phone and next roast in the footer, kept in sync with the admin settings. */
export function FooterInfo() {
  const { t, L, locale } = useI18n();
  const { site } = useLive();
  const days = site.hours.days;
  const same = (a: string, b: string) => days[a][0] === days[b][0] && days[a][1] === days[b][1];
  const wk = ['1', '2', '3', '4'].every((d) => same('1', d));
  const line1 = wk ? `${t('footer.hours').split(' ').slice(0, 3).join(' ')} ${days['1'][0]} - ${days['1'][1]}` : `${days['1'][0]} - ${days['1'][1]}`;
  void line1;
  return (
    <>
      <p style={{ fontSize: 13, marginTop: 14 }}>{site.business.address.split(',').slice(0, 2).join(',')}<br />{t('footer.hours')}<br />{t('footer.hours2')}</p>
      <p style={{ fontSize: 13, marginTop: 8, direction: 'ltr', textAlign: locale === 'ar' ? 'right' : 'left' }}>{site.business.phone}<br />{site.business.email}</p>
      <div className="ftr__chip--accent ftr__chip"><span>{t('footer.nextRoast')}<small>{L(site.business.nextRoast)}</small></span></div>
    </>
  );
}
