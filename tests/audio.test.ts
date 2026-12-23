import { afterEach, describe, expect, it, vi } from 'vitest';
import { BASE, PACKS, type PackId } from '../src/audio/bank';
import { Sound, type Scene } from '../src/audio/sound';
import { BREATH, SONGS, TONIC, type SongId } from '../src/audio/songs/index';
import { GIFT_ORDER } from '../src/game/gifts';
import { HOUSE, type RoomId } from '../src/game/house';
import { BOSSES, COMMON, KINDS, type BossId } from '../src/game/kinds';
import type { Bug, Night } from '../src/game/night';
import type { Stuff } from '../src/game/place';
import { SWATTERS } from '../src/game/swatters';
import { peakOf, Rng } from '../src/kit/game/audio/dsp';
import { proofread } from '../src/kit/game/audio/score';
import type { Theatre } from '../src/scene/theatre';

const ROOMS = HOUSE.map((r) => r.id);
const bankOf = (...packs: PackId[]) => [...BASE, ...packs.flatMap((p) => PACKS[p])];
const ids = (...packs: PackId[]) => new Set(bankOf(...packs).map((d) => d.id));
const packs = (id: SongId): PackId[] => (id === 'obalka' ? [] : (BOSSES as readonly string[]).includes(id) ? ['tango', id as BossId] : [id as PackId]);
const STUFF: Stuff[] = ['air', 'wall', 'tile', 'wood', 'metal', 'glass', 'china', 'soft', 'paper', 'plant', 'water', 'skin'];
/** things in each room that can be knocked over */
const THINGS: Record<RoomId, string[]> = {
  kuchyn: ['hrnek', 'talire', 'kaktus', 'panev', 'hrnec', 'nabera', 'radio', 'sklenice', 'konvice', 'hodiny'], obyvak: ['televize', 'lod', 'pohar', 'rodina'], koupelna: ['kachna', 'kartacky', 'zrcadlo', 'sampon', 'kolinska', 'papir'],
  loznice: ['budik', 'sklenicka', 'kukacky', 'obraz'], zahrada: ['trpaslik', 'konev', 'dzban'], tabor: ['kotlik', 'kytara'],
};

const th = { onPage: () => [0.5, 0.5] } as unknown as Theatre;
const bug = (id: string, state = 'fly', n = 1): Bug => ({ id: n, kind: KINDS[id as keyof typeof KINDS], p: [0, 2, 3], v: [1, 0, 0], state, hp: KINDS[id as keyof typeof KINDS].hp, full: 0.4, seen: 1, seed: 0.3 }) as unknown as Bug;

function listen(have = ids()) {
  const s = new Sound();
  const heard = new Set<string>();
  const loop = { gain() {}, rate() {}, pan() {}, cutoff() {}, stop() {}, playing: true };
  vi.spyOn(s.engine, 'play').mockImplementation((id) => void heard.add(id));
  vi.spyOn(s.engine, 'loop').mockImplementation((id) => (heard.add(id), loop));
  vi.spyOn(s.engine, 'pack').mockResolvedValue();
  vi.spyOn(s.engine, 'load').mockResolvedValue();
  vi.spyOn(s.engine, 'has').mockImplementation((id) => have.has(id));
  vi.spyOn(s.player, 'sting').mockImplementation((_n, o) => void heard.add(o?.inst ?? 'glock'));
  const played: string[] = [];
  vi.spyOn(s.player, 'play').mockImplementation((song) => void played.push(song.id));
  return { s, heard, played };
}
const scene = (o: Partial<Scene> = {}): Scene => ({ page: 'hra', room: 'kuchyn', mode: 'dum', boss: null, covered: false, ...o });
const night = (o: Record<string, unknown> = {}): Night => ({ over: null, enemies: 3, combo: 0, rush: 0, left: 9, active: new Map(), bugs: [], sleep: { state: 'sleep', phase: 0, period: 4.8, share: 0.46, level: 0, snoring: true }, ...o }) as unknown as Night;

