import { getT, type Locale } from '@/i18n';
import { LocLink } from './LocLink';

/** Page heading: breadcrumb, eyebrow, headline with one highlighted word, optional lead and right-hand slot. */
export function PageHead({ locale, trail = [], eyebrow, title, mk, lead, children, tail }: {
  locale: Locale; trail?: Array<{ href?: string; label: string }>; eyebrow?: string; title: string; mk?: string; lead?: string; children?: React.ReactNode; tail?: string;
}) {
  const t = getT(locale);
  return (
    <header className="phead">
      <div className="container">
        <nav className="crumbs" aria-label={t('header.breadcrumb')}>
          <LocLink href="/">halfway</LocLink>
          {trail.map((c, i) => (<span key={i}>/ {c.href ? <LocLink href={c.href}>{c.label}</LocLink> : <span aria-current="page">{c.label}</span>}</span>))}
        </nav>
        <div className="phead__grid">
          <div>
            {eyebrow && <p className="eyebrow" data-reveal="fade" style={{ marginBottom: 14 }}>{eyebrow}</p>}
            <h1 className="h2" data-reveal>{title}{mk && <> <span className="mk">{mk}</span></>}{tail}</h1>
            {lead && <p className="lead" data-reveal style={{ marginTop: 16, ['--d' as string]: '100ms' }}>{lead}</p>}
          </div>
          {children}
        </div>
      </div>
    </header>
  );
}
