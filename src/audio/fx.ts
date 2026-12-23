/** Sounds of a night with dad: his snore and mutter, wings, ten things to slap with and all that can fall down. */
import { ad, biquad, brownNoise, clamp, cycle, glide, highpass1, lowpass1, midiHz, mixInto, modal, noise, pinkNoise, pluck, points, Rng, sawLevels, scale, seconds, shape, smooth, sweep, TAU, tone } from '../kit/game/audio/dsp.ts';
import { burst, done, drop, endless, frog, hit, narrow, tinHit, wander, warm, wide } from '../kit/game/audio/fx.ts';
import type { InstrumentDef } from '../kit/game/audio/instruments.ts';
import { RATE, type HitDef } from '../kit/game/audio/percussion.ts';

const at = (t: number, rate = RATE): number => Math.round(t * rate);

// ---------------------------------------------------------------- people

/** Two resonances of the throat that make a vowel. */
const VOWEL = { a: [730, 1150], e: [520, 1720], i: [300, 2120], o: [470, 860], u: [330, 700], m: [250, 980] } as const;
type Vowel = keyof typeof VOWEL;

interface Syllable {
  /** one vowel, or two when the mouth moves */
  v: string;
  d: number;
  hz: number | readonly [number, number];
  g?: number;
  /** what it starts with */
  c?: 'k' | 't' | 's' | 'h' | 'b';
  gap?: number;
}

/** Gibberish with the tune of a real sentence. */
function talk(list: readonly Syllable[], rng: Rng, o: { rough?: number; breath?: number; tube?: number; vibrato?: number } = {}): Float32Array {
  const pitch: [number, number][] = [];
  const f1: [number, number][] = [];
  const f2: [number, number][] = [];
  const amp: [number, number][] = [[0, 0]];
  const hits: [number, NonNullable<Syllable['c']>][] = [];
  const tube = o.tube ?? 1;
  let t = 0.02;
  for (const s of list) {
    const [a, b] = typeof s.hz === 'number' ? [s.hz, s.hz * 0.94] : s.hz;
    const from = VOWEL[s.v[0] as Vowel];
    const to = VOWEL[(s.v[1] ?? s.v[0]) as Vowel];
    if (s.c) {
      hits.push([t, s.c]);
      t += s.c === 's' ? 0.07 : 0.025;
    }
    pitch.push([t, a], [t + s.d, b]);
    f1.push([t, from[0]], [t + s.d * 0.35, from[0]], [t + s.d, to[0]]);
    f2.push([t, from[1]], [t + s.d * 0.35, from[1]], [t + s.d, to[1]]);
    const g = s.g ?? 1;
    amp.push([t, 0.12 * g], [t + Math.min(0.05, s.d * 0.3), g], [t + s.d * 0.7, g * 0.8], [t + s.d, 0.1 * g]);
    t += s.d + (s.gap ?? 0.02);
    amp.push([t, s.gap ? 0 : 0.08]);
  }
  const dur = t + 0.12;
  amp.push([dur, 0]);
  const [hz, a1, a2, am] = [pitch, f1, f2, amp].map((p) => points(p)) as [(t: number) => number, (t: number) => number, (t: number) => number, (t: number) => number];
  const base = 120;
  const cord = tone({
    hz: base, dur, rate: RATE, rng, tables: [cycle(sawLevels(56, 26, 1.1), base, RATE)], drift: 16,
    amp: (u) => am(u) * (1 + (o.rough ?? 0) * Math.sin(Math.PI * hz(u) * u)), cents: (u) => 1200 * Math.log2(Math.max(30, hz(u)) / base) + (o.vibrato ?? 0) * Math.sin(TAU * 5.6 * u) * smooth(0.2, 0.5, u),
  });
  const air = shape(pinkNoise(cord.length, rng), RATE, am);
  mixInto(cord, air, 0, o.breath ?? 0.1);
  const out = seconds(dur, RATE);
  mixInto(out, sweep(cord.slice(), 'band', (u) => a1(u) * tube, 4.5, RATE), 0, 1);
  mixInto(out, sweep(cord.slice(), 'band', (u) => a2(u) * tube, 7, RATE), 0, 0.55);
  mixInto(out, biquad(cord.slice(), 'band', 2650 * tube, 7, RATE), 0, 0.2);
  mixInto(out, lowpass1(cord, 300, RATE), 0, 0.12);
  for (const [u, c] of hits) {
    if (c === 's') mixInto(out, burst(0.09, rng, 'band', 4800, 1.2, 0.02, 0.07, 0.28), at(u));
    else if (c === 'h') mixInto(out, burst(0.08, rng, 'band', 1100, 0.8, 0.02, 0.06, 0.3), at(u));
    else mixInto(out, burst(0.03, rng, c === 'b' ? 'low' : 'band', c === 'k' ? 1700 : c === 't' ? 3200 : 420, 0.9, 0.0008, 0.014, c === 'b' ? 0.9 : 0.55), at(u));
  }
  return out;
}

/** CHRRR: the soft palate flaps, the nose adds its own. */
export const snore = (): HitDef =>
  hit('snore', 5, (v, rng) => {
    const dur = [2.05, 2.2, 1.9, 2.3, 2.0][v]!;
    const top = [0.64, 0.7, 0.5, 0.76, 0.6][v]! * dur;
    const flap = (t: number) => (v === 2 ? 34 : 27) + 9 * smooth(0, top, t) - 7 * smooth(top, dur, t);
    const x = brownNoise(at(dur), rng);
    mixInto(x, pinkNoise(x.length, rng), 0, 0.9);
    let p = 0;
    const jag = wander(dur, 0.05, rng);
    for (let i = 0; i < x.length; i++) {
      const t = i / RATE;
      p += (flap(t) * (0.92 + 0.16 * jag(t))) / RATE;
      const k = p % 1;
      x[i] = x[i]! * (Math.exp(-k * 5.2) * (1 - Math.exp(-k * 60)) + 0.05);
    }
    const out = seconds(dur, RATE);
    mixInto(out, sweep(x.slice(), 'band', (t) => 210 + 90 * smooth(0, top, t), 1.5, RATE), 0, 1);
    mixInto(out, sweep(x.slice(), 'band', (t) => 460 + 260 * smooth(0, top, t) - 160 * smooth(top, dur, t), 2.4, RATE), 0, 0.85);
    mixInto(out, sweep(x.slice(), 'band', (t) => 1150 + 500 * smooth(0, top, t), 3, RATE), 0, 0.4);
    // one of them trips over himself
    const hitch = v === 3 ? (t: number) => 1 - 0.85 * Math.exp(-(((t - 1.02) / 0.05) ** 2)) : () => 1;
    shape(out, RATE, (t) => (0.12 + 0.88 * smooth(0, top, t)) * (1 - smooth(top + 0.12, dur, t)) * hitch(t));
    if (v !== 2) mixInto(out, burst(0.12, rng, 'band', 620, 1.4, 0.01, 0.08, 1.1), at(top + 0.1));
    warm([out], 1.7);
    return done(out, 0.15, RATE, 60);
  });

/** fíííú: tuned, so he whistles in the key of whatever is playing. */
export const fiu = (from = 74, to = 88): InstrumentDef => {
  const roots: number[] = [];
  for (let m = from; m <= to; m += 3) roots.push(m);
  return {
    kind: 'pitched', id: 'fiu', roots, layers: [0.8], release: 0.2, ring: true,
    render: (midi, _v, rng) => {
      const hz = midiHz(midi);
      const dur = 1.5;
      const x = tone({
        hz, dur, rate: RATE, rng, tables: [cycle([1, 0.06, 0.03], hz, RATE)], drift: 7, amp: (t) => smooth(0, 0.12, t) * (1 - smooth(0.6, dur - 0.05, t)),
        cents: (t) => -420 * (1 - smooth(0, 0.22, t)) - 1150 * smooth(0.62, 1.45, t), vibrato: { hz: 5.4, cents: 14, delay: 0.25, tremolo: 0.08 },
      });
      const b = noise(x.length, rng);
      sweep(b, 'band', (t) => hz * (1 - 0.42 * smooth(0.62, 1.45, t)), 5, RATE);
      shape(b, RATE, (t) => smooth(0, 0.1, t) * (1 - smooth(0.8, dur - 0.02, t)));
      mixInto(x, b, 0, 0.55);
      return done(x, 0.075, RATE, 80);
    },
  };
};