describe('zvuky', () => {
  afterEach(() => void vi.useRealTimers());

  it('v každém pokoji je slyšet všechno, co se tam může stát', async () => {
    for (const room of ROOMS) {
      vi.useFakeTimers();
      const boss = BOSSES[ROOMS.indexOf(room)]!;
      const have = ids(room, 'tango', boss);
      const { s, heard } = listen(have);
      s.load();
      s.scene(scene({ room, boss }));
      await vi.advanceTimersByTimeAsync(120_000);
      for (const sw of SWATTERS) for (const stuff of STUFF) for (const covered of [true, false]) s.slap({ t: 'slap', at: [0, 0, 0], out: [0, 0, 1], stuff, thing: null, hits: 1, air: stuff === 'air', by: 0, loud: 3, covered }, sw.id, 0.2);
      for (const [i, k] of COMMON.entries()) {
        const b = bug(k, 'fly', i);
        s.come(b, th);
        s.hit(b, i + 1, 0.4);
        s.sit(b, th);
        s.sing(b, true);
        s.night(night({ bugs: [b, bug(k, 'suck', 90 + i)] }), th, 0.02);
        s.sing(b, false);
      }
      for (const id of THINGS[room]) s.knock(id, 0.5);
      for (const f of ['clink', 'hurt', 'friend', 'dodge', 'shoo', 'bite'] as const) s[f](0.5);
      for (const f of ['wave', 'smack', 'stir', 'peek', 'phew', 'drop', 'wasted', 'broken'] as const) s[f]();
      for (const g of GIFT_ORDER) {
        s.take(g);
        s.gone(g);
      }
      s.rush(room, true);
      s.rush(room, false);
      s.combo(5);
      s.combo(10);
      s.multi(3);
      s.boss(boss);
      const b = bug(boss);
      s.sing(b, true);
      s.night(night({ bugs: [b], sleep: { state: 'sleep', phase: 0.6, period: 4.8, share: 0.46, level: 0, snoring: false } }), th, 0.02);
      s.night(night({ bugs: [b] }), th, 0.02);
      s.hit(b, 1, 0.5);
      s.hit({ ...b, hp: 0 }, 1, 0.5);
      await vi.advanceTimersByTimeAsync(10);
      s.won();
      s.lost();
      s.wake();
      vi.useRealTimers();
      expect(heard.size, room).toBeGreaterThan(60);
      expect([...heard].filter((id) => !have.has(id)), room).toEqual([]);
    }
  });

  it('tlačítkům a příběhu stačí základ', () => {
    const { s, heard } = listen();
    for (const n of ['tap', 'back', 'close', 'move', 'open', 'go', 'no', 'page', 'tool', 'sticker', 'news', 'meet', 'star0', 'star1', 'star2', 'panel0', 'panel1', 'panel2', 'panel3', 'cokoliv', 'none']) s.ui(n);
    const have = ids();
    expect([...heard].filter((id) => !have.has(id))).toEqual([]);
  });

  it('hudba jde za tátou z pokoje do pokoje a záporák si přinese vlastní', async () => {
    vi.useFakeTimers();
    const { s, played } = listen();
    const wait = async (seconds: number) => {
      for (let i = 0; i < seconds * 20; i++) s.tick(0.05);
      await vi.advanceTimersByTimeAsync(20);
    };
    s.load();
    s.scene(scene({ page: 'title' }));
    await vi.advanceTimersByTimeAsync(200);
    await vi.waitFor(() => expect(played).toEqual(['obalka']));
    s.scene(scene({ page: 'noc', room: 'loznice' }));
    await wait(1);
    s.scene(scene({ room: 'loznice', boss: 'hrabe' }));
    await wait(1);
    expect(played).toEqual(['obalka', 'loznice']);
    s.boss('hrabe');
    await wait(1);
    expect(played).toHaveLength(2);
    await wait(2.5);
    expect(played).toEqual(['obalka', 'loznice', 'hrabe']);
    // up: no music until the page is turned
    s.wake();
    await wait(20);
    expect(played).toHaveLength(3);
    s.lost();
    s.scene(scene({ page: 'vysledek', room: 'loznice' }));
    await wait(1);
    expect(played.at(-1)).toBe('loznice');
  });

  it('žádný zvuk není němý, přebuzený ani dvakrát', () => {
    for (const bank of [BASE, ...Object.values(PACKS)]) expect(new Set(bank.map((d) => d.id)).size).toBe(bank.length);
    const seen = new Set<string>();
    for (const d of [...BASE, ...Object.values(PACKS).flat()]) {
      if (d.kind !== 'hit' || seen.has(d.id)) continue;
      seen.add(d.id);
      const { ch } = d.render(0, new Rng(7));
      for (const c of ch) expect(c.every(Number.isFinite), d.id).toBe(true);
      expect(peakOf(ch), d.id).toBeGreaterThan(0.03);
      expect(peakOf(ch), d.id).toBeLessThan(1);
    }
  }, 60_000);
});

describe('hudba', () => {
  const all = Object.entries(SONGS) as [SongId, (typeof SONGS)[SongId]][];

  it('nástroje jsou v balíku a hrají ve svém rozsahu', () => {
    for (const [id, song] of all) {
      const bank = bankOf(...packs(id));
      const have = new Set(bank.map((d) => d.id));
      expect(Object.values(song.channels).map((c) => c.inst).filter((i) => !have.has(i)), id).toEqual([]);
      const ranges: Record<string, [number, number]> = {};
      for (const d of bank) if (d.kind === 'pitched') ranges[d.id] = [Math.min(...d.roots), Math.max(...d.roots)];
      expect(proofread(song, ranges).filter((i) => i.text.includes('outside') || i.text.includes('not defined')), id).toEqual([]);
    }
  });

  it('táta dýchá do taktu: každá část je celý počet jeho nádechů a dech je lidský', () => {
    for (const [id, song] of all) {
      const beats = BREATH(id);
      for (const [name, s] of Object.entries(song.sections)) expect(s.beats % beats, `${id} ${name}`).toBe(0);
      const breath = (beats * 60) / song.bpm;
      expect(breath, id).toBeGreaterThan(4.2);
      expect(breath, id).toBeLessThan(5.1);
    }
  });

  it('každá skladba zná svůj domov a nehraje pořád to samé', () => {
    for (const [id, song] of all) {
      const list = song.form.map((f) => song.sections[f]!);
      expect(new Set(song.form).size, id).toBeGreaterThanOrEqual(3);
      expect(list.some((s) => s.chords.some((c) => c.root === TONIC[id])), id).toBe(true);
      expect((list.reduce((n, s) => n + s.beats, 0) / song.bpm) * 60, id).toBeGreaterThan(60);
    }
  });
});
