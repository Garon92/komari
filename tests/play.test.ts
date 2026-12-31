/** Whole nights the way they are played: the rules, and with them every picture, word and sound somebody has to answer with. */
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Sound } from '../src/audio/sound';
import type { Input } from '../src/core/input';
import { Rng } from '../src/core/rng';
import { ALL_ROOMS, calm, minute, tillMorning, walk, type Director } from '../src/game/endless';
import { GIFT_ORDER, type GiftId } from '../src/game/gifts';
import { HOUSE, planOf, roomDef, type RoomId } from '../src/game/house';
import { KINDS, type KindId } from '../src/game/kinds';
import type { Plan } from '../src/game/night';
import { rayTo, strike, type Ray } from '../src/game/place';
import { SWATTERS, type SwatterId } from '../src/game/swatters';
import { Play } from '../src/play';
import { ROOMS } from '../src/scene/rooms';
import type { RoomSet } from '../src/scene/scenery';
import type { Theatre } from '../src/scene/theatre';
import type { Hud } from '../src/ui/hud';
import type { Words } from '../src/ui/words';
import { GOOD, player, SMALL, STEP, USUAL, WIDE, type Skill } from './bot';

/** Something that goes round and round for ever is a mistake with a name here, not a test without an end. */
const within = (ms: number, fn: () => void): void => void runInNewContext('fn()', { fn }, { timeout: ms });

const built = new Map<RoomId, RoomSet>();
const roomOf = (id: RoomId): RoomSet => built.get(id) ?? (built.set(id, ROOMS[id]!(WIDE)), built.get(id)!);
/** answers to every call and does nothing */
const mute = (): Record<string, () => void> => new Proxy({}, { get: () => () => {} });

/** The page without a page. */
function theatre(id: RoomId): Theatre {
  const th = {
    size: WIDE, room: roomOf(id), hands: new Map(), night: null, smile: false, nearTo: 0, gloom: 0, cut: false, mouth: [0, 3, 1],
    onRoom: (_: RoomSet) => {},
    show(to: RoomId) {
      th.room = roomOf(to);
      th.onRoom(th.room);
    },
    ray: (u: number, v: number): Ray => rayTo(WIDE, (u * WIDE.w) / 2, WIDE.bottom + ((v + 1) * WIDE.h) / 2),
    under: (r: Ray) => strike(th.room, r),
    onPage: () => [0.5, 0.5],
    hand: () => mute(),
    ...Object.fromEntries(['lookAt', 'torch', 'jolt', 'zoomIn', 'dropHands'].map((k) => [k, () => {}])),
    press: { u: { uFlash: { value: 0 } } }, stage: { renderer: { getPixelRatio: () => 1 } }, swarm: { of: () => undefined, clear() {} },
    fx: mute(), portrait: mute(), frog: mute(), lure: mute(),
  };
  return th as unknown as Theatre;
}

interface Evening {
  plan: Plan;
  room: RoomId;
  /** nobody = the reader only looks on */
  skill?: Skill;
  seed?: number;
  swatter?: SwatterId;
  director?: Director;
  /** seconds at most */
  long?: number;
  each?: (p: Play) => void;
}

function evening({ plan, room, skill, seed = 1, swatter = 'placacka', director, long = 300, each }: Evening): Play {
  const sound = new Sound();
  vi.spyOn(sound.engine, 'pack').mockResolvedValue();
  sound.scene({ page: 'hra', room, mode: plan.mode, boss: null, covered: false });
  let ended = false;
  const hud = { ...mute(), measure() {}, start() {}, tick() {}, update() {}, jolt() {}, hush() {}, tell() {}, clear() {}, telling: false, intro: (_: KindId, done: () => void) => done() };
  const p = new Play(theatre(room), { clear() {}, say() {}, speak() {}, points() {} } as unknown as Words, hud as unknown as Hud, sound, { sticks: [] } as unknown as Input, {
    plan: Object.assign(plan, { seed }), room: roomDef(room), swatter, knows: () => false, learn() {}, meet() {}, touch: () => seed % 2 === 0,
    end: () => void (ended = true),
  });
  const hand = skill && player(p.night, skill, seed);
  within(4000, () => {
    for (let t = 0; t < long && !ended; t += STEP) {
      const to = director?.step(p.night);
      if (to) p.enter(roomDef(to));
      each?.(p);
      sound.tick(STEP);
      p.step(STEP);
      hand?.();
      vi.advanceTimersByTime(STEP * 1000);
    }
  });
  return p;
}

