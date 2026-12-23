import { describe, expect, it } from 'vitest';
import { HOUSE, planOf } from '../src/game/house';
import type { Night } from '../src/game/night';
import { ROOMS } from '../src/scene/rooms';
import { GOOD, play, SMALL, WIDE } from './bot';

const kitchen = ROOMS.kuchyn!(WIDE);
/** the night goes on for a while after its end */
const linger = (n: Night, seconds: number) => {
  const breaths = new Set<string>();
  for (let i = 0; i < seconds * 60; i++) {
    n.step(1 / 60);
    breaths.add(n.sleep.breath.toFixed(1));
  }
  return breaths;
};

describe('konec noci', () => {
  it('po výhře táta spí dál a poslední komár dopadne', () => {
    const n = play(kitchen, planOf(HOUSE[0]!, 0, 'drevo'), GOOD, 5);
    expect(n.over).toBe('won');
    const { points, fled } = n.score;
    n.sleep.level = 99;
    expect(linger(n, 6).size).toBeGreaterThan(8);
    expect(n.sleep.state).toBe('sleep');
    expect(n.bugs).toHaveLength(0);
    expect(n.take()).toEqual([]);
    expect([n.score.points, n.score.fled]).toEqual([points, fled]);
  });

  it('když se táta vzbudí, komáři vezmou nohy na ramena', () => {
    let n = play(kitchen, planOf(HOUSE[0]!, 4, 'oko'), { ...SMALL, care: 0 }, 1);
    for (let i = 2; i < 40 && n.over !== 'lost'; i++) n = play(kitchen, planOf(HOUSE[0]!, 4, 'oko'), { ...SMALL, care: 0 }, i);
    expect(n.over).toBe('lost');
    linger(n, 6);
    expect(n.bugs).toHaveLength(0);
    expect(n.sleep.state).toBe('awake');
  });
});
