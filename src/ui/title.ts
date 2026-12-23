/** The cover of the comic. Behind it a room where somebody already works. */
import type { Save } from '../core/storage';
import { roomDef } from '../game/house';
import { ALL_STARS, next } from '../game/progress';
import { h } from '../kit/dom';
import { ICON, type GameUi } from '../kit/game/ui';
import { icon } from './icons';
import { starRow } from './parts';

export interface TitleActions {
  play: () => void;
  go: (where: 'dum' | 'rezimy' | 'album') => void;
  settings: () => void;
  help: () => void;
}

/** KOMÁŘI: the accent is a mosquito. */
function logo(): HTMLElement {
  const letters: [string, number, number, number][] = [['K', -7, 0.05, 1.06], ['O', 3, 0.02, 0.94], ['M', -3, -0.03, 1.02], ['A', 4, 0.0, 1.0], ['Ř', -2, -0.01, 0.96], ['I', 6, 0.04, 1.06]];
  const row = (cls: string) => h('span', { class: cls, 'aria-hidden': 'true' }, ...letters.map(([l, r, y, s]) => h('i', { style: `--lr:${r}deg;--ly:${y}em;--ls:${s}` }, l, l === 'A' && cls === 'big__fill' ? h('span', { class: 'logo__bug' }, icon('komar')) : null)));
  return h('h1', { class: 'big logo', 'aria-label': 'Komáři' }, row('big__ink'), row('big__fill'));
}

export class Title {
  readonly el: HTMLElement;
  private where = h('small');
  private word = h('span');
  private stars = h('small');
  private album = h('small');

  constructor(ui: GameUi, private save: Save, o: TitleActions) {
    const chip = (id: 'dum' | 'rezimy' | 'album', name: string, pic: Parameters<typeof icon>[0], sub: Node | string) =>
      h('button', { type: 'button', class: 'chip', onclick: () => o.go(id) }, icon(pic), h('span', null, h('b', null, name), sub));
    const home = ui.homeLink('GARON.CZ');
    this.el = h(
      'section', { class: 'title', 'aria-label': 'Komáři' },
      h('div', { class: 'cover' },
        h('div', { class: 'corner' }, home ?? h('span', { class: 'gk-home' }, 'GARON.CZ'), icon('tata'), h('span', { class: 'corner__no' }, h('b', null, 'č. 1'), h('span', null, '0 Kč'))),
        h('div', { class: 'cover__name' }, logo(), h('p', { class: 'cover__sub' }, 'Nevzbuď tátu!')),
      ),
      h('div', { class: 'burst', 'aria-hidden': 'true' }, h('span', null, h('b', null, '30'), ' nocí', h('br'), h('b', null, '6'), ' bossů')),
      h('nav', { class: 'menu', 'aria-label': 'Hlavní nabídka' },
        h('button', { type: 'button', class: 'gk-btn gk-btn--main go', 'data-focus': true, 'data-sound': 'go', onclick: o.play }, this.word, this.where),
        h('div', { class: 'menu__row' }, chip('dum', 'Dům', 'dum', this.stars), chip('rezimy', 'Režimy', 'budik', h('small', null, 'Do rána i na minutu')), chip('album', 'Album', 'album', this.album)),
      ),
      h('div', { class: 'title__tools' },
        h('button', { type: 'button', class: 'round', 'aria-label': 'Jak se hraje', onclick: o.help, html: ICON.help }),
        h('button', { type: 'button', class: 'round', 'aria-label': 'Nastavení', onclick: o.settings, html: ICON.gear }),
      ),
    );
  }

  refresh(stickers: number, of: number): void {
    const { stars } = this.save.data;
    const at = next(stars);
    const fresh = !Object.keys(stars).length;
    this.word.textContent = 'Hrát';
    this.where.textContent = at ? (fresh ? 'první noc' : `${roomDef(at.room).name} · noc ${at.night + 1}`) : 'všechno splněno';
    this.stars.replaceChildren(h('i', { class: 'star' }), ` ${this.save.stars}/${ALL_STARS}`);
    this.album.textContent = `${stickers} z ${of} samolepek`;
  }
}
void starRow;
