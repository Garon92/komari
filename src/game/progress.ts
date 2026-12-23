/** What has been done in the house: stars, open rooms, the next night, the rank. */
import type { Night } from './night';
import { HOUSE, type NightDef, type RoomDef, type RoomId } from './house';
import { SWATTERS, type Swatter } from './swatters';

/** the three goals of every night, bits of one number */
export const CLEAN = 1;
export const NOBITE = 2;
export const NOPEEK = 4;
export const GOALS = [CLEAN, NOBITE, NOPEEK] as const;

export type Stars = Record<string, number>;
export interface At {
  room: RoomId;
  night: number;
}

export const keyOf = (room: string, night: number): string => `${room}-${night}`;
export const bits = (m: number): number => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1);
export const ALL_STARS = HOUSE.length * 15;

export const maskOf = (s: Stars, room: string, night: number): number => s[keyOf(room, night)] ?? 0;
export const won = (s: Stars, room: string, night: number): boolean => (maskOf(s, room, night) & CLEAN) > 0;
export const nightsWon = (s: Stars, r: RoomDef): number => r.nights.filter((_, i) => won(s, r.id, i)).length;
export const starsIn = (s: Stars, r: RoomDef): number => r.nights.reduce((n, _, i) => n + bits(maskOf(s, r.id, i)), 0);
export const starsAll = (s: Stars): number => HOUSE.reduce((n, r) => n + starsIn(s, r), 0);

/** The next room opens after three nights in the one before. */
export const NEEDED = 3;
export const roomOpen = (s: Stars, room: string): boolean => {
  const i = HOUSE.findIndex((r) => r.id === room);
  return i <= 0 ? i === 0 : nightsWon(s, HOUSE[i - 1]!) >= NEEDED;
};
export const nightOpen = (s: Stars, room: string, night: number): boolean => roomOpen(s, room) && (night === 0 || won(s, room, night - 1) || won(s, room, night));

/** First night in this room that is open and not done yet, or the last one. */
export function firstOf(s: Stars, r: RoomDef): number {
  const i = r.nights.findIndex((_, n) => !won(s, r.id, n));
  return i < 0 ? r.nights.length - 1 : i;
}

/** Where to go on: the first unfinished night of the house in order, nothing once all are done. */
export function next(s: Stars): At | null {
  for (const r of HOUSE) {
    if (!roomOpen(s, r.id)) return null;
    for (let i = 0; i < r.nights.length; i++) if (!won(s, r.id, i)) return { room: r.id, night: i };
  }
  return null;
}

export const isBoss = (d: NightDef): boolean => !!d.boss;

/** What the night just played is worth. */
export function goalsOf(n: Night): number {
  if (n.over !== 'won') return 0;
  return CLEAN | (n.score.bites ? 0 : NOBITE) | (n.sleep.peeks ? 0 : NOPEEK);
}

export const owned = (stars: number): Swatter[] => SWATTERS.filter((x) => x.stars <= stars);
/** Swatters that opened between two numbers of stars. */
export const opened = (before: number, after: number): Swatter[] => SWATTERS.filter((x) => x.stars > before && x.stars <= after);

export const RANKS: readonly { from: number; name: string }[] = [
  { from: 0, name: 'Nováček' },
  { from: 25, name: 'Plácal' },
  { from: 100, name: 'Lovec komárů' },
  { from: 250, name: 'Postrach komárů' },
  { from: 500, name: 'Mistr plácačky' },
  { from: 1000, name: 'Legenda' },
  { from: 2500, name: 'Komáří noční můra' },
];
export function rank(hits: number): { name: string; next: { from: number; name: string } | null; k: number } {
  let i = 0;
  while (i + 1 < RANKS.length && hits >= RANKS[i + 1]!.from) i++;
  const n = RANKS[i + 1] ?? null;
  return { name: RANKS[i]!.name, next: n, k: n ? (hits - RANKS[i]!.from) / (n.from - RANKS[i]!.from) : 1 };
}
