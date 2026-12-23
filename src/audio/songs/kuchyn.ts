/** Kitchen: a bossa nova for pans and tiptoes. C. */
import { bass, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'Cmaj7 | Ebdim7 | Dm7 | G7 | Cmaj7 | Ebdim7 | Dm7 G7 | C6';
const tune =
  'c5* e5* g5* . b5:1.5 g5 | a5* f#5* eb5* . c5:1 .:1 | d5* f5* a5* . c6:1.5 a5 | b5* g5* f5* . d5:1 .:1 | ' +
  'c5* e5* g5* . b5:1.5 d6 | c6* a5* f#5* . eb5:1 .:1 | d5* f5* a5* c6* b5* g5* f5* d5* | e5:1.5 c5 g4:1 .:1';

const low = (c: Chord[]) => part('bass', bass(c, '1 - - 5 5 - - 1', { low: 31, step: 0.5, gate: 0.8, vel: 0.76 }));
const strum = (c: Chord[], vel = 0.5) => part('guitar', comp(c, 'x..x..x. ..x..x..', { center: 60, voices: 4, vel, strum: 6, hold: 0.42 }));
const beat = (c: Chord[]) =>
  drums(c, { rim: 'x..x..x...x..x..', shake: 'x.o.x.o.x.o.x.o.', pots: '..........x....x', stir: 'x.......x.......' }, { last: { rim: 'x..x..x...x.x.x.', shake: 'x.o.x.o.x.o.xooo', pots: '......x...x..x.x', stir: 'x.......x.......' } });

export const KUCHYN: Song = {
  id: 'kuchyn', bpm: 104, gain: 0.92,
  channels: {
    lead: { inst: 'pizz', gain: 0.66, pan: -0.14, send: 0.22 },
    flute: { inst: 'flute', gain: 0.34, pan: 0.24, send: 0.32 },
    vibes: { inst: 'vibes', gain: 0.36, pan: 0.34, send: 0.3, from: 0.3 },
    guitar: { inst: 'guitar', gain: 0.44, pan: -0.3, send: 0.14 },
    bass: { inst: 'bass', gain: 0.6, send: 0.06 },
    rim: { inst: 'rim', gain: 0.24, pan: 0.18, send: 0.2, drum: true },
    shake: { inst: 'shaker', gain: 0.28, pan: 0.4, send: 0.1, drum: true, from: 0.35 },
    stir: { inst: 'stir', gain: 0.24, pan: 0.1, send: 0.1, drum: true },
    // the band borrows what hangs over the stove
    pots: { inst: 'houpa-hrnec', gain: 0.22, pan: -0.42, send: 0.3, drum: true, from: 0.5 },
    kazoo: { inst: 'kazoo', gain: 0.4, pan: 0.06, send: 0.22, from: 0.62 },
  },
  sections: {
    A: section(4, chordsA, (c) => [part('lead', mel(tune, { vel: 0.8 })), low(c), strum(c), ...beat(c), part('vibes', comp(c, '....x... ......x.', { center: 69, voices: 3, vel: 0.42, hold: 1.2 }))]),
    B: section(4, 'Am7 | D7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7', (c) => [
      part('flute', mel('e5:1.5 g5 c6:1 b5:1 | a5:1.5 f#5 d5:2 | f5:1.5 a5 c6:1 a5:1 | b5:1.5 g5 d5:2 | g5:1.5 b5 d6:1 b5:1 | c#6:1.5 a5 e5:2 | a5:1 f5:1 d5:1 f5:1 | g5:2 .:2', { vel: 0.7, gate: 0.98 })),
      low(c), strum(c, 0.54), ...beat(c),
      part('lead', mel('.:4 | .:2 d5 f#5 a5 d6 | .:4 | .:2 b4 d5 f5 g5 | .:4 | .:2 c#5 e5 g5 a5 | .:4 | .:1 d5 f5 g5 b5 d6:1', { vel: 0.5, gate: 0.5 })),
      part('vibes', comp(c, 'x.......', { center: 66, voices: 3, vel: 0.4 })),
    ]),
    A2: section(4, chordsA, (c) => [
      part('flute', mel(tune, { vel: 0.72 })), part('lead', mel(tune, { vel: 0.6 })), low(c), strum(c), ...beat(c),
      part('kazoo', mel('e4* g4* b4* . d5:1.5 b4 | c5* a4* f#4* . a4:1 .:1 | f4* a4* c5* . e5:1.5 c5 | d5* b4* a4* . f4:1 .:1 | e4* g4* b4* . d5:1.5 f5 | eb5* c5* a4* . f#4:1 .:1 | f4* a4* c5* e5* d5* b4* a4* f4* | g4:1.5 e4 c4:1 .:1', { vel: 0.6 })),
      part('vibes', comp(c, '...x..x. .x....x.', { center: 69, voices: 3, vel: 0.42, hold: 0.8 })),
    ]),
    // the lid of a pan, a spoon, a drop
    C: section(4, 'C6 | C6 | F9 | F9 | C6 | A7 | Dm7 | G7', (c) => [
      part('lead', mel('g5* . e5* . c5* . a4* . | g4:1 .:3 | a5* . f5* . eb5* . c5* . | a4:1 .:3 | g5* . e5* . c5* . a4* . | c#5* . e5* . g5* . .:1 | f5* . d5* . a4* . f4* . | g4* . b4* . d5* . f5* .', { vel: 0.72 })),
      part('vibes', mel('.:4 | .:1 g5 a5 c6 a5 g5:1 | .:4 | .:1 f5 g5 a5 c6 eb6:1 | .:4 | .:4 | .:4 | .:4', { vel: 0.56 })), low(c),
      ...drums(c, { rim: 'x..x..x...x..x..', pots: '....x.......x..x' }, { last: { rim: 'x..x..x.x.x.x.x.', pots: 'x...x...x..x..x.' } }),
    ]),
  },
  form: ['C', 'A', 'B', 'A2', 'C', 'B', 'A'], loop: 1,
};
