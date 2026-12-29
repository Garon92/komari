/** The flow of the game: which page lies over the room, who plays in it and what gets written down. */
import { Sound } from './audio/sound';
import { Gestures } from './core/gestures';
import { Input } from './core/input';
import { Rng } from './core/rng';
import { Save } from './core/storage';
import { Demo } from './demo';
import { calm, clockText, minute, minutesOf, tillMorning, walk, type Director } from './game/endless';
import { GIFT_ORDER, type GiftId } from './game/gifts';
import { HOUSE, planOf, roomDef, type RoomId } from './game/house';
import type { KindId } from './game/kinds';
import type { Mode, Plan } from './game/night';
import { ALL_STARS, firstOf, goalsOf, keyOf, next, nightOpen, opened, rank, roomOpen, type At } from './game/progress';
import type { Depth } from './game/sleep';
import { earned, stickerById, STICKERS, type Sticker } from './game/stickers';
import { recordActivity } from './kit/activity';
import { GameUi } from './kit/game/ui';
import { prefersReducedMotion, subscribeSettings } from './kit/settings';
import { renewWhen } from './kit/game/renew';
import { Play } from './play';
import { Theatre } from './scene/theatre';
import { AlbumScreen, type AlbumTab } from './ui/album';
import { bossOf, NightCard } from './ui/card';
import { HouseScreen } from './ui/house';
import { Hud } from './ui/hud';
import { icon } from './ui/icons';
import { culprit, pick, SLEPT } from './ui/lines';
import { ModesScreen } from './ui/modes';
import { sticker } from './ui/parts';
import { preload } from './ui/pictures';
import { ResultScreen, type Answer, type Outcome } from './ui/result';
import { helpSheet, pauseSheet, rackSheet } from './ui/sheets';
import { StoryScreen, type StoryId } from './ui/story';
import { Title } from './ui/title';
import { Veil } from './ui/veil';
import { Words } from './ui/words';

/** demo = somebody plays behind the cover, wait = dad only sleeps, game = the reader plays */
type Role = 'demo' | 'wait' | 'game';
/** what is being played */
interface Job {
  mode: Mode;
  room: RoomId;
  night: number;
}

export class App {
  readonly save = new Save();
  readonly input = new Input();
  readonly sound = new Sound();
  readonly ui: GameUi;
  readonly theatre: Theatre;
  readonly words = new Words();
  readonly hud: Hud;
  readonly veil = new Veil();
  play: Play | null = null;
  private demo: Demo | null = null;
  private director: Director | null = null;
  private gestures = new Gestures();
  private box: DOMRect | null = null;
  private title: Title;
  private house: HouseScreen;
  private card: NightCard;
  private modes: ModesScreen;
  private album: AlbumScreen;
  private result: ResultScreen;
  private story: StoryScreen;
  private role: Role = 'wait';
  private room: RoomId = 'kuchyn';
  private job: Job = { mode: 'dum', room: 'kuchyn', night: 0 };
  /** a page is being turned: nothing else may start */
  private turning = false;
  /** stickers of this night */
  private fresh: Sticker[] = [];
  private checkT = 0;
  private losses = 0;
  /** frames still to draw while the picture stands still */
  private dirty = 2;

