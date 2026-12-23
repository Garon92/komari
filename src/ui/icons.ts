/** Pictures rendered from the game's own models into one sheet (see lab/icons.ts). */
import { h } from '../kit/dom';
import { COLS, ROWS, SHEET, type IconId } from './sheet';

export type { IconId } from './sheet';

export function icon(id: IconId, cls = ''): HTMLElement {
  const i = SHEET.indexOf(id);
  return h('i', { class: `ico ${cls}`, 'aria-hidden': 'true', style: `background-position:${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%` });
}
