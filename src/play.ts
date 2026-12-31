/** One night on the page: the rules run here and everything that happens gets a picture, a word and a sound. */
import type { Sound } from './audio/sound';
import type { Input } from './core/input';
import { GIFTS } from './game/gifts';
import type { RoomDef } from './game/house';
import type { BossId, KindId } from './game/kinds';
import { Night, type Bug, type Ev, type Plan } from './game/night';
import type { Hit, Ray } from './game/place';
import { swatterById, type SwatterId } from './game/swatters';
import type { Theatre } from './scene/theatre';
import type { Hud } from './ui/hud';
import { AWAKE, CLEAN, MULTI, MUMBLE, OUCH, PHEW, pick, SMACK, TV } from './ui/lines';
import type { Words } from './ui/words';

export type Device = 'mouse' | 'touch' | 'keys';

export interface PlayOptions {
  plan: Plan;
  room: RoomDef;
  swatter: SwatterId;
  /** things the reader has been told already */
  knows: (key: string) => boolean;
  learn: (key: string) => void;
  /** somebody of this kind has never been here before */
  meet: (id: KindId) => void;
  end: (won: boolean) => void;
  clock?: (n: Night) => string;
  /** fingers instead of a mouse */
  touch: () => boolean;
  /** somebody else plays behind the cover: no captions, no big words */
  demo?: boolean;
}

interface Pointer {
  u: number;
  v: number;
  ray: Ray;
  hit: Hit;
  device: Device;
  shown: boolean;
}

const SLEEVES: Record<number, [string, string]> = { 0: ['#ffd23e', '#ff8a3c'], 1: ['#ffd23e', '#ff8a3c'], 2: ['#8fd46a', '#ffffff'] };

export class Play {
  readonly night: Night;
  private pointers = new Map<number, Pointer>();
  /** seconds the game stands still for a good hit */
  private stop = 0;
  private snored = false;
  private singT = 0;
  private hintT = 0;
  private lastTouch = false;
  /** why the night stands still */
  readonly hold = new Set<'sheet' | 'boss' | 'walk'>();
  private ended = false;
  private taught = 0;

  constructor(
    private th: Theatre,
    private words: Words,
    private hud: Hud,
    private sound: Sound,
    private input: Input,
    private o: PlayOptions,
  ) {
    // the same plan, not a copy: in the endless modes the director changes it while the night goes on
    this.night = new Night(th.room, Object.assign(o.plan, { swatter: swatterById(o.swatter) }));
    th.night = this.night;
    th.smile = false;
    th.nearTo = 0;
    th.onRoom = (room) => {
      this.night.move(room);
      hud.measure();
    };
    hud.start();
    input.onSlap = (h) => this.keySlap(h + 1);
    input.onWave = (h) => this.keyWave(h + 1);
  }

  // ---------------------------------------------------------------- hands

  private pointer(by: number, device: Device): Pointer {
    let p = this.pointers.get(by);
    if (!p) {
      const ray = this.th.ray(0, 0);
      p = { u: 0, v: 0, ray, hit: this.th.under(ray), device, shown: false };
      this.pointers.set(by, p);
    }
    return p;
  }

  private hand(by: number) {
    const s = SLEEVES[by] ?? SLEEVES[0]!;
    return this.th.hand(by, this.o.swatter, { stays: by < 10, sleeve: s[0], stripe: s[1] });
  }

  private move(by: number, u: number, v: number, device: Device): Pointer {
    const p = this.pointer(by, device);
    p.u = u;
    p.v = v;
    p.ray = this.th.ray(u, v);
    p.hit = this.th.under(p.ray);
    return p;
  }

  hover(by: number, u: number, v: number, device: Device): void {
    const p = this.move(by, u, v, device);
    p.shown = true;
    if (device === 'mouse') this.th.lookAt(u, v);
  }

  leave(by: number): void {
    const p = this.pointers.get(by);
    if (!p) return;
    p.shown = false;
    this.night.hover(by, null);
  }

  /** Dad walks in his sleep (Do rána). */
  enter(room: RoomDef): void {
    this.o.room = room;
    this.th.show(room.id);
    this.words.clear();
  }

  /** Somebody who can be slapped without waiting whether it will be a swipe. */
  sure(u: number, v: number): boolean {
    const list = this.night.under(this.th.ray(u, v));
    return list.length > 0 && !list.some((b) => b.spot);
  }

  slap(by: number, u: number, v: number, device: Device): void {
    if (this.hold.size || this.ended) return;
    this.lastTouch = device === 'touch';
    const p = this.move(by, u, v, device);
    if (device !== 'touch') p.shown = true;
    this.night.slap(by, p.ray);
  }

