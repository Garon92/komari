/** Garden: two guitars, a bass and a violin on the lawn, the way they played it in Paris before the war. D minor. */
import { arp, bass, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'Dm6 | Dm6 | Gm6 | A7 | Dm6 | Bb7 | A7 | Dm6';
const tune =
  'd5* f5* a5* . g#5:1.5 a5 | f5* e5* eb5* . d5:1 .:1 | g4* bb4* d5* . e5:1.5 d5 | c#5* bb4* a4* . g4:1 .:1 | ' +
  'd5* f5* a5* . bb5:1.5 a5 | ab5* f5* d5* . bb4:1 .:1 | a4:1/3 c#5:1/3 e5:1/3 g5:1/3 e5:1/3 c#5:1/3 bb4:1 a4:1 | d5:1.5 a4 d5:1 .:1';

/** la pompe: soft on one and three, dry on two and four */
const pump = (c: Chord[], vel = 0.62) => part('pump', comp(c, 'oXoX', { center: 57, voices: 4, step: 1, vel, hold: 0.26, strum: 9 }));
const low = (c: Chord[]) => part('bass', bass(c, '1 . 5 .', { low: 31, gate: 0.7, vel: 0.8 }));
const brush = (c: Chord[]) => drums(c, { brush: '....x..o....x..o', snap: '....o.......o...' }, { last: { brush: '....x..o..x.xxx.', snap: '....o.......o...' } });

export const ZAHRADA: Song = {
  id: 'zahrada', bpm: 108, swing: 0.62, gain: 1.05,
  channels: {
    lead: { inst: 'guitar', gain: 0.74, pan: -0.12, send: 0.2 },
    violin: { inst: 'strings', gain: 0.34, pan: 0.24, send: 0.3 },
    clar: { inst: 'clarinet', gain: 0.52, pan: 0.18, send: 0.28, from: 0.4 },
    pump: { inst: 'guitar', gain: 0.42, pan: 0.34, send: 0.1 },
    bass: { inst: 'bass', gain: 0.63, send: 0.06 },
    brush: { inst: 'brush', gain: 0.26, pan: -0.3, send: 0.14, drum: true, from: 0.3 },
    snap: { inst: 'snap', gain: 0.4, pan: 0.4, send: 0.24, drum: true, from: 0.5 },
    kazoo: { inst: 'kazoo', gain: 0.48, pan: 0, send: 0.22, from: 0.62 },
  },
  sections: {
    intro: section(4, 'Dm6 | Bb7 | A7 | Dm6', (c) => [pump(c, 0.54), low(c), part('lead', mel('.:4 | .:2 d5:1/3 f5:1/3 ab5:1/3 bb5:1 | a5* g5* e5* . c#5:1 a4:1 | d5:1 .:3', { vel: 0.7 }))]),
    A: section(4, chordsA, (c) => [part('lead', mel(tune, { vel: 0.8 })), pump(c), low(c), ...brush(c), part('clar', mel('.:4 | .:2 a4 b4 d5 f5 | .:4 | .:2 e4 g4 a4 c#5 | .:4 | .:2 f4 ab4 bb4 d5 | .:4 | .:4', { vel: 0.58, gate: 0.7 }))]),
    B: section(4, 'F6 | D7 | Gm7 | C7 | F6 | D7 | Gm7 C7 | A7', (c) => [
      part('violin', mel('c5:1.5 a4 c5:1 f5:1 | f#5:1.5 d5 a5:2 | g5:1.5 d5 bb5:1 a5:1 | g5:1.5 e5 c5:2 | a5:1.5 f5 a5:1 c6:1 | c6:1.5 a5 f#5:2 | g5:1 bb5:1 a5 g5 e5 c5 | c#5:1 e5:1 g5:1 .:1', { vel: 0.76, gate: 0.97 })),
      pump(c), low(c), ...brush(c), part('lead', mel('.:4 | .:2 a4:1/3 c5:1/3 d5:1/3 f#5:1 | .:4 | .:2 g4:1/3 bb4:1/3 c5:1/3 e5:1 | .:4 | .:2 f#5:1/3 a5:1/3 f#5:1/3 d5:1 | .:4 | .:4', { vel: 0.6 })),
      part('kazoo', mel('.:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:3 bb5? a5?', { vel: 0.7 })),
    ]),
    // the solo
    C: section(4, 'Dm6 | Gm6 | A7 | Dm6 | Dm6 | Gm6 | A7 | Dm6', (c) => [
      part('lead', [
        ...arp(c.slice(0, 3), '0 1 2 3 4 3 2 1 2 3 2 1', { center: 69, voices: 4, step: 1 / 3, vel: 0.6 }), ...mel('.:4 | .:4 | .:4 | a5* g#5* a5* f5* d5:1 .:1 | f5* e5* d5* a4* bb4* a4* g4* e4* | g4* bb4* d5* e5* g5* e5* d5* bb4* | a4 c#5 e5 g5 bb5 a5 g5 e5 | d5:1 .:1 [d4 a4 d5]:1 .:1', { vel: 0.72 }),
      ]),
      pump(c), low(c), ...brush(c), part('violin', mel('f5:4 | e5:4 | c#5:4 | d5:3 .:1 | f5:4 | e5:4 | c#5:4 | d5:2 .:2', { vel: 0.42 })),
    ]),
    A2: section(4, chordsA, (c) => [
      part('violin', mel(tune, { vel: 0.72 })), part('lead', mel('a4* d5* f5* . e5:1.5 f5 | d5* c5* b4* . a4:1 .:1 | d4* g4* bb4* . c#5:1.5 bb4 | a4* g4* e4* . c#4:1 .:1 | a4* d5* f5* . g5:1.5 f5 | f5* d5* ab4* . f4:1 .:1 | e4:1 g4:1 e4:1 c#4:1 | [d4 a4 d5]:1 .:1 [d4 f4 d5]:1 .:1', { vel: 0.66 })),
      pump(c), low(c), ...brush(c), part('kazoo', mel(tune, { vel: 0.46 })), part('clar', mel('.:4 | .:2 a4 b4 d5 f5 | .:4 | .:2 e4 g4 a4 c#5 | .:4 | .:2 f4 ab4 bb4 d5 | .:4 | .:4', { vel: 0.52, gate: 0.7 })),
    ]),
  },
  form: ['intro', 'A', 'B', 'C', 'A2', 'B', 'A'], loop: 1,
};