const sleepy: Syllable[][] = [
  [{ v: 'a', d: 0.26, hz: [104, 98], c: 'k' }, { v: 'o', d: 0.4, hz: [98, 84] }],
  [{ v: 'm', d: 0.3, hz: [88, 100] }, { v: 'e', d: 0.16, hz: 106, c: 'b' }, { v: 'o', d: 0.38, hz: [98, 78] }],
  [{ v: 'o', d: 0.2, hz: 96, c: 'h' }, { v: 'u', d: 0.18, hz: 102, c: 't' }, { v: 'e', d: 0.18, hz: 94 }, { v: 'a', d: 0.44, hz: [90, 76] }],
  [{ v: 'u', d: 0.34, hz: [84, 96] }, { v: 'i', d: 0.16, hz: 108, c: 't' }, { v: 'm', d: 0.5, hz: [94, 80] }],
  [{ v: 'e', d: 0.18, hz: 100, c: 'k' }, { v: 'e', d: 0.18, hz: 96, c: 'k' }, { v: 'oa', d: 0.5, hz: [104, 80] }],
];

/** „Kachno… doleva…“ through a moustache and a pillow. */
export const mumble = (): HitDef =>
  hit('mumble', sleepy.length, (v, rng) => {
    const x = talk(sleepy[v]!, rng, { rough: 0.45, breath: 0.32 });
    lowpass1(x, 1500, RATE);
    return done(x, 0.1, RATE, 60);
  });

/** Lips after a good dream. */
export const smack = (): HitDef =>
  hit('smack', 3, (_v, rng) => {
    const x = seconds(1.2, RATE);
    const n = 2 + rng.int(2);
    for (let k = 0; k < n; k++) {
      const t = 0.02 + k * 0.23 * rng.range(0.9, 1.15);
      mixInto(x, drop(rng, 640 * rng.range(0.85, 1.2), 0.06, 1.8), at(t), 0.7);
      mixInto(x, burst(0.03, rng, 'band', 1500, 1.1, 0.0008, 0.016, 0.6), at(t + 0.004));
      mixInto(x, burst(0.05, rng, 'band', 700, 1.4, 0.004, 0.03, 0.4), at(t + 0.05));
    }
    mixInto(x, talk([{ v: 'm', d: 0.36, hz: [92, 84] }], rng, { rough: 0.3, breath: 0.2 }), at(n * 0.23), 0.5);
    return done(x, 0.075, RATE, 60);
  });

export const ouch = (): HitDef =>
  hit('ouch', 4, (v, rng) => {
    const k = [1, 1.08, 0.94, 1.02][v]!;
    const x = talk([v === 2 ? { v: 'ui', d: 0.3, hz: [150 * k, 235 * k] } : { v: v === 1 ? 'eu' : 'au', d: 0.3, hz: [230 * k, 128 * k] }], rng, { rough: 0.18, breath: 0.12 });
    return done(x, 0.16, RATE, 50);
  });

/** The last snort before an eye opens. */
export const snort = (): HitDef =>
  hit('snort', 2, (_v, rng) => {
    const x = seconds(0.62, RATE);
    const y = snore().render(2, rng).ch[0]!.slice(0, at(0.42));
    shape(y, RATE, (t) => smooth(0, 0.05, t) * (1 - smooth(0.3, 0.41, t)));
    mixInto(x, y, 0, 1);
    mixInto(x, talk([{ v: 'm', d: 0.13, hz: [110, 150] }], rng, { rough: 0.3 }), at(0.4), 0.16);
    return done(x, 0.15, RATE, 50);
  });

/** Relief: a long breath out, then he sinks back. */
export const sigh = (): HitDef =>
  hit('sigh', 2, (_v, rng) => {
    const dur = 1.7;
    const x = pinkNoise(at(dur), rng);
    sweep(x, 'band', (t) => 900 - 520 * smooth(0, 1.2, t), 1.1, RATE);
    shape(x, RATE, (t) => smooth(0, 0.16, t) * (1 - smooth(0.4, dur, t)) ** 1.4);
    scale(x, 0.7);
    mixInto(x, talk([{ v: 'am', d: 1.0, hz: [118, 72] }], rng, { rough: 0.25, breath: 0.4 }), at(0.06), 0.42);
    return done(x, 0.11, RATE, 80);
  });

const awake: Syllable[][] = [
  [{ v: 'o', d: 0.16, hz: [150, 175], c: 't' }, { v: 'e', d: 0.13, hz: 190, c: 's' }, { v: 'o', d: 0.13, hz: 196, c: 't' }, { v: 'u', d: 0.12, hz: 204, c: 't' }, { v: 'e', d: 0.3, hz: [228, 300], c: 'k' }],
  [{ v: 'e', d: 0.42, hz: [170, 330], c: 'h', gap: 0.12 }, { v: 'o', d: 0.42, hz: [320, 210], c: 'k' }],
  [{ v: 'o', d: 0.15, hz: 180, c: 'k' }, { v: 'o', d: 0.15, hz: 188 }, { v: 'a', d: 0.15, hz: 205, c: 'k' }, { v: 'i', d: 0.46, hz: [225, 290] }],
];

/** Dad is up and has a question. */
export const shout = (): HitDef =>
  hit('shout', awake.length, (v, rng) => {
    const x = talk(awake[v]!, rng, { rough: 0.22, breath: 0.08, tube: 1.04, vibrato: 25 });
    warm([x], 1.8);
    return done(x, 0.24, RATE, 60);
  });

// ---------------------------------------------------------------- mosquitoes

/** Kazoo: what a mosquito choir sounds like. */
export const kazoo = (r: { from?: number; to?: number } = {}): InstrumentDef => {
  const roots: number[] = [];
  for (let m = r.from ?? 55; m <= (r.to ?? 84); m += 3) roots.push(m);
  return {
    kind: 'pitched', id: 'kazoo', roots, layers: [0.8], release: 0.07, ring: false,
    render: (midi, _v, rng) => {
      const rate = 32000;
      const hz = midiHz(midi);
      const dur = 2.4;
      const count = clamp(Math.floor(9000 / hz), 6, 30);
      const levels = Array.from({ length: count }, (_, i) => {
        const f = hz * (i + 1);
        return (0.35 + Math.exp(-(((f - 1100) / 520) ** 2)) + 0.75 * Math.exp(-(((f - 2700) / 800) ** 2))) / (i + 1) ** 0.45;
      });
      const x = tone({
        hz, dur, rate, rng, tables: [cycle(levels, hz, rate, levels.map(() => rng.next() * 2))], drift: 7, amp: (t) => smooth(0, 0.028, t) * (0.8 + 0.2 * Math.exp(-t * 6)),
        cents: (t) => -110 * Math.exp(-t / 0.03), vibrato: { hz: 5.8, cents: 17, delay: 0.22, tremolo: 0.08 },
      });
      const b = noise(x.length, rng);
      biquad(b, 'band', 2900, 1.4, rate);
      shape(b, rate, (t) => smooth(0, 0.03, t) * (0.5 + 0.5 * Math.sin(TAU * hz * t)));
      mixInto(x, b, 0, 0.16);
      highpass1(x, 260, rate);
      return done(x, 0.12, rate, 200);
    },
  };
};

/** Trombone with a plunger: every note says „wah“. */
export const wah = (r: { from?: number; to?: number } = {}): InstrumentDef => {
  const roots: number[] = [];
  for (let m = r.from ?? 50; m <= (r.to ?? 77); m += 3) roots.push(m);
  return {
    kind: 'pitched', id: 'wah', roots, layers: [0.8], release: 0.12, ring: false,
    render: (midi, _v, rng) => {
      const rate = 32000;
      const hz = midiHz(midi);
      const dur = 2.1;
      const count = clamp(Math.floor(8000 / hz), 6, 30);
      const lv = (cut: number) => Array.from({ length: count }, (_, i) => (0.5 + Math.exp(-(((hz * (i + 1) - 1000) / 800) ** 2))) / (1 + ((hz * (i + 1)) / cut) ** 2.6) / (i + 1) ** 0.3);
      const x = tone({
        hz, dur, rate, rng, tables: [cycle(lv(900), hz, rate), cycle(lv(2600), hz, rate)], drift: 4, amp: (t) => smooth(0, 0.035, t) * (0.78 + 0.22 * Math.exp(-t * 5)), bright: (t) => smooth(0.02, 0.16, t),
        cents: (t) => -70 * Math.exp(-t / 0.03), vibrato: { hz: 5.4, cents: 16, delay: 0.4, tremolo: 0.06 },
      });
      const open = sweep(x.slice(), 'band', (t) => 430 + 1000 * smooth(0.02, 0.2, t) - 420 * smooth(0.45, 1.3, t), 1.9, rate);
      mixInto(open, x, 0, 0.22);
      return done(open, 0.14, rate, 200);
    },
  };
};

