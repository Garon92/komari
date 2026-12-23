/** The cover: somebody very small tiptoes over a sleeping man. A blues in A minor for kazoo, clarinet, vibes and fingers. */
import { comp, drums, mel, part, section, shift, type Chord, type Song } from '../../kit/game/audio/score.ts';

/** The theme of all mosquitoes: three steps up, a slide down. Every room plays it in its own way. */
export const HEAD =
  'a4* c5* e5* . eb5:1.5 d5 | c5* b4* bb4* . a4:1 .:1 | a4* c5* e5* . eb5:1.5 d5 | c5* d5* eb5* . e5:1 g5:1 | ' +
  'd5* f5* a5* . ab5:1.5 g5 | f5* e5* eb5* . d5:1 .:1 | a4* c5* e5* . eb5:1.5 d5 | c5* b4* bb4* . a4:1 .:1 | ' +
  'c5:1 eb5 c5 f5:1 eb5 c5 | b4:1 d5 b4 e5:1 d5 b4 | a4* c5* e5* g#5* a5:2 | .:4';
const UNDER =
  'e4* a4* c5* . c5:1.5 b4 | a4* g#4* g4* . f#4:1 .:1 | e4* a4* c5* . c5:1.5 b4 | a4* b4* c5* . c#5:1 e5:1 | ' +
  'a4* d5* f5* . f5:1.5 e5 | d5* c5* b4* . a4:1 .:1 | e4* a4* c5* . c5:1.5 b4 | a4* g#4* g4* . f#4:1 .:1 | ' +
  'a4:1 a4 a4 c5:1 a4 a4 | g#4:1 g#4 g#4 b4:1 g#4 g#4 | e4* a4* c5* e5* f#5:2 | .:4';
export const BLUES = 'Am6 | Am6 | Am6 | A7 | Dm6 | Dm6 | Am6 | Am6 | F7 | E7 | Am6 | E7';
const STEPS =
  'a1:1 .:1 c2:1 .:1 | d2:1 d#2:1 e2:1 g1:1 | a1:1 .:1 c2:1 .:1 | a1:1 c#2:1 e2:1 c#2:1 | d2:1 .:1 f2:1 .:1 | g2:1 g#2:1 a2:1 c2:1 | ' +
  'a1:1 .:1 c2:1 .:1 | d2:1 d#2:1 e2:1 g1:1 | f1:1 .:1 a1:1 c2:1 | e1:1 .:1 g#1:1 b1:1 | a1:1 c2:1 d2:1 d#2:1 | e2:1 .:1 e1:1 g#1:1';

const feet = (text: string) => part('bass', mel(text, { vel: 0.8, gate: 0.62 }));
const fingers = (c: Chord[], fill = '....x..o....x.xx') => drums(c, { snap: '....x.......x...', stir: 'x.......x.......', brush: '....x..o....x..o' }, { last: { snap: '....x.......x...', stir: 'x.......x.......', brush: fill } });
const chimes = (c: Chord[], p = '...x.... .x......', vel = 0.42) => part('vibes', comp(c, p, { center: 63, voices: 3, vel, hold: 1.4 }));

