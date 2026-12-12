/**
 * Seasonal decoration layers. A season is a separate, purely decorative layer over the
 * page background: it never changes the theme, palette, cards or controls, and the user
 * can switch seasonal decorations off in the profile.
 *
 * To add another season, append an entry with its date window and render its layer in
 * `components/layout/SeasonalLayer.tsx`.
 */
export const SEASONS = [
  // Warm string lights from 1 December to 14 January (Orthodox New Year included).
  { id: "garland", label: "Новогодняя гирлянда", from: [12, 1], to: [1, 14] },
] as const satisfies readonly {
  id: string;
  label: string;
  from: readonly [number, number];
  to: readonly [number, number];
}[];

export type SeasonId = (typeof SEASONS)[number]["id"];

/** [month, day] → comparable number, e.g. 1 December → 1201. */
const key = ([m, d]: readonly [number, number]) => m * 100 + d;

/** The season whose date window contains `date` (local time), if any. */
export function seasonFor(date: Date): SeasonId | null {
  const today = key([date.getMonth() + 1, date.getDate()]);
  for (const s of SEASONS) {
    const from = key(s.from);
    const to = key(s.to);
    // A window may wrap over New Year (from > to).
    const inside =
      from <= to ? today >= from && today <= to : today >= from || today <= to;
    if (inside) return s.id;
  }
  return null;
}
