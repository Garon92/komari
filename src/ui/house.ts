/** The house as one page of the comic: a room is a panel, the locked ones are still dark. */
import type { Save } from '../core/storage';
import { HOUSE, type RoomDef, type RoomId } from '../game/house';
import { ALL_STARS, NEEDED, next, nightsWon, roomOpen, starsIn } from '../game/progress';
import { plural } from '../kit/cz';
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { crooked, head, panel, slant, starCount } from './parts';
import { picture } from './pictures';

/** how many nights are missing before this room opens */
export function missing(save: Save, i: number): number {
  const before = HOUSE[i - 1];
  return before && !roomOpen(save.data.stars, HOUSE[i]!.id) ? NEEDED - nightsWon(save.data.stars, before) : 0;
}

export class HouseScreen {
  readonly el: HTMLElement;
  private grid = h('div', { class: 'house' });
  private total = h('span');
  private wide = matchMedia('(min-aspect-ratio: 1/1)');

  constructor(private save: Save, private o: { open: (r: RoomId) => void; locked: (r: RoomDef, text: string) => void; back: () => void }) {
    this.el = h('section', { class: 'page page--house', 'aria-label': 'Dům' }, head('Dům', o.back, this.total), this.grid);
    this.wide.addEventListener('change', () => this.lean());
  }

  private lean(): void {
    const wide = this.wide.matches;
    const c = crooked(wide ? 3 : 2, wide ? 2 : 3, 8);
    [...this.grid.children].forEach((p, i) => slant(p as HTMLElement, c[i]!));
  }

  show(): void {
    const { save, o } = this;
    const { stars } = save.data;
    const at = next(stars);
    this.total.replaceChildren(starCount(save.stars, ALL_STARS));
    this.grid.replaceChildren(
      ...HOUSE.map((r, i) => {
        const left = missing(save, i);
        const open = roomOpen(stars, r.id);
        const why = left ? `Ještě ${left} ${plural(left, 'noc', 'noci', 'nocí')} ${HOUSE[i - 1]!.at}` : '';
        const here = at?.room === r.id;
        const fresh = open && !save.knows(`pokoj:${r.id}`) && i > 0;
        return panel(
          `room ${open ? '' : 'is-locked'} ${here ? 'is-next' : ''}`,
          [
            h('img', { src: picture(`pokoj-${r.id}`), alt: '', decoding: 'async', draggable: 'false' }),
            open ? null : h('b', { class: 'room__lock', html: ICON.lock }),
            h('span', { class: 'cap room__name' }, r.name),
            open ? h('span', { class: 'room__stars' }, starCount(starsIn(stars, r), r.nights.length * 3)) : h('span', { class: 'cap room__why' }, why),
            fresh ? h('span', { class: 'room__new' }, h('b', null, 'Nové!')) : here ? h('span', { class: 'cap room__go' }, `Noc ${at!.night + 1}`) : null,
          ],
          { 'data-focus': here, 'data-sound': open ? 'page' : 'no', 'aria-label': open ? r.name : `${r.name}, zamčeno. ${why}`, onclick: () => (open ? o.open(r.id) : o.locked(r, why)) },
          'button',
        );
      }),
    );
    this.lean();
  }
}