  constructor(private root: HTMLElement) {
    const canvas = root.querySelector('canvas')!;
    this.theatre = new Theatre(canvas, (dt) => this.frame(dt));
    this.ui = new GameUi({ app: 'komari', root, sound: (n) => this.sound.ui(n), outMs: 300 });
    this.hud = new Hud({ pause: () => this.pause(), sound: (n) => this.sound.ui(n) });
    canvas.after(this.words.el);
    root.append(this.veil.el);
    const { ui, save } = this;
    const back = () => void ui.back();
    const no = (text: string) => ui.toast({ text: 'Zatím zamčeno', sub: text, icon: icon('hvezda'), ms: 2200 });
    this.title = new Title(ui, save, { play: () => this.setOut(), go: (w) => ui.go(w), settings: () => this.settings(), help: () => void helpSheet(ui, this.touch) });
    this.house = new HouseScreen(save, { open: (r) => void this.openCard({ room: r, night: firstOf(save.data.stars, roomDef(r)) }), locked: (_r, text) => no(text), back });
    this.card = new NightCard(save, {
      play: () => void this.start({ mode: 'dum', ...this.card.at }),
      rack: () => void rackSheet(ui, save, () => this.sound.ui('tool')).closed.then(() => this.card.draw()),
      back,
      depth: (d) => save.update('prefs', (p) => (p.depth = d)),
      picked: () => this.music(),
    });
    this.modes = new ModesScreen(save, { play: (mode, room) => void this.start({ mode, room, night: 0 }), back, locked: no });
    this.album = new AlbumScreen(ui, save, { back, picked: () => {} });
    this.result = new ResultScreen({
      answer: (a) => this.answer(a),
      take: (s) => {
        save.data.swatter = s.id;
        save.commit('swatter');
      },
    });
    this.story = new StoryScreen((n) => this.sound.ui(n));
    // stars and stickers are stamped by CSS; the sound follows the picture
    root.addEventListener('animationstart', (e) => {
      if (e.animationName === 'stamp') this.sound.ui(`star${(e.target as HTMLElement).style.getPropertyValue('--n').trim() || 0}`);
      else if (e.animationName === 'news') this.sound.ui('news');
    });
    this.screens();
    this.pointer(canvas);
    this.watch();
  }

  private get touch(): boolean {
    return this.root.hasAttribute('data-touch');
  }

  async boot(): Promise<void> {
    renewWhen(() => this.ui.current === 'title' && !this.ui.covered);
    this.veil.shut();
    await Promise.all([document.fonts.load('40px Bangers', 'PLESKž'), document.fonts.load('500 18px "Shantell Sans Variable"', 'až'), document.fonts.load('800 18px "Shantell Sans Variable"', 'až')]).catch(() => undefined);
    this.motion();
    const at = next(this.save.data.stars) ?? this.save.data.last;
    this.set(at.room, 'demo');
    this.theatre.stage.start();
    recordActivity('komari', this.activity());
    if (!this.hash()) this.ui.go('title');
    await new Promise((r) => setTimeout(r, 60));
    const boot = this.root.querySelector('.boot');
    boot?.classList.add('is-gone');
    setTimeout(() => boot?.remove(), 500);
    void this.veil.open(620);
    this.sound.load();
    preload([...HOUSE.map((r) => `pokoj-${r.id}`), ...(this.save.knows('pribeh:zacatek') ? [] : [1, 2, 3, 4].map((i) => `zacatek-${i}`))]);
  }

  // ---------------------------------------------------------------- the room behind the page

  /** Another room or another reason to be in it. */
  private set(room: RoomId, role: Role): void {
    this.play?.dispose();
    this.play = null;
    this.demo = null;
    this.director = null;
    this.theatre.smile = false;
    if (this.room !== room || !this.theatre.room) this.theatre.show(room);
    else this.theatre.room.tidy();
    this.room = room;
    this.role = role;
    if (role === 'demo') {
      const rng = new Rng();
      this.director = calm(roomDef(room));
      this.play = new Play(this.theatre, this.words, this.hud, this.sound, this.input, {
        plan: this.director.plan,
        room: roomDef(room),
        swatter: this.save.data.swatter,
        knows: () => true,
        learn: () => {},
        meet: () => {},
        end: () => {},
        touch: () => this.touch,
        demo: true,
      });
      this.demo = new Demo(this.theatre, this.play, rng);
    }
    this.dirty = 2;
  }

  /** The room needed for this page; the page turns only when it is another one. */
  private look(room: RoomId, role: Role): void {
    if (this.room === room) {
      if (this.role !== role) this.set(room, role);
      return;
    }
    void this.turn(() => this.set(room, role));
  }