/** The voice of Primadona Bzzerenáda: one singer who takes herself very seriously. */
export const diva = (r: { from?: number; to?: number } = {}): InstrumentDef => {
  const roots: number[] = [];
  for (let m = r.from ?? 67; m <= (r.to ?? 91); m += 4) roots.push(m);
  return {
    kind: 'pitched', id: 'diva', roots, layers: [0.8], release: 0.18, ring: false,
    render: (midi, _v, rng) => {
      const rate = 32000;
      const hz = midiHz(midi);
      const dur = 3;
      const count = clamp(Math.floor(9000 / hz), 5, 20);
      const levels = Array.from({ length: count }, (_, i) => {
        const f = hz * (i + 1);
        return (0.25 + Math.exp(-(((f - 900) / 330) ** 2)) + 0.5 * Math.exp(-(((f - 1350) / 330) ** 2)) + 0.55 * Math.exp(-(((f - 3000) / 500) ** 2))) / (i + 1) ** 0.5;
      });
      const x = tone({
        hz, dur, rate, rng, tables: [cycle(levels, hz, rate)], drift: 6, amp: (t) => smooth(0, 0.09, t) * (0.75 + 0.25 * smooth(0.2, 1.2, t)),
        cents: (t) => -190 * Math.exp(-t / 0.06), vibrato: { hz: 6.2, cents: 62, delay: 0.12, tremolo: 0.16 },
      });
      const b = shape(biquad(noise(x.length, rng), 'band', 2400, 1, rate), rate, (t) => smooth(0, 0.08, t));
      mixInto(x, b, 0, 0.05);
      return done(x, 0.12, rate, 260);
    },
  };
};

/** Trumpet the size of a grain of rice, a quarter tone off. */
export const toot = (): HitDef =>
  hit('toot', 4, (v, rng) => {
    const tunes: [number, number, number][][] = [
      [[0, 0.1, 0], [0.13, 0.1, 0], [0.26, 0.34, 5]], [[0, 0.12, 0], [0.15, 0.4, 7]], [[0, 0.08, 5], [0.1, 0.08, 4], [0.2, 0.08, 5], [0.3, 0.36, 0]], [[0, 0.5, 3]],
    ];
    const x = seconds(0.8, RATE);
    for (const [t, d, n] of tunes[v]!) {
      const hz = midiHz(77.4 + n);
      const y = tone({ hz, dur: d + 0.05, rate: RATE, rng, tables: [cycle([0.6, 1, 0.9, 0.6, 0.35, 0.2, 0.1], hz, RATE)], drift: 10, amp: (u) => smooth(0, 0.015, u) * (1 - smooth(d - 0.02, d + 0.04, u)), cents: (u) => -160 * Math.exp(-u / 0.02) - 260 * smooth(d - 0.08, d + 0.05, u) * (v === 3 ? 1 : 0.2), vibrato: { hz: 7, cents: 26, delay: 0.1 } });
      mixInto(x, y, at(t));
    }
    highpass1(x, 700, RATE);
    return done(x, 0.085, RATE, 40);
  });

/** Straw at the bottom of a glass (loop): somebody sits on dad. */
export const slurp = (): HitDef =>
  endless('slurp', 1.8, 32000, 0.08, (n, rng) => {
    const dur = n / 32000;
    const g = wander(dur, 0.035, rng);
    const x = noise(n, rng);
    sweep(x, 'band', (t) => 700 + 900 * g(t), 3.4, 32000);
    shape(x, 32000, (t) => 0.12 + g(t) ** 2.2);
    for (let t = 0.02; t < dur - 0.08; t += rng.range(0.035, 0.1)) mixInto(x, scale(drop(rng, rng.range(420, 900), 0.045, 1.5), 0.5 * rng.range(0.3, 1)), at(t, 32000));
    return [x];
  });

/** ŠTÍP. */
export const sting = (): HitDef =>
  hit('stip', 3, (_v, rng) => {
    const x = seconds(0.3, RATE);
    mixInto(x, glide(0.2, RATE, (t) => 2300 * Math.exp(-t * 16) + 500, ad(0.0006, 0.11)), 0, 0.8);
    mixInto(x, burst(0.02, rng, 'high', 4200, 0.8, 0.0002, 0.008, 0.7));
    mixInto(x, pluck({ hz: 740 * rng.range(0.97, 1.03), dur: 0.26, rate: RATE, rng, t60: 0.16, t60hi: 0.05, bright: 5200, pick: 0.12 }), 0, 0.5);
    return done(x, 0.14, RATE, 30);
  });

/** Wet and small, that is all that is left. */
export const splat = (): HitDef =>
  hit('splat', 6, (_v, rng) => {
    const x = seconds(0.26, RATE);
    mixInto(x, glide(0.12, RATE, (t) => 250 * rng.range(0.98, 1.02) * (0.5 + 1.6 * smooth(0, 0.03, t)), (t) => (1 - Math.exp(-t * 1500)) * Math.exp(-t * 58)), 0, 0.9);
    mixInto(x, burst(0.05, rng, 'band', rng.range(950, 1500), 0.9, 0.0008, 0.026, 0.9));
    for (let k = 0; k < 5; k++) mixInto(x, burst(0.012, rng, 'band', rng.range(1800, 3600), 1.4, 0.0004, 0.005, 0.7), at(0.006 + rng.next() * 0.06));
    mixInto(x, drop(rng, rng.range(700, 1100), 0.06, 1.6), at(rng.range(0.03, 0.06)), 0.35);
    return done(x, 0.17, RATE, 20);
  });

/** A thimble falls off and dances on the floor. */
export const thimble = (): HitDef =>
  hit('thimble', 2, (_v, rng) => {
    const x = seconds(1.3, RATE);
    const tink = (g: number, k: number) => scale(modal(2450 * k * rng.range(0.99, 1.02), 0.4, RATE, [[1, 1, 0.26], [2.32, 0.6, 0.14], [4.25, 0.35, 0.07], [6.6, 0.15, 0.04]], { soft: 0.05, rng }), g);
    mixInto(x, tink(1, 1), 0);
    mixInto(x, burst(0.02, rng, 'band', 3400, 0.8, 0.0003, 0.01, 0.8));
    let t = 0.4;
    let gap = 0.19;
    for (let k = 0; k < 7; k++) {
      mixInto(x, tink(0.42 * 0.8 ** k, 1.12), at(t));
      t += gap;
      gap *= 0.74;
    }
    return done(x, 0.13, RATE, 60);
  });

/** fju: he jumped away. */
export const dodge = (): HitDef =>
  hit('dodge', 3, (_v, rng) => {
    const k = rng.range(0.92, 1.1);
    const x = glide(0.24, RATE, (t) => k * (620 + 1500 * smooth(0, 0.2, t)), (t) => Math.sin((Math.PI * t) / 0.24) ** 1.2);
    const b = noise(x.length, rng);
    sweep(b, 'band', (t) => k * (900 + 1800 * smooth(0, 0.2, t)), 2, RATE);
    shape(b, RATE, (t) => Math.sin((Math.PI * t) / 0.24) ** 1.4);
    mixInto(x, b, 0, 0.5);
    return done(x, 0.08, RATE, 20);
  });

// ---------------------------------------------------------------- ten things to slap with

export const swing = (): HitDef =>
  hit('swing', 5, (_v, rng) => {
    const dur = 0.17 * rng.range(0.9, 1.1);
    const x = noise(at(dur), rng);
    sweep(x, 'band', (t) => 520 + 1900 * smooth(0, dur * 0.7, t) - 900 * smooth(dur * 0.7, dur, t), 1.3, RATE);
    shape(x, RATE, (t) => Math.sin((Math.PI * t) / dur) ** 2);
    return done(x, 0.085, RATE, 14);
  });

/** Flat thing on a wall: a snap, a flutter of the leaf and a thud. */
function smackOf(rng: Rng, o: { hz: number; snap: number; body: number; t60: number; flutter?: number }): Float32Array {
  const x = seconds(0.3, RATE);
  // small speakers play nothing low, so the snap has to carry the slap
  mixInto(x, burst(0.03, rng, 'high', 2600, 0.7, 0.0002, 0.012, o.snap * 1.5));
  mixInto(x, burst(0.11, rng, 'band', o.hz * rng.range(0.92, 1.08), 0.7, 0.0004, o.t60 * 1.35, 2.3));
  if (o.flutter) for (let k = 1; k <= 3; k++) mixInto(x, burst(0.03, rng, 'band', o.hz * 1.7, 1, 0.001, 0.012, o.flutter * 0.55 ** k), at(k * rng.range(0.014, 0.02)));
  mixInto(x, glide(0.16, RATE, (t) => o.body * (1 + 0.9 * Math.exp(-t * 55)), ad(0.0012, 0.08)), 0, 0.55);
  warm([x], 1.5);
  return x;
}