  wave(by: number, u: number, v: number, device: Device): void {
    if (this.hold.size || this.ended) return;
    const p = this.move(by, u, v, device);
    if (this.night.shoo(by, p.ray)) return;
    if (device === 'keys') this.sound.wave();
  }

  private keySlap(by: number): void {
    const p = this.pointer(by, 'keys');
    if (!p.shown) return this.hover(by, p.u, p.v, 'keys');
    this.slap(by, p.u, p.v, 'keys');
  }

  private keyWave(by: number): void {
    const p = this.pointer(by, 'keys');
    if (!p.shown) return this.hover(by, p.u, p.v, 'keys');
    // a wave of the keys reaches further, there is no way to shake them
    this.wave(by, p.u, p.v, 'keys');
  }

  private steer(dt: number): void {
    this.input.sticks.forEach((s, i) => {
      if (!s.x && !s.y) return;
      const p = this.pointer(i + 1, 'keys');
      const { size } = this.th;
      const l = Math.max(1, Math.hypot(s.x, s.y));
      const speed = 6.2 * dt;
      const u = Math.max(-0.97, Math.min(0.97, p.u + ((s.x / l) * speed * 2) / size.w));
      const v = Math.max(-0.95, Math.min(0.95, p.v + ((s.y / l) * speed * 2) / size.h));
      this.hover(i + 1, u, v, 'keys');
    });
  }

  // ---------------------------------------------------------------- one step

  step(dt: number): void {
    const { night, th } = this;
    this.hud.tick(dt);
    if (!this.hold.size) {
      this.steer(dt);
      this.stop -= dt;
      if (this.stop <= 0) night.step(dt);
    }
    for (const e of night.take()) this.on(e);
    // the room moves under the pointer as well
    for (const [by, p] of this.pointers) {
      const h = this.hand(by);
      h.shown = p.shown && !this.ended && night.sleep.state !== 'awake';
      h.big = night.active.has('velka') ? 1.75 : 1;
      if (by >= 10 && !h.busy && !p.shown) {
        this.pointers.delete(by);
        continue;
      }
      if (!p.shown) continue;
      p.ray = th.ray(p.u, p.v);
      p.hit = th.under(p.ray);
      night.hover(by, p.ray);
      const list = night.under(p.ray);
      const sure = list.length > 0 || night.falling.some((f) => Math.hypot(...this.away(p.ray, [f.x, f.y, f.z])) < 0.7);
      const top = list.length ? list.reduce((a, b) => (b.p[2] > a.p[2] ? b : a)) : null;
      h.aim(top && top.state !== 'sit' && top.state !== 'suck' ? { at: top.p, out: [0, 0, 1] } : p.hit, night.reach, sure, dt);
    }
    const lead = [...this.pointers.values()].at(-1);
    if (lead) th.torch(lead.hit.at, dt);
    this.snore();
    this.songs(dt);
    this.teach(dt);
    this.sound.night(night, th, dt);
    this.hud.update(night, dt, this.o.clock?.(night) ?? '');
  }

  private away(r: Ray, p: readonly [number, number, number]): [number, number, number] {
    const t = (p[2] - r.from[2]) / r.dir[2];
    return [r.from[0] + r.dir[0] * t - p[0], r.from[1] + r.dir[1] * t - p[1], 0];
  }

  /** CHRRR… and the whistle after it, straight from dad's mouth. */
  private snore(): void {
    const s = this.night.sleep;
    const now = s.snoring;
    // the window has to stand first, otherwise the word lands where it was before
    if (now === this.snored || this.th.cut) return;
    this.snored = now;
    if (s.state !== 'sleep' || this.ended || this.hold.size) return;
    const [x, y] = this.th.onPage(this.th.mouth);
    const k = this.th.size.tall ? 0.6 : 1;
    if (now) this.words.say('CHRRRR', { kind: 'snore', x: x + 0.1, y: y - 0.05 * k, tilt: -14, ms: s.period * 1000 * 0.46 });
    else if (s.level < 52) this.words.say('fíííú', { kind: 'hush', x: x + 0.1, y: y - 0.02, size: 0.6, tilt: -10, ms: s.period * 1000 * 0.42 });
  }

  private songs(dt: number): void {
    this.singT -= dt;
    if (this.singT > 0) return;
    this.singT = 0.16;
    for (const b of this.night.bugs) {
      if (b.state === 'sing') this.th.fx.toot(b.p, this.th.room.ear, b.kind.id === 'primadona' ? '#ff8ad0' : '#ffd23e');
      else if (b.state === 'stalk' && b.kind.id === 'trubac') this.th.fx.toot(b.p, this.th.room.ear);
    }
  }

