/** What lies over the game: dad's portrait with the meter of sleep, how many are left, presents, points. */
import { h } from '../kit/dom';
import { ICON } from '../kit/game/ui';
import { plural } from '../kit/cz';
import { GIFTS, type GiftId } from '../game/gifts';
import type { Night } from '../game/night';
import { KINDS, type KindId } from '../game/kinds';
import { PEEK_AT } from '../game/sleep';
import { icon } from './icons';
import { mug } from './parts';

const PIPS = 12;
/** height of the portrait against its width */
const FACE = 0.84;

export class Hud {
  readonly el: HTMLElement;
  /** the canvas draws dad's face under this box */
  readonly face = h('div', { class: 'face__window' });
  private frame: HTMLElement;
  private pips: HTMLElement[] = [];
  private say = h('b', { class: 'face__say' });
  private left = h('b', { class: 'count__n' });
  private count: HTMLElement;
  private points = h('b', { class: 'score__n' });
  private times = h('span', { class: 'score__x' });
  private clock = h('b', { class: 'clock' });
  private gifts = h('div', { class: 'gifts' });
  private rows = new Map<GiftId, HTMLElement>();
  private note = h('div', { class: 'note', role: 'status' });
  private boss = h('div', { class: 'boss' }, h('b'), h('span', null, h('i')));
  private bossId = -1;
  private noteT = 0;
  private was = { level: -1, left: -1, points: -1, times: 0, state: '', clock: '' };
  private shown = 0;
  /** keeps the place of the portrait in the corner */
  private slot = h('div', { class: 'face__slot' });
  private rest: { x: number; y: number; w: number; pw: number; ph: number } | null = null;
  private box = { x: 0, y: 0, w: 0, h: 0 };
  /** 0 … 1: dad looks, the panel leans closer */
  private lean = 0;
  /** 0 … 1: dad is up, the panel takes the whole page */
  private big = 0;
  /** newcomers waiting to be introduced */
  private guests: KindId[] = [];
  private meetT = 0;
  private card = h('div', { class: 'meet' });
  /** stickers earned a moment ago */
  private prizes: [Node, string][] = [];
  private prizeT = 0;
  private prize = h('div', { class: 'prize', role: 'status' });
  private entry: { el: HTMLElement; t: number; done: () => void } | null = null;

  constructor(private o: { pause(): void; sound(name: string): void }) {
    const meter = h('div', { class: 'meter', role: 'meter', 'aria-label': 'Jak lehce táta spí', 'aria-valuemin': 0, 'aria-valuemax': 100 });
    for (let i = 0; i < PIPS; i++) {
      const p = h('i', { style: `--h:${i / (PIPS - 1)}` });
      this.pips.push(p);
      meter.append(p);
    }
    meter.append(h('span', { class: 'meter__eye', style: `left:${PEEK_AT}%` }));
    this.frame = h('div', { class: 'face' }, this.face, meter, this.say);
    this.count = h('div', { class: 'count' }, icon('komar'), this.left);
    this.el = h(
      'section', { class: 'hud', 'aria-label': 'Hra', 'data-nav': 'off' },
      h('div', { class: 'hud__top' }, this.slot, h('div', { class: 'hud__mid' }, this.gifts), h('div', { class: 'hud__right' }, h('button', { type: 'button', class: 'round', 'aria-label': 'Pauza', 'data-nav': 'off', onclick: () => o.pause(), html: ICON.pause }), h('div', { class: 'tags' }, this.clock, this.count, h('div', { class: 'score' }, this.points, this.times)))),
      this.boss,
      this.card,
      this.prize,
      this.note,
      this.frame,
    );
  }

  start(): void {
    this.was = { level: -1, left: -1, points: -1, times: 0, state: '', clock: '-' };
    this.shown = 0;
    this.lean = this.big = 0;
    this.bossId = -1;
    this.boss.classList.remove('is-on');
    this.gifts.replaceChildren();
    this.rows.clear();
    this.entry?.el.remove();
    this.entry = null;
    this.clear();
  }

  /** Somebody new: a small card, the game goes on. */
  meet(id: KindId): void {
    this.guests.push(id);
  }

  /** A new sticker lands on the page under the points. */
  award(pic: Node, name: string): void {
    this.prizes.push([pic, name]);
  }