const flap = (): HitDef => hit('sw-placacka', 4, (_v, rng) => done(smackOf(rng, { hz: 980, snap: 1, body: 150, t60: 0.034, flutter: 0.6 }), 0.21, RATE, 20));
const newspaper = (): HitDef =>
  hit('sw-noviny', 4, (_v, rng) => {
    const x = smackOf(rng, { hz: 560, snap: 0.4, body: 125, t60: 0.05 });
    for (let k = 0; k < 12; k++) mixInto(x, burst(0.02, rng, 'band', rng.range(1700, 4200), 1, 0.0006, 0.009, 0.4), at(0.004 + rng.next() ** 1.6 * 0.13));
    return done(x, 0.19, RATE, 24);
  });
const spoon = (): HitDef =>
  hit('sw-varecka', 4, (_v, rng) => {
    const x = modal(640 * rng.range(0.95, 1.06), 0.16, RATE, [[1, 1, 0.055], [2.52, 0.65, 0.032], [4.4, 0.35, 0.018], [0.41, 0.5, 0.05]], { soft: 0.12, rng });
    mixInto(x, burst(0.02, rng, 'band', 2700, 0.8, 0.0003, 0.008, 0.5));
    return done(x, 0.19, RATE, 16);
  });
const slipper = (): HitDef =>
  hit('sw-backora', 4, (_v, rng) => {
    const x = smackOf(rng, { hz: 330, snap: 0.12, body: 105, t60: 0.06 });
    mixInto(x, shape(biquad(noise(at(0.12), rng), 'band', 900, 0.7, RATE), RATE, (t) => Math.exp(-t * 34)), at(0.01), 0.25);
    return done(x, 0.17, RATE, 24);
  });
/** cmuk */
const kiss = (): HitDef =>
  hit('sw-srdce', 4, (_v, rng) => {
    const x = smackOf(rng, { hz: 700, snap: 0.4, body: 170, t60: 0.03 });
    const k = rng.range(0.94, 1.08);
    mixInto(x, glide(0.1, RATE, (t) => k * (560 + 1500 * smooth(0, 0.075, t)), (t) => smooth(0, 0.02, t) * (1 - smooth(0.07, 0.095, t)) * 1.1), at(0.035), 0.8);
    mixInto(x, burst(0.03, rng, 'band', 2300, 1.2, 0.0005, 0.014, 0.8), at(0.12));
    return done(x, 0.18, RATE, 24);
  });
const beater = (): HitDef =>
  hit('sw-klepac', 3, (_v, rng) => {
    const x = seconds(0.5, RATE);
    mixInto(x, glide(0.4, RATE, (t) => 66 * (1 + 1.1 * Math.exp(-t * 34)), ad(0.002, 0.24)), 0, 1.3);
    mixInto(x, burst(0.13, rng, 'low', 620, 0.8, 0.0006, 0.07, 1.4));
    for (let k = 0; k < 4; k++) mixInto(x, modal(rng.range(230, 420), 0.12, RATE, [[1, 1, 0.045], [2.7, 0.5, 0.025]], { soft: 0.3, rng }), at(0.012 + k * rng.range(0.02, 0.036)), 0.42);
    warm([x], 1.5);
    return done(x, 0.25, RATE, 40);
  });
const racket = (): HitDef =>
  hit('sw-raketa', 4, (_v, rng) => {
    const x = smackOf(rng, { hz: 1300, snap: 0.7, body: 190, t60: 0.02 });
    const z = noise(at(0.24), rng);
    let hold = 0;
    for (let i = 0; i < z.length; i++) {
      if (i % 46 === 0) hold = rng.next() > 0.45 ? 1 : 0.06;
      z[i] = z[i]! * hold;
    }
    sweep(z, 'band', (t) => 3400 - 1500 * (t / 0.24), 0.9, RATE);
    shape(z, RATE, (t) => Math.exp(-t * 13));
    mixInto(x, z, at(0.004), 1.1);
    const hum = tone({ hz: 100, dur: 0.24, rate: RATE, rng, tables: [cycle(sawLevels(30, 20, 0.8), 100, RATE)], amp: (t) => Math.exp(-t * 14) });
    mixInto(x, highpass1(hum, 500, RATE), 0, 0.5);
    return done(x, 0.17, RATE, 24);
  });
/** The rubber chicken. */
const chicken = (): HitDef =>
  hit('sw-kure', 4, (v, rng) => {
    const k = [1, 1.09, 0.93, 1.16][v]!;
    const x = seconds(0.86, RATE);
    const cry = (d: number, hz: (t: number) => number, g: number, t0: number) => {
      const y = tone({ hz: 700, dur: d, rate: RATE, rng, tables: [cycle([0.7, 1, 0.8, 0.62, 0.4, 0.34, 0.2, 0.12, 0.08], 700, RATE)], drift: 22, amp: (t) => smooth(0, 0.02, t) * (1 - smooth(d - 0.08, d, t)) * (0.8 + 0.2 * Math.sin(TAU * 31 * t)), cents: (t) => 1200 * Math.log2((hz(t) * k) / 700) });
      const n = shape(biquad(noise(y.length, rng), 'band', 2200, 1.1, RATE), RATE, (t) => smooth(0, 0.02, t) * (1 - smooth(d - 0.06, d, t)));
      mixInto(y, n, 0, 0.28);
      mixInto(x, y, at(t0), g);
    };
    cry(0.42, (t) => 540 + 760 * smooth(0, 0.09, t) + 60 * Math.sin(TAU * 21 * t) - 520 * smooth(0.24, 0.42, t), 1, 0.012);
    cry(0.2, (t) => 620 + 330 * smooth(0, 0.06, t) - 420 * smooth(0.08, 0.2, t), 0.5, 0.52);
    mixInto(x, smackOf(rng, { hz: 620, snap: 0.3, body: 150, t60: 0.04 }), 0, 0.5);
    return done(x, 0.17, RATE, 50);
  });
/** The pan says its name. */
const pan = (): HitDef =>
  hit('sw-panev', 3, (_v, rng) => {
    const x = modal(262 * rng.range(0.98, 1.03), 1.5, RATE, [[1, 1, 1.0], [1.59, 0.8, 0.8], [2.31, 0.7, 0.6], [3.12, 0.5, 0.42], [4.06, 0.36, 0.28], [5.4, 0.2, 0.16]], { soft: 0.16, rng });
    mixInto(x, burst(0.03, rng, 'band', 1800, 0.7, 0.0003, 0.012, 1));
    mixInto(x, glide(0.2, RATE, (t) => 120 * (1 + Math.exp(-t * 50)), ad(0.001, 0.12)), 0, 0.7);
    return done(x, 0.23, RATE, 80);
  });
const palm = (): HitDef => hit('sw-ruka', 5, (_v, rng) => done(smackOf(rng, { hz: 1350, snap: 0.9, body: 200, t60: 0.024 }), 0.2, RATE, 16));

export const SWATTER_SOUNDS = (): HitDef[] => [flap(), newspaper(), spoon(), slipper(), kiss(), beater(), racket(), chicken(), pan(), palm()];

// ---------------------------------------------------------------- what it lands on

const thud = (id: string, o: { hz: number; low: number; t60: number; target?: number; ring?: readonly [number, number, number][] | undefined; ringHz?: number; ringGain?: number }): HitDef =>
  hit(id, 3, (_v, rng) => {
    const x = seconds(o.ring ? 0.5 : 0.26, RATE);
    mixInto(x, glide(0.22, RATE, (t) => o.low * (1 + 0.7 * Math.exp(-t * 45)), ad(0.0015, o.t60)), 0, 1);
    mixInto(x, burst(0.06, rng, 'low', o.hz, 0.8, 0.0006, 0.03, 0.9));
    if (o.ring) mixInto(x, modal((o.ringHz ?? 900) * rng.range(0.96, 1.05), 0.46, RATE, o.ring, { soft: 0.12, rng }), 0, o.ringGain ?? 0.6);
    return done(x, o.target ?? 0.15, RATE, 30);
  });

const leaves = (): HitDef =>
  hit('on-plant', 3, (_v, rng) => {
    const x = seconds(0.42, RATE);
    for (let k = 0; k < 26; k++) mixInto(x, burst(0.03, rng, 'band', rng.range(1500, 5200), 1.1, 0.001, 0.014, 0.6), at(rng.next() ** 1.5 * 0.34), 1 - 0.6 * (k / 26));
    return done(x, 0.1, RATE, 40);
  });