export const OBALKA: Song = {
  id: 'obalka', bpm: 108, swing: 0.64, gain: 1.05,
  channels: {
    kazoo: { inst: 'kazoo', gain: 0.48, pan: -0.16, send: 0.24 },
    clar: { inst: 'clarinet', gain: 0.66, pan: 0.2, send: 0.26 },
    vibes: { inst: 'vibes', gain: 0.53, pan: 0.32, send: 0.3 },
    bass: { inst: 'bass', gain: 0.64, send: 0.08 },
    snap: { inst: 'snap', gain: 0.44, pan: -0.28, send: 0.3, drum: true },
    brush: { inst: 'brush', gain: 0.36, pan: 0.12, send: 0.14, drum: true },
    stir: { inst: 'stir', gain: 0.26, pan: 0.12, send: 0.1, drum: true },
    wah: { inst: 'wah', gain: 0.38, pan: 0.02, send: 0.24, from: 0.3 },
  },
  sections: {
    intro: section(4, 'Am6 | Am6 | Am6 | E7', (c) => [
      feet('a1:1 .:1 c2:1 .:1 | d2:1 d#2:1 e2:1 g1:1 | a1:1 .:1 c2:1 .:1 | e2:1 .:1 e1:1 g#1:1'), ...drums(c, { snap: '....x.......x...' }),
      part('kazoo', mel('.:4 | .:2 e5 f5 e5 d#5 | .:4 | .:4', { vel: 0.5, gate: 0.99 })),
    ]),
    A: section(4, BLUES, (c) => [
      part('kazoo', mel(HEAD, { vel: 0.78 })), feet(STEPS), ...fingers(c), chimes(c), part('vibes', mel('.:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:1 e6? d6 b5 g#5 f5 e5', { vel: 0.62 })),
    ]),
    // now they are two, and the trombone turns over in bed
    A2: section(4, BLUES, (c) => [
      part('clar', mel(HEAD, { vel: 0.78 })), part('kazoo', mel(UNDER, { vel: 0.56 })), feet(STEPS), ...fingers(c, '....x..o..x.xxx.'), chimes(c, '.......x ........'),
      part('wah', mel('.:4 | .:2 e4:1 g4:1 | .:4 | .:4 | .:4 | .:2 a4:1 f4:1 | .:4 | .:2 e4:1 c4:1 | .:4 | .:4 | .:4 | e4:1 d4:1 b3? .:1 .', { vel: 0.7 })),
    ]),
    // what he dreams about
    B: section(4, 'Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | F7 | Bm7b5 | E7', (c) => [
      part('vibes', mel('e5:1.5 g5 b5:1 a5:1 | g5:1.5 e5 c#5:2 | f5:1.5 a5 c6:1 b5:1 | a5:1.5 f5 d5:2 | e5:1.5 g5 b5:1 d6:1 | c6:1.5 a5 eb5:2 | d5:1 f5:1 a5:1 g5:1 | g#5:2 e5:1 .:1', { vel: 0.68, gate: 0.99 })),
      part('clar', mel('g4:4 | g4:4 | f4:4 | f4:4 | e4:4 | eb4:4 | a4:4 | g#4:3 .:1', { vel: 0.3 })),
      feet('c2:1 .:1 e2:1 g2:1 | a2:1 .:1 e2:1 c#2:1 | d2:1 .:1 f2:1 a2:1 | g2:1 .:1 d2:1 b1:1 | c2:1 .:1 e2:1 g2:1 | f2:1 .:1 c2:1 a1:1 | b1:1 .:1 d2:1 f2:1 | e2:1 .:1 e1:1 g#1:1'),
      ...drums(c, { stir: 'x...x...x...x...', brush: '....o.......o...' }),
      part('kazoo', mel('.:4 | .:3 c#6? d6? | .:4 | .:3 d6? eb6? | .:4 | .:4 | .:4 | .:2 b4 d5 e5 g#5', { vel: 0.46, gate: 0.7 })),
    ]),
    // psst: only the feet are heard
    C: section(4, 'Am6 | Am6 | Am6 | Am6 | F7 | F7 | E7 | E7', (c) => [
      part('clar', mel('a3* . c4* . b3* . bb3* . | a3:1 .:3 | a3* . c4* . eb4* . d4* . | c4:1 .:3 | f4* . eb4* . c4* . a3* . | c4:1 .:3 | e4* . d4* . b3* . g#3* . | .:4', { vel: 0.8 })),
      part('bass', mel('a1* . c2* . b1* . bb1* . | a1:1 .:3 | a1* . c2* . eb2* . d2* . | c2:1 .:3 | f2* . eb2* . c2* . a1* . | c2:1 .:3 | e2* . d2* . b1* . g#1* . | e1:1 .:3', { vel: 0.72 })),
      part('kazoo', mel('.:4 | .:1.5 e5 f5 e5 d#5 e5 | .:4 | .:1.5 e5 f#5 g5 f#5 e5 | .:4 | .:1.5 c5 db5 c5 b4 c5 | .:4 | .:1 b4 d5 e5 g#5 b5:1', { vel: 0.66, gate: 0.98 })),
      ...drums(c, { snap: '....x.......x...' }, { last: { snap: '....x...x.x.....', brush: '........o.o.xxxx' } }),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'C', 'A2', 'B'], loop: 1,
};

/** The head for others, moved. */
export const theme = (up: number, vel = 0.78) => shift(mel(HEAD, { vel }), up);
export const under = (up: number, vel = 0.56) => shift(mel(UNDER, { vel }), up);
