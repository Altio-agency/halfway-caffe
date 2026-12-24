'use client';

import { useState } from 'react';
import { useI18n, useUI } from '../AppProviders';
import { isEmail } from '@/lib/format';
import { sendForm } from '@/lib/closing';

export function NewsletterForm() {
  const { t, locale } = useI18n();
  const { toast } = useUI();
  const [v, setV] = useState('');
  const [err, setErr] = useState(false);
  const msg = { en: 'You are on the list. Thank you!', fr: 'Vous êtes inscrit. Merci !', ar: 'تم تسجيلك. شكرًا لك!' }[locale];
  return (
    <form className="ftr__form" noValidate onSubmit={(e) => { e.preventDefault(); if (!isEmail(v)) { setErr(true); return; } setErr(false); sendForm('/newsletter', { email: v }).then(() => { setV(''); toast(msg); }).catch(() => setErr(true)); }}>
      <label className="sr-only" htmlFor="nl-email">{t('footer.newsletter')}</label>
      <input id="nl-email" type="email" inputMode="email" autoComplete="email" placeholder={t('footer.newsletter')} value={v} onChange={(e) => setV(e.target.value)} aria-invalid={err} />
      <button type="submit" className="btn btn--accent btn--sm">{t('footer.newsletterBtn')}</button>
    </form>
  );
}
