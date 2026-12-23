/** Nights without a last mosquito: the whole night, one minute, or as long as anybody likes. */
import { Rng } from '../core/rng';
import { HOUSE, roomDef, type RoomDef, type RoomId } from './house';
import type { KindId } from './kinds';
import type { Mode, Night, Plan } from './night';
import type { Depth } from './sleep';

/** Runs next to the rules and keeps sending more. */
export interface Director {
  plan: Plan;
  /** what the clock in the corner shows */
  clock: (n: Night) => string;
  /** before every step; a room = dad has just moved there */
  step: (n: Night) => RoomId | null;
}

/** One group, the company gets worse with `level`. */
export function group(level: number, rng: Rng, o: { most: number; gold: number; friends?: boolean }): KindId[] {
  const pool: KindId[] = ['komar', 'komar', 'komar'];
  if (level > 1) pool.push('rychlik');
  if (level > 3) pool.push('tygrik', 'rychlik');
  if (level > 5) pool.push('trubac');
  if (level > 6) pool.push('nindza');
  if (level > 8) pool.push('rytir', 'tygrik');
  if (level > 12) pool.push('trubac', 'nindza', 'rytir');
  const size = Math.min(o.most, 2 + Math.floor(level / 3));
  const out = Array.from({ length: size }, () => rng.pick(pool));
  if (level % o.gold === Math.min(2, o.gold - 1)) out.push('zlatak');
  if (o.friends && level % 7 === 5) out.push('svetluska');
  return out;
}

// ---------------------------------------------------------------- till the morning

/** seconds of one hour of the night */
export const HOUR = 40;
export const NIGHT_MIN = 8 * 60;
/** minutes since ten in the evening */
export const minutesOf = (n: Night): number => Math.min(NIGHT_MIN, Math.floor((n.time / HOUR) * 60));
export const clockText = (min: number): string => `${(22 + Math.floor(min / 60)) % 24}:${String(Math.floor(min % 60)).padStart(2, '0')}`;

/** Where dad walks in his sleep: four rooms, two hours in each. */
export function walk(open: readonly RoomId[], rng: Rng): RoomId[] {
  const list = [...open];
  const out: RoomId[] = [];
  let last: RoomId | null = null;
  while (out.length < 4) {
    const pool: RoomId[] = list.filter((r) => r !== last && (list.length < 4 || !out.includes(r)));
    last = rng.pick(pool.length ? pool : list);
    out.push(last);
  }
  return out;
}

export function tillMorning(rooms: readonly RoomId[], depth: Depth, seed = (Math.random() * 2 ** 32) >>> 0): Director {
  const rng = new Rng(seed);
  let level = 0;
  let part = 0;
  const plan: Plan = { mode: 'rano', depth, waves: [], keep: 1, bold: 1, speed: 0.88, patience: 1.1, ear: 0.85, snore: 0.5, rush: roomDef(rooms[0]!).rush, seed };
  return {
    plan,
    clock: (n) => clockText(minutesOf(n)),
    step: (n) => {
      const min = minutesOf(n);
      const u = min / NIGHT_MIN;
      plan.speed = 0.88 + 0.5 * u;
      plan.patience = 1.1 - 0.8 * u;
      plan.bold = u < 0.1 ? 1 : u < 0.36 ? 2 : u < 0.7 ? 3 : 4;
      plan.keep = 1 + Math.floor(u * 4);
      n.sleep.ear = 0.85 + 1.05 * u;
      n.sleep.share = 0.5 - 0.17 * u;
      if (min >= NIGHT_MIN) n.win();
      while (!n.over && n.coming < 2) n.add([group(level++, rng, { most: 3 + Math.round(u * 6), gold: 5, friends: true })]);
      const now = Math.min(rooms.length - 1, Math.floor(min / 120));
      if (now === part || n.over || n.sleep.state !== 'sleep') return null;
      part = now;
      plan.rush = roomDef(rooms[now]!).rush;
      return rooms[now]!;
    },
  };
}

// ---------------------------------------------------------------- sixty seconds

export const MINUTE = 60;
export function minute(room: RoomDef, seed = (Math.random() * 2 ** 32) >>> 0): Director {
  const rng = new Rng(seed);
  let level = 4;
  const plan: Plan = { mode: 'minuta', depth: 'spunty', waves: [], keep: 4, bold: 0, speed: 1.05, patience: 2, rush: room.rush, time: MINUTE, seed };
  return {
    plan,
    clock: (n) => String(Math.ceil(n.left)),
    step: (n) => {
      while (n.coming < 2) n.add([group(level++, rng, { most: 6, gold: 4 })]);
      return null;
    },
  };
}

// ---------------------------------------------------------------- the smallest ones

export function calm(room: RoomDef, seed = (Math.random() * 2 ** 32) >>> 0): Director {
  const rng = new Rng(seed);
  let level = 0;
  const plan: Plan = { mode: 'pohoda', depth: 'spunty', waves: [], keep: 1, bold: 1, speed: 0.68, patience: 1.8, rush: room.rush, reach: 1.45, seed };
  return {
    plan,
    clock: () => '',
    step: (n) => {
      // colours come sooner, trouble never
      while (n.coming < 2) n.add([Array.from({ length: 2 + (level > 2 ? 1 : 0) + (level > 7 ? 1 : 0) }, () => rng.pick<KindId>(level < 2 ? ['komar'] : level < 5 ? ['komar', 'komar', 'tygrik'] : ['komar', 'komar', 'tygrik', 'rytir', 'trubac'])).concat(level++ % 3 === 2 ? ['zlatak'] : [])]);
      return null;
    },
  };
}

export const MODES: Record<Exclude<Mode, 'dum'>, { name: string; line: string }> = {
  rano: { name: 'Do rána', line: 'Od deseti do šesti. A táta je náměsíčný.' },
  minuta: { name: 'Minutovka', line: 'Šedesát vteřin. Táta má špunty, tak do nich!' },
  pohoda: { name: 'Pohoda', line: 'Bez spěchu a bez prohry. Pro nejmenší i pro unavené.' },
};
export const ALL_ROOMS: readonly RoomId[] = HOUSE.map((r) => r.id);
