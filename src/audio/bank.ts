/** Everything that is heard. BASE is made behind the cover, the players of a room when dad falls asleep there. */
import type { BossId } from '../game/kinds.ts';
import type { RoomId } from '../game/house.ts';
import type { Bank } from '../kit/game/audio/bank.ts';
import { bubble, buzz, crickets, fire, frog, owl, paper, pop, sparkle, spring, whoosh, wind } from '../kit/game/audio/fx.ts';
import { accordion, banjo, bassoon, brass, celesta, clarinet, electricPiano, flute, glockenspiel, harmonica, harp, marimba, nylonGuitar, piano, piccolo, pizzicato, space, steelDrum, strings, theremin, timpani, uprightBass, vibraphone, xylophone } from '../kit/game/audio/instruments.ts';
import { bongoHi, bongoLo, brushStir, brushTap, castanets, claves, fingerSnap, guiro, hat, rim, ride, shaker, skin, woodblock } from '../kit/game/audio/percussion.ts';
import * as fx from './fx.ts';

export type PackId = RoomId | 'minuta' | 'tango' | BossId;

/** one recording per note is enough for players who only keep the others company */
const SOFT = [0.6];
const LOUD = [0.9];

export const BASE: Bank = [
  // paper of the cover: heard first
  fx.tap(), fx.page(), paper('sheet'), fx.swing(), pop('pop', { hz: 430 }), fx.stamp(), fx.peel(),
  // the band of the cover
  space('studio'), uprightBass({ from: 28, to: 50 }), vibraphone({ from: 60, to: 88, layers: [0.7] }), fingerSnap(), brushTap(), brushStir(), fx.kazoo({ from: 60, to: 87 }), clarinet({ from: 55, to: 82 }), fx.wah({ from: 53, to: 74 }), rim(),
  // dad and the wings above him; the first of them says that the whole band is here
  fx.snore(), fx.fiu(), fx.mumble(), fx.smack(), fx.ouch(), fx.snort(), fx.sigh(), buzz('buzz', { hz: 440, nasal: 0.75 }), buzz('drone', { hz: 220, nasal: 1.2, flutter: 1.5 }), fx.slurp(), fx.sting(),
  ...fx.SWATTER_SOUNDS(), ...fx.SURFACES(), fx.splat(), fx.thimble(), fx.dodge(), whoosh('mavnuti', { dur: 0.34, from: 300, to: 1100, q: 0.9, peak: 0.45 }), fx.toot(),
  fx.tense(), fx.halt(), fx.shout(), fx.hush(),
  ...fx.THINGS(), ...fx.GIFTS(), frog('kvido'), fx.lampHum(), spring('boing'), sparkle('sparkle', { dur: 0.8, count: 14 }), sparkle('smutek', { dur: 0.6, count: 6, down: true, target: 0.07 }),
  glockenspiel({ from: 84, to: 96, step: 4 }), bubble('kapka', { hz: 720, variants: 4 }), fx.drip(),
];

export const PACKS: Record<PackId, Bank> = {
  kuchyn: [space('room'), pizzicato({ from: 65, to: 86 }), nylonGuitar({ from: 51, to: 72 }), flute({ from: 66, to: 87 }), shaker(), claves(), fx.fridgeHum(), fx.fridge()],
  obyvak: [electricPiano({ from: 49, to: 82, layers: SOFT }), ride(), hat(), fx.telly(), fx.goal()],
  koupelna: [space('hall'), marimba({ from: 54, to: 87 }), steelDrum({ from: 62, to: 84 }), guiro(), bongoHi(), bongoLo(), shaker(), fx.pipes()],
  loznice: [celesta({ from: 69, to: 90 }), harp({ from: 54, to: 69 }), strings({ from: 51, to: 67 }), pizzicato({ from: 65, to: 80 }), woodblock('tik', 1500), crickets(), fx.train()],
  zahrada: [space('meadow'), nylonGuitar({ from: 49, to: 82 }), strings({ from: 67, to: 85 }), crickets(), wind('vitr', { low: 240, high: 900, whistle: 0.7 }), owl()],
  tabor: [space('meadow'), banjo({ from: 54, to: 79 }), harmonica({ from: 66, to: 84 }), nylonGuitar({ from: 49, to: 75 }), guiro(), woodblock(), fire(), crickets(), frog(), owl(), fx.frogs()],
  minuta: [xylophone({ from: 72, to: 92 }), piano({ from: 57, to: 74, layers: SOFT }), ride(), hat(), brass({ from: 58, to: 76, layers: LOUD }), skin('tom', 120, 0.4, { slap: 0.6, target: 0.24 })],
  tango: [space('hall'), accordion({ from: 56, to: 84 }), strings({ legato: false, from: 51, to: 64 }), piano({ from: 32, to: 41, layers: LOUD }), bassoon({ from: 32, to: 41 }), castanets(), timpani({ from: 38, to: 50 })],
  baron: [brass({ from: 56, to: 72, layers: LOUD })],
  primadona: [fx.diva({ from: 67, to: 84 })],
  kapitan: [harmonica({ from: 66, to: 84 })],
  hrabe: [theremin({ from: 68, to: 85 })],
  dvojce: [piccolo({ from: 80, to: 95 }), xylophone({ from: 68, to: 86 })],
  kralovna: [brass({ from: 68, to: 84, layers: LOUD }), fx.diva({ from: 67, to: 84 })],
};
