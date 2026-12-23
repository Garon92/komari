/** Living room: cool jazz for a carpet, a floor lamp and a match nobody watches. D minor. */
import { bass, comp, drums, mel, part, section, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'Dm9 | Dm9 | Gm7 | A7 | Dm9 | Bb7 | Em7b5 A7 | Dm9';
const tune =
  'd5* f5* a5* . ab5:1.5 g5 | f5* e5* eb5* . d5:1 .:1 | g4* bb4* d5* . f5:1.5 d5 | e5* c#5* bb4* . a4:1 .:1 | ' +
  'd5* f5* a5* . c6:1.5 a5 | ab5* f5* d5* . bb4:1 .:1 | g5:1 bb5:1 a5 g5 e5 c#5 | d5:2 .:2';

const stroll = (c: Chord[]) => part('bass', bass(c, '1 3 5 a', { low: 31, gate: 0.82, vel: 0.78 }));
const keys = (c: Chord[], p = '...x.... .x....x.', vel = 0.46) => part('keys', comp(c, p, { center: 61, voices: 4, vel, hold: 0.9 }));
const time = (c: Chord[]) => drums(c, { ride: 'x...x..xx...x..x', hat: '....x.......x...', stir: 'x...x...x...x...', brush: '......o.......o.' }, { last: { ride: 'x...x..xx...x...', hat: '....x.......x...', stir: 'x...x...x...x...', brush: '......o...x.xxx.' } });

export const OBYVAK: Song = {
  id: 'obyvak', bpm: 100, swing: 0.63, gain: 0.96,
  channels: {
    vibes: { inst: 'vibes', gain: 0.52, pan: 0.24, send: 0.26 },
    wah: { inst: 'wah', gain: 0.45, pan: -0.2, send: 0.26 },
    clar: { inst: 'clarinet', gain: 0.38, pan: 0.02, send: 0.26 },
    keys: { inst: 'epiano', gain: 0.25, pan: -0.3, send: 0.16 },
    bass: { inst: 'bass', gain: 0.66, send: 0.06 },
    stir: { inst: 'stir', gain: 0.22, pan: 0.1, send: 0.1, drum: true },
    brush: { inst: 'brush', gain: 0.42, pan: 0.08, send: 0.12, drum: true },
    ride: { inst: 'ride', gain: 0.24, pan: 0.36, send: 0.14, drum: true, from: 0.35 },
    hat: { inst: 'hat', gain: 0.24, pan: -0.34, send: 0.1, drum: true, from: 0.5 },
    kazoo: { inst: 'kazoo', gain: 0.46, pan: -0.06, send: 0.22, from: 0.62 },
  },
  sections: {
    A: section(4, chordsA, (c) => [part('vibes', mel(tune, { vel: 0.76 })), stroll(c), keys(c), ...time(c), part('wah', mel('.:4 | .:2 a4:1 d4:1 | .:4 | .:2 e4:1 a4:1 | .:4 | .:2 f4:1 ab4:1 | .:4 | .:1 a4 c5 a4 f4 d4:1', { vel: 0.62 }))]),
    B: section(4, 'Gm7 | C7 | Fmaj7 | Bbmaj7 | Em7b5 | A7 | Dm7 | A7', (c) => [
      part('clar', mel('bb4:1.5 d5 f5:1 g5:1 | g5:1.5 e5 c5:2 | a4:1.5 c5 e5:1 g5:1 | f5:1.5 d5 bb4:2 | g4:1.5 bb4 d5:1 g5:1 | e5:1.5 c#5 a4:2 | f5:1 e5 d5 c5:1 a4:1 | c#5:1 e5:1 g5:1 .:1', { vel: 0.72, gate: 0.98 })),
      stroll(c), keys(c, 'x.....x. ...x....'), ...time(c), part('vibes', mel('.:4 | .:2 c6? bb5? g5? e5? | .:4 | .:2 d6? c6? bb5? f5? | .:4 | .:2 g5? e5? c#5? a4? | .:4 | .:4', { vel: 0.7 })),
    ]),
    A2: section(4, chordsA, (c) => [
      part('wah', mel(tune, { vel: 0.72, up: -12 })), part('vibes', mel('a4* d5* f5* . f5:1.5 e5 | d5* c#5* c5* . a4:1 .:1 | d4* g4* bb4* . d5:1.5 bb4 | c#5* a4* g4* . e4:1 .:1 | a4* d5* f5* . a5:1.5 f5 | f5* d5* bb4* . ab4:1 .:1 | e5:1 g5:1 e5 c#5 bb4 g4 | a4:2 .:2', { vel: 0.6 })),
      part('kazoo', mel(tune, { vel: 0.52 })), stroll(c), keys(c, '.x....x. ...x..x.'), ...time(c),
    ]),
    // half time, feet on the table
    C: section(4, 'Dm9 | Bb7 | Dm9 | A7', (c) => [
      part('keys', mel('a4 d5 f5:1.5 e5 d5:1 | ab4 d5 f5:1.5 d5 bb4:1 | a4 d5 f5:1.5 g5 a5:1 | g5 e5 c#5:1 bb4:1 .:1', { vel: 0.72 })), part('bass', bass(c, '1 . 5 .', { low: 31, gate: 0.9, vel: 0.74 })),
      ...drums(c, { stir: 'x...x...x...x...', brush: '....x.......x...' }, { last: { stir: 'x...x...x...x...', brush: '....x.....x.xoxo' } }),
    ]),
  },
  form: ['C', 'A', 'B', 'A2', 'C', 'B', 'A'], loop: 1,
};