export const SURFACES = (): HitDef[] => [
  thud('on-wall', { hz: 520, low: 112, t60: 0.1 }),
  thud('on-tile', { hz: 900, low: 150, t60: 0.05, ringHz: 1560, ringGain: 0.5, ring: [[1, 1, 0.05], [2.1, 0.5, 0.03], [3.4, 0.3, 0.018]] }),
  thud('on-wood', { hz: 640, low: 128, t60: 0.08, ringHz: 410, ringGain: 0.7, ring: [[1, 1, 0.09], [2.3, 0.5, 0.05], [3.9, 0.25, 0.03]] }),
  thud('on-metal', { hz: 700, low: 140, t60: 0.05, ringHz: 640, ringGain: 0.7, ring: [[1, 1, 0.42], [1.71, 0.7, 0.3], [2.63, 0.5, 0.2], [3.9, 0.35, 0.12]] }),
  thud('on-glass', { hz: 1000, low: 170, t60: 0.04, ringHz: 1900, ringGain: 0.55, ring: [[1, 1, 0.2], [2.3, 0.6, 0.1], [4.2, 0.3, 0.05]] }),
  thud('on-china', { hz: 900, low: 160, t60: 0.04, ringHz: 1240, ringGain: 0.6, ring: [[1, 1, 0.16], [2.6, 0.6, 0.09], [4.7, 0.3, 0.04]] }),
  hit('on-soft', 3, (_v, rng) => {
    const x = seconds(0.32, RATE);
    mixInto(x, glide(0.26, RATE, (t) => 78 * (1 + 0.6 * Math.exp(-t * 30)), ad(0.006, 0.16)), 0, 1);
    mixInto(x, shape(biquad(pinkNoise(at(0.24), rng), 'low', 760, 0.7, RATE), RATE, (t) => smooth(0, 0.012, t) * Math.exp(-t * 20)), 0, 0.9);
    return done(x, 0.14, RATE, 40);
  }),
  hit('on-paper', 3, (_v, rng) => {
    const x = burst(0.12, rng, 'band', 1500, 0.6, 0.0006, 0.05, 1);
    for (let k = 0; k < 14; k++) mixInto(x, burst(0.018, rng, 'band', rng.range(2000, 5200), 1.2, 0.0004, 0.007, 0.5), at(rng.next() * 0.09));
    return done(x, 0.13, RATE, 20);
  }),
  leaves(),
  hit('on-water', 3, (_v, rng) => {
    const x = seconds(0.6, RATE);
    mixInto(x, shape(biquad(noise(at(0.34), rng), 'band', 1500, 0.6, RATE), RATE, (t) => (1 - Math.exp(-t * 400)) * Math.exp(-t * 14)), 0, 0.7);
    mixInto(x, glide(0.2, RATE, (t) => 150 + 240 * smooth(0, 0.12, t), ad(0.004, 0.13)), at(0.01), 0.7);
    for (let k = 0; k < 9; k++) mixInto(x, drop(rng, rng.range(700, 2000), 0.07), at(0.06 + rng.next() * 0.36), 0.3 * rng.range(0.4, 1));
    return done(x, 0.13, RATE, 50);
  }),
];

// ---------------------------------------------------------------- things that should have stayed where they were

/** Bits of glass or pottery run over the floor. */
function shards(rng: Rng, o: { hz: number; count: number; dur: number; t60: number }): [Float32Array, Float32Array] {
  return wide(() => {
    const x = seconds(o.dur + 0.4, RATE);
    for (let k = 0; k < o.count; k++) mixInto(x, modal(o.hz * rng.range(0.6, 2.3), 0.3, RATE, [[1, 1, o.t60], [2.3, 0.6, o.t60 * 0.5], [4.1, 0.3, o.t60 * 0.25]], { soft: 0.06, rng }), at(rng.next() ** 1.8 * o.dur), rng.range(0.2, 0.9) * (1 - (0.6 * k) / o.count));
    return x;
  });
}

