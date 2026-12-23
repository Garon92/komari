import type { Size } from '../../game/place';
import type { RoomSet } from '../scenery';
import { koupelna } from './koupelna';
import { kuchyn } from './kuchyn';
import { loznice } from './loznice';
import { obyvak } from './obyvak';
import { tabor } from './tabor';
import { zahrada } from './zahrada';

export const ROOMS: Record<string, (size: Size) => RoomSet> = { kuchyn, obyvak, koupelna, loznice, zahrada, tabor };
