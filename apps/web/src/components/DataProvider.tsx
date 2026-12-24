'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { setCafeOffset } from '@/lib/format';
import { menu as bakedMenu, categories as bakedCats, sizes as bakedSizes, milks as bakedMilks, extras as bakedExtras, lunchCombo, sandwichOfDay, type MenuItem } from '@/data/menu';
import { beans as bakedBeans, type Bean } from '@/data/beans';
import { cuppings as bakedCup, type Cupping } from '@/data/cuppings';
import { faq as bakedFaq, posts as bakedPosts, type Post } from '@/data/content';
import { brand, hours as bakedHours, lunch as bakedLunch, deliveryZones } from '@/data/config';
import type { LText } from '@/i18n';

export interface Choice { id: string; name: LText; delta: number }
export interface FaqItem { g: string; q: LText; a: LText }
export interface Site {
  business: { utcOffset?: number; name: string; address: string; phone: string; whatsapp: string; email: string; timezone: string; socials: { instagram: string; facebook: string; tiktok: string }; nextRoast: LText };
  hours: { days: Record<string, [string, string]>; lunch: { from: string; to: string; cutoff: string } };
  ordering: { pickup: boolean; delivery: boolean; table: boolean; whatsapp: boolean; holdMinutes: number; slotMinutes: number; leadMinutes: number; tableBooking: { maxPerSlot: number; minGuests: number; maxGuests: number; durationMin: number } };
  today: { sandwichOfDay: string; combo: { price: number; saves: number }; kitchen: 'accepting' | 'busy' | 'paused'; busyMinutes: number; espresso: LText };
  zones: Array<{ id: string; name: LText; fee: number; min: number }>;
  brand?: { accent: string; ink: string; page: string; languages: string[]; defaultLang: string };
}
export type LiveCupping = Cupping & { startsAt?: string; date?: string };
export interface Live {
  menu: MenuItem[]; categories: Array<{ id: string; name: LText }>; sizes: Choice[]; milks: Choice[]; extras: Choice[];
  beans: Bean[]; cuppings: LiveCupping[]; posts: Post[]; faq: FaqItem[]; site: Site; live: boolean;
}

const bakedSite: Site = {
  business: { name: brand.name, address: brand.address, phone: brand.phone, whatsapp: brand.whatsapp, email: brand.email, timezone: brand.timezone, socials: brand.social, nextRoast: { en: 'Tue 07:00, batch 32', fr: 'Mar 07h00, lot 32', ar: 'الثلاثاء 07:00، الدفعة 32' } },
  hours: { days: Object.fromEntries(Object.entries(bakedHours).map(([k, v]) => [k, v])), lunch: bakedLunch },
  ordering: { pickup: true, delivery: true, table: true, whatsapp: true, holdMinutes: 15, slotMinutes: 10, leadMinutes: 8, tableBooking: { maxPerSlot: 3, minGuests: 6, maxGuests: 14, durationMin: 90 } },
  today: { sandwichOfDay, combo: { price: lunchCombo.price, saves: lunchCombo.saves }, kitchen: 'accepting', busyMinutes: 10, espresso: { en: 'Ethiopia Guji, washed', fr: 'Éthiopie Guji, lavé', ar: 'إثيوبيا غوجي، مغسول' } },
  zones: deliveryZones.map((z) => ({ id: z.id, name: z.name, fee: z.fee, min: z.min })),
};

/** What the site renders at build time (SEO) and when the API is unreachable. Live data replaces it after load. */
export const baked: Live = {
  menu: bakedMenu, categories: bakedCats, sizes: bakedSizes, milks: bakedMilks, extras: bakedExtras, beans: bakedBeans, cuppings: bakedCup, posts: bakedPosts, faq: bakedFaq as FaqItem[], site: bakedSite, live: false,
};

const Ctx = createContext<Live>(baked);
export const useLive = () => useContext(Ctx);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Live>(baked);
  useEffect(() => {
    let dead = false;
    (async () => {
      const [m, b, c, j, f, s] = await Promise.allSettled([
        api.get<{ categories: Live['categories']; items: MenuItem[]; sizes: Choice[]; milks: Choice[]; extras: Choice[]; today: Site['today'] }>('/menu'),
        api.get<Bean[]>('/beans'), api.get<LiveCupping[]>('/cuppings'), api.get<Post[]>('/journal'), api.get<FaqItem[]>('/faq'), api.get<Site>('/site'),
      ]);
      if (dead) return;
      setData((d) => {
        const n = { ...d, live: [m, b, c, j, f, s].some((x) => x.status === 'fulfilled') };
        if (m.status === 'fulfilled') { n.menu = m.value.items; n.categories = m.value.categories; n.sizes = m.value.sizes; n.milks = m.value.milks; n.extras = m.value.extras; n.site = { ...n.site, today: { ...n.site.today, ...m.value.today } }; }
        if (b.status === 'fulfilled') n.beans = b.value;
        if (c.status === 'fulfilled') n.cuppings = c.value;
        if (j.status === 'fulfilled') n.posts = j.value;
        if (f.status === 'fulfilled') n.faq = f.value;
        if (s.status === 'fulfilled') setCafeOffset(s.value.business.utcOffset);
        if (s.status === 'fulfilled') n.site = { ...s.value, business: { ...s.value.business, phone: brand.phone, whatsapp: brand.whatsapp, email: brand.email }, today: { ...s.value.today, ...(m.status === 'fulfilled' ? m.value.today : {}) } };
        return n;
      });
    })();
    return () => { dead = true; };
  }, []);
  // Brand colours chosen in the admin apply to the whole site.
  useEffect(() => {
    const b = (data.site as Site & { brand?: { accent?: string; ink?: string; page?: string } }).brand;
    if (!b || !data.live) return;
    const r = document.documentElement.style;
    if (b.accent) r.setProperty('--accent', b.accent);
    if (b.ink) r.setProperty('--ink', b.ink);
    if (b.page) r.setProperty('--page', b.page);
  }, [data]);
  return <Ctx.Provider value={useMemo(() => data, [data])}>{children}</Ctx.Provider>;
}

/** Look-ups used all over the components. */
export const itemBySlug = (l: Live, id: string) => l.menu.find((m) => m.id === id);
