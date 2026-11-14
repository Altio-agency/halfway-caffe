'use client';

import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const isIOS = () => typeof navigator !== 'undefined'
  && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/**
 * Behaviour every modal needs: Escape closes it, Tab stays inside, the page behind does not scroll (including on iOS Safari,
 * where overflow:hidden on body is not enough), and focus goes back to the button that opened it.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, onClose: () => void, active = true, trap = true) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!active) return;
    const root = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    const body = document.body;
    const y = window.scrollY;
    const prev = { position: body.style.position, top: body.style.top, width: body.style.width, overflow: body.style.overflow };
    if (isIOS()) { body.style.position = 'fixed'; body.style.top = `-${y}px`; body.style.width = '100%'; }
    body.style.overflow = 'hidden';

    const items = () => Array.from(root?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter((el) => el.getClientRects().length > 0);
    if (trap && root && !root.contains(document.activeElement)) (items()[0] ?? root).focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { close.current(); return; }
      if (!trap || e.key !== 'Tab' || !root) return;
      const f = items();
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      Object.assign(body.style, prev);
      if (isIOS()) window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [active, ref, trap]);
}
