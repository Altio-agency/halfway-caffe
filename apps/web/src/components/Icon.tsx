import type { SVGProps } from 'react';

const P: Record<string, React.ReactNode> = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  bag: <><path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6a3 3 0 016 0v2" /></>,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  table: <><path d="M4 9h16M6 9v10M18 9v10M3 9l1.5-4h15L21 9" /></>,
  whatsapp: <><path d="M4 20l1.3-4.2A8 8 0 1112 20a8 8 0 01-3.6-.9L4 20z" /><path d="M9 9.2c.3 2.3 2.5 4.5 5 5.4l1.3-1.2-1.8-1-.8.7a4 4 0 01-1.8-1.8l.7-.8-1-1.8L9 9.2z" /></>,
  instagram: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17" cy="7" r=".6" /></>,
  facebook: <path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" />,
  tiktok: <path d="M14 4v10.5a3.5 3.5 0 11-3.5-3.5M14 4c.3 2.3 1.8 3.8 4 4" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 7l8 6 8-6" /></>,
  pin: <><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>,
  chevron: <path d="M9 6l6 6-6 6" />,
  chevdown: <path d="M6 9l6 6 6-6" />,
  star: <path d="M12 3l2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L12 16.6 6.5 19.7l1.3-6.1L3.2 9.4l6.2-.7L12 3z" />,
  leaf: <path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l7-7" />,
  wifi: <><path d="M3 9a14 14 0 0118 0M6 12.5a9.5 9.5 0 0112 0M9 16a5 5 0 016 0" /><circle cx="12" cy="19" r=".8" /></>,
  seat: <><path d="M6 11V6a2 2 0 012-2h8a2 2 0 012 2v5" /><path d="M4 11h16v4H4zM7 15v5M17 15v5" /></>,
  qr: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h0" /></>,
  refresh: <><path d="M20 12a8 8 0 10-2.3 5.7" /><path d="M20 5v5h-5" /></>,
  gift: <><rect x="3.5" y="9" width="17" height="11" rx="2" /><path d="M3 9h18v3H3zM12 9v11M12 9S10 4 7.5 5.5 9 9 12 9zm0 0s2-5 4.5-3.5S15 9 12 9z" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  cup: <><path d="M5 9h12v5a5 5 0 01-5 5h-2a5 5 0 01-5-5V9z" /><path d="M17 10h1.5a2.5 2.5 0 010 5H17M9 3c-1 1 1 2 0 3M13 3c-1 1 1 2 0 3" /></>,
  bean: <><path d="M6 17C3 13 4 6 12 4c6 2 9 8 4 14-3 3-7 2-10-1z" /><path d="M7 15c3-1 5-4 6-9" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  map: <path d="M9 4l-5 2v14l5-2 6 2 5-2V4l-5 2-6-2zM9 4v14M15 6v14" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h0" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2.5" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
  share: <><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.2 11l7.6-4M8.2 13l7.6 4" /></>,
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  warning: <><path d="M12 4l9.5 16h-19L12 4z" /><path d="M12 10v4.5M12 17.5h0" /></>,
  bolt: <path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z" />,
  heart: <path d="M12 20s-8-4.7-8-10.5A4.5 4.5 0 0112 7a4.5 4.5 0 018 2.5C20 15.3 12 20 12 20z" />,
  trash: <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6" />,
  print: <><path d="M7 9V4h10v5M7 17H5a2 2 0 01-2-2v-4a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2h-2" /><rect x="7" y="14" width="10" height="6" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
};

export type IconName = keyof typeof P;

export function Icon({ name, className = '', ...rest }: { name: IconName; className?: string } & SVGProps<SVGSVGElement>) {
  return (
    <svg className={`ico ico--${name} ${className}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...rest}>
      {P[name]}
    </svg>
  );
}

/** The half-circle brand mark. */
export function Mark({ className = '' }: { className?: string }) {
  return <span className={`logo__mark ${className}`} aria-hidden="true" />;
}

/** 8-point star used in the footer and the club card. */
export function Star8({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="currentColor">
        <rect x="30" y="30" width="40" height="40" rx="4" />
        <rect x="30" y="30" width="40" height="40" rx="4" transform="rotate(45 50 50)" />
        <circle cx="50" cy="50" r="9" fill="var(--ink)" />
      </g>
    </svg>
  );
}