  /** Where a big word covers neither dad nor the panels on top. */
  private free(): { x: number; y: number } {
    const [, y] = this.th.onPage(this.th.room.ear);
    const { tall } = this.th.size;
    return { x: 0.5, y: y > (tall ? 0.46 : 0.42) ? (tall ? 0.29 : 0.2) : tall ? 0.7 : 0.78 };
  }

  private say(p: ArrayLike<number>, up = 0): [number, number] {
    const [x, y] = this.th.onPage(p);
    return [x, y - up];
  }

  /** Dad talks out of his sleep. */
  private dad(text: string, loud = false, ms = 2300): void {
    if (this.night.over === 'lost') return;
    const [x, y] = this.th.onPage(this.th.room.ear);
    // no room above him: the balloon goes under
    const below = y < 0.3;
    this.words.speak(text, x, below ? y + 0.16 : y - 0.05, { loud, ms, below });
  }

  private on(e: Ev): void {
    const { th, words, hud, sound, night } = this;
    switch (e.t) {
      case 'spawn':
        this.o.meet(e.bug.kind.id);
        sound.come(e.bug, th);
        break;
      case 'slap': {
        this.hand(e.by).slap({ at: e.at, out: e.out });
        th.fx.dust(e.at, e.out, e.stuff, e.hits ? 1.1 : 0.8);
        if (e.stuff === 'water') th.fx.splash(e.at);
        th.jolt(e.hits ? 0.3 : 0.2);
        sound.slap(e, this.o.swatter, th.onPage(e.at)[0]);
        if (!e.hits) {
          const [x, y] = this.say(e.at, 0.05);
          words.say(e.air ? 'FÍK' : 'PLÁC', { kind: 'miss', x, y, size: 0.62 });
        }
        break;
      }
      case 'hit':
        this.hit(e);
        break;
      case 'clink': {
        const [x, y] = this.say(e.bug.p, 0.07);
        words.say('CINK!', { kind: 'crash', x, y, size: 0.95, burst: true, ms: 700 });
        th.fx.thimble(e.bug.p);
        th.fx.burst(e.bug.p, ['#ffffff', '#c9d2e3'], 5);
        sound.clink(x);
        break;
      }
      case 'hurt': {
        const [x, y] = this.say(e.bug.p, 0.1);
        words.say(pick(['AU!', 'JAUVAJS!', 'DOVOLTE!', 'TO BOLÍ!']), { kind: 'hit', x, y, size: 1.05, burst: true });
        th.fx.burst(e.bug.p, ['#ffe14d', '#ff4d5e', '#ffffff'], 9, 4.2);
        const view = th.swarm.of(e.bug.id);
        if (view) view.hit = 0;
        th.jolt(0.6);
        this.stop = 0.07;
        sound.hurt(x);
        break;
      }
      case 'friend': {
        const [x, y] = this.say(e.bug.p, 0.1);
        words.say('JÚJ!', { kind: 'miss', x, y, size: 0.9, ms: 800 });
        this.tip('svetluska', '<b>Světlušky se neplácají!</b> Ona nikoho neštípe.');
        sound.friend(x);
        break;
      }
      case 'dodge': {
        const [x, y] = this.say(e.bug.p, 0.06);
        words.say('HOP!', { kind: 'buzz', x, y, size: 0.7 });
        this.tip('tygrik', '<b>Tygřík uskočí</b>, když nad ním plácačka dlouho visí. Přijď a hned plácni.');
        sound.dodge(x);
        break;
      }
      case 'shoo': {
        const [x, y] = this.say(e.at, 0.05);
        words.say('FRRR!', { kind: 'air', x, y, size: 0.7 });
        th.fx.swoosh(e.at);
        sound.shoo(x);
        break;
      }
      case 'knock': {
        const [x, y] = this.say(e.at, 0.08);
        th.room.knock(e.thing, e.push);
        if (e.word) words.say(e.word, { kind: 'crash', x, y, size: e.word.length > 6 ? 1 : 1.2, burst: true });
        sound.knock(e.thing, x);
        th.jolt(0.5);
        if (e.thing === 'televize') setTimeout(() => !this.ended && this.dad(TV, true, 1800), 260);
        break;
      }
      case 'noise':
        th.fx.noise(e.from, th.room.ear, e.loud, e.heard, th.stage.renderer.getPixelRatio());
        hud.jolt(e.heard);
        th.portrait.hear(e.heard / 22);
        break;
      case 'suck': {
        sound.sit(e.bug, th);
        if (!this.o.knows('mavni')) {
          this.tip('mavni', this.lastTouch ? '<b>Sedí na tátovi!</b> Přejeď přes něj prstem a odežeň ho. Tátu neplácej!' : '<b>Sedí na tátovi!</b> Zatřes nad ním myší nebo zmáčkni pravé tlačítko. Tátu neplácej!', 7000);
        }
        break;
      }
      case 'bite': {
        const [x, y] = this.say(e.bug.p, 0.08);
        words.say('ŠTÍP!', { kind: 'big', x, y, size: 0.78, burst: true, ms: 1000 });
        th.fx.burst(e.bug.p, ['#ff3048', '#ffffff'], 7);
        th.jolt(0.55);
        this.dad(pick(OUCH));
        sound.bite(x);
        break;
      }
      case 'dad':
        if (night.sleep.level < 60) this.dad(pick(SMACK), false, 1500);
        sound.smack();
        break;
      case 'sing':
        sound.sing(e.bug, e.on);
        if (e.on) {
          const [x, y] = this.say(e.bug.p, 0.12);
          words.say('LA LA LÁÁÁ!', { kind: 'buzz', x, y, size: 1, ms: 1400 });
          this.tip('zpiva', '<b>Zpěv budí tátu.</b> Přeruš koncert plácnutím nebo mávnutím!');
        }
        break;
      case 'stir':
        this.dad(pick(MUMBLE[this.o.room.id] ?? MUMBLE.kuchyn!));
        sound.stir();
        break;
      case 'peek':
        words.clear();
        th.nearTo = 0.1;
        th.gloom = 0.85;
        words.say('ANI SE NEHNI!', { kind: 'big', ...this.free(), size: 1.15, tilt: -4, ms: 2400, sub: 'Táta otevřel oko. Neplácej!' });
        hud.hush();
        sound.peek();
        break;
      case 'phew':
        th.nearTo = 0;
        th.gloom = 0;
        this.dad(pick(PHEW), false, 1700);
        sound.phew();
        break;
      case 'wake':
        this.ended = true;
        words.clear();
        th.nearTo = 0;
        th.gloom = 1;
        th.jolt(1);
        th.press.u.uFlash.value = 0.7;
        // the balloon hangs over the big panel, see Hud.window
        words.speak(pick(AWAKE[e.why]), 0.5, th.size.tall ? 0.33 : 0.27, { loud: true, ms: 9000 });
        hud.clear();
        sound.wake();
        break;
      case 'drop':
        sound.drop();
        this.tip('darek', '<b>Dárek!</b> Chyť ho, než dopadne.');
        break;
      case 'take': {
        const g = GIFTS[e.gift];
        words.say(g.name.toUpperCase(), { kind: 'good', ...this.free(), size: 1, sub: g.line, ms: 1900, tilt: -3 });
        th.fx.burst(e.at, ['#ffe14d', '#ff6b57', '#5fd9ff', '#ffffff'], 12, 4.5);
        if (e.gift === 'sprej') {
          const { size } = th;
          th.fx.spray(size.left, size.right, 0.4, size.top - 0.5);
        }
        sound.take(e.gift);
        break;
      }
      case 'gone':
        sound.gone(e.gift);
        break;
      case 'wasted':
        sound.wasted();
        break;
      case 'rush':
        sound.rush(this.o.room.id, e.on);
        if (e.on) {
          words.say(this.o.room.rush.word, { kind: 'rush', x: 0.5, y: th.size.tall ? 0.24 : 0.17, tilt: -4, ms: this.o.room.rush.lasts * 1000 });
          this.tip('rush', '<b>Teď je hluk zadarmo!</b> Přes tohle táta neslyší nic.');
        }
        break;
      case 'combo':
        if (this.o.demo) break;
        if (e.n >= 5) words.say(e.n % 10 === 0 ? `SÉRIE ${e.n}!` : `${e.n} V ŘADĚ!`, { kind: 'good', x: 0.5, y: 0.3, size: 0.8 + Math.min(0.4, e.n / 60), tilt: 4 });
        sound.combo(e.n);
        break;
      case 'broken':
        sound.broken();
        break;
      case 'multi': {
        if (this.o.demo) break;
        const [x, y] = this.say(e.at, 0.17);
        words.say(MULTI[Math.min(e.n, MULTI.length - 1)]!, { kind: 'good', x, y, size: 0.95, burst: true, ms: 1300 });
        sound.multi(e.n);
        break;
      }
      case 'boss':
        sound.boss(e.bug.kind.id as BossId);
        // the twins walk in together
        if (this.hold.has('boss')) break;
        this.hold.add('boss');
        words.clear();
        hud.intro(e.bug.kind.id, () => this.hold.delete('boss'));
        break;
      case 'end':
        this.ended = true;
        this.finish(e.won);
        break;
    }
  }

