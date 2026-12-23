/** Bedroom: a lullaby waltz that slides down half steps like a blanket. D. */
import { arp, bass, drums, hold, mel, part, section, shift, type Chord, type Song } from '../../kit/game/audio/score.ts';

const chordsA = 'D | F#m7 | G | A7 | D | B7 | Em7 | A7 | D | F#7 | G | Gm6 | D/F# | A7 | D | A7';
const tune =
  'd5 f#5 a5:1 g#5:1 | a5:2 f#5:1 | g5 f#5 f5:1 e5:1 | e5:2 .:1 | d5 f#5 a5:1 b5:1 | a5:2 d#5:1 | e5 g5 b5:1 a5:1 | g5:2 e5:1 | ' +
  'f#5 a5 d6:1 c#6:1 | c#6:2 a#5:1 | b5 a5 g5:1 b5:1 | bb5:2 g5:1 | a5 g#5 a5:1 f#5:1 | g5 f#5 f5:1 e5:1 | d5:2 a4:1 | .:3';

const low = (c: Chord[]) => part('bass', bass(c, '1 . .', { low: 33, gate: 1.6, vel: 0.68 }));
const rock = (c: Chord[], vel = 0.42) => part('harp', arp(c, '. 0 1 2 3 2', { center: 62, voices: 4, vel, hold: 1.2 }));
const clock = (c: Chord[]) => drums(c, { tik: 'x...o...o...', stir: 'x...........' }, { meter: 3 });

export const LOZNICE: Song = {
  id: 'loznice', bpm: 80, swing: 0.56, gain: 1.15,
  channels: {
    lead: { inst: 'celesta', gain: 0.56, pan: 0.12, send: 0.34 },
    harp: { inst: 'harp', gain: 0.5, pan: -0.26, send: 0.28 },
    clar: { inst: 'clarinet', gain: 0.32, pan: 0.2, send: 0.3 },
    bass: { inst: 'bass', gain: 0.52, send: 0.08 },
    strings: { inst: 'strings', gain: 0.16, send: 0.34 },
    tik: { inst: 'tik', gain: 0.14, pan: 0.46, send: 0.12, drum: true },
    stir: { inst: 'stir', gain: 0.18, pan: -0.1, send: 0.12, drum: true, from: 0.3 },
    pizz: { inst: 'pizz', gain: 0.4, pan: -0.12, send: 0.2, from: 0.4 },
    kazoo: { inst: 'kazoo', gain: 0.42, pan: 0.04, send: 0.26, from: 0.62 },
  },
  sections: {
    intro: section(3, 'D | A7 | D | A7', (c) => [rock(c, 0.4), low(c), ...clock(c), part('lead', mel('.:3 | .:1 e6? c#6? a5? g5? | .:3 | .:1 g5? e5? c#5? a4?', { vel: 0.7, meter: 3 }))]),
    A: section(3, chordsA, (c) => [
      part('lead', mel(tune, { vel: 0.74, meter: 3, gate: 0.98 })), rock(c), low(c), ...clock(c),
      part('pizz', mel('.:3 | .:1 c#5* e5* . . | .:3 | .:1 c#5* e5* g5* . | .:3 | .:1 d#5* f#5* . . | .:3 | .:1 c#5* e5* g5* . | .:3 | .:1 e5* c#5* . . | .:3 | .:1 d5* bb4* . . | .:3 | .:1 c#5* a4* . . | .:1 f#4* a4* d5* . | .:1 g5* e5* c#5* a4*', { vel: 0.66, meter: 3 })),
    ]),
    // the moon has the same thing on its mind
    B: section(3, 'Bm | F#m | G | D | Em7 | B7 | Em7 | A7', (c) => [
      part('clar', mel('d5:2 c#5:1 | a4:2 c#5:1 | b4:1.5 a4 g4:1 | f#4:2 a4:1 | g4:1 b4:1 e5:1 | d#5:1.5 c#5 b4:1 | g5:1.5 f#5 e5:1 | e5:1 c#5:1 a4:1', { vel: 0.7, meter: 3, gate: 0.99 })),
      rock(c), low(c), ...clock(c), part('strings', hold(c, { center: 60, voices: 3, vel: 0.5 })),
      part('lead', mel('.:1 f#6? d6? b5? . | .:3 | .:1 d6? b5? g5? . | .:3 | .:1 b5? g5? e5? . | .:3 | .:1 d6? b5? g5? . | .:3', { vel: 0.62, meter: 3 })),
      part('kazoo', mel('.:3 | .:2 e5? f5? | .:3 | .:2 f#5? g5? | .:3 | .:2 d#5? e5? | .:3 | .:1 c#5? e5? g5? a5?', { vel: 0.7, meter: 3 })),
    ]),
    A2: section(3, chordsA, (c) => [
      part('lead', mel(tune, { vel: 0.7, meter: 3, gate: 0.98 })), part('strings', hold(c, { center: 57, voices: 3, vel: 0.46 })), rock(c, 0.36), low(c), ...clock(c),
      part('clar', mel('f#4:3 | e4:3 | d4:1.5 d4 d4:1? | c#4:3? | f#4:3 | d#4:3? | g4:3 | e4:3 | a4:3 | a#4:3 | g4:3 | g4:3 | f#4:3 | e4:3 | f#4:3 | e4:3', { vel: 0.42, meter: 3 }).map((n) => ({ ...n, n: n.n < 64 ? n.n + 12 : n.n }))),
      part('kazoo', shift(mel(tune, { vel: 0.5, meter: 3 }), 0)), part('pizz', mel('.:3 | .:1 c#5* e5* . . | .:3 | .:1 c#5* e5* g5* . | .:3 | .:1 d#5* f#5* . . | .:3 | .:1 c#5* e5* g5* . | .:3 | .:1 e5* c#5* . . | .:3 | .:1 d5* bb4* . . | .:3 | .:1 c#5* a4* . . | .:3 | .:3', { vel: 0.6, meter: 3 })),
    ]),
  },
  form: ['intro', 'A', 'B', 'A2', 'B', 'A'], loop: 1,
};
