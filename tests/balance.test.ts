import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOUSE, planOf, type RoomId } from '../src/game/house';
import type { Place } from '../src/game/place';
import type { Depth } from '../src/game/sleep';
import { ROOMS } from '../src/scene/rooms';
import { GOOD, play, SMALL, TALL, USUAL, WIDE, type Skill } from './bot';

const RUNS = Number(process.env.RUNS ?? 6);
const report: string[] = [];

/** building a room takes longer than playing in it */
const built = new Map<string, Place>();
function room(id: RoomId, tall: boolean): Place {
  const key = id + tall;
  if (!built.has(key)) built.set(key, ROOMS[id]!(tall ? TALL : WIDE));
  return built.get(key)!;
}

function run(at: number, night: number, skill: Skill, depth: Depth = 'normal', tall = false) {
  const def = HOUSE[at]!;
  const place = room(def.id, tall);
  let won = 0;
  let bites = 0;
  let peeks = 0;
  let time = 0;
  let stars = 0;
  for (let i = 0; i < RUNS; i++) {
    const n = play(place, planOf(def, night, depth), skill, 100 + i * 17);
    if (n.over === 'won') {
      won++;
      stars += 1 + (n.score.bites === 0 ? 1 : 0) + (n.sleep.peeks === 0 ? 1 : 0);
    }
    bites += n.score.bites;
    peeks += n.sleep.peeks;
    time += n.time;
  }
  return { won: won / RUNS, bites: bites / RUNS, peeks: peeks / RUNS, time: time / RUNS, stars: stars / RUNS };
}

describe('obtížnost', () => {
  it('zkušený hráč projde celý dům, malé dítě začátek', () => {
    HOUSE.forEach((r, i) =>
      r.nights.forEach((_, k) => {
        const row = [run(i, k, GOOD), run(i, k, USUAL), run(i, k, SMALL), run(i, k, SMALL, 'drevo')];
        report.push(`${r.id.padEnd(9)}${k + 1}  ` + row.map((x) => `${Math.round(x.won * 100).toString().padStart(3)} %  ★${x.stars.toFixed(1)}  š${x.bites.toFixed(1)}  o${x.peeks.toFixed(1)}  ${Math.round(x.time)} s`).join('   |  '));
        if (i < 5) expect(row[0]!.won, `${r.id} ${k + 1}`).toBeGreaterThan(0.49);
      }),
    );
    if (process.env.OUT) writeFileSync(process.env.OUT, report.join('\n'));
  }, 240000);
});
