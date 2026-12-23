import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { ALL_ROOMS, calm, clockText, minute, minutesOf, tillMorning, walk } from '../src/game/endless';
import { roomDef, type RoomId } from '../src/game/house';
import type { Place } from '../src/game/place';
import type { Depth } from '../src/game/sleep';
import { ROOMS } from '../src/scene/rooms';
import { GOOD, play, SMALL, USUAL, WIDE, type Skill } from './bot';

const places = Object.fromEntries(ALL_ROOMS.map((r) => [r, ROOMS[r]!(WIDE)])) as unknown as Record<RoomId, Place>;
/** minutes past ten in the evening, the middle one of seven nights */
function tillWhen(skill: Skill, depth: Depth): number {
  const out = Array.from({ length: 7 }, (_, i) => {
    const rooms = walk(ALL_ROOMS, new Rng(i + 5));
    const d = tillMorning(rooms, depth, i + 1);
    return minutesOf(
      play(places[rooms[0]!], d.plan, skill, i + 1, 400, (n) => {
        const r = d.step(n);
        if (r) n.move(places[r]);
      }),
    );
  });
  return out.sort((a, b) => a - b)[3]!;
}

describe('Do rána', () => {
  it('hodiny jdou od deseti do šesti', () => {
    expect([0, 60, 119, 120, 185, 480].map(clockText)).toEqual(['22:00', '23:00', '23:59', '0:00', '1:05', '6:00']);
  });
  it('táta nikdy nezůstane v jednom pokoji a s jediným otevřeným to jde taky', () => {
    for (let i = 0; i < 50; i++) {
      const w = walk(ALL_ROOMS, new Rng(i));
      expect(new Set(w).size).toBe(4);
      const two = walk(['kuchyn', 'obyvak'], new Rng(i));
      expect(two.every((r, k) => !k || r !== two[k - 1])).toBe(true);
    }
    expect(walk(['kuchyn'], new Rng(1))).toEqual(['kuchyn', 'kuchyn', 'kuchyn', 'kuchyn']);
  });
  it('zkušený dojde skoro do rána, běžný za půlnoc, malé dítě s tvrdým spánkem taky', () => {
    expect(tillWhen(GOOD, 'normal')).toBeGreaterThan(330);
    const usual = tillWhen(USUAL, 'normal');
    expect(usual).toBeGreaterThan(120);
    expect(usual).toBeLessThan(480);
    expect(tillWhen(SMALL, 'drevo')).toBeGreaterThan(240);
  }, 60000);
});

describe('Minutovka a Pohoda', () => {
  it('v Minutovce je pořád do koho', () => {
    const d = minute(roomDef('kuchyn'), 3);
    const n = play(places.kuchyn, d.plan, USUAL, 3, 200, (x) => void d.step(x));
    expect(n.over).toBe('won');
    expect(n.score.bites).toBe(0);
    expect(n.score.hits).toBeGreaterThan(35);
  });
  it('v Pohodě se nedá prohrát', () => {
    const d = calm(roomDef('obyvak'), 3);
    const n = play(places.obyvak, d.plan, SMALL, 3, 180, (x) => void d.step(x));
    expect(n.over).toBeNull();
    expect(n.sleep.level).toBe(0);
    expect(n.score.hits).toBeGreaterThan(60);
  });
});
