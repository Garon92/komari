/** Pictures rendered from the game's own models into one sheet (see lab/icons.ts). */
import { h } from '../kit/dom';
import type { GiftId } from '../game/gifts';
import type { KindId } from '../game/kinds';
import type { SwatterId } from '../game/swatters';

export type IconId = GiftId | KindId | `s-${SwatterId}` | 'hvezda' | 'ticho' | 'boule';
export const icon = (id: IconId, cls = ''): HTMLElement => h('i', { class: `ico ${cls}`, 'data-i': id, 'aria-hidden': 'true' });
