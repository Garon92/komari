/** What has been collected: the licence, stickers, the atlas of villains and the rack. */
import type { Save } from '../core/storage';
import { clockText } from '../game/endless';
import { BOSSES, COMMON, KINDS, type KindId } from '../game/kinds';
import { ALL_STARS, owned, rank, RANKS } from '../game/progress';
import { STICKERS, type Sticker } from '../game/stickers';
import { SWATTERS } from '../game/swatters';
import { plural } from '../kit/cz';
import { h } from '../kit/dom';
import type { GameUi } from '../kit/game/ui';
import { getPlayerName } from '../kit/settings';
import { icon, type IconId } from './icons';
import { head, mug, num, sticker } from './parts';
import { rack } from './rack';

export type AlbumTab = 'samolepky' | 'komari' | 'placacky' | 'prukaz';
const TABS: readonly { id: AlbumTab; name: string; icon: IconId }[] = [
  { id: 'samolepky', name: 'Samolepky', icon: 'hvezda' },
  { id: 'komari', name: 'Kdo létá', icon: 'komar' },
  { id: 'placacky', name: 'Plácačky', icon: 's-placacka' },
  { id: 'prukaz', name: 'Průkaz', icon: 's-ruka' },
];
const ORDER: readonly KindId[] = [...COMMON, ...BOSSES];

/** how many kinds the reader has met */
export const met = (save: Save): number => ORDER.filter((k) => save.knows(`kdo:${k}`)).length;

export class AlbumScreen {
  readonly el: HTMLElement;
  private tab: AlbumTab = 'samolepky';
  private tabs = h('div', { class: 'album__tabs', role: 'tablist' });
  private body = h('div', { class: 'album__body' });
  private seen = new Set<string>();

  constructor(private ui: GameUi, private save: Save, private o: { back: () => void; picked: () => void }) {
    this.el = h('section', { class: 'page page--album', 'aria-label': 'Album' }, head('Album', o.back), this.tabs, this.body);
  }

  show(tab: AlbumTab = this.tab): void {
    this.tab = tab;
    const { save } = this;
    const counts: Record<AlbumTab, string> = {
      samolepky: `${Object.keys(save.data.stickers).length}/${STICKERS.length}`,
      komari: `${met(save)}/${ORDER.length}`,
      placacky: `${owned(save.stars).length}/${SWATTERS.length}`,
      prukaz: '',
    };
    this.tabs.replaceChildren(
      ...TABS.map((t) =>
        h('button', { type: 'button', role: 'tab', class: `atab ${t.id === tab ? 'is-on' : ''}`, 'aria-selected': t.id === tab ? 'true' : 'false', 'data-focus': t.id === tab, 'data-sound': 'page', onclick: () => {
          this.show(t.id);
          this.tabs.querySelector<HTMLElement>('.is-on')?.focus({ preventScroll: true });
        } }, icon(t.icon), h('span', null, h('b', null, t.name), counts[t.id] ? h('small', null, counts[t.id]) : null)),
      ),
    );
    this.body.className = `album__body album__body--${tab}`;
    this.body.scrollTop = 0;
    this.body.replaceChildren(tab === 'samolepky' ? this.stickers() : tab === 'komari' ? this.atlas() : tab === 'placacky' ? rack(save, this.o.picked) : this.licence());
  }

  private stickers(): HTMLElement {
    const got = this.save.data.stickers;
    // those already in the album first
    const list = [...STICKERS].sort((a, b) => Number(!!got[b.id]) - Number(!!got[a.id]));
    return h(
      'div', { class: 'stickers' },
      ...list.map((s) => {
        const has = !!got[s.id];
        const fresh = has && !this.seen.has(s.id) && this.save.firstTime(`stk:${s.id}`);
        this.seen.add(s.id);
        return h('button', { type: 'button', class: `slot ${has ? '' : 'is-empty'} ${fresh ? 'is-fresh' : ''}`, 'aria-label': `${s.name}: ${s.how}`, onclick: () => this.stickerCard(s, has) }, sticker(s, has), h('b', null, s.name), h('small', null, s.how));
      }),
    );
  }