describe('noc, jak se hraje', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('každá noc domu dojde do konce a nic se v ní nezasekne', () => {
    HOUSE.forEach((r, i) =>
      r.nights.forEach((_, k) => {
        const seed = i * 5 + k + 1;
        const { night } = evening({ plan: planOf(r, k, 'normal'), room: r.id, skill: [GOOD, USUAL, SMALL][seed % 3]!, seed, swatter: SWATTERS[seed % SWATTERS.length]!.id });
        expect(night.over, `${r.id} ${k + 1}`).not.toBeNull();
      }),
    );
  });

  // the frog and the lamp catch by themselves: that is the one time somebody is hit and no series is running
  it('žába i lampa chytají, i když zrovna nikdo neplácá', () => {
    for (const gift of ['zaba', 'lampa'] as const)
      for (const r of HOUSE) {
        const { night } = evening({ plan: planOf(r, 4, 'drevo'), room: r.id, long: 24, each: (p) => p.night.time > 4 && !p.night.score.gifts.length && p.night.open(gift, [0, 2, 3]) });
        expect(night.score.hits, `${gift} ${r.id}`).toBeGreaterThan(0);
        expect(night.score.slaps + night.score.best, `${gift} ${r.id}`).toBe(0);
      }
  });

  it('každý dárek jde otevřít kdykoli, třeba všechny najednou', () => {
    const open = (p: Play, list: readonly GiftId[]) => list.forEach((g) => p.night.open(g, [0, 2, 3]));
    for (const skill of [undefined, USUAL])
      for (const r of HOUSE) {
        let next = 2;
        const p = evening({
          plan: planOf(r, 3, 'drevo'), room: r.id, skill, long: 60, each: (q) => {
            if (q.night.time < next || q.night.over) return;
            open(q, next > 40 ? GIFT_ORDER : [GIFT_ORDER[Math.floor(next / 5) % GIFT_ORDER.length]!]);
            next += 5;
          },
        });
        expect(p.night.score.gifts.length).toBeGreaterThan(4);
      }
  });

  it('i režimy bez posledního komára', () => {
    const rooms = walk(ALL_ROOMS, new Rng(3));
    for (const [i, d] of [tillMorning(rooms, 'drevo', 5), minute(roomDef('tabor'), 5), calm(roomDef('zahrada'), 5)].entries()) {
      const { night } = evening({ plan: d.plan, room: [rooms[0]!, 'tabor' as const, 'zahrada' as const][i]!, director: d, skill: GOOD, seed: 5, long: 340 });
      expect(night.score.hits).toBeGreaterThan(20);
    }
  });

  it('každý druh jde trefit a žába i lampa mají řešení na každého', () => {
    for (const id of Object.keys(KINDS) as KindId[]) {
      const seen = new Set<string>();
      const plan: Plan = { ...planOf(HOUSE[0]!, 0, 'drevo'), waves: [[id, id], [id]] };
      evening({ plan, room: 'kuchyn', long: 30, each: (p) => {
        for (const b of p.night.bugs) seen.add(b.kind.id);
        if (p.night.time > 3 && !p.night.active.has('zaba')) p.night.open('zaba', [0, 2, 3]);
        if (p.night.time > 3 && !p.night.active.has('lampa')) p.night.open('lampa', [0, 2, 3]);
      } });
      expect(seen.has(id)).toBe(true);
    }
  });
});
