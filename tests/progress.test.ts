import { describe, expect, it } from 'vitest';
import { defaultSave, fromOld, mergeDefaults } from '../src/core/storage';
import { HOUSE } from '../src/game/house';
import { Night, type Plan } from '../src/game/night';
import { bits, CLEAN, firstOf, goalsOf, keyOf, next, nightOpen, NOBITE, NOPEEK, opened, owned, rank, roomOpen, starsAll, type Stars } from '../src/game/progress';
import { earned, STICKERS } from '../src/game/stickers';
import { SWATTERS } from '../src/game/swatters';
import { ROOMS } from '../src/scene/rooms';
import { SHEET } from '../src/ui/sheet';
import { WIDE } from './bot';

const upTo = (n: number, mask = CLEAN): Stars => Object.fromEntries(HOUSE.flatMap((r) => r.nights.map((_, i) => keyOf(r.id, i))).slice(0, n).map((k) => [k, mask]));
const plan = (o: Partial<Plan> = {}): Plan => ({ mode: 'dum', depth: 'normal', waves: [['komar']], ...o });
const night = (o: Partial<Plan> = {}) => new Night(ROOMS.kuchyn!(WIDE), plan(o));

describe('postup domem', () => {
  it('na začátku je otevřená jen první noc v kuchyni', () => {
    expect(next({})).toEqual({ room: 'kuchyn', night: 0 });
    expect(nightOpen({}, 'kuchyn', 0)).toBe(true);
    expect(nightOpen({}, 'kuchyn', 1)).toBe(false);
    expect(roomOpen({}, 'obyvak')).toBe(false);
  });
  it('další pokoj se otevře po třech nocích, ale cesta vede nejdřív k bossovi', () => {
    const s = upTo(3);
    expect(roomOpen(s, 'obyvak')).toBe(true);
    expect(nightOpen(s, 'obyvak', 0)).toBe(true);
    expect(next(s)).toEqual({ room: 'kuchyn', night: 3 });
    expect(firstOf(s, HOUSE[0]!)).toBe(3);
  });
  it('po třiceti nocích už není kam', () => {
    expect(next(upTo(30))).toBeNull();
    expect(starsAll(upTo(30, 7))).toBe(90);
  });
  it('hvězdy: hotovo, bez štípnutí, bez otevřeného oka', () => {
    const n = night();
    n.over = 'won';
    expect(goalsOf(n)).toBe(CLEAN | NOBITE | NOPEEK);
    n.score.bites = 1;
    expect(bits(goalsOf(n))).toBe(2);
    n.sleep.peeks = 1;
    expect(goalsOf(n)).toBe(CLEAN);
    n.over = 'lost';
    expect(goalsOf(n)).toBe(0);
  });
  it('plácačky se otevírají za hvězdy a na poslední stačí 75', () => {
    expect(owned(0).map((s) => s.id)).toEqual(['placacka']);
    expect(owned(90)).toHaveLength(SWATTERS.length);
    expect(opened(3, 9).map((s) => s.id)).toEqual(['noviny', 'varecka']);
  });
  it('hodnosti', () => {
    expect(rank(0).name).toBe('Nováček');
    expect(rank(100).name).toBe('Lovec komárů');
    expect(rank(1e6).next).toBeNull();
  });
});

describe('samolepky', () => {
  const totals = { hits: 1, kinds: {}, gifts: [], stars: 0 };
  it('každá má obrázek a vlastní jméno', () => {
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length);
    expect(new Set(STICKERS.map((s) => s.name)).size).toBe(STICKERS.length);
    expect(new Set(STICKERS.map((s) => s.icon)).size).toBe(STICKERS.length);
    for (const s of STICKERS) expect(SHEET).toContain(s.icon);
  });
  it('socha se počítá, až když táta oko zase zavře', () => {
    const n = night();
    n.sleep.level = 80;
    n.step(1 / 60);
    expect(n.sleep.state).toBe('peek');
    expect(earned({ night: n, mode: 'dum', hands: 1 }, totals)).not.toContain('socha');
    for (let i = 0; i < 200; i++) n.step(1 / 60);
    expect(earned({ night: n, mode: 'dum', hands: 1 }, totals)).toContain('socha');
  });
  it('vítězné samolepky chtějí vítězství', () => {
    const n = night({ depth: 'oko' });
    n.score.hits = 12;
    const now = { night: n, mode: 'dum' as const, hands: 2 };
    expect(earned(now, totals)).toEqual(['prvni']);
    n.over = 'won';
    expect(earned(now, totals)).toEqual(expect.arrayContaining(['presne', 'oko', 'dvojka']));
  });
});

describe('ukládání', () => {
  it('rozbitá data spadnou zpátky na výchozí', () => {
    const d = defaultSave();
    expect(mergeDefaults(d.stats, 'nesmysl')).toEqual(d.stats);
    expect(mergeDefaults(d.stats, { hits: 7, nights: null })).toEqual({ ...d.stats, hits: 7 });
    expect(mergeDefaults(d.seen, {})).toEqual([]);
    expect(mergeDefaults(d.stars, { 'kuchyn-0': 7 }, 'stars')).toEqual({ 'kuchyn-0': 7 });
  });
  it('ze staré verze zůstanou jen zaplácnutí komáři', () => {
    expect(fromOld({ stats: { totalKills: 321, kindKills: { common: 200, tiger: 21, queen: 3 } } })).toEqual({ hits: 321, kinds: { komar: 200, tygrik: 21 } });
    expect(fromOld(undefined)).toEqual({ hits: 0, kinds: {} });
  });
});

describe('kdo tátu vzbudil', () => {
  it('viník je ten nejhlasitější', () => {
    const n = night();
    for (let i = 0; i < 60; i++) n.step(1 / 60);
    const [x, y, z] = [n.place.size.eye[0], n.place.size.eye[1], n.place.size.eye[2]];
    void x;
    const pot = n.place.things.find((t) => t.id === 'hrnec')!;
    const c = 'ball' in pot.shapes[0]! ? pot.shapes[0].ball : pot.shapes[0]!.box;
    const l = Math.hypot(c[0] - x, c[1] - y, c[2] - z);
    n.sleep.phase = 0.9;
    n.slap(0, { from: [x, y, z], dir: [(c[0] - x) / l, (c[1] - y) / l, (c[2] - z) / l] });
    expect(n.culprit).toBe('#hrnec');
    expect(n.score.knocks).toEqual(['hrnec']);
  });
});