  /** Ink dots cover the page, something changes behind them, they open again. */
  private async turn(fn: () => void, text = '', stay = 0): Promise<void> {
    if (this.turning) return fn();
    this.turning = true;
    this.sound.ui('page');
    await this.veil.cover(text);
    try {
      fn();
      this.dirty = 2;
      if (stay) await new Promise((r) => setTimeout(r, stay));
      // the first picture of a new room compiles behind the dots
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    } finally {
      this.turning = false;
    }
    void this.veil.open();
  }

  /** Dad lies where no menu covers him. */
  private arrange(): void {
    const { width, height } = this.theatre.stage;
    const tall = width / height < 1;
    const where: Record<string, [number, number]> = tall ? { title: [0.5, this.title.gap ?? 0.56], noc: [0.5, 0.2] } : { title: [0.69, 0.6], noc: [0.31, 0.6] };
    this.theatre.dadAt = where[this.ui.current ?? ''] ?? (this.ui.current === 'vysledek' ? this.theatre.dadAt : null);
  }

  // ---------------------------------------------------------------- pages

  private screens(): void {
    const { ui, save } = this;
    ui.screen('title', {
      el: this.title.el,
      back: 'exit',
      enter: () => {
        this.title.refresh(Object.keys(save.data.stickers).length, STICKERS.length);
        this.look((next(save.data.stars) ?? save.data.last).room, 'demo');
      },
    });
    ui.screen('dum', { el: this.house.el, back: 'title', enter: () => this.house.show() });
    ui.screen('noc', {
      el: this.card.el,
      back: () => ui.go(this.cardFrom),
      enter: (p, from) => {
        if (from !== 'hra' && from !== 'vysledek') this.cardFrom = from === 'title' ? 'title' : 'dum';
        const at = (p as At | undefined) ?? this.card.at;
        save.learn(`pokoj:${at.room}`);
        this.card.show(at);
        this.look(at.room, 'wait');
      },
    });
    ui.screen('hra', { el: this.hud.el, back: () => this.pause() });
    ui.screen('vysledek', { el: this.result.el, back: () => this.answer('home') });
    ui.screen('rezimy', { el: this.modes.el, back: 'title', enter: () => this.modes.show() });
    ui.screen('album', { el: this.album.el, back: 'title', enter: (p) => this.album.show(p as AlbumTab | undefined) });
    ui.screen('pribeh', {
      el: this.story.el,
      back: () => ui.go('title'),
      enter: (p) => {
        const s = p as { id: StoryId; end: () => void };
        save.learn(`pribeh:${s.id}`);
        this.story.show(s.id, s.end);
      },
      leave: () => this.story.leave(),
    });
    ui.onChange(() => {
      const playing = ui.current === 'hra' && !ui.covered;
      this.input.playing = playing;
      if (!playing) {
        this.input.reset();
        this.gestures.cancel();
      }
      if (this.role === 'game') this.play?.hold[ui.covered ? 'add' : 'delete']('sheet');
      ui.keepAwake(ui.current === 'hra');
      this.arrange();
      this.music();
      this.dirty = 2;
    });
  }
  private cardFrom = 'dum';

  /** full pages cover the room: there is nothing to draw behind them */
  private get still(): boolean {
    return ['dum', 'album', 'rezimy', 'pribeh'].includes(this.ui.current ?? '') || (this.ui.current === 'hra' && this.ui.covered);
  }

  private music(): void {
    const { current, covered } = this.ui;
    const { mode, room, night } = this.job;
    this.sound.scene({ page: current ?? 'title', room: current === 'noc' ? this.card.at.room : current === 'hra' ? this.room : room, mode, boss: mode === 'dum' ? bossOf(roomDef(room).nights[night]?.boss) : null, covered });
  }

  private watch(): void {
    const { input, ui, theatre } = this;
    ui.guard(() => ui.current === 'hra' && this.job.mode === 'rano' && (this.play?.night.time ?? 0) > 60 && !this.play!.night.over);
    input.onPause = () => this.pause();
    input.onMenu = (a) => {
      const way = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as const;
      if (a === 'press') ui.press();
      else if (a === 'back') ui.back();
      else ui.move(way[a]);
    };
    document.addEventListener('visibilitychange', () => document.hidden && this.pause(true));
    subscribeSettings(() => this.motion());
    window.addEventListener('hashchange', () => ui.current !== 'hra' && this.hash());
    new ResizeObserver(() => {
      this.box = null;
      this.hud.measure();
      this.result.measure();
      theatre.cut = true;
      this.arrange();
      this.dirty = 3;
    }).observe(this.root);
  }

