/** Somebody important has come: the theme of all mosquitoes as a tango. Every guest brings an instrument of their own. A minor. */
import type { BossId } from '../../game/kinds.ts';
import { bass, comp, drums, mel, part, section, shift, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'Am | Am | Dm | E7 | Am | F7 | E7 | Am';
const tune =
  'a4*^ c5*^ e5*^ . eb5:1.5 d5 | c5* b4* bb4* . a4:1 .:1 | d5*^ f5*^ a5*^ . ab5:1.5 g5 | f5* e5* d5* . b4:1 .:1 | ' +
  'e5 a5 g#5 a5 c6:1 b5 a5 | a5 g5 eb5 c5 a4:1 c5:1 | b4 d5 g#4 b4 e5:1 d5 b4 | a4:1 .:1 a5*^ . a4*^ .';
const longing = 'f5:3 e5 d5 | e5:3 c5 a4 | d5:2 b4:1 g#4:1 | c5:2 .:1 e5:1 | a5:3 g5 f5 | e5:2.5 c5 d5 e5 | d#5:2 f#5:1 a5:1 | g#5:1.5 b5 e5:1 .:1';

/** four hard steps, the last one pushed */
const steps = (c: Chord[]) => {
  const line = bass(c, '1 1 1 a', { low: 33, gate: 0.42, vel: 0.84 });
  return [part('piano', line), part('fagot', shift(line, 0, 0.9)), part('bass', line)];
};
const bows = (c: Chord[], p = 'X..X..X.', vel = 0.6) => part('bows', comp(c, p, { center: 58, voices: 3, vel, hold: 0.32 }));
const beat = (c: Chord[]) => drums(c, { rim: 'x..x..x.x...x...', cast: '......xxx.....xx', stir: 'x.......x.......' }, { last: { rim: 'x..x..x...x.x...', cast: 'x..x..x.xxxxx...', stir: 'x.......x.......' } });

const song = (id: string, lead: { inst: string; gain: number; up?: number }, second: { inst: string; gain: number; up?: number }, bpm = 108): Song => {
  const up = lead.up ?? 0;
  const down = second.up ?? 0;
  return {
    id, bpm, gain: 0.82,
    channels: {
      lead: { inst: lead.inst, gain: lead.gain, pan: 0.08, send: 0.3 },
      second: { inst: second.inst, gain: second.gain, pan: -0.2, send: 0.28 },
      box: { inst: 'accordion', gain: 0.3, pan: 0.26, send: 0.24 },
      bows: { inst: 'spiccato', gain: 0.27, pan: -0.26, send: 0.26 },
      piano: { inst: 'piano', gain: 0.36, pan: 0.1, send: 0.16 },
      fagot: { inst: 'bassoon', gain: 0.24, pan: -0.08, send: 0.18 },
      bass: { inst: 'bass', gain: 0.66, send: 0.06 },
      rim: { inst: 'rim', gain: 0.24, pan: 0.2, send: 0.18, drum: true },
      stir: { inst: 'stir', gain: 0.18, pan: -0.12, send: 0.1, drum: true },
      cast: { inst: 'castanets', gain: 0.2, pan: -0.44, send: 0.24, drum: true, from: 0.55 },
      tim: { inst: 'timpani', gain: 0.4, send: 0.24, from: 0.4 },
    },
    sections: {
      A: section(4, chordsA, (c) => [part('lead', mel(tune, { vel: 0.78, up })), part('box', comp(c, '..x...x.', { center: 64, voices: 3, vel: 0.5, hold: 0.3 })), ...steps(c), bows(c), ...beat(c), part('tim', mel('a2:1 .:3 | .:4 | d3:1 .:3 | e2:1 .:3 | a2:1 .:3 | .:4 | e2:1 .:1 e2:1 e2:1 | a2:1 .:1 e2 . a2 .', { vel: 0.8 }))]),
      B: section(4, 'Dm | Am | E7 | Am | Dm | Am | B7 | E7', (c) => [
        part('second', mel(longing, { vel: 0.76, gate: 0.99, up: down })), part('box', comp(c, 'x...x...', { center: 62, voices: 3, vel: 0.42, hold: 1.8 })), ...steps(c), bows(c, '..x...x.', 0.52), ...beat(c),
        part('lead', mel('.:4 | .:4 | .:3 e5* d5* | .:2 a4* c5* e5:1 | .:4 | .:4 | .:4 | .:2 g#4* b4* d5:1', { vel: 0.66, up })),
      ]),
      A2: section(4, chordsA, (c) => [
        part('lead', mel(tune, { vel: 0.8, up })), part('box', mel(tune, { vel: 0.6 })), ...steps(c), bows(c, 'XxxXxxX.', 0.58), ...beat(c),
        part('second', mel('.:4 | .:2 e5 d5 c5 b4 | .:4 | .:2 g#4 b4 d5 e5 | .:4 | .:4 | .:4 | .:2 e5*^ . a4*^ .', { vel: 0.7, up: down })), part('tim', mel('a2:1 .:3 | .:4 | d3:1 .:3 | e2:1 .:3 | a2:1 .:3 | .:4 | e2 e2 e2:1 e2:1 e2:1 | a2:1 .:1 e2 . a2 .', { vel: 0.86 })),
      ]),
    },
    form: ['A', 'B', 'A2', 'B'], loop: 0,
  };
};

export const TANGO: Record<BossId, Song> = {
  // full of himself, trombone in front
  baron: song('baron', { inst: 'brass', gain: 0.4, up: -12 }, { inst: 'wah', gain: 0.46, up: -12 }),
  primadona: song('primadona', { inst: 'diva', gain: 0.72 }, { inst: 'diva', gain: 0.58 }, 104),
  kapitan: song('kapitan', { inst: 'harmonica', gain: 0.58 }, { inst: 'accordion', gain: 0.4 }, 110),
  hrabe: song('hrabe', { inst: 'theremin', gain: 0.54 }, { inst: 'theremin', gain: 0.42 }, 104),
  dvojce: song('dvojce', { inst: 'xylophone', gain: 0.7 }, { inst: 'piccolo', gain: 0.45, up: 12 }, 112),
  kralovna: song('kralovna', { inst: 'brass', gain: 0.4 }, { inst: 'diva', gain: 0.58 }, 112),
};
