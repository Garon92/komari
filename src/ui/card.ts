/** One night before it starts: what it is about, what can be won, what to slap with. */
import type { Save } from '../core/storage';
import { roomDef, type RoomId } from '../game/house';
import type { KindId } from '../game/kinds';
import { bits, GOALS, maskOf, nightOpen, won, type At } from '../game/progress';
import { DEPTHS, type Depth } from '../game/sleep';
import { swatterById } from '../game/swatters';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { icon, type IconId } from './icons';
import { starRow } from './parts';

export const GOAL_TEXT: readonly { icon: IconId; text: string }[] = [
  { icon: 'hvezda', text: 'Vyčisti pokoj' },
  { icon: 'boule', text: 'Bez štípance' },
  { icon: 'oko', text: 'Ať táta neotevře oko' },
];
const BOSS: Record<string, KindId> = { B: 'baron', P: 'primadona', C: 'kapitan', H: 'hrabe', D: 'dvojce', Q: 'kralovna' };
export const bossOf = (letters?: string): KindId | null => (letters ? BOSS[letters[0]!]! : null);

export class NightCard {
  readonly el: HTMLElement;
  at: At = { room: 'kuchyn', night: 0 };
  private box = h('div', { class: 'card__box' });

  constructor(private save: Save, private o: { play: () => void; rack: () => void; back: () => void; depth: (d: Depth) => void; picked: () => void }) {
    this.el = h('section', { class: 'card', 'aria-label': 'Noc' }, h('button', { type: 'button', class: 'round card__back', 'aria-label': 'Zpět', 'data-sound': 'back', onclick: o.back, html: ICON.back }), this.box);
  }

  show(at: At): void {
    this.at = at;
    this.draw();
  }

  private pick(night: number): void {
    this.at = { room: this.at.room, night };
    this.draw();
    // keys: the focus stays on the tab
    this.box.querySelector<HTMLElement>('.tab.is-on')?.focus({ preventScroll: true });
    this.o.picked();
  }

  draw(): void {
    const { save, o, at } = this;
    const { stars, swatter, prefs, best } = save.data;
    const room = roomDef(at.room);
    const night = room.nights[at.night]!;
    const mask = maskOf(stars, room.id, at.night);
    const tool = swatterById(swatter);
    const top = best[`${room.id}-${at.night}`] ?? 0;
    const tabs = room.nights.map((n, i) => {
      const open = nightOpen(stars, room.id as RoomId, i);
      const boss = bossOf(n.boss);
      const face = boss ? icon(boss) : h('b', null, String(i + 1));
      return h(
        'button',
        { type: 'button', class: `tab ${i === at.night ? 'is-on' : ''} ${open ? '' : 'is-locked'} ${boss ? 'is-boss' : ''} ${won(stars, room.id, i) ? 'is-won' : ''}`, 'aria-label': `Noc ${i + 1}: ${open ? n.title : 'zamčeno'}`, 'aria-pressed': i === at.night ? 'true' : 'false', disabled: !open, onclick: () => this.pick(i) },
        face,
        open ? starRow(bits(maskOf(stars, room.id, i))) : h('span', { class: 'tab__lock', html: ICON.lock }),
      );
    });
    this.box.replaceChildren(
      h('p', { class: 'cap card__room' }, `${room.name}: táta usnul ${room.where}`),
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'Noci' }, ...tabs),
      h('div', { class: 'card__words' }, h('h2', { class: 'card__title' }, night.title), h('p', { class: 'card__note' }, night.note)),
      h('ul', { class: 'goals' }, ...GOAL_TEXT.map((g, i) => h('li', { class: mask & GOALS[i]! ? 'is-done' : '' }, icon(g.icon), h('span', null, g.text)))),
      h(
        'div', { class: 'card__set' },
        h('button', { type: 'button', class: 'pickup', 'data-sound': 'open', 'aria-label': `Plácačka: ${tool.name}. Vyměnit`, onclick: o.rack }, icon(`s-${tool.id}` as IconId), h('span', null, h('small', null, 'V ruce máš'), h('b', null, tool.name))),
        h(
          'div', { class: 'deep', role: 'radiogroup', 'aria-label': 'Jak táta spí' },
          h('small', null, 'Táta spí'),
          h('span', { class: 'gk-choice' }, ...(['drevo', 'normal', 'oko'] as const).map((d) => {
            const i = h('input', { type: 'radio', name: 'depth', value: d });
            i.checked = prefs.depth === d;
            i.addEventListener('change', () => i.checked && o.depth(d));
            return h('label', { 'data-sound': 'tap', title: DEPTHS[d].line }, i, h('span', null, SHORT[d]));
          })),
        ),
      ),
      h('button', { type: 'button', class: 'gk-btn gk-btn--main go', 'data-focus': true, 'data-sound': 'go', onclick: o.play }, h('span', null, 'Hrát'), top ? h('small', null, `rekord ${top.toLocaleString('cs-CZ')}`) : h('small', null, 'psst, potichu')),
    );
  }
}

const SHORT: Record<'drevo' | 'normal' | 'oko', string> = { drevo: 'Jako dřevo', normal: 'Tvrdě', oko: 'Na půl oka' };