  private motion(): void {
    this.words.calm = prefersReducedMotion();
  }

  /** garon.cz/komari/#hrat and #minutovka start right away; #album, #dum, #rezimy, #koupelna */
  private hash(): boolean {
    const id = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    if (id === 'hrat') {
      void this.start({ mode: 'dum', ...this.coming });
      return true;
    }
    if (id === 'minutovka') {
      void this.start({ mode: 'minuta', room: this.modes.room, night: 0 });
      return true;
    }
    if (['dum', 'album', 'rezimy'].includes(id)) {
      this.ui.go('title');
      this.ui.go(id);
      return true;
    }
    if (!HOUSE.some((r) => r.id === id) || !roomOpen(this.save.data.stars, id)) return false;
    this.ui.go('title');
    this.ui.go('noc', { room: id, night: firstOf(this.save.data.stars, roomDef(id)) });
    return true;
  }

  // ---------------------------------------------------------------- a night

  /** The night that is on; the last one played when all of them are over. */
  private get coming(): At {
    const { last, stars } = this.save.data;
    return next(stars) ?? { room: last.room, night: last.night };
  }

  /** HRÁT on the cover: straight to the next night, the first time over the story. */
  private setOut(): void {
    const { ui, save } = this;
    if (save.knows('pribeh:zacatek')) return void this.openCard(this.coming);
    // the very first night starts right after the story: nothing to choose yet
    ui.go('pribeh', { id: 'zacatek', end: () => void this.start({ mode: 'dum', ...this.coming }) });
  }

  private async openCard(at: At): Promise<void> {
    if (this.turning) return;
    if (this.room !== at.room) {
      await this.turn(() => {
        this.set(at.room, 'wait');
        this.ui.go('noc', at);
      });
    } else this.ui.go('noc', at);
  }

  private async start(job: Job): Promise<void> {
    if (this.turning) return;
    const go = () => {
      this.begin(job);
      this.ui.go('hra');
    };
    // the first room of a walk through the night is known only now
    if (job.mode === 'rano') {
      const { stars } = this.save.data;
      this.path = walk(HOUSE.filter((r) => roomOpen(stars, r.id)).map((r) => r.id), new Rng());
      job = { ...job, room: this.path[0]! };
      await this.turn(go, `Táta usnul ${roomDef(job.room).where}…`, 700);
    } else if (this.room !== job.room || this.ui.current === 'rezimy' || this.ui.current === 'pribeh') await this.turn(go);
    else go();
  }
  private path: RoomId[] = [];

  private begin(job: Job): void {
    const { save } = this;
    this.job = job;
    this.fresh = [];
    this.set(job.room, 'game');
    const def = roomDef(job.room);
    const { depth } = save.data.prefs;
    let plan: Plan;
    if (job.mode === 'dum') plan = planOf(def, job.night, depth);
    else {
      this.director = job.mode === 'rano' ? tillMorning(this.path, depth) : job.mode === 'minuta' ? minute(def) : calm(def);
      plan = this.director.plan;
    }
    if (this.touch) plan.reach = (plan.reach ?? 1) * 1.22;
    save.data.last = { room: job.room, night: job.night };
    save.commit('last');
    const tips = save.data.prefs.tips;
    this.play = new Play(this.theatre, this.words, this.hud, this.sound, this.input, {
      plan,
      room: def,
      swatter: save.data.swatter,
      knows: (k) => !tips || save.knows(`rada:${k}`),
      learn: (k) => save.learn(`rada:${k}`),
      meet: (k) => this.meet(k),
      end: (won) => this.finish(won),
      clock: this.director?.clock,
      touch: () => this.touch,
    });
    this.theatre.cut = true;
  }

