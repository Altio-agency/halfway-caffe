'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { admin, ApiError, setCsrf } from '@/lib/api';
import { Media } from '@/components/Media';
import { Mark } from '@/components/Icon';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [code, setCode] = useState('');
  const [ticket, setTicket] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);

  const done = (r: { csrf: string }) => { setCsrf(r.csrf); router.replace('/admin/'); };
  const fail = (e: unknown) => setErr(e instanceof ApiError ? e.message : 'Cannot reach the server');

  return (
    <div className="login">
      <div className="login__art"><Media name="interior-night" sizes="50vw" priority /><h1>Run the bar<br />from your pocket.</h1><p style={{ position: 'relative', color: '#d9ccbb', marginTop: 12 }}>Orders, menu, stock and members in one place.</p></div>
      <div className="login__form">
        <form noValidate onSubmit={async (e) => {
          e.preventDefault(); setErr(''); setBusy(true);
          try {
            if (!ticket) {
              const r = await admin.post<{ needTotp?: boolean; ticket?: string; csrf?: string }>('/auth/login', { email, password });
              if (r.needTotp && r.ticket) setTicket(r.ticket); else done(r as { csrf: string });
            } else { done(await admin.post<{ csrf: string }>('/auth/totp', { ticket, code })); }
          } catch (x) { fail(x); } finally { setBusy(false); }
        }}>
          <div className="logo" style={{ fontSize: 28 }}><Mark />halfway</div>
          <div><h2 className="h3">{ticket ? 'Two-step check' : 'Sign in'}</h2><p className="muted" style={{ marginTop: 4 }}>{ticket ? 'Open your authenticator app and enter the 6-digit code.' : 'Use the email and password you were given.'}</p></div>
          {!ticket ? (
            <>
              <div className="field"><label htmlFor="e">Email</label><input id="e" className="input" type="email" autoComplete="username" value={email} onChange={(ev) => setEmail(ev.target.value)} required /></div>
              <div className="field"><label htmlFor="p">Password</label><input id="p" className="input" type="password" autoComplete="current-password" value={password} onChange={(ev) => setPassword(ev.target.value)} required /></div>
            </>
          ) : (
            <div className="field"><label htmlFor="c">6-digit code</label><input id="c" className="input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}" value={code} onChange={(ev) => setCode(ev.target.value.replace(/\D/g, ''))} autoFocus style={{ letterSpacing: '0.4em', fontSize: 22, textAlign: 'center' }} /></div>
          )}
          {err && <p className="field-error" role="alert">{err}</p>}
          <button className="btn btn--accent btn--block" type="submit" disabled={busy || (!ticket ? !email || !password : code.length !== 6)}>{busy ? 'Checking…' : ticket ? 'Verify' : 'Sign in'}</button>
          {ticket && <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setTicket(''); setCode(''); setErr(''); }}>Back</button>}
          <p className="muted" style={{ fontSize: 12.5 }}>Staff only. Too many wrong attempts lock the account for 15 minutes. This sign-in is monitored.</p>
        </form>
      </div>
    </div>
  );
}
