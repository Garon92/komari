/** Ten things to slap with. */
import type { Save } from '../core/storage';
import { SWATTERS, type Swatter } from '../game/swatters';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { icon, type IconId } from './icons';
import { bar, STAR } from './parts';

/** The list; `picked` is called with the one the reader took. */
export function rack(save: Save, picked: (s: Swatter) => void): HTMLElement {
  const stars = save.stars;
  const list = h('div', { class: 'rack', role: 'radiogroup', 'aria-label': 'Plácačky' });
  const draw = () =>
    list.replaceChildren(
      ...SWATTERS.map((s) => {
        const open = s.stars <= stars;
        const mine = save.data.swatter === s.id;
        return h(
          'button',
          { type: 'button', role: 'radio', class: `tool ${open ? '' : 'is-locked'}`, 'aria-checked': mine ? 'true' : 'false', 'data-focus': mine, 'data-sound': open ? 'tool' : 'no', 'aria-label': open ? s.name : `${s.name}, od ${s.stars} hvězd`, onclick: () => {
            if (!open) return;
            save.data.swatter = s.id;
            save.commit('swatter');
            draw();
            list.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
            picked(s);
          } },
          h('span', { class: 'tool__pic' }, icon(`s-${s.id}` as IconId), open ? null : h('i', { class: 'tool__lock', html: ICON.lock })),
          h('span', { class: 'tool__text' }, h('b', null, s.name), h('small', null, open ? s.line : 'Zatím visí ve sklepě.'), open ? h('span', { class: 'tool__bars' }, bar('Dosah', (s.reach - 0.24) / 0.38), bar('Ticho', 1.12 - s.noise / 2), bar('Rychlost', 1.22 - s.rest * 2.9)) : null, open && s.note ? h('em', null, s.note) : null),
          open ? null : h('span', { class: 'tool__need' }, h('i', { class: 'star is-on', html: STAR }), String(s.stars)),
        );
      }),
    );
  draw();
  return list;
}