  private meet(id: KindId): void {
    if (!this.save.firstTime(`kdo:${id}`) || id === 'komar') return;
    // bosses have an entrance of their own
    if (bossOf(roomDef(this.job.room).nights[this.job.night]?.boss) !== id) this.hud.meet(id);
  }

  /** Dad has moved to another room (Do rána). */
  private async walk(room: RoomId): Promise<void> {
    const { play } = this;
    if (!play) return;
    play.hold.add('walk');
    this.sound.walk(room);
    await this.turn(
      () => {
        this.room = room;
        play.enter(roomDef(room));
        this.music();
      },
      `Mezitím ${roomDef(room).at}…`,
      900,
    );
    play.hold.delete('walk');
  }

  pause(quiet = false): void {
    const { ui, play } = this;
    if (ui.current !== 'hra' || ui.covered || !play || play.night.over || (this.turning && !quiet)) return;
    const def = roomDef(this.room);
    void pauseSheet(ui, { tip: def.tip, calm: this.job.mode === 'pohoda' }).closed.then((c) => {
      if (this.play !== play) return;
      if (c === 'quit') this.quit();
      else if (c === 'again') void this.start({ ...this.job });
      else if (c === 'done') play.night.win();
      else if (c === 'settings') void this.settings().closed.then(() => this.play === play && this.pause());
      else if (c === 'help') void helpSheet(ui, this.touch).closed.then(() => this.play === play && this.pause());
    });
  }

  private quit(): void {
    const { mode, room, night } = this.job;
    this.set(this.room, 'wait');
    if (mode === 'dum') this.ui.go('noc', { room, night });
    else this.ui.go('rezimy');
  }

  /** What the reader has earned so far, this night included. */
  private stickers(): void {
    const { play, save, job } = this;
    if (!play || this.role !== 'game') return;
    const { night } = play;
    const s = night.score;
    const kinds = { ...save.data.kinds };
    for (const [k, n] of Object.entries(s.kinds)) kinds[k as KindId] = (kinds[k as KindId] ?? 0) + n;
    const gifts = GIFT_ORDER.filter((g) => save.data.gifts.includes(g) || s.gifts.includes(g));
    // all fingers are one hand, each half of the keyboard is another one
    const hands = new Map<number, number>();
    for (const [by, n] of Object.entries(s.hands)) {
      const k = Number(by) >= 10 ? 0 : Number(by);
      hands.set(k, (hands.get(k) ?? 0) + n);
    }
    const now = { night, mode: job.mode, hands: [...hands.values()].filter((n) => n > 2).length, late: job.mode === 'rano' ? minutesOf(night) : undefined };
    for (const id of earned(now, { hits: save.data.stats.hits + s.hits, kinds, gifts, stars: save.stars })) {
      if (save.data.stickers[id]) continue;
      save.update('stickers', (v) => (v[id] = today()));
      const st = stickerById(id)!;
      this.fresh.push(st);
      if (this.ui.current !== 'hra') continue;
      this.hud.award(sticker(st), st.name);
    }
  }

