/** What dad's face does with his sleep. The same for the one in the room and for the portrait in the corner. */
import { clamp } from '../core/math';
import { GRACE, WATCH, type Sleep } from '../game/sleep';
import type { Face } from './dad';

const ease = (from: number, to: number, k: number): number => from + (to - from) * k;

export interface Extra {
  /** somebody touches his face */
  tickle?: number;
  /** night is over and nobody bit him */
  smile?: boolean;
}

export function mimic(f: Face, s: Sleep, t: number, dt: number, o: Extra = {}): void {
  const k = 1 - Math.exp(-dt * 14);
  const to = (key: keyof Face, v: number, speed = k): void => {
    f[key] = ease(f[key], v, speed);
  };
  if (s.state === 'awake') {
    to('left', 1.75, k * 2);
    to('right', 1.75, k * 2);
    to('look', Math.sin(t * 9) * 0.25);
    to('brow', -1);
    to('mouth', 0.85 + 0.15 * Math.sin(t * 27));
    f.flutter = 0;
    f.bubble = 0;
    return;
  }
  if (s.state === 'peek') {
    const e = s.eye;
    const open = clamp(e / GRACE, 0, 1) * clamp((GRACE + WATCH - e) / 0.22, 0, 1);
    to('left', open);
    to('right', 0);
    // looks left, looks right, thinks
    const w = clamp((e - GRACE * 0.6) / WATCH, 0, 1);
    to('look', w < 0.12 ? 0 : w < 0.42 ? -1 : w < 0.74 ? 1 : 0);
    to('brow', 0.8);
    to('mouth', 0.06);
    f.flutter = 0;
    f.bubble = 0;
    return;
  }
  const p = s.phase;
  const out = clamp((p - s.share) / (1 - s.share), 0, 1);
  const light = clamp((s.level - 30) / 40, 0, 1);
  to('left', light * 0.12 * (0.5 + 0.5 * Math.sin(t * 13)) + (o.tickle ?? 0) * 0.1);
  to('right', light * 0.1 * (0.5 + 0.5 * Math.sin(t * 11 + 1)));
  to('look', 0);
  to('brow', o.smile ? 0.5 : -0.55 * light - 0.5 * (o.tickle ?? 0));
  if (s.level < 52) {
    to('mouth', s.snore > 0 ? 0.25 + 0.65 * s.snore : 0.1);
    to('flutter', out > 0.12 && out < 0.92 ? 1 - light : 0);
    f.bubble = out > 0.05 ? Math.sin(Math.min(1, out * 1.12) * Math.PI) ** 0.7 * (1 - light) : 0;
  } else {
    // too light for snoring: he chews and mumbles
    to('mouth', 0.1 + 0.22 * Math.max(0, Math.sin(t * 7) * Math.sin(t * 2.3)));
    to('flutter', 0);
    f.bubble = 0;
  }
}
