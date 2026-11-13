'use client';

import { useEffect, useState } from 'react';

const copy = {
  en: { eyebrow: 'Error 404', t1: 'We spilled', mk: 'that page.', text: 'The page you want has moved or never existed. The coffee is still good, though.', menu: 'Back to the menu', home: 'Go to the home page', dir: 'ltr' },
  fr: { eyebrow: 'Erreur 404', t1: 'Nous avons renversé', mk: 'cette page.', text: 'La page demandée a déménagé ou n’a jamais existé. Le café, lui, est toujours bon.', menu: 'Retour à la carte', home: "Aller à l'accueil", dir: 'ltr' },
  ar: { eyebrow: 'خطأ 404', t1: 'سكبنا', mk: 'هذه الصفحة.', text: 'الصفحة التي تبحث عنها انتقلت أو لم تكن موجودة. أما القهوة فما زالت لذيذة.', menu: 'العودة إلى القائمة', home: 'الذهاب إلى الصفحة الرئيسية', dir: 'rtl' },
} as const;

export function SpilledCup() {
  return (
    <svg className="spill" viewBox="0 0 320 240" role="img" aria-label="A spilled coffee cup">
      <ellipse className="spill__puddle" cx="190" cy="206" rx="110" ry="16" fill="#6b3a18" />
      <ellipse className="spill__puddle2" cx="250" cy="208" rx="40" ry="8" fill="#8a4f24" />
      <g className="spill__cup">
        <path d="M70 90h120l-12 90a24 24 0 01-24 20h-48a24 24 0 01-24-20z" fill="#1c1612" />
        <path d="M190 104h16a24 24 0 010 48h-20" fill="none" stroke="#1c1612" strokeWidth="14" strokeLinecap="round" />
        <ellipse cx="130" cy="90" rx="60" ry="12" fill="#2a2119" />
        <path d="M100 52c-12 12 12 20 0 34M135 40c-12 12 12 20 0 34M168 52c-12 12 12 20 0 34" fill="none" stroke="#f2b233" strokeWidth="6" strokeLinecap="round" className="spill__steam" />
      </g>
    </svg>
  );
}

export function NotFoundClient() {
  const [l, setL] = useState<keyof typeof copy>('en');
  useEffect(() => {
    const seg = window.location.pathname.split('/')[1];
    const lang = (['en', 'fr', 'ar'].includes(seg) ? seg : (navigator.language || 'en').slice(0, 2)) as keyof typeof copy;
    const v = (['en', 'fr', 'ar'] as const).includes(lang) ? lang : 'en';
    setL(v);
    document.documentElement.lang = v; document.documentElement.dir = copy[v].dir;
  }, []);
  const c = copy[l];
  return (
    <main className="nf">
      <p className="eyebrow">{c.eyebrow}</p>
      <SpilledCup />
      <h1 className="h1" style={{ marginTop: 10 }}>{c.t1} <span className="mk">{c.mk}</span></h1>
      <p className="lead" style={{ margin: '16px auto 0', textAlign: 'center' }}>{c.text}</p>
      <div className="nf__cta">
        <a className="btn btn--accent" href={`/${l}/menu/`}>{c.menu}</a>
        <a className="btn btn--ghost" href={`/${l}/`}>{c.home}</a>
      </div>
    </main>
  );
}