  private finish(won: boolean): void {
    const { play, save, job, ui } = this;
    if (!play) return;
    const { night } = play;
    const { score } = night;
    const { data } = save;
    const before = { stars: save.stars, rank: rank(data.stats.hits).name, open: HOUSE.map((r) => roomOpen(data.stars, r.id)) };
    const goals = job.mode === 'dum' ? goalsOf(night) : 0;
    const key = keyOf(job.room, job.night);
    const firstWin = goals > 0 && !data.stars[key];
    if (goals) data.stars[key] = (data.stars[key] ?? 0) | goals;
    this.stickers();
    // ---- totals
    data.stats.hits += score.hits;
    data.stats.bites += score.bites;
    data.stats.knocks += score.knocks.length;
    data.stats.best = Math.max(data.stats.best, score.best);
    if (won && !night.sleep.peeks) data.stats.nights++;
    for (const [k, n] of Object.entries(score.kinds)) data.kinds[k as KindId] = (data.kinds[k as KindId] ?? 0) + n;
    data.gifts = GIFT_ORDER.filter((g: GiftId) => data.gifts.includes(g) || score.gifts.includes(g));
    // ---- records
    let best = 0;
    let record = false;
    let until: string | undefined;
    if (job.mode === 'dum') {
      best = data.best[key] ?? 0;
      record = won && score.points > best && best > 0;
      if (won) data.best[key] = Math.max(best, score.points);
    } else if (job.mode === 'rano') {
      const min = minutesOf(night);
      until = clockText(min);
      best = data.records.rano;
      record = min > best && best > 0;
      data.records.rano = Math.max(best, min);
      data.records.ranoHits = Math.max(data.records.ranoHits, score.hits);
    } else if (job.mode === 'minuta') {
      best = data.minuta[job.room] ?? 0;
      record = score.hits > best && best > 0;
      data.minuta[job.room] = Math.max(best, score.hits);
    } else {
      best = data.records.pohoda;
      record = score.hits > best && best > 0;
      data.records.pohoda = Math.max(best, score.hits);
    }
    save.commit('stars', 'best', 'kinds', 'gifts', 'stats', 'records', 'minuta');
    recordActivity('komari', this.activity());
    this.losses = won ? 0 : this.losses + 1;
    const i = HOUSE.findIndex((r) => !before.open[HOUSE.indexOf(r)] && roomOpen(data.stars, r.id));
    const now = rank(data.stats.hits).name;
    const outcome: Outcome = {
      mode: job.mode,
      won,
      room: roomDef(this.room),
      night: job.night,
      goals,
      line: won ? (job.mode === 'pohoda' ? 'Táta o ničem neví. A je mu moc dobře.' : pick(SLEPT[this.room])) : culprit(night.culprit),
      points: score.points,
      hits: score.hits,
      series: score.best,
      quiet: score.covered,
      record,
      best,
      until,
      stickers: this.fresh,
      swatters: opened(before.stars, save.stars),
      opened: HOUSE[i] ?? null,
      rank: now !== before.rank ? now : null,
      finale: firstWin && job.room === 'tabor' && job.night === roomDef('tabor').nights.length - 1,
      tired: this.losses >= 2 && job.mode === 'dum' && data.prefs.depth !== 'drevo',
    };
    this.words.clear();
    this.result.show(outcome, this.theatre.panel);
    ui.go('vysledek');
  }

  private answer(a: Answer): void {
    const { job, save } = this;
    const dum = job.mode === 'dum';
    if (a === 'again') void this.start({ ...job });
    else if (a === 'easier') {
      save.update('prefs', (p) => (p.depth = 'drevo' satisfies Depth));
      this.losses = 0;
      void this.start({ ...job });
    } else if (a === 'story') this.ui.go('pribeh', { id: 'konec', end: () => this.ui.go('title') });
    else if (a === 'next') {
      // the night after this one if it is open, otherwise the first one not done yet
      const after = { room: job.room, night: job.night + 1 };
      const { stars } = save.data;
      const at = after.night < 5 && nightOpen(stars, after.room, after.night) && !stars[keyOf(after.room, after.night)] ? after : next(stars);
      if (at) void this.openCard(at);
      else this.home(dum);
    } else this.home(dum);
  }

  private home(dum: boolean): void {
    this.ui.go(dum ? 'dum' : 'rezimy');
    this.set(this.room, 'wait');
  }

  private settings() {
    const { save } = this;
    return this.ui.openSettings({
      rows: [
        { kind: 'choice', label: 'Táta spí', options: [{ value: 'drevo', label: 'Jako dřevo' }, { value: 'normal', label: 'Tvrdě' }, { value: 'oko', label: 'Na půl oka' }], get: () => save.data.prefs.depth, set: (v) => {
          save.update('prefs', (p) => (p.depth = v as Depth));
          if (this.ui.current === 'noc') this.card.draw();
        } },
        { kind: 'switch', label: 'Rady při hře', hint: 'Žluté lístečky dole', get: () => save.data.prefs.tips, set: (v) => {
          save.update('prefs', (p) => (p.tips = v));
          // turned on again: tell everything once more
          if (v) save.update('seen', (list) => void list.splice(0, list.length, ...list.filter((x) => !x.startsWith('rada:'))));
        } },
      ],
      about: '<p>Všechno je nakreslené, zahrané a naprogramované přímo pro tuhle hru. Písma Bangers a Shantell Sans.</p>',
      reset: { text: 'Zmizí hvězdy, samolepky i rekordy. Táta zapomene, komáři ne.', run: () => {
        save.resetAll();
        this.ui.go('title');
      } },
    });
  }