  private stick(dt: number): void {
    this.prizeT -= dt;
    if (this.prizeT <= 0) this.prize.classList.remove('is-on');
    // one thing at a time: on a phone they would lie over each other
    if (this.prizeT > -0.3 || !this.prizes.length || this.meetT > 0) return;
    const [pic, name] = this.prizes.shift()!;
    this.prize.replaceChildren(pic, h('b', null, name));
    this.prize.classList.add('is-on');
    this.prizeT = 2.6;
    this.o.sound('sticker');
  }

  private greet(dt: number): void {
    if (this.meetT > 0) {
      this.meetT -= dt;
      if (this.meetT <= 0) this.card.classList.remove('is-on');
      return;
    }
    // a breath between two cards
    this.meetT -= dt;
    const id = this.guests[0];
    if (!id || this.meetT > -0.35 || this.prizeT > 0) return;
    this.guests.shift();
    const k = KINDS[id];
    this.card.replaceChildren(mug(id), h('span', null, h('small', null, k.tame ? 'Host' : 'Nový záporák!'), h('b', null, k.name), h('span', null, k.tip)));
    this.card.classList.add('is-on');
    this.meetT = 4.6;
    this.o.sound('meet');
  }

  /** The night stops and somebody important walks in. */
  intro(id: KindId, done: () => void): void {
    this.entry?.el.remove();
    const k = KINDS[id];
    const el = h('div', { class: 'intro' }, h('div', { class: 'intro__band' }), mug(id, true, 'intro__mug'), h('div', { class: 'intro__name' }, h('small', null, id === 'kralovna' ? 'Všichni povstaňte!' : 'Přichází…'), h('b', null, k.name), h('span', null, k.line)));
    this.el.append(el);
    this.entry = { el, t: 2.7, done };
  }

  /** A tap ends the introduction. */
  skip(): boolean {
    if (!this.entry || this.entry.t > 2.2) return !!this.entry;
    this.entry.t = Math.min(this.entry.t, 0.26);
    return true;
  }

  /** Runs even when the night stands still. */
  tick(dt: number): void {
    const e = this.entry;
    if (!e) return;
    e.t -= dt;
    if (e.t < 0.26) e.el.classList.add('is-out');
    if (e.t > 0) return;
    e.el.remove();
    this.entry = null;
    e.done();
  }

  /** Where the portrait should be drawn, CSS pixels on the page. */
  window(page: DOMRect): { x: number; y: number; w: number; h: number } {
    if (!this.rest) {
      const b = this.slot.getBoundingClientRect();
      this.rest = { x: b.left - page.left, y: b.top - page.top, w: b.width, pw: page.width, ph: page.height };
    }
    const r = this.rest;
    const full = Math.min(r.pw * 0.8, (r.ph * 0.6) / FACE, 620);
    const small = r.w * (1 + 0.42 * this.lean);
    const w = small + (full - small) * this.big;
    const { box } = this;
    box.w = w;
    box.h = w * FACE;
    box.x = r.x + ((r.pw - full) / 2 - r.x) * this.big;
    box.y = r.y + ((r.ph - full * FACE) / 2 + r.ph * 0.07 - r.y) * this.big;
    this.frame.style.transform = `translate(${box.x.toFixed(2)}px, ${box.y.toFixed(2)}px)`;
    this.frame.style.width = `${w.toFixed(2)}px`;
    return box;
  }

  measure(): void {
    this.rest = null;
  }

  /** A yellow caption at the bottom: what is going on and what to do about it. */
  tell(html: string, ms = 4200): void {
    this.note.style.width = '';
    this.note.innerHTML = html;
    // a balanced text is narrower than its box: cut the paper to size
    const r = document.createRange();
    r.selectNodeContents(this.note);
    const s = getComputedStyle(this.note);
    const w = r.getBoundingClientRect().width;
    if (w) this.note.style.width = `${Math.ceil(w + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + 2 * parseFloat(s.borderLeftWidth)) + 6}px`;
    this.note.classList.add('is-on');
    this.noteT = ms;
  }

  hush(): void {
    this.note.classList.remove('is-on');
    this.noteT = 0;
  }

  /** Dad is up: nothing else matters now. */
  clear(): void {
    this.hush();
    this.guests = [];
    this.prizes = [];
    this.meetT = this.prizeT = 0;
    this.card.classList.remove('is-on');
    this.prize.classList.remove('is-on');
  }