export const THINGS = (): HitDef[] => [
  hit('spadlo-sklo', 2, (_v, rng) => {
    const ch = shards(rng, { hz: 2600, count: 24, dur: 0.75, t60: 0.12 });
    for (const c of ch) mixInto(c, burst(0.06, rng, 'band', 3100, 0.6, 0.0004, 0.028, 1.6));
    return done(narrow(ch, 0.7), 0.19, RATE, 60);
  }),
  hit('spadl-kvetinac', 2, (_v, rng) => {
    const ch = shards(rng, { hz: 720, count: 13, dur: 0.5, t60: 0.05 });
    for (const c of ch) {
      mixInto(c, modal(300, 0.2, RATE, [[1, 1, 0.07], [2.2, 0.7, 0.05], [3.6, 0.5, 0.03]], { soft: 0.2, rng }), 0, 1.3);
      mixInto(c, burst(0.14, rng, 'low', 480, 0.7, 0.0008, 0.07, 1.4));
    }
    return done(narrow(ch, 0.6), 0.2, RATE, 60);
  }),
  hit('spadl-hrnek', 3, (_v, rng) => {
    const x = seconds(0.9, RATE);
    let t = 0;
    for (const g of [1, 0.55, 0.36, 0.2]) {
      mixInto(x, modal(1180 * rng.range(0.94, 1.08), 0.4, RATE, [[1, 1, 0.2], [2.4, 0.6, 0.1], [4.5, 0.35, 0.05]], { soft: 0.08, rng }), at(t), g);
      mixInto(x, burst(0.02, rng, 'band', 1900, 0.8, 0.0003, 0.01, 0.7 * g), at(t));
      t += 0.2 * (0.5 + g * 0.5);
    }
    return done(x, 0.17, RATE, 50);
  }),
  hit('spadl-plech', 2, (_v, rng) => {
    const x = seconds(1.7, RATE);
    let t = 0;
    for (const g of [1, 0.6, 0.42, 0.28, 0.17]) {
      mixInto(x, modal(330 * rng.range(0.94, 1.08), 1, RATE, [[1, 1, 0.7], [1.62, 0.8, 0.5], [2.41, 0.7, 0.36], [3.5, 0.5, 0.2], [5.1, 0.35, 0.1]], { soft: 0.12, rng }), at(t), g);
      mixInto(x, tinHit(rng, 900, 0.1), at(t), g * 0.4);
      t += 0.27 * (0.42 + g * 0.58);
    }
    return done(x, 0.2, RATE, 80);
  }),
  hit('houpa-hrnec', 4, (_v, rng) => done(modal(420 * rng.range(0.86, 1.2), 1.1, RATE, [[1, 1, 0.8], [1.83, 0.6, 0.5], [2.74, 0.5, 0.34], [4.3, 0.25, 0.16]], { soft: 0.2, rng }), 0.13, RATE, 80)),
  hit('kachna', 3, (v, rng) => {
    // rubber: one squeak in, one out
    const k = [1, 1.1, 0.92][v]!;
    const x = seconds(0.66, RATE);
    const cry = (t0: number, d: number, a: number, b: number, g: number) => mixInto(x, tone({ hz: 620, dur: d, rate: RATE, rng, tables: [cycle([0.8, 1, 0.55, 0.7, 0.3, 0.25, 0.1], 620, RATE)], drift: 14, amp: (t) => smooth(0, 0.018, t) * (1 - smooth(d - 0.05, d, t)), cents: (t) => 1200 * Math.log2((k * (a + (b - a) * smooth(0, d * 0.5, t))) / 620) }), at(t0), g);
    cry(0, 0.26, 760, 520, 1);
    cry(0.31, 0.15, 560, 880, 0.45);
    mixInto(x, shape(biquad(noise(at(0.3), rng), 'band', 1900, 0.9, RATE), RATE, (t) => Math.exp(-t * 12)), 0, 0.12);
    return done(x, 0.15, RATE, 40);
  }),
  hit('radio', 2, (_v, rng) => {
    const dur = 1.15;
    const x = noise(at(dur), rng);
    const g = wander(dur, 0.045, rng);
    biquad(x, 'band', 2100, 0.6, RATE);
    shape(x, RATE, (t) => (0.3 + 0.9 * g(t)) * smooth(0, 0.01, t) * (1 - smooth(dur - 0.25, dur, t)));
    mixInto(x, glide(dur, RATE, (t) => 900 + 1600 * Math.abs(Math.sin(t * 7)), (t) => 0.25 * (1 - smooth(0.3, 0.8, t))), 0, 0.7);
    const voice = biquad(talk([{ v: 'a', d: 0.14, hz: 190, c: 't' }, { v: 'e', d: 0.12, hz: 210 }, { v: 'o', d: 0.2, hz: [200, 160], c: 'b' }], rng), 'band', 1300, 0.9, RATE);
    mixInto(x, voice, at(0.42), 3);
    return done(x, 0.12, RATE, 60);
  }),
  hit('zapraskalo', 2, (_v, rng) => {
    const x = seconds(0.5, RATE);
    for (let k = 0; k < 11; k++) mixInto(x, modal(rng.range(1700, 4200), 0.12, RATE, [[1, 1, 0.05], [2.2, 0.5, 0.025]], { soft: 0.04, rng }), at(rng.next() ** 1.7 * 0.3), rng.range(0.3, 1));
    mixInto(x, burst(0.04, rng, 'band', 2600, 0.8, 0.0003, 0.018, 1));
    return done(x, 0.14, RATE, 40);
  }),
  hit('budik', 1, (_v, rng) => {
    const dur = 1.5;
    const x = seconds(dur + 0.6, RATE);
    for (let k = 0; k * 0.044 < dur; k++) mixInto(x, modal((k % 2 ? 2140 : 1870) * rng.range(0.995, 1.005), 0.7, RATE, [[1, 1, 0.5], [2.71, 0.5, 0.2], [5.1, 0.25, 0.08]], { soft: 0.06, rng }), at(k * 0.044), rng.range(0.75, 1));
    mixInto(x, shape(biquad(noise(at(dur), rng), 'band', 900, 1, RATE), RATE, (t) => 0.4 * Math.sin(TAU * 11.3 * t) ** 2), 0, 0.5);
    return done(x, 0.17, RATE, 90);
  }),
  hit('kukacky', 1, (_v, rng) => {
    const x = seconds(1.7, RATE);
    mixInto(x, modal(520, 0.12, RATE, [[1, 1, 0.05], [2.6, 0.6, 0.03]], { soft: 0.2, rng }), 0, 0.9);
    const coo = (t: number, hz: number, d: number) => {
      const y = tone({ hz, dur: d + 0.06, rate: RATE, rng, tables: [cycle([1, 0.1, 0.16], hz, RATE)], amp: (u) => smooth(0, 0.02, u) * (1 - smooth(d - 0.05, d + 0.05, u)) });
      mixInto(y, shape(biquad(noise(y.length, rng), 'band', hz * 2, 1.6, RATE), RATE, (u) => smooth(0, 0.02, u) * (1 - smooth(d - 0.05, d + 0.05, u))), 0, 0.25);
      mixInto(x, y, at(t));
    };
    for (const t of [0.12, 0.86]) {
      coo(t, 659, 0.2);
      coo(t + 0.3, 523, 0.3);
    }
    return done(x, 0.15, RATE, 80);
  }),
  hit('televize', 1, (_v, rng) => {
    const x = seconds(0.9, RATE);
    mixInto(x, modal(900, 0.06, RATE, [[1, 1, 0.02], [2.4, 0.6, 0.012]], { soft: 0.1, rng }), 0, 1.2);
    mixInto(x, glide(0.5, RATE, (t) => 5200 * Math.exp(-t * 7) + 90, (t) => 0.4 * Math.exp(-t * 6)), at(0.02));
    for (let k = 0; k < 26; k++) mixInto(x, burst(0.006, rng, 'high', 3800, 0.8, 0.0002, 0.003, 0.5), at(0.05 + rng.next() ** 1.6 * 0.7), 1 - k / 30);
    return done(x, 0.13, RATE, 60);
  }),
  hit('kytara', 2, (_v, rng) => {
    const x = seconds(2.4, RATE);
    [40, 45, 50.3, 54.7, 59.2, 64].forEach((m, i) => mixInto(x, pluck({ hz: midiHz(m), dur: 2.2, rate: RATE, rng, t60: 1.7, t60hi: 0.5, bright: 3000, pick: 0.2 }), at(i * 0.021 + rng.next() * 0.006), 0.8));
    mixInto(x, modal(105, 0.3, RATE, [[1, 1, 0.16], [2, 0.6, 0.1]], { soft: 0.5, rng }), 0, 1.6);
    return done(x, 0.17, RATE, 200);
  }),
  hit('bouchlo', 3, (_v, rng) => {
    const x = seconds(0.6, RATE);
    let t = 0;
    for (const g of [1, 0.45, 0.24]) {
      mixInto(x, modal(230 * rng.range(0.94, 1.08), 0.16, RATE, [[1, 1, 0.07], [2.1, 0.6, 0.04], [3.3, 0.3, 0.02]], { soft: 0.4, rng }), at(t), g);
      mixInto(x, burst(0.05, rng, 'low', 600, 0.8, 0.001, 0.025, g), at(t));
      t += 0.15 * (0.5 + g * 0.5);
    }
    return done(x, 0.17, RATE, 30);
  }),
  hit('papir', 2, (_v, rng) => {
    const dur = 0.7;
    const g = wander(dur, 0.05, rng);
    const x = pinkNoise(at(dur), rng);
    sweep(x, 'band', (t) => 1200 + 900 * g(t), 0.8, RATE);
    shape(x, RATE, (t) => (0.5 + 0.5 * Math.sin(TAU * (9 * t - 4 * t * t))) * (1 - smooth(0.2, dur, t)));
    return done(x, 0.09, RATE, 40);
  }),
];

// ---------------------------------------------------------------- when noise is free

/** The old fridge shakes itself to sleep. */
export const fridge = (): HitDef =>
  hit('drnci', 1, (_v, rng) => {
    const dur = 3.7;
    const env = points([[0, 0], [0.12, 1], [2.7, 0.9], [3.2, 0.35], [dur, 0]]);
    const ch = wide(() => {
      const x = tone({ hz: 50, dur, rate: RATE, rng, tables: [cycle([1, 0.9, 0.5, 0.65, 0.2, 0.4, 0.15, 0.2, 0.1, 0.16], 50, RATE)], amp: (t) => env(t) * (0.8 + 0.2 * Math.sin(TAU * 12.5 * t)), drift: 5 });
      for (let t = 0.05; t < 3.3; t += 0.04 * rng.range(0.94, 1.06)) mixInto(x, modal(rng.range(600, 1500), 0.05, RATE, [[1, 1, 0.02], [2.7, 0.6, 0.012]], { soft: 0.1, rng }), at(t), 0.5 * env(t) * rng.range(0.2, 1));
      mixInto(x, tinHit(rng, 420, 0.3), at(0.02), 0.9);
      mixInto(x, tinHit(rng, 380, 0.4), at(3.24), 0.8);
      return x;
    });
    warm(ch, 1.4);
    return done(narrow(ch, 0.7), 0.17, RATE, 80);
  });

/** Eighty thousand people and one commentator, all inside a small television. */
export const goal = (): HitDef =>
  hit('gol', 1, (_v, rng) => {
    const dur = 4.1;
    const env = points([[0, 0.25], [0.4, 1], [2.6, 0.85], [3.4, 0.4], [dur, 0]]);
    const ch = wide(() => {
      const x = seconds(dur, RATE);
      const c = pinkNoise(at(dur), rng);
      const g = wander(dur, 0.12, rng);
      for (const [hz, q, k] of [[640, 1.6, 1], [1080, 2, 0.8], [2500, 2, 0.25]] as const) mixInto(x, sweep(c.slice(), 'band', (t) => hz * (0.92 + 0.14 * g(t)), q, RATE), 0, k);
      shape(x, RATE, (t) => env(t) * (0.8 + 0.3 * g(t)));
      for (let k = 0; k < 5; k++) mixInto(x, tone({ hz: rng.range(1900, 2700), dur: 0.5, rate: RATE, rng, tables: [cycle([1, 0.1], 2300, RATE)], amp: (t) => 0.09 * Math.sin((Math.PI * t) / 0.5), cents: (t) => 180 * Math.sin(TAU * 5 * t) }), at(rng.range(0.3, 3)));
      return x;
    });
    const call = talk([{ v: 'o', d: 2.5, hz: [250, 205], c: 'k' }], rng, { rough: 0.15, vibrato: 60, tube: 1.05 });
    for (const c of ch) {
      mixInto(c, call, at(0.08), 0.5);
      highpass1(c, 260, RATE);
      lowpass1(c, 5200, RATE);
    }
    return done(narrow(ch, 0.6), 0.16, RATE, 120);
  });