  private hit(e: Extract<Ev, { t: 'hit' }>): void {
    const { th, words, sound } = this;
    const b: Bug = e.bug;
    const [x, y] = this.say(b.p, 0.055);
    const view = th.swarm.of(b.id);
    if (view) view.hit = 0;
    const big = b.kind.boss || e.combo >= 10;
    if (e.how === 'slap') words.say(swatterById(this.o.swatter).word, { kind: e.air ? 'air' : 'hit', x, y, size: b.kind.boss ? 1.5 : 0.86 + Math.min(0.3, e.combo * 0.012), burst: big || !e.air });
    else if (e.how === 'frog') {
      th.frog.catch(b.p);
      words.say('MLASK!', { kind: 'good', x, y, size: 0.75 });
    } else if (e.how === 'lamp') {
      th.lure.zap();
      th.fx.bolt(this.night.lampAt, b.p);
      words.say('BZZT!', { kind: 'air', x, y, size: 0.75 });
    } else {
      th.fx.bolt(this.lastHit ?? b.p, b.p);
      words.say('BZZT!', { kind: 'air', x, y, size: 0.75 });
    }
    this.lastHit = [...b.p];
    words.points(`+${e.points}`, x + 0.045, y - 0.05, e.covered ? 'is-hush' : '');
    th.fx.burst(b.p, b.kind.id === 'zlatak' ? ['#ffd23e', '#fff2a8'] : e.air ? ['#ffffff', '#8fe4ff', '#ffe14d'] : ['#ffe14d', '#ffffff', '#ff8a3c'], b.kind.boss ? 18 : 6, b.kind.boss ? 6 : 3.4);
    if (b.kind.boss) {
      this.stop = 0.16;
      th.zoomIn(1);
      th.jolt(1);
      th.press.u.uFlash.value = 0.5;
    } else {
      this.stop = Math.max(this.stop, 0.035);
      th.zoomIn(0.35);
    }
    sound.hit(b, e.combo, x);
  }
  private lastHit: [number, number, number] | null = null;

