/** Everything the game remembers (`g92:komari:*`). Loaded data are laid over the defaults, so a broken piece never hurts. */
import type { GiftId } from '../game/gifts';
import type { RoomId } from '../game/house';
import { KINDS, type KindId } from '../game/kinds';
import { starsAll, type At, type Stars } from '../game/progress';
import type { Depth } from '../game/sleep';
import type { SwatterId } from '../game/swatters';
import { createStore, type Store } from '../kit/store';

export interface SaveData {
  /** goals done, bits (see progress.ts), by `pokoj-noc` */
  stars: Stars;
  /** most points, by `pokoj-noc` */
  best: Record<string, number>;
  /** how many of each kind have been slapped */
  kinds: Partial<Record<KindId, number>>;
  /** day of every sticker */
  stickers: Record<string, string>;
  gifts: GiftId[];
  stats: { hits: number; nights: number; best: number; bites: number; knocks: number };
  /** Do rána in minutes since ten in the evening, Minutovka by rooms, Pohoda in one go */
  records: { rano: number; ranoHits: number; pohoda: number };
  minuta: Record<string, number>;
  swatter: SwatterId;
  last: At;
  prefs: { depth: Depth; tips: boolean };
  /** tips, villains and news already shown */
  seen: string[];
}

export const defaultSave = (): SaveData => ({
  stars: {},
  best: {},
  kinds: {},
  stickers: {},
  gifts: [],
  stats: { hits: 0, nights: 0, best: 0, bites: 0, knocks: 0 },
  records: { rano: 0, ranoHits: 0, pohoda: 0 },
  minuta: {},
  swatter: 'placacka',
  last: { room: 'kuchyn', night: 0 },
  prefs: { depth: 'normal', tips: true },
  seen: [],
});

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** objects with free keys: taken as they are */
const FREE = new Set(['stars', 'best', 'kinds', 'stickers', 'minuta']);

export function mergeDefaults<T>(base: T, src: unknown, key = ''): T {
  if (Array.isArray(base)) return (Array.isArray(src) ? src : base) as T;
  if (isObj(base)) {
    if (!isObj(src)) return base;
    if (FREE.has(key)) return src as T;
    const out: Record<string, unknown> = { ...base };
    for (const k of Object.keys(base)) if (k in src) out[k] = mergeDefaults((base as Record<string, unknown>)[k], src[k], k);
    return out as T;
  }
  return (typeof src === typeof base && src !== null && src !== undefined ? src : base) as T;
}

/** The previous version knew other rules, only the number of mosquitoes still means something. */
export function fromOld(old: unknown): { hits: number; kinds: SaveData['kinds'] } {
  const kinds: SaveData['kinds'] = {};
  if (!isObj(old) || !isObj(old.stats)) return { hits: 0, kinds };
  const n = (v: unknown): number => Math.max(0, Math.round(Number(v) || 0));
  const map: Record<string, KindId> = { common: 'komar', fast: 'rychlik', tiger: 'tygrik', ninja: 'nindza', golden: 'zlatak' };
  if (isObj(old.stats.kindKills)) for (const [k, id] of Object.entries(map)) if (n(old.stats.kindKills[k])) kinds[id] = n(old.stats.kindKills[k]);
  return { hits: n(old.stats.totalKills), kinds };
}

type Keys = keyof SaveData;

export class Save {
  data: SaveData;
  private store: Store<SaveData & Record<string, unknown>>;

  constructor() {
    this.store = createStore<SaveData & Record<string, unknown>>('komari', {
      version: 3,
      defaults: defaultSave() as SaveData & Record<string, unknown>,
      migrate: (from, api) => {
        if (from >= 3) return;
        const { hits, kinds } = fromOld(api.legacyJSON('g92:komari:save'));
        api.set('stats', { ...defaultSave().stats, hits } as never);
        api.set('kinds', kinds as never);
        for (const k of ['g92:komari:save', 'komari_bestScore', 'komari_swatter']) api.removeLegacy(k);
      },
    });
    const d = defaultSave();
    for (const k of Object.keys(d) as Keys[]) (d as unknown as Record<string, unknown>)[k] = mergeDefaults(d[k], this.store.get(k), k);
    for (const id of Object.keys(d.kinds)) if (!(id in KINDS)) delete d.kinds[id as KindId];
    this.data = d;
  }

  commit(...keys: Keys[]): void {
    const list = keys.length ? keys : (Object.keys(this.data) as Keys[]);
    for (const k of list) this.store.set(k, this.data[k] as never);
  }

  update<K extends Keys>(key: K, fn: (v: SaveData[K]) => void): void {
    fn(this.data[key]);
    this.commit(key);
  }

  get stars(): number {
    return starsAll(this.data.stars);
  }

  knows(id: string): boolean {
    return this.data.seen.includes(id);
  }

  learn(id: string): void {
    if (!this.knows(id)) this.update('seen', (v) => v.push(id));
  }

  /** True the first time it is asked about `id`. */
  firstTime(id: string): boolean {
    if (this.knows(id)) return false;
    this.learn(id);
    return true;
  }

  minuteBest(room: RoomId): number {
    return this.data.minuta[room] ?? 0;
  }

  resetAll(): void {
    this.data = defaultSave();
    this.commit();
  }
}