  private activity() {
    const { save } = this;
    const at = next(save.data.stars);
    return { metric: { value: save.stars, of: ALL_STARS, unit: ['hvězda', 'hvězdy', 'hvězd'] as const }, progress: save.stars / ALL_STARS, note: at ? `${roomDef(at.room).name}, noc ${at.night + 1}` : null };
  }

  // ---------------------------------------------------------------- hands

  private rect(): DOMRect {
    return (this.box ??= this.root.getBoundingClientRect());
  }

  private pointer(canvas: HTMLCanvasElement): void {
    const at = (e: { clientX: number; clientY: number }): [number, number] => {
      const b = this.rect();
      return [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2];
    };
    const g = this.gestures;
    const uv = (x: number, y: number) => at({ clientX: x, clientY: y });
    const kind = (id: number) => (id === 0 ? 'mouse' : 'touch') as 'mouse' | 'touch';
    g.onSlap = (id, x, y) => this.play?.slap(id, ...uv(x, y), kind(id));
    g.onWave = (id, x, y) => this.play?.wave(id, ...uv(x, y), kind(id));
    g.sure = (x, y) => this.play?.sure(...uv(x, y)) ?? false;
    const idOf = (e: PointerEvent) => (e.pointerType === 'mouse' ? 0 : 10 + (e.pointerId % 1000));
    canvas.addEventListener('pointerdown', (e) => {
      if (this.role === 'game' && this.hud.skip()) return;
      if (!this.play) return;
      e.preventDefault();
      const touch = e.pointerType !== 'mouse';
      if (!touch && e.button === 2) return void this.play.wave(0, ...at(e), 'mouse');
      if (!touch && e.button !== 0) return;
      if (touch) canvas.setPointerCapture(e.pointerId);
      g.down(idOf(e), e.clientX, e.clientY, e.timeStamp, touch);
    });
    canvas.addEventListener('pointermove', (e) => {
      const touch = e.pointerType !== 'mouse';
      if (!touch) this.theatre.lookAt(...at(e));
      if (!this.play) return;
      if (!touch) this.play.hover(0, ...at(e), 'mouse');
      g.move(idOf(e), e.clientX, e.clientY, e.timeStamp, touch);
    });
    canvas.addEventListener('pointerup', (e) => g.up(idOf(e)));
    canvas.addEventListener('pointercancel', (e) => g.cancel(idOf(e)));
    canvas.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && this.play?.leave(0));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---------------------------------------------------------------- every frame

  private frame(dt: number): void {
    const { theatre: th, ui, play } = this;
    this.input.tick();
    this.gestures.tick(performance.now());
    this.sound.tick(dt);
    if (this.still && !this.turning) {
      if (this.dirty <= 0) return;
      this.dirty--;
    }
    if (play) {
      if (this.director && !play.hold.size) {
        const r = this.director.step(play.night);
        if (r) void this.walk(r);
      }
      this.demo?.step(dt);
      play.step(dt);
      this.checkT -= dt;
      if (this.checkT < 0 && ui.current === 'hra') {
        this.checkT = 0.4;
        this.stickers();
      }
    }
    th.tick(this.sound.beat);
    th.press.u.uFlash.value = Math.max(0, th.press.u.uFlash.value - dt * 3.4);
    th.update(dt);
    th.panel = ui.current === 'hra' ? this.hud.window(this.rect()) : ui.current === 'vysledek' ? this.result.window(this.rect(), dt) : null;
    th.print();
  }
}

const today = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
