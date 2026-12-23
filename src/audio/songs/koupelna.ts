/** Bathroom: a rumba of foam, tiles and drops from the tap. E minor. */
import { arp, bass, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'Em | Em | Am | B7 | Em | C7 | F#m7b5 B7 | Em';
const tune =
  'e5* g5* b5* . bb5:1.5 a5 | g5* f#5* f5* . e5:1 .:1 | a4* c5* e5* . g5:1.5 e5 | f#5* d#5* c5* . b4:1 .:1 | ' +
  'e5* g5* b5* . c6:1.5 b5 | bb5* g5* e5* . c5:1 .:1 | a5:1 c6 a5 f#5:1 d#5 b4 | e5:2 .:2';

const low = (c: Chord[]) => part('bass', bass(c, '1 . . 5 . . 8 5', { low: 28, step: 0.5, gate: 0.7, vel: 0.8 }));
const montuno = (c: Chord[], vel = 0.46) => part('marimba', arp(c, '0 2 1+3 . 2 1+3 . 2 0 2 1+3 . 1 2+3 . 1', { center: 62, voices: 4, vel, hold: 0.5 }));
const skins = (c: Chord[]) =>
  drums(c, { guiro: 'x...x.x.x...x.x.', hi: 'x.o.x.o.x.o.x.o.', lo: '......x.......xo', shake: 'x.o.x.o.x.o.x.o.', kap: '..........x.....' }, { last: { guiro: 'x...x.x.x...x...', hi: 'x.o.x.o.x.xxx...', lo: '......x......xxx', shake: 'x.o.x.o.x.o.x.o.', kap: '..x.....x.x...x.' } });

export const KOUPELNA: Song = {
  id: 'koupelna', bpm: 106, gain: 1.02,
  channels: {
    pan: { inst: 'steeldrum', gain: 0.7, pan: 0.18, send: 0.26 },
    marimba: { inst: 'marimba', gain: 0.62, pan: -0.24, send: 0.2 },
    solo: { inst: 'marimba', gain: 0.72, pan: 0.04, send: 0.24 },
    bass: { inst: 'bass', gain: 0.56, send: 0.06 },
    guiro: { inst: 'guiro', gain: 0.15, pan: 0.36, send: 0.14, drum: true },
    hi: { inst: 'bongohi', gain: 0.3, pan: -0.36, send: 0.16, drum: true, from: 0.3 },
    lo: { inst: 'bongolo', gain: 0.34, pan: -0.3, send: 0.16, drum: true, from: 0.3 },
    shake: { inst: 'shaker', gain: 0.28, pan: 0.42, send: 0.1, drum: true, from: 0.5 },
    // the tap keeps time as well
    kap: { inst: 'kap', gain: 0.3, pan: 0.5, send: 0.5, drum: true },
    clar: { inst: 'clarinet', gain: 0.48, pan: -0.06, send: 0.28, from: 0.4 },
    kazoo: { inst: 'kazoo', gain: 0.46, pan: 0.08, send: 0.24, from: 0.62 },
  },
  sections: {
    A: section(4, chordsA, (c) => [part('pan', mel(tune, { vel: 0.74 })), low(c), montuno(c), ...skins(c), part('clar', mel('.:4 | .:2 b4 a4 g4 f#4 | .:4 | .:2 a4 b4 c5 d#5 | .:4 | .:2 g4 bb4 c5 e5 | .:4 | .:1 b4 e5 g5 f#5 e5:1', { vel: 0.56, gate: 0.7 }))]),
    B: section(4, 'G | Bm | C | D7 | G | E7 | Am D7 | G B7', (c) => [
      part('solo', mel('d5 g5 b5:1 a5 g5 e5:1 | d5 f#5 a5:1 f#5 d5 b4:1 | c5 e5 g5:1 a5 g5 e5:1 | f#5 a5 c6:1 b5 a5 f#5:1 | g5 b5 d6:1 b5 a5 g5:1 | g#5 b5 d6:1 b5 g#5 e5:1 | a5 c6 e6? c6 a5 f#5 d5 c5 | b4:1 d5:1 d#5:1 f#5:1', { vel: 0.76 })),
      part('pan', comp(c, '...x..x. .x....x.', { center: 69, voices: 3, vel: 0.42, hold: 0.5 })), low(c), ...skins(c), part('clar', mel('b4:4 | a4:4 | g4:4 | a4:4 | b4:4 | b4:4 | c5:2 a4:2 | b4:2 a4:2', { vel: 0.44 })),
      part('kazoo', mel('.:4 | .:3 f#5? f#5? | .:4 | .:3 a5? a5? | .:4 | .:3 b5? b5? | .:4 | .:4', { vel: 0.7, gate: 0.5 })),
    ]),
    A2: section(4, chordsA, (c) => [
      part('solo', mel(tune, { vel: 0.66 })), part('pan', mel('b4* e5* g5* . g5:1.5 f#5 | e5* d5* c#5* . b4:1 .:1 | e4* a4* c5* . e5:1.5 c5 | d#5* b4* a4* . f#4:1 .:1 | b4* e5* g5* . a5:1.5 g5 | g5* e5* c5* . bb4:1 .:1 | c5:1 e5 c5 a4:1 f#4 d#4 | b4:2 .:2', { vel: 0.6 })),
      low(c), montuno(c, 0.4), ...skins(c), part('kazoo', mel(tune, { vel: 0.5 })), part('clar', mel('.:4 | .:2 b4 a4 g4 f#4 | .:4 | .:2 a4 b4 c5 d#5 | .:4 | .:2 g4 bb4 c5 e5 | .:4 | .:4', { vel: 0.5, gate: 0.7 })),
    ]),
    // only drops and the rubber duck, thinking
    C: section(4, 'Em | A7 | Em | B7', (c) => [
      part('marimba', arp(c, '0 . 2 . 1 . 3 . 2 . 1 . 0 . 1 .', { center: 66, voices: 4, vel: 0.5, hold: 0.6 })), part('bass', bass(c, '1 . . 5 . . . .', { low: 28, step: 0.5, gate: 0.8, vel: 0.76 })),
      part('pan', mel('.:2 b5?* g5?* . . | .:2 c#6?* a5?* . . | .:2 b5?* g5?* . . | f#5* a5* b5* . d#5:1 .:1', { vel: 0.8 })),
      ...drums(c, { kap: 'x.....x...x.....', guiro: 'x.......x.......' }, { last: { kap: 'x..x..x...x.x.x.', guiro: 'x...x.x.x.......' } }),
    ]),
  },
  form: ['C', 'A', 'B', 'A2', 'C', 'B', 'A'], loop: 1,
};
