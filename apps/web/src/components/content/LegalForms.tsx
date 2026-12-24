'use client';

import { useEffect, useState } from 'react';
import { useI18n, useUI } from '../AppProviders';
import { Icon } from '../Icon';
import { getConsent, setConsent, logConsent } from '@/lib/consent';
import { errText } from '@/lib/api';
import { sendForm } from '@/lib/closing';
import { isMoroccanPhone } from '@/lib/format';

export function CookiePrefs() {
  const { t } = useI18n();
  const { toast } = useUI();
  const [analytics, setA] = useState(false); const [maps, setM] = useState(false);
  useEffect(() => { const c = getConsent(); if (c) { setA(c.analytics); setM(c.maps); } }, []);
  const save = (a: boolean, m: boolean) => { setA(a); setM(m); setConsent({ essential: true, analytics: a, maps: m, at: Date.now() }); logConsent(a, m); toast(t('legal.prefs.saved')); };
  const Row = ({ k, on, set, locked = false }: { k: 'essential' | 'analytics' | 'maps'; on: boolean; set?: (v: boolean) => void; locked?: boolean }) => (
    <div className="prefrow">
      <div><b>{t(`legal.prefs.${k}`)}</b><p className="muted" style={{ fontSize: 14 }}>{t(`legal.prefs.${k}D`)}</p></div>
      <button type="button" role="switch" aria-checked={on} aria-label={t(`legal.prefs.${k}`)} disabled={locked} className="switch" onClick={() => set?.(!on)}><span className={`toggle ${on ? 'is-on' : ''}`} /></button>
    </div>
  );
  return (
    <div className="card" style={{ display: 'grid', gap: 6 }}>
      <h2 className="h3">{t('legal.prefs.t')}</h2>
      <Row k="essential" on locked />
      <Row k="analytics" on={analytics} set={setA} />
      <Row k="maps" on={maps} set={setM} />
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
        <button className="btn btn--ink btn--sm" type="button" onClick={() => save(analytics, maps)}>{t('legal.prefs.save')}</button>
        <button className="btn btn--ghost btn--sm" type="button" onClick={() => save(true, true)}>{t('legal.prefs.acceptAll')}</button>
        <button className="btn btn--ghost btn--sm" type="button" onClick={() => save(false, false)}>{t('legal.prefs.rejectAll')}</button>
      </div>
    </div>
  );
}

export function DataRequestForm() {
  const { t } = useI18n();
  const { toast } = useUI();
  const [kind, setKind] = useState('export'); const [phone, setPhone] = useState(''); const [email, setEmail] = useState(''); const [d, setD] = useState('');
  const [err, setErr] = useState(''); const [done, setDone] = useState(false);
  return (
    <form className="card" noValidate style={{ display: 'grid', gap: 14 }} onSubmit={(e) => {
      e.preventDefault();
      if (!isMoroccanPhone(phone)) { setErr(t('legal.req.errPhone')); return; }
      setErr('');
      sendForm('/data-requests', { kind, phone, email: email || undefined, details: d || undefined }).then(() => { setDone(true); toast(t('legal.req.ok').replace(' (demo)', '')); }).catch((x) => setErr(errText(x, 'Server unreachable')));
    }}>
      <h2 className="h3">{t('legal.req.t')}</h2>
      <p className="muted">{t('legal.req.lead')}</p>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        <legend className="label" style={{ marginBottom: 8 }}>{t('legal.req.kind')}</legend>
        {(['export', 'del', 'fix', 'object'] as const).map((k) => (<label key={k} className="payopt" style={{ padding: 12 }}><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} /><div><b style={{ fontSize: 15 }}>{t(`legal.req.${k}`)}</b></div></label>))}
      </fieldset>
      <div className="row row--2">
        <div className="field"><label htmlFor="r-p">{t('legal.req.phone')}</label><div className="phone"><span>+212</span><input id="r-p" type="tel" inputMode="tel" placeholder="6 12 34 56 78" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!err} /></div>{err && <p className="field-error">{err}</p>}</div>
        <div className="field"><label htmlFor="r-e">{t('legal.req.email')}</label><input id="r-e" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      </div>
      <div className="field"><label htmlFor="r-d">{t('legal.req.details')}</label><textarea id="r-d" className="textarea" value={d} onChange={(e) => setD(e.target.value)} /></div>
      <button className="btn btn--ink" type="submit" disabled={done}>{t('legal.req.send')}</button>
      {done && <p className="nocard"><Icon name="check" />{t('legal.req.ok').replace(' (demo)', '')}</p>}
    </form>
  );
}
