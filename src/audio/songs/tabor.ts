/** Camp: harmonica, banjo and a washboard around the fire. Uncle Mirek was sent to bed. G. */
import { arp, bass, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'G | G | C | G | G | E7 | A7 D7 | G';
const tune =
  'g4* b4* d5* . c#5:1.5 d5 | b4* bb4* a4* . g4:1 .:1 | c5* e5* g5* . f#5:1.5 g5 | e5* eb5* d5* . b4:1 .:1 | ' +
  'g4* b4* d5* . g5:1.5 d5 | e5* d5* b4* . g#4:1 .:1 | a4 c#5 e5 g5 f#5 d5 c5 a4 | g4:2 .:2';

const low = (c: Chord[]) => part('bass', bass(c, '1 . 5 .', { low: 31, gate: 0.66, vel: 0.8 }));
const roll = (c: Chord[], vel = 0.44) => part('banjo', arp(c, '0 1 2 3 1 2 3 2', { center: 62, voices: 4, vel }));
const chuck = (c: Chord[], vel = 0.5) => part('chuck', comp(c, '..x...x.', { center: 58, voices: 4, vel, hold: 0.3, strum: 10 }));
const board = (c: Chord[]) => drums(c, { board: 'x.xxx.xxx.xxx.xx', log: '..o...x...o...x.', slap: '....x.......x...' }, { last: { board: 'x.xxx.xxx.x.x...', log: '..o...x...x.xxx.', slap: '....x.......x...' } });

export const TABOR: Song = {
  id: 'tabor', bpm: 100, swing: 0.58, gain: 1.05,
  channels: {
    lead: { inst: 'harmonica', gain: 0.5, pan: 0.14, send: 0.28 },
    banjo: { inst: 'banjo', gain: 0.66, pan: -0.28, send: 0.14 },
    chuck: { inst: 'guitar', gain: 0.4, pan: 0.32, send: 0.12 },
    pick: { inst: 'guitar', gain: 0.62, pan: -0.02, send: 0.2 },
    bass: { inst: 'bass', gain: 0.63, send: 0.06 },
    board: { inst: 'guiro', gain: 0.07, pan: 0.4, send: 0.08, drum: true, from: 0.5 },
    log: { inst: 'woodblock', gain: 0.2, pan: -0.42, send: 0.2, drum: true, from: 0.3 },
    slap: { inst: 'brush', gain: 0.24, pan: 0.08, send: 0.12, drum: true, from: 0.4 },
    kazoo: { inst: 'kazoo', gain: 0.46, pan: -0.06, send: 0.22, from: 0.62 },
  },
  sections: {
    intro: section(4, 'G | D7 | G | D7', (c) => [part('pick', arp(c, '0 2 1 3 2 1 3 2', { center: 60, voices: 4, vel: 0.52 })), low(c), part('lead', mel('.:4 | .:4 | .:2 b4:1 d5:1 | c5:2 a4:1 .:1', { vel: 0.6 }))]),
    A: section(4, chordsA, (c) => [part('lead', mel(tune, { vel: 0.78 })), roll(c), chuck(c), low(c), ...board(c), part('pick', mel('.:4 | .:2 g4 a4 b4 d5 | .:4 | .:2 b4 a4 g4 d4 | .:4 | .:2 e4 g#4 b4 d5 | .:4 | .:1 g4 b4 d5 b4 g4:1', { vel: 0.6 }))]),
    // the slow one that everybody hums
    B: section(4, 'Em | Bm | C | G | Am | Em | A7 | D7', (c) => [
      part('lead', mel('g5:1.5 f#5 e5:1 b4:1 | d5:1.5 e5 f#5:2 | e5:1.5 d5 c5:1 e5:1 | d5:3 .:1 | c5:1.5 d5 e5:1 a5:1 | g5:1.5 e5 b4:2 | c#5:1 e5:1 g5:1 e5:1 | d5:2 f#5:1 .:1', { vel: 0.72, gate: 0.98 })),
      part('pick', arp(c, '0 2 1 3 2 1 3 2', { center: 60, voices: 4, vel: 0.5 })), low(c), ...drums(c, { slap: '....x.......x...', log: '......o.......o.' }),
      part('banjo', mel('.:4 | .:4 | .:4 | .:1 b4 d5 g5 d5 b4:1 | .:4 | .:4 | .:4 | .:1 a4 c5 d5 f#5 a4:1', { vel: 0.5 })), part('kazoo', mel('b4:3 .:1 | b4:3 .:1 | g4:3 .:1 | b4:3 .:1 | a4:3 .:1 | b4:3 .:1 | a4:3 .:1 | a4:2 c5:1 .:1', { vel: 0.5 })),
    ]),
    A2: section(4, chordsA, (c) => [
      part('banjo', mel(tune, { vel: 0.68 })), part('lead', mel('b3:1 d4:1 b3:1 d4:1 | d4:2 .:2 | e4:1 g4:1 e4:1 g4:1 | g4:2 .:2 | d4:1 g4:1 b4:1 g4:1 | g#4:2 .:2 | c#4:1 e4:1 d4:1 f#4:1 | b3:2 .:2', { vel: 0.5, up: 12 })),
      chuck(c, 0.54), low(c), ...board(c), part('kazoo', mel(tune, { vel: 0.5 })), part('pick', arp(c, '0 . 2 . 1 . 3 .', { center: 60, voices: 4, vel: 0.4 })),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'B', 'A'], loop: 1,
};