  private stickerCard(s: Sticker, has: boolean): void {
    const day = this.save.data.stickers[s.id];
    this.ui.sheet({
      className: 'gk-sheet--small gk-sheet--card', label: s.name, dismiss: 'x', close: true,
      body: h('div', { class: 'show' }, sticker(s, has, 'stk--huge'), h('h2', null, s.name), h('p', null, s.how), day ? h('p', { class: 'show__day' }, `Nalepeno ${date(day)}`) : null),
    });
  }

  private atlas(): HTMLElement {
    const { kinds } = this.save.data;
    return h(
      'div', { class: 'atlas' },
      ...ORDER.map((id) => {
        const known = this.save.knows(`kdo:${id}`);
        const k = KINDS[id];
        const n = kinds[id] ?? 0;
        return h('button', { type: 'button', class: `bug ${known ? '' : 'is-dark'} ${k.boss ? 'is-boss' : ''}`, 'aria-label': known ? k.name : 'Neznámý komár', disabled: !known, onclick: () => this.kindCard(id, n) }, mug(id, known), h('b', null, known ? k.name : '???'), h('small', null, known ? (id === 'svetluska' ? 'kamarádka' : `${num(n)}× plesk`) : k.boss ? 'Hlavní záporák' : 'Ještě nepřiletěl'));
      }),
    );
  }

  private kindCard(id: KindId, n: number): void {
    const k = KINDS[id];
    this.ui.sheet({
      className: 'gk-sheet--small gk-sheet--card', label: k.name, dismiss: 'x', close: true,
      body: h('div', { class: 'show' }, mug(id, true, 'mug--huge'), h('h2', null, k.name), h('p', null, k.line), h('p', { class: 'show__tip' }, k.tip), id === 'svetluska' ? null : h('p', { class: 'show__day' }, `Zaplácnuto ${num(n)}×`)),
    });
  }

  private licence(): HTMLElement {
    const { save } = this;
    const { stats, records, minuta, swatter } = save.data;
    const r = rank(stats.hits);
    const name = getPlayerName('komari').trim();
    const row = (a: string, b: string) => h('div', null, h('dt', null, a), h('dd', null, b));
    const top = Math.max(0, ...Object.values(minuta));
    return h(
      'div', { class: 'licence' },
      h(
        'div', { class: 'pass' },
        h('p', { class: 'pass__head' }, h('b', null, 'Průkaz plácala'), h('span', null, 'Spolek přátel tichého spánku')),
        h('div', { class: 'pass__photo' }, icon(`s-${swatter}` as IconId)),
        h('div', { class: 'pass__text' }, h('small', null, 'Držitel'), h('b', null, name || 'Noční hlídka'), h('small', null, 'Hodnost'), h('b', { class: 'pass__rank' }, r.name)),
        h('div', { class: 'pass__next' }, h('i', { style: `--k:${r.k.toFixed(3)}` }), h('small', null, r.next ? `${r.next.name} od ${num(r.next.from)} ${plural(r.next.from, 'komára', 'komárů', 'komárů')}` : 'Vyšší hodnost neexistuje.')),
        h('span', { class: 'pass__stamp', 'aria-hidden': 'true' }, 'TICHO!'),
      ),
      h(
        'dl', { class: 'facts facts--all' },
        row('Zaplácnuto', num(stats.hits)),
        row('Hvězdy', `${save.stars} z ${ALL_STARS}`),
        row('Klidných nocí', num(stats.nights)),
        row('Nejdelší série', num(stats.best)),
        row('Štípanců', num(stats.bites)),
        row('Shozených věcí', num(stats.knocks)),
        row('Do rána', records.rano ? (records.rano >= 480 ? 'až do šesti!' : `do ${clockText(records.rano)}`) : '–'),
        row('Minutovka', top ? num(top) : '–'),
      ),
      h('ol', { class: 'ranks' }, ...RANKS.map((x) => h('li', { class: stats.hits >= x.from ? 'is-done' : '' }, h('b', null, x.name), h('small', null, num(x.from))))),
    );
  }
}

const date = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return y && m && d ? `${d}. ${m}. ${y}` : iso;
};
