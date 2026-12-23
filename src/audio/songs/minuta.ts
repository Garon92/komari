/** Sixty seconds: the theme runs for its life. A fast swing in G minor for xylophone and a piano that cannot keep up. */
import { bass, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';
import { theme, under } from './obalka.ts';

const chords = 'Gm6 | Gm6 | Gm6 | G7 | Cm6 | Cm6 | Gm6 | Gm6 | Eb7 | D7 | Gm6 | D7';
const run = (c: Chord[]) => part('bass', bass(c, '1 3 5 a', { low: 31, gate: 0.78, vel: 0.84 }));
const stabs = (c: Chord[], p = '...x..x. .x....x.', vel = 0.56) => part('piano', comp(c, p, { center: 63, voices: 4, vel, hold: 0.4 }));
const kit = (c: Chord[]) => drums(c, { ride: 'x...x..xx...x..x', hat: '....x.......x...', brush: 'x...X...x...X..o', tom: '................' }, { last: { ride: 'x...x..xx...x...', hat: '....x.......x...', brush: 'x...X..xxxxxX...', tom: '........x.x.x.xx' } });

export const MINUTA: Song = {
  id: 'minuta', bpm: 192, swing: 0.6, gain: 0.86,
  channels: {
    lead: { inst: 'xylophone', gain: 0.76, pan: -0.14, send: 0.2 },
    kazoo: { inst: 'kazoo', gain: 0.58, pan: 0.2, send: 0.2, from: 0.3 },
    clar: { inst: 'clarinet', gain: 0.42, pan: 0.1, send: 0.22 },
    piano: { inst: 'piano', gain: 0.4, pan: 0.26, send: 0.14 },
    brass: { inst: 'brass', gain: 0.26, pan: -0.1, send: 0.22, from: 0.6 },
    bass: { inst: 'bass', gain: 0.6, send: 0.05 },
    brush: { inst: 'brush', gain: 0.34, pan: 0.08, send: 0.1, drum: true },
    ride: { inst: 'ride', gain: 0.26, pan: 0.36, send: 0.1, drum: true },
    hat: { inst: 'hat', gain: 0.32, pan: -0.34, send: 0.08, drum: true },
    tom: { inst: 'tom', gain: 0.32, pan: -0.1, send: 0.14, drum: true, from: 0.5 },
  },
  sections: {
    intro: section(4, 'D7 | D7 | D7 | D7', (c) => [run(c), ...kit(c), part('lead', mel('d5* f#5* a5* c6* eb6* c6* a5* f#5* | d5:1 .:3 | d5* f#5* a5* c6* eb6* d6* c6* a5* | f#5:1 a5:1 d6:1 .:1', { vel: 0.74 })), stabs(c, 'x.......')]),
    A: section(4, chords, (c) => [part('lead', theme(10, 0.8)), run(c), stabs(c), ...kit(c), part('kazoo', under(-2, 0.5)), part('brass', mel('.:4 | .:2 [g4 bb4 d5]*:1 .:1 | .:4 | .:2 [f4 b4 d5]*:1 .:1 | .:4 | .:2 [g4 a4 eb5]*:1 .:1 | .:4 | .:2 [g4 bb4 d5]*:1 .:1 | .:4 | .:4 | .:4 | [f#4 c5 d5]*:1 .:1 [f#4 c5 eb5]*:1 .:1', { vel: 0.74 }))]),
    B: section(4, 'Ebmaj7 | Ebmaj7 | Dm7 | G7 | Cm7 | F7 | Bbmaj7 | D7', (c) => [
      part('clar', mel('g4 bb4 d5 g5 f5 d5 bb4 g4 | d5:1.5 bb4 g4:1 bb4:1 | f4 a4 c5 f5 e5 c5 a4 f4 | b4:1.5 d5 f5:1 d5:1 | eb5 g5 eb5 c5 bb4 c5 eb5 c5 | a4:1.5 c5 eb5:1 c5:1 | d5 f5 d5 bb4 a4 bb4 d5 f5 | f#5:1 d5:1 a4:1 .:1', { vel: 0.74, gate: 0.85 })),
      run(c), stabs(c, 'x..x.... x..x....'), ...kit(c), part('lead', mel('.:4 | .:2 bb5* g5* d6* bb5* | .:4 | .:2 d6* b5* g5* f5* | .:4 | .:2 eb6* c6* a5* f5* | .:4 | .:2 a5* c6* d6* f#6*', { vel: 0.6 })),
      part('brass', comp(c, 'x.......', { center: 64, voices: 3, vel: 0.56, hold: 0.6 })),
    ]),
    C: section(4, 'Gm6 | Gm6 | Cm6 | D7 | Gm6 | Eb7 | D7 | Gm6', (c) => [
      part('lead', mel('g5 a5 bb5 d6 g6 d6 bb5 a5 | g5* bb5* e6* d6* bb5* g5* e5* d5* | c6 eb6 g6 eb6 c6 a5 g5 eb5 | f#5 a5 c6 eb6 d6 c6 a5 f#5 | g5 bb5 d6 g6 f#6 g6 d6 bb5 | bb5 db6 eb6 g6 eb6 db6 bb5 g5 | a5 c6 d6 f#6 eb6 d6 c6 a5 | g5:1 .:1 g6*:1 .:1', { vel: 0.74 })),
      run(c), stabs(c), ...kit(c), part('kazoo', mel('.:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:2 c5 d5 eb5 f#5 | g5:1 .:1 g4*:1 .:1', { vel: 0.7 })), part('brass', mel('.:4 | .:4 | .:4 | .:4 | .:4 | .:4 | .:4 | [g4 bb4 d5]*:1 .:1 [g4 bb4 e5]*:1 .:1', { vel: 0.8 })),
    ]),
  },
  form: ['intro', 'A', 'C', 'B', 'A', 'B', 'C'], loop: 1,
};
