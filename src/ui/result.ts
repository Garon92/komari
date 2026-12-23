/** After the night: dad's panel, stamped stars, numbers and what has opened. */
import type { RoomDef } from '../game/house';
import type { Mode } from '../game/night';
import { GOALS } from '../game/progress';
import type { Sticker } from '../game/stickers';
import type { Swatter } from '../game/swatters';
import { plural } from '../kit/cz';
import { h } from '../kit/dom';
import { icon, type IconId } from './icons';
import { num, STAR, sticker, type Child } from './parts';

export interface Outcome {
  mode: Mode;
  won: boolean;
  room: RoomDef;
  night: number;
  /** goals done tonight and all of them so far, bits */
  goals: number;
  /** what the narrator says about dad */
  line: string;
  points: number;
  hits: number;
  series: number;
  quiet: number;
  record: boolean;
  /** record of the mode before this game */
  best: number;
  /** Do rána: when he woke up */
  until?: string;
  stickers: readonly Sticker[];
  swatters: readonly Swatter[];
  /** newly opened room */
  opened: RoomDef | null;
  rank: string | null;
  /** nothing more to do after this night: the ending */
  finale: boolean;
  /** lost for the second time in a row */
  tired: boolean;
}

export type Answer = 'next' | 'again' | 'home' | 'story' | 'easier';

export class ResultScreen {
  readonly el: HTMLElement;
  /** the canvas shows dad under this box */
  private face = h('div', { class: 'result__face' });
  private line = h('p', { class: 'cap result__line' });
  private box = h('div', { class: 'result__box' });
  private rest: { x: number; y: number; w: number; h: number } | null = null;
  private from: { x: number; y: number; w: number; h: number } | null = null;
  private t = 0;

  constructor(private o: { answer: (a: Answer) => void; take: (s: Swatter) => void }) {
    this.el = h('section', { class: 'result', 'aria-label': 'Výsledek' }, h('div', { class: 'result__dad' }, this.face, this.line), this.box);
  }

  /** `from` = where dad's panel was a moment ago */
  show(r: Outcome, from: { x: number; y: number; w: number; h: number } | null): void {
    this.from = from ? { ...from } : null;
    this.t = 0;
    this.rest = null;
    this.el.classList.toggle('is-lost', !r.won);
    this.line.textContent = r.line;
    const dum = r.mode === 'dum';
    const title = r.mode === 'minuta' ? `${num(r.hits)} ${plural(r.hits, 'komár', 'komáři', 'komárů')}!` : r.mode === 'pohoda' ? 'Krásná práce!' : r.mode === 'rano' ? (r.won ? 'Dobré ráno!' : `Spal do ${r.until}`) : r.won ? 'Táta spí dál!' : 'Vzhůru!';
    const facts: [string, string][] =
      r.mode === 'minuta'
        ? [['Rekord', num(Math.max(r.best, r.hits))], ['Nejdelší série', num(r.series)], ['Body', num(r.points)]]
        : r.mode === 'pohoda'
          ? [['Zaplácnuto', num(r.hits)], ['Rekord', num(Math.max(r.best, r.hits))], ['Nejdelší série', num(r.series)]]
          : r.mode === 'rano'
            ? [['Zaplácnuto', num(r.hits)], ['Nejdelší série', num(r.series)], ['Body', num(r.points)]]
            : [['Zaplácnuto', num(r.hits)], ['Při chrápání', num(r.quiet)], ['Nejdelší série', num(r.series)], ['Body', num(r.points)]];
    const news: Child[] = [];
    let i = 0;
    const late = () => `--n:${i++}`;
    for (const s of r.swatters)
      news.push(h('button', { type: 'button', class: 'new', style: late(), onclick: (e: Event) => {
        this.o.take(s);
        const b = e.currentTarget as HTMLElement;
        b.classList.add('is-taken');
        b.querySelector('small')!.textContent = 'Máš ji v ruce';
      } }, icon(`s-${s.id}` as IconId), h('span', null, h('small', null, 'Nová plácačka! Vzít?'), h('b', null, s.name))));
    if (r.opened) news.push(h('span', { class: 'new', style: late() }, icon('dum'), h('span', null, h('small', null, 'Nový pokoj'), h('b', null, r.opened.name))));
    for (const s of r.stickers.slice(0, 3)) news.push(h('span', { class: 'new', style: late() }, sticker(s), h('span', null, h('small', null, 'Samolepka'), h('b', null, s.name))));
    if (r.stickers.length > 3) news.push(h('span', { class: 'new', style: late() }, icon('album'), h('span', null, h('small', null, 'A k tomu'), h('b', null, `${r.stickers.length - 3} další`))));
    if (r.rank) news.push(h('span', { class: 'new', style: late() }, icon('koruna'), h('span', null, h('small', null, 'Nová hodnost'), h('b', null, r.rank))));

    const go = (a: Answer, label: string, kind: 'main' | 'plain', sound?: string) => h('button', { type: 'button', class: `gk-btn gk-btn--${kind}`, 'data-focus': kind === 'main', 'data-sound': sound, onclick: () => this.o.answer(a) }, label);
    const home = go('home', dum ? 'Dům' : 'Režimy', 'plain', 'back');
    const buttons: Child[] = r.finale
      ? [go('story', 'A jak to dopadlo?', 'main', 'page'), home]
      : dum && r.won
        ? [go('next', 'Další noc', 'main', 'go'), go('again', 'Znovu', 'plain', 'go'), home]
        : [go('again', dum ? 'Zkusit znovu' : 'Ještě jednou', 'main', 'go'), home];
    const kids: Child[] = [
      h('h2', { class: 'result__title' }, title),
      dum && r.won ? h('div', { class: 'medals', role: 'img', 'aria-label': `${GOALS.filter((g) => r.goals & g).length} ze 3 hvězd` }, ...GOALS.map((g, k) => h('span', { class: `medal ${r.goals & g ? 'is-on' : ''}`, style: `--n:${k}` }, h('i', { class: `star ${r.goals & g ? 'is-on' : ''}`, html: STAR }), h('small', null, GOAL_DONE[k]!)))) : null,
      r.record && r.points > 0 ? h('p', { class: 'result__record' }, 'Nový rekord!') : null,
      h('dl', { class: 'facts' }, ...facts.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
      news.length ? h('div', { class: 'news' }, ...news) : null,
      r.tired ? h('button', { type: 'button', class: 'easier', 'data-sound': 'tap', onclick: () => this.o.answer('easier') }, icon('polstar'), h('span', null, 'Ať táta spí ', h('b', null, 'jako dřevo'), ' a zkusit to znovu')) : null,
    ];
    // the buttons stay in place even when there is more news than a small phone can hold
    this.box.replaceChildren(h('div', { class: 'result__text' }, ...kids), h('div', { class: 'result__go' }, ...buttons));
  }

  measure(): void {
    this.rest = null;
  }

  /** Where the portrait is drawn: flies from the corner to its panel. */
  window(page: DOMRect, dt: number): { x: number; y: number; w: number; h: number } {
    if (!this.rest) {
      const b = this.face.getBoundingClientRect();
      this.rest = { x: b.left - page.left, y: b.top - page.top, w: b.width, h: b.height };
    }
    this.t = Math.min(1, this.t + dt * 3.2);
    const { from: a, rest: b } = this;
    if (!a) return b;
    const k = 1 - (1 - this.t) ** 3;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k };
  }
}

const GOAL_DONE = ['Hotovo', 'Bez štípance', 'Potichu'];