/** Water finds its way through the old pipes. */
export const pipes = (): HitDef =>
  hit('trubky', 1, (_v, rng) => {
    const dur = 3.9;
    const env = points([[0, 0.3], [0.3, 1], [2.9, 0.9], [dur, 0]]);
    const ch = wide(() => {
      const x = seconds(dur, RATE);
      for (let t = 0.02; t < 3.4; ) {
        const big = rng.next() < 0.45;
        const hz = big ? rng.range(110, 190) : rng.range(240, 520);
        mixInto(x, glide(big ? 0.2 : 0.11, RATE, (u) => hz * (0.7 + 1.1 * smooth(0, big ? 0.16 : 0.09, u)), ad(0.012, big ? 0.17 : 0.09)), at(t), env(t) * rng.range(0.5, 1));
        t += big ? rng.range(0.12, 0.2) : rng.range(0.05, 0.12);
      }
      const w = shape(biquad(pinkNoise(at(dur), rng), 'band', 480, 1.6, RATE), RATE, (t) => 0.8 * env(t));
      mixInto(x, w);
      for (const t of [0.05, 0.9, 1.9, 2.35, 3.1]) mixInto(x, modal(rng.range(170, 230), 0.8, RATE, [[1, 1, 0.5], [2.76, 0.7, 0.3], [5.4, 0.4, 0.12]], { soft: 0.2, rng }), at(t), 0.5);
      return x;
    });
    return done(narrow(ch, 0.75), 0.17, RATE, 120);
  });

/** The night express runs behind the house. */
export const train = (): HitDef =>
  hit('vlak', 1, (_v, rng) => {
    const dur = 5;
    const env = points([[0, 0], [1.5, 1], [3, 0.95], [dur, 0]]);
    const ch = wide((side) => {
      const x = brownNoise(at(dur), rng);
      biquad(x, 'low', 260, 0.8, RATE);
      shape(x, RATE, (t) => env(t) * 0.9);
      for (let t = 0.1; t < dur - 0.4; t += 0.62) for (const [d, g] of [[0, 0.75], [0.15, 1]] as const) {
        const y = seconds(0.3, RATE);
        mixInto(y, glide(0.22, RATE, (u) => 70 * (1 + 0.9 * Math.exp(-u * 40)), ad(0.003, 0.14)), 0, 1.3);
        mixInto(y, modal(330, 0.2, RATE, [[1, 1, 0.09], [2.8, 0.6, 0.05]], { soft: 0.3, rng }), 0, 0.5);
        // from the left to the right
        const p = (t + d) / dur;
        mixInto(x, y, at(t + d), g * env(t) * (side ? 0.35 + p : 1.35 - p));
      }
      const horn = (hz: number) => tone({ hz, dur: 1.1, rate: RATE, rng, tables: [cycle([1, 0.7, 0.5, 0.3, 0.2, 0.1], hz, RATE)], amp: (t) => smooth(0, 0.1, t) * (1 - smooth(0.8, 1.08, t)), cents: (t) => -90 * smooth(0.5, 1.1, t) });
      for (const hz of [311, 370, 466]) mixInto(x, lowpass1(horn(hz), 900, RATE), at(0.7), 0.13);
      return x;
    });
    return done(narrow(ch, 0.9), 0.17, RATE, 200);
  });

/** Everybody by the pond at once. */
export const frogs = (): HitDef =>
  hit('zaby', 1, (_v, rng) => {
    const dur = 4.5;
    const ch = [seconds(dur + 0.6, RATE), seconds(dur + 0.6, RATE)] as [Float32Array, Float32Array];
    for (let who = 0; who < 7; who++) {
      const p = rng.next();
      const every = rng.range(0.55, 0.95);
      const slow = rng.range(0.62, 1.15);
      const y = frog().render(who % 3, rng).ch[0]!;
      const n = Math.floor(y.length / slow);
      const z = new Float32Array(n);
      for (let i = 0; i < n; i++) z[i] = y[Math.min(y.length - 1, Math.floor(i * slow))]!;
      for (let t = rng.next() * 0.5; t < dur - 0.5; t += every * rng.range(0.85, 1.2)) {
        const g = rng.range(0.4, 1) * Math.sin(Math.PI * clamp((t + 0.4) / dur, 0, 1)) ** 0.5;
        mixInto(ch[0], z, at(t), g * Math.cos((p * Math.PI) / 2));
        mixInto(ch[1], z, at(t), g * Math.sin((p * Math.PI) / 2));
      }
    }
    return done(ch, 0.13, RATE, 120);
  });

// ---------------------------------------------------------------- the air of a room

export const fridgeHum = (): HitDef =>
  endless('lednicka', 4, 22050, 0.08, (n, rng) => {
    const x = tone({ hz: 50, dur: n / 22050, rate: 22050, rng, tables: [cycle([0.6, 1, 0.25, 0.5, 0.1, 0.22, 0.05, 0.1], 50, 22050)], amp: (t) => 0.85 + 0.15 * Math.sin(TAU * 0.5 * t), drift: 3 });
    mixInto(x, biquad(pinkNoise(n, rng), 'band', 320, 0.8, 22050), 0, 0.5);
    return [x];
  });

/** A match with the sound turned down. */
export const telly = (): HitDef =>
  endless('zapas', 9, 22050, 0.05, (n, rng) => {
    const dur = n / 22050;
    const x = pinkNoise(n, rng);
    const g = wander(dur, 0.8, rng);
    sweep(x, 'band', (t) => 620 + 260 * g(t), 0.9, 22050);
    shape(x, 22050, (t) => 0.35 + 0.4 * g(t));
    let t = 0.2;
    while (t < dur - 1.6) {
      const say: Syllable[] = Array.from({ length: 4 + rng.int(5) }, () => ({ v: 'aeiou'[rng.int(5)]!, d: rng.range(0.07, 0.15), hz: rng.range(150, 205), c: rng.next() < 0.6 ? (['k', 't', 's', 'b'] as const)[rng.int(4)] : undefined }) as Syllable);
      const y = talk(say, rng);
      // half the rate is enough for a small speaker
      const z = new Float32Array(Math.floor(y.length / 2));
      for (let i = 0; i < z.length; i++) z[i] = (y[2 * i]! + (y[2 * i + 1] ?? 0)) / 2;
      mixInto(x, z, at(t, 22050), 1.1);
      t += z.length / 22050 + rng.range(0.25, 0.9);
    }
    biquad(x, 'band', 1150, 0.7, 22050);
    return [x];
  });

/** The last drops of a bath. */
export const drip = (): HitDef =>
  hit('kap', 5, (_v, rng) => {
    const x = seconds(0.5, RATE);
    mixInto(x, drop(rng, 900 * rng.range(0.75, 1.35), 0.12, 1.7), 0, 1);
    mixInto(x, burst(0.008, rng, 'high', 4200, 0.8, 0.0003, 0.004, 0.4));
    mixInto(x, drop(rng, 1500 * rng.range(0.9, 1.1), 0.06, 1.3), at(rng.range(0.07, 0.12)), 0.35);
    return done(x, 0.08, RATE, 40);
  });

/** Blue lamp for insects (loop). */
export const lampHum = (): HitDef =>
  endless('lampa', 2.4, 32000, 0.06, (n, rng) => {
    const x = tone({ hz: 100, dur: n / 32000, rate: 32000, rng, tables: [cycle([0.5, 1, 0.4, 0.7, 0.3, 0.4, 0.2, 0.3, 0.14, 0.2, 0.1], 100, 32000)], amp: (t) => 0.8 + 0.2 * Math.sin(TAU * 3.3 * t), drift: 2 });
    for (let t = 0; t < n / 32000 - 0.02; t += rng.range(0.05, 0.4)) mixInto(x, burst(0.01, rng, 'high', 3600, 0.8, 0.0003, 0.004, 0.8), at(t, 32000));
    return [x];
  });

// ---------------------------------------------------------------- gifts

