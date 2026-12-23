/** Three other ways to spend the night. */
import type { Save } from '../core/storage';
import { clockText, MODES } from '../game/endless';
import { HOUSE, type RoomId } from '../game/house';
import type { Mode } from '../game/night';
import { roomOpen } from '../game/progress';
import { plural } from '../kit/cz';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { crooked, head, num, panel, slant } from './parts';
import { picture } from './pictures';

type Id = Exclude<Mode, 'dum'>;
/** nights it takes before dad starts to walk in his sleep */
const FROM = 3;

export class ModesScreen {
  readonly el: HTMLElement;
  private row = h('div', { class: 'modes' });
  private rooms = h('div', { class: 'where', role: 'radiogroup', 'aria-label': 'Ve kterém pokoji' });
  private wide = matchMedia('(min-aspect-ratio: 1/1)');

  constructor(private save: Save, private o: { play: (m: Id, room: RoomId) => void; back: () => void; locked: (text: string) => void }) {
    this.el = h(
      'section', { class: 'page page--modes', 'aria-label': 'Režimy' },
      head('Režimy', o.back),
      this.row,
      h('div', { class: 'where__box' }, h('p', { class: 'where__q' }, 'Minutovka a Pohoda kde?'), this.rooms, h('p', { class: 'where__two' }, h('b', null, 'Hrajete dva?'), ' Druhá plácačka jsou klávesy WASD a mezerník, druhý ovladač nebo další prst na tabletu.')),
    );
    this.wide.addEventListener('change', () => this.lean());
  }

  /** the room the short games are played in */
  get room(): RoomId {
    const { last, stars } = this.save.data;
    return roomOpen(stars, last.room) ? last.room : 'kuchyn';
  }

  private lean(): void {
    const c = this.wide.matches ? crooked(3, 1, 10) : crooked(1, 3, 10);
    [...this.row.children].forEach((p, i) => slant(p as HTMLElement, c[i]!));
  }

  show(): void {
    const { save, o } = this;
    const { records, minuta, stars } = save.data;
    const done = Object.keys(stars).length;
    const best: Record<Id, string> = {
      rano: records.rano ? (records.rano >= 480 ? 'Vydrženo až do rána!' : `Nejdéle do ${clockText(records.rano)}`) : 'Kdo vydrží do šesti?',
      minuta: minuta[this.room] ? `Rekord tady: ${num(minuta[this.room]!)}` : 'Rekord čeká na tebe',
      pohoda: records.pohoda ? `Nejvíc: ${num(records.pohoda)} ${plural(records.pohoda, 'komár', 'komáři', 'komárů')}` : 'Hraj, jak dlouho chceš',
    };
    this.row.replaceChildren(
      ...(Object.keys(MODES) as Id[]).map((m) => {
        const open = m !== 'rano' || done >= FROM;
        const why = `Otevře se po ${FROM} nocích`;
        return panel(
          `mode mode--${m} ${open ? '' : 'is-locked'}`,
          [h('picture', null, h('source', { media: '(max-aspect-ratio: 1/1)', srcset: picture(`rezim-${m}-siroky`) }), h('img', { src: picture(`rezim-${m}`), alt: '', decoding: 'async', draggable: 'false' })), h('span', { class: 'mode__text' }, h('b', null, MODES[m].name), h('span', null, MODES[m].line), h('span', { class: 'cap mode__best' }, open ? best[m] : why)), open ? null : h('span', { class: 'mode__lock', html: ICON.lock })],
          { 'data-focus': m === 'minuta', 'data-sound': open ? 'go' : 'no', onclick: () => (open ? o.play(m, this.room) : o.locked(`${why} v domě.`)) },
          'button',
        );
      }),
    );
    this.lean();
    this.rooms.replaceChildren(
      ...HOUSE.map((r) => {
        const open = roomOpen(stars, r.id);
        return h(
          'button',
          { type: 'button', role: 'radio', class: `where__room ${open ? '' : 'is-locked'}`, 'aria-checked': r.id === this.room ? 'true' : 'false', 'aria-label': open ? r.name : `${r.name}, zamčeno`, disabled: !open, onclick: () => {
            save.update('last', (v) => {
              v.room = r.id;
              v.night = 0;
            });
            this.show();
            this.rooms.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
          } },
          h('img', { src: picture(`pokoj-${r.id}`), alt: '', decoding: 'async', draggable: 'false' }),
          h('span', null, r.name),
          open ? null : h('i', { html: ICON.lock }),
        );
      }),
    );
  }
}
