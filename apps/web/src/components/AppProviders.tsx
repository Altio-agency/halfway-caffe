'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { L as pick, makeT, type LText, type Locale, type TFn } from '@/i18n';
import { money as fmtMoney } from '@/lib/format';
import { Icon } from './Icon';

interface I18nCtx { locale: Locale; t: TFn; L: (v: LText | string) => string; money: (n: number) => string }
interface UICtx {
  bagOpen: boolean; openBag: () => void; closeBag: () => void;
  navOpen: boolean; setNavOpen: (v: boolean) => void;
  toast: (msg: string) => void;
}
const I18n = createContext<I18nCtx | null>(null);
const UI = createContext<UICtx | null>(null);

export const useI18n = () => { const c = useContext(I18n); if (!c) throw new Error('I18nProvider missing'); return c; };
export const useUI = () => { const c = useContext(UI); if (!c) throw new Error('UI provider missing'); return c; };

export function AppProviders({ locale, flat, children }: { locale: Locale; flat: Record<string, string>; children: React.ReactNode }) {
  const i18n = useMemo<I18nCtx>(() => ({
    locale, t: makeT(flat), L: (v) => pick(v, locale), money: (n) => fmtMoney(n, locale),
  }), [locale, flat]);

  const [bagOpen, setBagOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: number; msg: string }>>([]);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((x) => [...x.slice(-2), { id, msg }]);
    window.setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 2600);
  }, []);

  // lock page scroll while a layer is open
  useEffect(() => {
    document.body.style.overflow = bagOpen || navOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [bagOpen, navOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setBagOpen(false); setNavOpen(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const ui = useMemo<UICtx>(() => ({
    bagOpen, openBag: () => setBagOpen(true), closeBag: () => setBagOpen(false), navOpen, setNavOpen, toast,
  }), [bagOpen, navOpen, toast]);

  return (
    <I18n.Provider value={i18n}>
      <UI.Provider value={ui}>
        {children}
        <div className="toasts" aria-live="polite" aria-atomic="true">
          {toasts.map((x) => (<div key={x.id} className="toast"><Icon name="check" />{x.msg}</div>))}
        </div>
      </UI.Provider>
    </I18n.Provider>
  );
}
