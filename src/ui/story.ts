/** Four panels at the beginning and four at the end. */
import { h } from '../kit/dom';
import { crooked, panel, slant } from './parts';
import { picture } from './pictures';

export type StoryId = 'zacatek' | 'konec';
interface Shot {
  cap?: string;
  low?: boolean;
  /** big letters over the picture */
  word?: string;
  /** balloon and where it hangs, shares of the picture */
  say?: string;
  at?: [number, number];
  /** which part of the picture has to stay, % */
  see?: string;
}

const STORIES: Record<StoryId, { shots: Shot[]; done: string }> = {
  zacatek: {
    done: 'Jdeme na to!',
    shots: [
      { cap: 'Jednoho teplého letního večera…', see: '60% 60%' },
      { cap: 'Kdo nechal otevřené okno?!', low: true, see: '50% 40%' },
      { word: 'CHRRR', say: 'Bzzz…', at: [0.86, 0.17], see: '50% 58%' },
      { cap: 'Vyžeň je. A hlavně: nevzbuď tátu!', see: '60% 25%' },
    ],
  },
  konec: {
    done: 'Konec (do příštího léta)',
    shots: [
      { cap: 'A pak konečně přišlo ráno.', see: '50% 60%' },
      { say: 'Ááách, to jsem se vyspal!', at: [0.5, 0.17], see: '50% 45%' },
      { say: 'Vidíš? Ani jeden komár. Stačí je ignorovat.', at: [0.62, 0.15], see: '30% 45%' },
      { cap: 'Dobrou noc.', word: 'bzz?', see: '20% 30%' },
    ],
  },
};

export class StoryScreen {
  readonly el: HTMLElement;
  private grid = h('div', { class: 'story' });
  private button = h('button', { type: 'button', class: 'gk-btn story__go', 'data-focus': true, onclick: () => this.finish() });
  private wide = matchMedia('(min-aspect-ratio: 1/1)');
  private at = 0;
  private timer = 0;
  private id: StoryId = 'zacatek';
  private end: () => void = () => {};

  constructor(private sound: (n: string) => void) {
    this.el = h('section', { class: 'page page--story', 'aria-label': 'Příběh' }, this.grid, this.button);
    // anywhere on the page: the next panel
    this.grid.addEventListener('click', () => this.next());
    this.wide.addEventListener('change', () => this.lean());
  }

  private lean(): void {
    const c = this.wide.matches ? crooked(2, 2, 9) : crooked(1, 4, 9);
    [...this.grid.children].forEach((p, i) => slant(p as HTMLElement, c[i]!));
  }

  show(id: StoryId, end: () => void): void {
    this.id = id;
    this.end = end;
    this.at = 0;
    this.grid.replaceChildren(
      ...STORIES[id].shots.map((s, i) =>
        panel('shot', [
          h('img', { src: picture(`${id}-${i + 1}`), alt: '', draggable: 'false', style: `object-position:${s.see ?? '50% 50%'}` }),
          s.word ? h('b', { class: `shot__word shot__word--${i}` }, ...[...s.word].map((c, k) => h('i', { style: `--k:${k}` }, c))) : null,
          s.say ? h('span', { class: 'shot__say', style: `left:${s.at![0] * 100}%;top:${s.at![1] * 100}%` }, s.say) : null,
          s.cap ? h('span', { class: `cap shot__cap ${s.low ? 'is-low' : ''}` }, s.cap) : null,
        ]),
      ),
    );
    this.lean();
    this.next();
  }

  private next(): void {
    clearTimeout(this.timer);
    const all = [...this.grid.children];
    const p = all[this.at];
    if (p) {
      p.classList.add('is-on');
      this.sound(`panel${this.at}`);
      this.at++;
    }
    const last = this.at >= all.length;
    this.button.textContent = last ? STORIES[this.id].done : 'Přeskočit';
    this.button.classList.toggle('gk-btn--main', last);
    this.button.classList.toggle('gk-btn--small', !last);
    if (!last) this.timer = window.setTimeout(() => this.next(), 2700);
  }

  private finish(): void {
    clearTimeout(this.timer);
    this.end();
  }

  leave(): void {
    clearTimeout(this.timer);
  }
}
