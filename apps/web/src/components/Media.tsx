import images from '@/data/images.json';
import { API_BASE } from '@/lib/api';

type Manifest = Record<string, { widths: number[]; w: number; h: number; blur: string; alt: string; source: string }>;
const M = images as Manifest;

export type PhotoName = keyof typeof images;

/** Responsive WebP photo. Every photo is a free-licence image converted by scripts/optimize-images.mjs. */
export function Media({
  name, sizes = '(max-width: 720px) 100vw, 50vw', priority = false, alt, className = '', fit = 'cover', position, style,
}: {
  name: PhotoName | string; sizes?: string; priority?: boolean; alt?: string; className?: string; fit?: 'cover' | 'contain'; position?: string; style?: React.CSSProperties;
}) {
  if (name.startsWith('u:')) {
    const id = name.slice(2);
    const w = [480, 960, 1440];
    return (
      <div className={`media ${className}`} style={{ aspectRatio: '4 / 3', ...style }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${API_BASE}/uploads/${id}-960.webp`} srcSet={w.map((x) => `${API_BASE}/uploads/${id}-${x}.webp ${x}w`).join(', ')} sizes={sizes} alt={alt ?? ''} loading={priority ? 'eager' : 'lazy'} decoding="async" style={{ objectFit: fit, objectPosition: position }} />
      </div>
    );
  }
  const m = M[name];
  if (!m) return <div className={`media ${className}`} role="img" aria-label={alt ?? ''} style={style} />;
  const srcSet = m.widths.map((w) => `/images/${name}-${w}.webp ${w}w`).join(', ');
  const mid = m.widths.includes(1200) ? 1200 : m.widths[m.widths.length - 1];
  return (
    <div className={`media media--blur ${className}`} style={{ backgroundImage: `url(${m.blur})`, aspectRatio: `${m.w} / ${m.h}`, ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/images/${name}-${mid}.webp`} srcSet={srcSet} sizes={sizes} width={m.w} height={m.h} alt={alt ?? m.alt}
        loading={priority ? 'eager' : 'lazy'} decoding={priority ? 'sync' : 'async'} {...(priority ? { fetchPriority: 'high' as const } : {})}
        style={{ objectFit: fit, objectPosition: position }}
      />
    </div>
  );
}
