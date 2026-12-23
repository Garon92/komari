/**
 * Music of Komáři, written as text (see kit/game/audio/score.ts). Everything grows from one theme: three steps up, a slide down.
 * `from` on a channel says how wild the night must be to hear it. Dad breathes with the music, see BREATH.
 */
import type { RoomId } from '../../game/house.ts';
import type { BossId } from '../../game/kinds.ts';
import type { Song } from '../../kit/game/audio/score.ts';
import { KOUPELNA } from './koupelna.ts';
import { KUCHYN } from './kuchyn.ts';
import { LOZNICE } from './loznice.ts';
import { MINUTA } from './minuta.ts';
import { OBALKA } from './obalka.ts';
import { OBYVAK } from './obyvak.ts';
import { TABOR } from './tabor.ts';
import { TANGO } from './tango.ts';
import { ZAHRADA } from './zahrada.ts';

export type SongId = 'obalka' | RoomId | 'minuta' | BossId;
export const SONGS: Record<SongId, Song> = { obalka: OBALKA, kuchyn: KUCHYN, obyvak: OBYVAK, koupelna: KOUPELNA, loznice: LOZNICE, zahrada: ZAHRADA, tabor: TABOR, minuta: MINUTA, ...TANGO };

/** beats in one breath of dad: he snores through the first half and whistles through the other */
export const BREATH = (id: SongId): number => (id === 'loznice' ? 6 : id === 'minuta' ? 16 : 8);

/** pitch class of the home note */
export const TONIC: Record<SongId, number> = { obalka: 9, kuchyn: 0, obyvak: 2, koupelna: 4, loznice: 2, zahrada: 2, tabor: 7, minuta: 7, baron: 9, primadona: 9, kapitan: 9, hrabe: 9, dvojce: 9, kralovna: 9 };
