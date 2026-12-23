import { describe, expect, it } from 'vitest';
import { Gestures } from '../src/core/gestures';

const make = (sure = false) => {
  const g = new Gestures();
  const log: string[] = [];
  g.onSlap = (_i, x, y) => log.push(`plesk ${x},${y}`);
  g.onWave = () => log.push('mávnutí');
  g.sure = () => sure;
  return { g, log };
};

describe('gesta', () => {
  it('myš plácá hned', () => {
    const { g, log } = make();
    g.down(1, 10, 20, 0, false);
    expect(log).toEqual(['plesk 10,20']);
  });

  it('ťuknutí prstem je jedno plácnutí na místě prvního dotyku', () => {
    const { g, log } = make();
    g.down(1, 10, 20, 0, true);
    expect(log).toEqual([]);
    g.move(1, 14, 22, 30, true);
    g.up(1);
    expect(log).toEqual(['plesk 10,20']);
  });

  it('držený prst plácne po chvilce, ale jen jednou', () => {
    const { g, log } = make();
    g.down(1, 10, 20, 0, true);
    g.tick(60);
    expect(log).toEqual([]);
    g.tick(90);
    g.tick(200);
    g.up(1);
    expect(log).toEqual(['plesk 10,20']);
  });

  it('když je pod prstem jasný cíl, nečeká se', () => {
    const { g, log } = make(true);
    g.down(1, 5, 5, 0, true);
    g.up(1);
    expect(log).toEqual(['plesk 5,5']);
  });

  it('přejetí prstem mává a neplácá', () => {
    const { g, log } = make();
    g.down(1, 10, 20, 0, true);
    for (let i = 1; i < 10; i++) g.move(1, 10 + i * 12, 20, i * 16, true);
    g.up(1);
    expect(log.length).toBeGreaterThan(1);
    expect(log.every((x) => x === 'mávnutí')).toBe(true);
  });

  it('zatřesení myší mává, obyčejný pohyb ne', () => {
    const { g, log } = make();
    for (let i = 0; i < 40; i++) g.move(1, i * 20, Math.sin(i) * 4, i * 16, false);
    expect(log).toEqual([]);
    for (let i = 0; i < 40; i++) g.move(1, 400 + Math.sin(i * 0.9) * 60, 100, 1000 + i * 16, false);
    expect(log).toContain('mávnutí');
  });

  it('dva prsty se nepletou', () => {
    const { g, log } = make();
    g.down(1, 0, 0, 0, true);
    g.down(2, 100, 0, 5, true);
    g.up(2);
    g.move(1, 50, 0, 20, true);
    g.up(1);
    expect(log).toEqual(['plesk 100,0', 'mávnutí']);
  });
});
