'use client';

import Link from 'next/link';
import { useI18n } from './AppProviders';

/** Locale-aware internal link: <LocLink href="/menu"> becomes /en/menu/ (or /fr, /ar). */
export function LocLink({ href, ...rest }: Omit<React.ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const { locale } = useI18n();
  const isExternal = /^(https?:|mailto:|tel:|#)/.test(href);
  const to = isExternal ? href : `/${locale}${href === '/' ? '' : href}${href.includes('?') || href.includes('#') ? '' : '/'}`;
  return <Link href={to} {...rest} />;
}

export function hrefFor(locale: string, href: string) {
  return `/${locale}${href === '/' ? '' : href}/`.replace(/\/\/$/, '/');
}
