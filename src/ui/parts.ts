/** Small pieces the pages of the comic are put together from. */
import type { KindId } from '../game/kinds';
import { KINDS } from '../game/kinds';
import type { Sticker } from '../game/stickers';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { icon } from './icons';
import { CARD_COLS, CARDS } from './sheet';

export type Child = Node | string | number | null | undefined | false;

/** Yellow box of the narrator. */
export const caption = (text: string, cls = ''): HTMLElement => h('p', { class: `cap ${cls}` }, text);

/** Letters that stand each on its own, black ones under coloured ones. */
export function bigWord(text: string, cls = '', bend = 1): HTMLElement {
  const letters = [...text];
  const n = letters.length;
  const row = (c: string) =>
    h('span', { class: c, 'aria-hidden': 'true' }, ...letters.map((l, i) => {
      const u = n > 1 ? i / (n - 1) - 0.5 : 0;
      return h('i', { style: `--ly:${(-0.1 * bend * (1 - 4 * u * u)).toFixed(3)}em;--lr:${(u * 9 * bend + (((i * 7) % 5) - 2) * 0.8 * bend).toFixed(1)}deg;--ls:${(1.08 - 0.12 * Math.abs(u) * bend + (((i * 5) % 3) - 1) * 0.03).toFixed(3)}` }, l === ' ' ? '\u00a0' : l);
    }));
  return h('span', { class: `big ${cls}`, role: 'img', 'aria-label': text }, row('big__ink'), row('big__fill'));
}

export const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6.300 6.900.9-5 4.800 1.200 6.800L12 17.500l-6.100 3.300L7.100 14l-5-4.800L9 8.300Z"/></svg>';
/** ★★☆ */
export const starRow = (n: number, of = 3, cls = ''): HTMLElement => h('span', { class: `stars ${cls}`, role: 'img', 'aria-label': `${n} z ${of} hvězd` }, ...Array.from({ length: of }, (_, i) => h('i', { class: i < n ? 'star is-on' : 'star', html: STAR })));
export const starCount = (n: number, of: number, cls = ''): HTMLElement => h('span', { class: `sum ${cls}`, role: 'img', 'aria-label': `${n} z ${of} hvězd` }, h('i', { class: 'star is-on', html: STAR }), h('b', null, String(n)), h('small', null, `/${of}`));

// ---------------------------------------------------------------- panels with crooked gutters

export type Corners = readonly [tl: readonly [number, number], tr: readonly [number, number], br: readonly [number, number], bl: readonly [number, number]];

/** Moves the corners of a panel, CSS pixels; the gutter itself is `--g`. */
export function slant(el: HTMLElement, c: Corners): void {
  c.forEach(([x, y], i) => {
    el.style.setProperty(`--x${i}`, `${x}px`);
    el.style.setProperty(`--y${i}`, `${y}px`);
  });
}

/** Gutters of a whole grid: every line leans a little and neighbours share it. */
export function crooked(cols: number, rows: number, lean = 9): Corners[] {
  const wave = (i: number, j: number) => Math.round(lean * Math.sin(i * 2.4 + j * 3.9 + 0.7) * 10) / 10;
  // offset of an upright gutter at the top and the bottom of a row, of a level one at each line of columns
  const v = (c: number, r: number, end: 0 | 1) => (c === 0 || c === cols ? 0 : wave(c, r) * (end ? -1 : 1));
  const hz = (r: number, c: number) => (r === 0 || r === rows ? 0 : wave(r + 5, c) * 0.7);
  const out: Corners[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      out.push([[v(c, r, 0), hz(r, c)], [v(c + 1, r, 0), hz(r, c + 1)], [v(c + 1, r, 1), hz(r + 1, c + 1)], [v(c, r, 1), hz(r + 1, c)]]);
  return out;
}

/** Picture in a panel. `tag` = a button when it can be pressed. */
export const panel = (cls: string, kids: Child[], attrs: Record<string, string | boolean | undefined | EventListener> = {}, tag: 'div' | 'button' = 'div'): HTMLElement => h(tag, { ...(tag === 'button' ? { type: 'button' } : {}), ...attrs, class: `panel ${cls}` }, h('span', { class: 'panel__in' }, ...kids));

// ---------------------------------------------------------------- villains and stickers

/** Close-up of a villain; a stranger is only a shadow. */
export function mug(id: KindId, known = true, cls = ''): HTMLElement {
  const i = CARDS.indexOf(id);
  const rows = Math.ceil(CARDS.length / CARD_COLS);
  return h('span', { class: `mug ${known ? '' : 'is-dark'} ${KINDS[id].boss ? 'is-boss' : ''} ${cls}`, 'aria-hidden': 'true' }, h('i', { style: `background-position:${((i % CARD_COLS) / (CARD_COLS - 1)) * 100}% ${(Math.floor(i / CARD_COLS) / (rows - 1)) * 100}%` }), known ? null : h('b', null, '?'));
}

export function sticker(s: Sticker, got = true, cls = ''): HTMLElement {
  const tilt = ((s.id.charCodeAt(0) * 7 + s.id.length * 13) % 15) - 7;
  return h('span', { class: `stk stk--${s.shape} ${got ? '' : 'is-empty'} ${cls}`, style: `--c:${s.color};--tilt:${tilt}deg`, 'aria-hidden': 'true' }, h('i', { class: 'stk__edge' }), h('i', { class: 'stk__fill' }), got ? icon(s.icon) : h('b', null, '?'));
}

/** Bar of quality, 0 … 1. */
export const bar = (label: string, k: number): HTMLElement => h('span', { class: 'bar' }, h('span', null, label), h('i', { style: `--k:${Math.max(0.06, Math.min(1, k)).toFixed(3)}` }));

/** Head of a full page. */
export const head = (text: string, back: () => void, ...right: Child[]): HTMLElement =>
  h('header', { class: 'head' }, h('button', { type: 'button', class: 'round', 'aria-label': 'Zpět', 'data-sound': 'back', onclick: back, html: ICON.back }), h('h2', { class: 'head__title' }, bigWord(text, '', 0.5)), h('div', { class: 'head__right' }, ...right));

export const num = (n: number): string => n.toLocaleString('cs-CZ');

/** Runs an animation from its start again. */
export function replay(el: HTMLElement, cls: string): void {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
