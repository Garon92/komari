/** The cover of the comic. Behind it a room where somebody already works. */
import type { Save } from '../core/storage';
import { roomDef } from '../game/house';
import { ALL_STARS, next } from '../game/progress';
import { h } from '../kit/dom';
import { ICON, type GameUi } from '../kit/game/ui';
import { icon } from './icons';
import { STAR } from './parts';

export interface TitleActions {
  play: () => void;
  go: (where: 'dum' | 'rezimy' | 'album') => void;
  settings: () => void;
  help: () => void;
}

/** KOMÁŘI, letter by letter. */
function logo(): HTMLElement {
  const letters: [string, number, number, number][] = [['K', -7, 0.05, 1.08], ['O', 3, 0.02, 0.94], ['M', -3, -0.03, 1.03], ['Á', 4, 0, 1], ['Ř', -2, -0.01, 0.97], ['I', 6, 0.04, 1.08]];
  const row = (cls: string) => h('span', { class: cls, 'aria-hidden': 'true' }, ...letters.map(([l, r, y, s]) => h('i', { style: `--lr:${r}deg;--ly:${y}em;--ls:${s}` }, l)));
  return h('h1', { class: 'big logo', 'aria-label': 'Komáři' }, row('big__ink'), row('big__fill'), h('span', { class: 'logo__bug' }, icon('komar')));
}

export class Title {
  readonly el: HTMLElement;
  private where = h('small');
  private stars = h('small');
  private album = h('small');
  private name = h('div', { class: 'cover' }, logo(), h('p', { class: 'cap cover__sub' }, 'Nevzbuď tátu!'));
  private nav = h('nav', { class: 'menu', 'aria-label': 'Hlavní nabídka' });

  constructor(ui: GameUi, private save: Save, o: TitleActions) {
    const chip = (id: 'dum' | 'rezimy' | 'album', name: string, pic: Parameters<typeof icon>[0], sub: HTMLElement) =>
      h('button', { type: 'button', class: 'chip', 'data-sound': 'page', onclick: () => o.go(id) }, icon(pic), h('span', null, h('b', null, name), sub));
    this.nav.append(
      h('button', { type: 'button', class: 'gk-btn gk-btn--main go', 'data-focus': true, 'data-sound': 'go', onclick: o.play }, h('span', null, 'Hrát'), this.where),
      h('div', { class: 'menu__row' }, chip('dum', 'Dům', 'dum', this.stars), chip('rezimy', 'Režimy', 'budik', h('small', null, 'tři další hry')), chip('album', 'Album', 'album', this.album)),
    );
    const home = ui.homeLink('GARON.CZ');
    this.el = h(
      'section', { class: 'title', 'aria-label': 'Komáři' },
      h('div', { class: 'corner' }, home ?? h('span', { class: 'gk-home' }, 'GARON.CZ'), h('span', { class: 'corner__pic' }, icon('tata')), h('span', { class: 'corner__no' }, h('b', null, 'č. 1'), h('span', null, '0 Kč'))),
      this.name,
      h('div', { class: 'badge', 'aria-hidden': 'true' }, h('i'), h('i'), h('span', null, h('b', null, '30'), ' nocí', h('br'), h('b', null, '6'), ' bossů')),
      this.nav,
      h('div', { class: 'title__tools' },
        h('button', { type: 'button', class: 'round', 'aria-label': 'Jak se hraje', 'data-sound': 'open', onclick: o.help, html: ICON.help }),
        h('button', { type: 'button', class: 'round', 'aria-label': 'Nastavení', 'data-sound': 'open', onclick: o.settings, html: ICON.gear }),
      ),
    );
  }

  /** the middle of what the name and the buttons leave free on a tall page, a share of its height */
  get gap(): number | null {
    const [page, name, nav] = [this.el, this.name, this.nav].map((e) => e.getBoundingClientRect());
    return page!.height && nav!.top > name!.bottom ? ((name!.bottom + nav!.top) / 2 - page!.top) / page!.height + 0.02 : null;
  }

  refresh(stickers: number, of: number): void {
    const { stars } = this.save.data;
    const at = next(stars);
    this.where.textContent = at ? (Object.keys(stars).length ? `${roomDef(at.room).name}, ${at.night + 1}. noc` : 'první noc') : 'všechny noci hotové';
    this.stars.replaceChildren(h('i', { class: 'star is-on', html: STAR }), ` ${this.save.stars} z ${ALL_STARS}`);
    this.album.replaceChildren(`${stickers} z ${of}`, h('span', { class: 'chip__what' }, ' samolepek'));
  }
}