export const GIFTS = (): HitDef[] => [
  /** a leaf with a parcel sails down */
  hit('listek', 2, (_v, rng) => {
    const dur = 1.5;
    const x = tone({ hz: 880, dur, rate: RATE, rng, tables: [cycle([1, 0.08, 0.04], 880, RATE)], amp: (t) => 0.7 * Math.sin((Math.PI * t) / dur) ** 1.2, cents: (t) => -900 * (t / dur) + 190 * Math.sin(TAU * 1.9 * t) });
    const b = shape(biquad(noise(x.length, rng), 'band', 2300, 0.9, RATE), RATE, (t) => 0.4 * Math.sin(TAU * 1.9 * t) ** 2 * Math.sin((Math.PI * t) / dur));
    mixInto(x, b);
    return done(x, 0.07, RATE, 80);
  }),
  /** two corks into two ears */
  hit('spunty', 1, (_v, rng) => {
    const x = seconds(0.7, RATE);
    for (const [t, k] of [[0, 1], [0.24, 1.25]] as const) {
      mixInto(x, glide(0.14, RATE, (u) => 460 * k * (1.5 - 0.9 * smooth(0, 0.05, u)), (u) => (1 - Math.exp(-u * 1500)) * Math.exp(-u * 48)), at(t), 1);
      mixInto(x, burst(0.03, rng, 'band', 700, 0.9, 0.001, 0.018, 0.7), at(t));
    }
    return done(x, 0.17, RATE, 40);
  }),
  hit('moskytiera', 1, (_v, rng) => {
    const dur = 0.9;
    const g = wander(dur, 0.03, rng);
    const ch = wide(() => shape(sweep(noise(at(dur), rng), 'band', (t) => 3400 - 2100 * smooth(0, 0.7, t) + 700 * g(t), 0.7, RATE), RATE, (t) => Math.sin((Math.PI * t) / dur) ** 1.4 * (0.4 + 0.6 * g(t))));
    return done(narrow(ch, 0.8), 0.11, RATE, 60);
  }),
  /** psssst, twice */
  hit('sprej', 1, (_v, rng) => {
    const dur = 1.35;
    const env = points([[0, 0], [0.03, 1], [0.42, 0.9], [0.5, 0], [0.62, 0], [0.65, 1], [1.2, 0.8], [dur, 0]]);
    const ch = wide(() => shape(biquad(noise(at(dur), rng), 'high', 2600, 0.7, RATE), RATE, env));
    return done(narrow(ch, 0.6), 0.1, RATE, 40);
  }),
  hit('natahuje', 1, (_v, rng) => {
    const x = seconds(1.1, RATE);
    for (let k = 0; k < 13; k++) mixInto(x, modal(1500 + 60 * k, 0.05, RATE, [[1, 1, 0.018], [2.3, 0.6, 0.01]], { soft: 0.08, rng }), at(k * 0.047 + (k > 6 ? 0.16 : 0)), 0.8);
    mixInto(x, modal(2350, 0.4, RATE, [[1, 1, 0.3], [2.76, 0.4, 0.1]], { soft: 0.06, rng }), at(0.84), 0.7);
    return done(x, 0.11, RATE, 60);
  }),
  /** the frog's tongue */
  hit('mlask', 3, (_v, rng) => {
    const x = seconds(0.34, RATE);
    mixInto(x, glide(0.1, RATE, (t) => 340 + 900 * smooth(0, 0.07, t), (t) => Math.sin(Math.PI * Math.min(1, t / 0.1)) ** 1.3), 0, 0.6);
    mixInto(x, burst(0.04, rng, 'band', 1400, 1, 0.0006, 0.018, 1.1), at(0.09));
    mixInto(x, drop(rng, 430, 0.09, 1.9), at(0.1), 0.9);
    return done(x, 0.16, RATE, 30);
  }),
];

// ---------------------------------------------------------------- paper, ink, stage

/** Finger on thick paper. */
export const tap = (): HitDef =>
  hit('tap', 4, (_v, rng) => {
    const x = seconds(0.12, RATE);
    mixInto(x, burst(0.04, rng, 'band', 1700 * rng.range(0.9, 1.1), 0.7, 0.0006, 0.018, 1.7));
    mixInto(x, glide(0.08, RATE, (t) => 240 * (1 + 0.6 * Math.exp(-t * 90)), ad(0.001, 0.045)), 0, 0.6);
    return done(x, 0.11, RATE, 14);
  });

export const page = (): HitDef =>
  hit('page', 3, (_v, rng) => {
    const dur = 0.56 * rng.range(0.92, 1.1);
    const g = wander(dur, 0.013, rng);
    const ch = wide(() => shape(sweep(noise(at(dur), rng), 'band', (t) => 1500 + 2900 * smooth(0, dur * 0.6, t) - 1700 * smooth(dur * 0.6, dur, t) + 700 * g(t), 0.6, RATE), RATE, (t) => Math.sin((Math.PI * t) / dur) ** 1.6 * (0.2 + 0.9 * g(t) ** 2)));
    for (const c of ch) mixInto(c, burst(0.07, rng, 'low', 480, 0.7, 0.002, 0.04, 0.9), at(dur * 0.78));
    return done(narrow(ch, 0.7), 0.095, RATE, 30);
  });

/** A yellow star is glued on, or a big rubber stamp comes down. */
export const stamp = (): HitDef =>
  hit('stamp', 3, (_v, rng) => {
    const x = seconds(0.36, RATE);
    mixInto(x, glide(0.18, RATE, (t) => 96 + 110 * Math.exp(-t * 60), ad(0.0014, 0.12)), 0, 1.2);
    mixInto(x, burst(0.05, rng, 'band', 1250, 0.7, 0.0005, 0.022, 0.9));
    mixInto(x, burst(0.03, rng, 'band', 2500, 0.9, 0.002, 0.016, 0.3), at(0.15));
    return done(x, 0.19, RATE, 20);
  });

/** Peel it off, press it down. */
export const peel = (): HitDef =>
  hit('peel', 3, (_v, rng) => {
    const dur = 0.4;
    const g = wander(dur, 0.009, rng);
    const x = noise(at(dur), rng);
    sweep(x, 'band', (t) => 1500 + 3300 * smooth(0, 0.24, t), 1.2, RATE);
    shape(x, RATE, (t) => g(t) ** 2.4 * smooth(0, 0.02, t) * (1 - smooth(0.2, 0.26, t)));
    mixInto(x, burst(0.05, rng, 'band', 800, 0.8, 0.0008, 0.022, 1), at(0.29));
    mixInto(x, glide(0.1, RATE, (t) => 180 * (1 + 0.5 * Math.exp(-t * 60)), ad(0.001, 0.06)), at(0.29), 0.7);
    return done(x, 0.11, RATE, 20);
  });

/** An eye is open. Heart, clock and one string that should not be there. */
export const tense = (): HitDef =>
  hit('oko', 1, (_v, rng) => {
    const dur = 3;
    const ch = wide((side) => {
      const x = seconds(dur, RATE);
      for (const [hz, g] of [[1318.5, 1], [1396.9, 0.8]] as const)
        mixInto(x, tone({ hz: hz * (side ? 1.001 : 0.999), dur, rate: RATE, rng, tables: [cycle([1, 0.4, 0.25, 0.12, 0.06], hz, RATE)], drift: 5, amp: (t) => g * (0.12 + 0.14 * smooth(0, 2.4, t)) * smooth(0, 0.06, t) * (1 - smooth(2.6, dur, t)) * (0.55 + 0.45 * Math.sin(TAU * 11 * t)) }));
      for (let b = 0; b < 5; b++) for (const [d, g] of [[0, 1], [0.17, 0.7]] as const) mixInto(x, glide(0.24, RATE, (t) => 52 * (1 + 0.8 * Math.exp(-t * 30)), ad(0.006, 0.17)), at(0.1 + b * 0.54 + d), g * 1.5);
      for (let b = 0; b < 5; b++) mixInto(x, modal(b % 2 ? 1500 : 1900, 0.05, RATE, [[1, 1, 0.018], [2.2, 0.5, 0.01]], { soft: 0.08, rng }), at(0.37 + b * 0.54), 0.34);
      return x;
    });
    return done(narrow(ch, 0.8), 0.13, RATE, 120);
  });

/** The band stops as if somebody held the record. */
export const halt = (): HitDef =>
  hit('halt', 1, (_v, rng) => {
    const x = seconds(0.6, RATE);
    const y = noise(at(0.5), rng);
    sweep(y, 'band', (t) => 700 + 2600 * Math.abs(Math.sin(t * 15)) * Math.exp(-t * 3), 2.2, RATE);
    shape(y, RATE, (t) => Math.exp(-t * 5) * (0.3 + 0.7 * Math.abs(Math.sin(t * 15))));
    mixInto(x, y);
    mixInto(x, burst(0.03, rng, 'low', 300, 0.8, 0.0006, 0.02, 1.2));
    return done(x, 0.15, RATE, 40);
  });

/** Whispered cheering of people who must not wake anybody. */
export const hush = (): HitDef =>
  hit('sepot', 1, (_v, rng) => {
    const dur = 2.6;
    const env = points([[0, 0.2], [0.3, 1], [1.4, 0.8], [dur, 0]]);
    const ch = wide(() => {
      const x = seconds(dur, RATE);
      for (let p = 0; p < 9; p++) {
        const hz = rng.range(1300, 2400);
        for (let t = rng.next() * 0.3; t < dur - 0.2; t += rng.range(0.13, 0.24)) mixInto(x, burst(0.04, rng, 'band', hz, 1.2, 0.002, 0.018, 0.5), at(t), env(t) * rng.range(0.4, 1));
      }
      const y = pinkNoise(at(dur), rng);
      const g = wander(dur, 0.16, rng);
      sweep(y, 'band', (t) => 1500 + 1300 * g(t), 1.4, RATE);
      mixInto(x, shape(y, RATE, (t) => env(t) * g(t) * 0.7));
      return x;
    });
    return done(narrow(ch, 0.8), 0.07, RATE, 100);
  });
