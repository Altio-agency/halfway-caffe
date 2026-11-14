'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '../AppProviders';
import { brand } from '@/data/config';

/** "The menu · Friday". The weekday is read in the browser, because a static export would freeze the day it was built. */
export function TodayEyebrow() {
  const { t, locale } = useI18n();
  const [day, setDay] = useState('');
  useEffect(() => {
    setDay(new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : locale, { weekday: 'long', timeZone: brand.timezone }).format(new Date()));
  }, [locale]);
  return <p className="eyebrow">{day ? t('home.menu.eyebrow', { day }) : t('nav.menu')}</p>;
}