  private finish(won: boolean): void {
    const { th, words, sound } = this;
    for (const h of th.hands.values()) h.shown = false;
    if (won) {
      th.smile = true;
      words.say(pick(CLEAN), { kind: 'good', x: 0.5, y: 0.42, size: 1.15, ms: 2000, tilt: -4 });
      sound.won();
    } else sound.lost();
    setTimeout(() => this.o.end(won), won ? 1900 : 1500);
  }

  // ---------------------------------------------------------------- captions for beginners

  tip(key: string, html: string, ms = 5200): void {
    if (this.o.demo || this.o.knows(key) || this.night.over) return;
    this.o.learn(key);
    this.hud.tell(html, ms);
  }

  private teach(dt: number): void {
    const { night } = this;
    if (this.o.demo) return;
    this.hintT += dt;
    if (this.taught === 0 && this.hintT > 0.4) {
      this.taught = 1;
      const touch = this.o.touch();
      this.tip('plac', touch ? '<b>Ťukni na komára</b> a plácačka to zařídí.' : '<b>Klikni na komára.</b> Plácačka letí tam, kde je kroužek.', 6500);
    } else if (this.taught === 1 && night.score.hits >= 2 && night.sleep.snoring && !this.hud.telling) {
      this.taught = 2;
      this.tip('chrape', '<b>Když táta chrápe,</b> skoro nic neslyší. To je tvoje chvíle!', 5600);
    } else if (this.taught === 2 && night.sleep.level > 34 && !this.hud.telling) {
      this.taught = 3;
      this.tip('hluk', '<b>Pozor na rámus!</b> Ve vzduchu plácáš potichu, do hrnce ne. Když se proužek naplní, táta se probudí.', 7000);
    }
  }

  dispose(): void {
    this.th.night = null;
    this.th.onRoom = () => {};
    this.th.nearTo = 0;
    this.th.swarm.clear();
    this.th.fx.clear();
    this.th.dropHands();
    this.th.gloom = 0;
    this.words.clear();
    this.input.onSlap = this.input.onWave = () => {};
    this.sound.silence();
  }
}