  get telling(): boolean {
    return this.noteT > 0;
  }

  /** Dad's panel jumps when he hears something. */
  jolt(k: number): void {
    if (k < 3) return;
    this.frame.style.setProperty('--jolt', String(Math.min(1, k / 26)));
    this.bump(this.frame, 'is-hit');
  }

  update(n: Night, dt: number, clock = ''): void {
    const w = this.was;
    this.greet(dt);
    this.stick(dt);
    if (this.noteT > 0 && (this.noteT -= dt * 1000) <= 0) this.note.classList.remove('is-on');
    const { state: asleep } = n.sleep;
    this.lean += ((asleep === 'peek' ? 1 : 0) - this.lean) * (1 - Math.exp(-dt * 12));
    this.big += ((asleep === 'awake' ? 1 : 0) - this.big) * (1 - Math.exp(-dt * 13));
    if (this.big < 0.001) this.big = 0;
    this.el.classList.toggle('is-end', asleep === 'awake');
    const lit = Math.round((n.sleep.level / 100) * PIPS);
    if (lit !== w.level) {
      w.level = lit;
      this.pips.forEach((p, i) => p.classList.toggle('is-on', i < lit));
      this.pips[0]!.parentElement!.setAttribute('aria-valuenow', String(Math.round(n.sleep.level)));
    }
    const state = n.sleep.state === 'awake' ? 'awake' : n.sleep.state === 'peek' ? 'peek' : n.sleep.snoring ? 'snore' : n.sleep.level > 52 ? 'light' : 'sleep';
    if (state !== w.state) {
      w.state = state;
      this.frame.dataset.state = state;
      this.say.textContent = { awake: 'VZHŮRU!', peek: 'ANI HNUTÍ!', snore: 'CHRÁPE', light: 'PSST!', sleep: '' }[state];
    }
    // in the house they are counted down, in the endless modes up
    const up = n.plan.mode !== 'dum';
    const left = up ? n.score.hits : n.remaining;
    if (left !== w.left) {
      if (w.left >= 0 && (left < w.left || up)) this.bump(this.count);
      w.left = left;
      this.left.textContent = String(left);
      this.count.title = `${left} ${plural(left, 'komár', 'komáři', 'komárů')}`;
    }
    // points roll up instead of jumping
    this.shown += (n.score.points - this.shown) * Math.min(1, dt * 12);
    const p = Math.abs(n.score.points - this.shown) < 1 ? n.score.points : Math.round(this.shown);
    if (p !== w.points) {
      w.points = p;
      this.points.textContent = String(p);
    }
    if (n.times !== w.times) {
      this.times.textContent = n.times > 1 ? `×${n.times}` : '';
      if (n.times > w.times) this.bump(this.times);
      w.times = n.times;
    }
    if (clock !== w.clock) {
      w.clock = clock;
      this.clock.textContent = clock;
      this.clock.hidden = !clock;
      this.clock.classList.toggle('is-late', !!n.plan.time && n.left < 10);
    }
    for (const [id, left] of n.active) {
      let r = this.rows.get(id);
      if (!r) {
        r = h('div', { class: 'gift' }, icon(id), h('span', { class: 'gift__time' }));
        this.rows.set(id, r);
        this.gifts.append(r);
      }
      r.style.setProperty('--k', (left / Math.max(0.1, GIFTS[id].time)).toFixed(3));
      r.classList.toggle('is-last', left < 2);
    }
    for (const [id, r] of this.rows)
      if (!n.active.has(id)) {
        r.remove();
        this.rows.delete(id);
      }
    const bosses = n.bugs.filter((b) => b.kind.boss && b.state !== 'down' && b.state !== 'leave');
    const b = bosses[0];
    if (b) {
      if (this.bossId < 0) {
        this.boss.querySelector('b')!.textContent = b.kind.name;
        this.boss.classList.add('is-on');
      }
      this.bossId = b.id;
      const all = bosses.reduce((s, x) => s + Math.max(0, x.hp), 0) / (b.kind.id === 'dvojce' ? b.kind.hp * 2 : b.kind.hp);
      this.boss.style.setProperty('--hp', all.toFixed(3));
    } else if (this.bossId >= 0) {
      this.bossId = -1;
      this.boss.classList.remove('is-on');
    }
  }

  private bump(el: HTMLElement, cls = 'is-bump'): void {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
}
