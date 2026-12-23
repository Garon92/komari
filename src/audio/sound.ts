/** What is heard when. The sounds themselves are made in bank.ts, the tunes in songs/. */
import type { GiftId } from '../game/gifts';
import type { RoomId } from '../game/house';
import type { BossId, KindId } from '../game/kinds';
import type { Bug, Ev, Mode, Night } from '../game/night';
import type { SwatterId } from '../game/swatters';
import { AudioEngine, MusicPlayer, type LoopHandle, type PlayOptions } from '../kit/game/audio';
import type { Theatre } from '../scene/theatre';
import type { PackId } from './bank';
import type { SongId } from './songs/index';

type Songs = typeof import('./songs/index');
type Timer = ReturnType<typeof setTimeout>;
type Said = [id: string, o?: PlayOptions];

export interface Scene {
  /** name of the screen */
  page: string;
  room: RoomId;
  mode: Mode;
  /** somebody important comes tonight */
  boss: BossId | null;
  /** a sheet lies over it */
  covered: boolean;
}

/** Sounds of buttons and papers: name → what to play. Several parts make one sound. */
const UI: Record<string, Said[]> = {
  tap: [['tap', { gain: 0.6, vary: 0.05 }]],
  back: [['tap', { gain: 0.5, rate: 0.8 }]],
  close: [['tap', { gain: 0.5, rate: 0.8 }]],
  move: [['tap', { gain: 0.3, rate: 1.3, vary: 0.04 }]],
  open: [['sheet', { gain: 0.8, vary: 0.06 }]],
  page: [['page', { gain: 0.8, vary: 0.06 }]],
  go: [['swing', { gain: 0.4 }], ['sw-placacka', { gain: 0.42, delay: 0.06 }]],
  no: [['on-wood', { gain: 0.4, rate: 0.8 }], ['on-wood', { gain: 0.34, rate: 0.7, delay: 0.1 }]],
  tool: [['swing', { gain: 0.5 }], ['on-wood', { gain: 0.3, delay: 0.1 }]],
  sticker: [['peel', { gain: 0.6 }], ['sparkle', { gain: 0.32, delay: 0.3 }]],
  news: [['peel', { gain: 0.5, vary: 0.06 }]],
  meet: [['sheet', { gain: 0.6 }], ['stamp', { gain: 0.3, delay: 0.16 }]],
};

interface Air {
  /** loops: id, loudness, speed, side */
  loops: [id: string, gain: number, rate?: number, pan?: number][];
  /** single sounds that come now and then */
  calls: [id: string, gain: number, rate?: number][];
  /** seconds between two of them at most */
  every: number;
}

const AIR: Record<RoomId, Air> = {
  kuchyn: { loops: [['lednicka', 0.2, 1, 0.5]], calls: [['kap', 0.2]], every: 9 },
  obyvak: { loops: [['zapas', 0.36, 1, -0.4]], calls: [], every: 9 },
  koupelna: { loops: [], calls: [['kap', 0.34], ['kap', 0.26, 0.86], ['kapka', 0.2]], every: 3.2 },
  loznice: { loops: [['crickets', 0.12, 0.8, 0.6]], calls: [], every: 9 },
  zahrada: { loops: [['crickets', 0.27, 1, -0.2], ['vitr', 0.13, 0.9]], calls: [['owl', 0.26]], every: 15 },
  tabor: { loops: [['fire', 0.4, 1, -0.1], ['crickets', 0.17, 0.92, 0.4]], calls: [['frog', 0.16], ['frog', 0.12, 0.86], ['owl', 0.24]], every: 11 },
};

/** What a thing says when it falls, swings or rings. */
const THING: Record<string, Said> = {
  hrnek: ['spadl-hrnek'], kartacky: ['spadl-hrnek', { rate: 1.25 }], talire: ['spadl-hrnek', { rate: 0.8 }], kaktus: ['spadl-kvetinac'], trpaslik: ['spadl-kvetinac', { rate: 0.86 }],
  sklenice: ['spadlo-sklo'], sklenicka: ['spadlo-sklo', { rate: 1.12 }], kolinska: ['spadlo-sklo', { rate: 0.94 }], dzban: ['spadlo-sklo', { rate: 0.84 }], lod: ['spadlo-sklo', { rate: 0.9 }], obraz: ['spadlo-sklo', { rate: 0.9 }],
  konvice: ['spadl-plech'], konev: ['spadl-plech', { rate: 0.84 }], pohar: ['spadl-plech', { rate: 1.2 }], kotlik: ['houpa-hrnec', { rate: 0.7 }], nabera: ['houpa-hrnec', { rate: 1.7 }],
  hodiny: ['zapraskalo'], zrcadlo: ['zapraskalo', { rate: 0.8 }], radio: ['radio'], budik: ['budik'], kukacky: ['kukacky'], televize: ['televize'], kachna: ['kachna'], kytara: ['kytara'], sampon: ['bouchlo'], papir: ['papir'],
};

const RUSH: Partial<Record<RoomId, Said>> = { kuchyn: ['drnci', { gain: 0.66 }], obyvak: ['gol', { gain: 0.56 }], koupelna: ['trubky', { gain: 0.66 }], loznice: ['vlak', { gain: 0.7 }], tabor: ['zaby', { gain: 0.66 }] };

/** Middle of the voice of each kind, MIDI; the small and fast ones are higher. No number: they do not buzz. */
const VOICE: Partial<Record<KindId, number>> = { komar: 65, rychlik: 72, tygrik: 67, nindza: 69, rytir: 60, trubac: 62, zlatak: 76, baron: 45, primadona: 52, kapitan: 48, hrabe: 47, dvojce: 55, kralovna: 43 };
/** as many wings as an ear can follow */
const CHOIR = 5;

/** Fanfare of a guest: instrument, note, when and how long, loudness. */
const ENTRANCE: Record<BossId, [string, number, number, number, number][]> = {
  baron: [['brass', 57, 0, 0.14, 0.5], ['brass', 57, 0.2, 0.14, 0.5], ['brass', 57, 0.4, 0.14, 0.5], ['brass', 65, 0.6, 1, 0.6], ['brass', 60, 0.6, 1, 0.4], ['timpani', 41, 0.6, 1, 0.8]],
  primadona: [['diva', 72, 0, 0.2, 0.42], ['diva', 76, 0.18, 0.2, 0.44], ['diva', 79, 0.36, 0.2, 0.46], ['diva', 84, 0.56, 1.7, 0.56]],
  kapitan: [['harmonica', 69, 0, 0.18, 0.5], ['harmonica', 72, 0.17, 0.18, 0.5], ['harmonica', 76, 0.34, 0.18, 0.5], ['harmonica', 81, 0.51, 0.5, 0.56], ['harmonica', 79, 1.02, 0.2, 0.5], ['harmonica', 76, 1.24, 0.9, 0.52], ['timpani', 45, 0.51, 1, 0.6]],
  // everybody knows that counts have an organ at home; this one only has a theremin
  hrabe: [['theremin', 81, 0, 0.13, 0.5], ['theremin', 79, 0.13, 0.13, 0.5], ['theremin', 81, 0.26, 1, 0.56], ['theremin', 79, 1.36, 0.13, 0.46], ['theremin', 77, 1.49, 0.13, 0.46], ['theremin', 76, 1.62, 0.13, 0.46], ['theremin', 74, 1.75, 0.13, 0.46], ['theremin', 73, 1.9, 0.4, 0.5], ['theremin', 74, 2.3, 0.8, 0.5]],
  dvojce: [['piccolo', 81, 0, 0.12, 0.34], ['piccolo', 84, 0.12, 0.12, 0.34], ['piccolo', 88, 0.24, 0.2, 0.36], ['xylophone', 69, 0.5, 0.2, 0.6], ['xylophone', 72, 0.62, 0.2, 0.6], ['xylophone', 76, 0.74, 0.3, 0.62], ['piccolo', 83, 1, 0.12, 0.34], ['piccolo', 86, 1.12, 0.12, 0.34], ['piccolo', 89, 1.24, 0.2, 0.36], ['xylophone', 71, 1.5, 0.2, 0.6], ['xylophone', 74, 1.62, 0.2, 0.6], ['xylophone', 77, 1.74, 0.3, 0.62]],
  kralovna: [['brass', 69, 0, 0.13, 0.42], ['brass', 69, 0.18, 0.13, 0.42], ['brass', 69, 0.36, 0.13, 0.42], ['brass', 76, 0.54, 0.5, 0.5], ['brass', 72, 0.54, 0.5, 0.36], ['brass', 81, 1.1, 1.3, 0.52], ['brass', 76, 1.1, 1.3, 0.36], ['diva', 84, 1.1, 1.4, 0.36], ['timpani', 45, 0.54, 1, 0.8], ['timpani', 45, 1.1, 1.4, 0.9]],
};

/** Runs of an aria: steps of the chord, length of the last one in beats. */
const ARIA = [[0, 1, 2, 3], [3, 2, 3, 4], [4, 3, 2, 3], [0, 2, 1, 3], [2, 3, 4, 3]];

const ROOMS = new Set<string>(Object.keys(AIR));
const worker = (): Worker => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
const side = (x: number): number => Math.max(-0.85, Math.min(0.85, (x - 0.5) * 1.7));

interface Wing {
  loop: LoopHandle;
  /** present pitch, MIDI */
  note: number;
}

export class Sound {
  readonly engine = new AudioEngine();
  readonly player = new MusicPlayer(this.engine);
  /** 0 … 1 place in the beat, for things that dance */
  beat = 0;
  private songs: Songs | null = null;
  private base: Promise<void> | null = null;
  private packs = new Set<PackId>();
  private now: Scene = { page: 'title', room: 'kuchyn', mode: 'dum', boss: null, covered: false };
  private playing: SongId | null = null;
  /** the guest is in the room and brought his own music */
  private guest: BossId | null = null;
  /** no music until this moment: somebody is up, or a jingle has the word */
  private rest = 0;
  private airOf = '';
  private air: { loop: LoopHandle; gain: number }[] = [];
  private calls: Timer | undefined;
  private wings = new Map<number, Wing>();
  private straws = new Map<number, LoopHandle>();
  private singers = new Map<number, { bug: Bug; t: number; k: number }>();
  private lamp: LoopHandle | null = null;
  private snoring = false;
  private fed = 0;
  private second = 0;
  private level = 1;
  private clock = 0;

  /** Starts making the sounds; called once the first picture stands. */
  load(): void {
    void import('./songs/index').then((m) => {
      this.songs = m;
      this.choose();
    });
    this.base = this.engine.load(worker, () => import('./bank').then((m) => m.BASE), 'base');
    void this.base.then(() => {
      this.breathe();
      this.choose();
    });
  }

  private play(id: string, o: PlayOptions = {}): void {
    this.engine.play(id, { ...o, gain: (o.gain ?? 1) * this.closeness });
  }

  /** On the cover all this happens behind the paper. */
  private get closeness(): number {
    return this.now.page === 'hra' ? 1 : this.now.page === 'title' ? 0.42 : 0.55;
  }

  // ---------------------------------------------------------------- players come and go

  private async bring(list: PackId[]): Promise<void> {
    await this.base;
    await Promise.all(list.map((p) => {
      this.packs.add(p);
      return this.engine.pack(p, worker, () => import('./bank').then((m) => m.PACKS[p]));
    }));
  }

  private playersOf(song: SongId | null): PackId[] {
    return !song || song === 'obalka' ? [] : ROOMS.has(song) || song === 'minuta' ? [song as PackId] : ['tango', song as BossId];
  }

  private tidy(): void {
    const { now } = this;
    const keep = new Set<string>([...this.playersOf(this.playing), ...this.playersOf(this.song()), now.room, ...(now.boss ? ['tango', now.boss] : [])]);
    for (const p of this.packs) {
      if (keep.has(p)) continue;
      this.packs.delete(p);
      this.engine.drop(p);
    }
  }

  // ---------------------------------------------------------------- music

  /** Another page, another room, a sheet over it. */
  scene(s: Scene): void {
    const was = this.now;
    this.now = s;
    if (s.page !== 'hra') this.guest = null;
    if (was.page !== s.page) this.rest = Math.min(this.rest, this.clock);
    // the band behind a sheet, a card or a wall
    const level = s.covered ? 0.42 : s.page === 'noc' ? 0.7 : s.page === 'album' || s.page === 'vysledek' ? 0.75 : 1;
    if (level !== this.level) {
      this.level = level;
      this.engine.duck(level, level < 1 ? 1e6 : 0.3);
      for (const a of this.air) a.loop.cutoff(s.covered ? 700 : 20000, 0.3);
    }
    this.breathe();
    this.choose();
    // the guest warms up behind the door
    if (s.boss && s.page === 'hra' && this.base) void this.bring(['tango', s.boss]);
  }

  /** Dad walks in his sleep: the next room may already put the lights on. */
  walk(room: RoomId): void {
    if (this.base) void this.bring([room]);
  }

  private song(): SongId | null {
    const { page, room, mode } = this.now;
    if (this.clock < this.rest) return null;
    if (page === 'hra' || page === 'vysledek') return this.guest ?? (mode === 'minuta' && page === 'hra' ? 'minuta' : room);
    return page === 'noc' ? room : 'obalka';
  }

  private choose(fade = 1.4): void {
    const name = this.song();
    if (!name || !this.songs || !this.base || name === this.playing) return;
    const { songs, player } = this;
    const start = () => {
      if (this.song() !== name || this.playing === name) return;
      this.playing = name;
      player.intensity = this.wildness(null);
      player.tempo = 1;
      player.play(songs.SONGS[name], fade);
      this.tidy();
    };
    void (name === 'obalka' ? this.band() : this.bring(this.playersOf(name))).then(start);
  }

  /** The base arrives in the order of the bank: once dad snores, the band of the cover is complete. */
  private async band(): Promise<void> {
    while (!this.engine.has('snore')) await new Promise((r) => setTimeout(r, 100));
  }

  /** How much of the band plays. */
  private wildness(n: Night | null): number {
    const { page, mode } = this.now;
    if (page !== 'hra') return page === 'title' ? 0.6 : page === 'rezimy' || page === 'pribeh' ? 0.45 : 0.15;
    if (!n) return 0.15;
    const many = Math.min(6, n.enemies) / 6;
    if (mode === 'pohoda') return 0.12 + 0.25 * many;
    if (mode === 'minuta') return 0.5 + 0.5 * (1 - Math.min(1, n.left / 60));
    const boss = n.bugs.find((b) => b.kind.boss);
    if (boss) return 0.6 + 0.4 * (1 - boss.hp / boss.kind.hp);
    return 0.12 + 0.62 * many + (n.combo >= 5 ? 0.14 : 0) + n.rush * 0.1;
  }

  /** Silence for so many seconds. */
  private hold(seconds: number, fade: number): void {
    this.rest = this.clock + seconds;
    this.playing = null;
    this.player.stop(fade);
  }

  // ---------------------------------------------------------------- the air of a room

  private breathe(): void {
    if (!this.base) return;
    const { room, page } = this.now;
    const near = page === 'hra' ? 1 : page === 'title' || page === 'vysledek' ? 0.7 : page === 'noc' ? 0.5 : 0;
    if (room === this.airOf) {
      for (const a of this.air) a.loop.gain(a.gain * near, 1.2);
      return;
    }
    this.airOf = room;
    for (const a of this.air) a.loop.stop(0.9);
    this.air = [];
    clearTimeout(this.calls);
    void this.bring([room]).then(() => {
      if (this.airOf !== room) return;
      const { loops, calls, every } = AIR[room];
      this.air = loops.map(([id, gain, rate = 1, pan = 0]) => ({ gain, loop: this.engine.loop(id, { gain: 0, rate, pan, fade: 2, bus: 'ambience', cutoff: this.now.covered ? 700 : 20000 }) }));
      this.breathe();
      if (calls.length) this.call(calls, every);
    });
  }

  private call(list: Air['calls'], every: number): void {
    this.calls = setTimeout(() => {
      const [id, gain, rate = 1] = list[Math.floor(Math.random() * list.length)]!;
      if (!this.now.covered && !['album', 'dum', 'rezimy', 'pribeh'].includes(this.now.page)) this.engine.play(id, { gain: gain * (this.now.page === 'hra' ? 1 : 0.6), rate, pan: Math.random() * 1.4 - 0.7, vary: 0.05, bus: 'ambience', send: 0.5 });
      this.call(list, every);
    }, (0.35 + Math.random() * 0.65) * every * 1000);
  }

  /** Somebody turned the television off. */
  private get muted(): boolean {
    return this.airOf === 'obyvak' && this.air.length === 0;
  }

  // ---------------------------------------------------------------- notes in the key of whatever is playing

  private note(inst: string, midi: number, delay: number, dur: number, gain: number, send = 0.3): void {
    this.engine.play(inst, { midi, delay, dur, gain, vel: 0.85, bus: 'music', send });
  }

  /** The i-th step of the present chord above a note. */
  private step(i: number, above: number): number {
    const pcs = this.engine.harmony();
    let m = above;
    for (let k = 0; ; m++) if (pcs.includes(((m % 12) + 12) % 12) && k++ === i) return m;
  }

  /** seconds to the next quarter of a beat */
  private get soon(): number {
    const m = this.player.now();
    const s = this.player.song;
    if (!m || !s) return 0;
    const q = m.phase * 4;
    return ((Math.ceil(q) - q) / 4) * (60 / (s.bpm * this.player.tempo));
  }

  // ---------------------------------------------------------------- paper

  ui(name: string): void {
    if (name === 'none') return;
    const n = Number(name.at(-1));
    if (name.startsWith('star')) {
      this.engine.play('stamp', { gain: 0.6, vary: 0.04 });
      this.note('vibes', this.step(n * 2, 67), 0.03, 0.8, 0.5);
      this.note('glock', this.step(n, 84), 0.05, 0.8, 0.28);
      return;
    }
    if (name.startsWith('panel')) return this.panel(n);
    for (const [id, o] of UI[name] ?? UI.tap!) this.engine.play(id, o);
    if (name === 'go') for (const i of [0, 1, 2]) this.note('vibes', this.step(i, 67), 0.06 + i * 0.05, 0.6, 0.34);
    else if (name === 'sticker') for (const i of [0, 2, 3]) this.note('vibes', this.step(i, 69), 0.3 + i * 0.07, 0.6, 0.36);
    else if (name === 'meet') for (const [i, m] of [76, 77, 76, 75, 76].entries()) this.note('kazoo', m, 0.2 + i * 0.07, i === 4 ? 0.4 : 0.07, 0.24);
  }

  /** Pictures of the story: feet, a clarinet, wings, a slap. */
  private panel(i: number): void {
    this.engine.play('sheet', { gain: 0.6, vary: 0.08 });
    const at = 0.12;
    if (i === 0) for (const [k, m] of [33, 36, 38, 40].entries()) this.note('bass', m, at + k * 0.2, 0.16, 0.7);
    else if (i === 1) for (const [k, m] of [57, 60, 64, 63].entries()) this.note('clarinet', m, at + k * 0.16, k === 3 ? 0.7 : 0.12, 0.42);
    else if (i === 2) for (const [k, m] of [76, 75, 74, 72, 71, 70, 69].entries()) this.note('kazoo', m, at + k * 0.09, k === 6 ? 0.5 : 0.1, 0.3);
    else {
      this.engine.play('sw-placacka', { gain: 0.5, delay: at });
      this.note('wah', 57, at + 0.2, 0.9, 0.42);
    }
  }

  // ---------------------------------------------------------------- blows

  slap(e: Extract<Ev, { t: 'slap' }>, s: SwatterId, x: number): void {
    const pan = side(x);
    this.play('swing', { gain: 0.36, pan, vary: 0.06 });
    if (e.air && !e.hits) return;
    // under the snore it sinks into the pillow, in silence the whole room answers
    const o: PlayOptions = e.covered ? { cutoff: 5200, send: 0.05 } : { send: 0.4 };
    if (e.stuff === 'skin') {
      this.play('sw-ruka', { gain: 0.8, pan, ...o });
      this.play('ouch', { gain: 0.5, delay: 0.08 });
      return;
    }
    this.play(`sw-${s}`, { gain: e.covered ? 0.56 : 0.72, pan, vary: 0.05, ...o });
    if (!e.air && e.stuff !== 'air') this.play(`on-${e.stuff}`, { gain: e.covered ? 0.4 : 0.62, pan, vary: 0.06, ...o });
  }

  /** `combo` climbs up the chord of the music. */
  hit(b: Bug, combo: number, x: number): void {
    const pan = side(x);
    this.play('splat', { gain: 0.6, pan, vary: 0.08 });
    if (this.now.page !== 'hra') return;
    const wait = this.soon;
    if (b.kind.boss) {
      if (b.hp > 0) {
        this.play('toot', { gain: 0.5, pan, rate: 0.6 });
        this.note('vibes', this.step(0, 67), wait, 0.4, 0.4);
        return;
      }
      this.engine.duck(0.35, 1.4);
      this.play('spadl-plech', { gain: 0.6, delay: 0.1 });
      this.play('sparkle', { gain: 0.5, delay: 0.2 });
      for (let i = 0; i < 6; i++) this.note('vibes', this.step(i, 62), 0.1 + i * 0.07, 0.9, 0.5);
      return;
    }
    this.note('vibes', this.step(Math.min(8, combo - 1), 65), wait, 0.35, 0.34 + Math.min(0.16, combo * 0.012));
    if (b.kind.id === 'zlatak') this.play('sparkle', { gain: 0.5, pan });
  }

  multi(n: number): void {
    this.player.sting([0, 1, 2, 3, 4].slice(0, Math.min(5, n + 1)), { inst: 'vibes', step: 0.17, vel: 0.5 });
  }

  combo(n: number): void {
    if (n < 5 || n % 5) return;
    this.player.sting(n % 10 ? [0, 1, 2] : [0, 1, 2, 3, 4], { inst: 'glock', step: 0.17, vel: 0.34 });
  }

  broken(): void {
    this.play('smutek', { gain: 0.24 });
  }

  clink(x: number): void {
    this.play('thimble', { gain: 0.6, pan: side(x), vary: 0.04, send: 0.3 });
  }

  hurt(x: number): void {
    this.play('smutek', { gain: 0.6, pan: side(x), send: 0.3 });
  }

  friend(x: number): void {
    this.play('sparkle', { gain: 0.4, pan: side(x), rate: 1.12, send: 0.3 });
  }

  dodge(x: number): void {
    this.play('dodge', { gain: 0.6, pan: side(x), vary: 0.06 });
  }

  shoo(x: number): void {
    this.play('mavnuti', { gain: 0.6, pan: side(x), vary: 0.08 });
    this.play('dodge', { gain: 0.34, pan: side(x), rate: 1.25, delay: 0.05, vary: 0.08 });
  }

  wave(): void {
    this.play('mavnuti', { gain: 0.4, vary: 0.08 });
  }

  knock(id: string, x: number): void {
    const [name, o = {}] = THING[id] ?? (/hrnec|pan/.test(id) ? ['houpa-hrnec'] : ['zapraskalo']);
    this.play(name, { vary: 0.03, send: 0.35, ...o, gain: 0.7, pan: side(x) });
    if (id === 'televize') {
      for (const a of this.air) a.loop.stop(0.05);
      this.air = [];
    }
  }

  // ---------------------------------------------------------------- who comes, sits and sings

  come(b: Bug, th: Theatre): void {
    if (b.kind.id === 'zlatak') this.play('sparkle', { gain: 0.24, pan: side(th.onPage(b.p)[0]), rate: 1.2 });
    else if (b.kind.id === 'svetluska') for (const i of [0, 1]) this.note('glock', this.step(i, 86), i * 0.14, 0.8, 0.12 * this.closeness);
  }

  sit(b: Bug, th: Theatre): void {
    this.play('tap', { gain: 0.3, rate: 1.7, pan: side(th.onPage(b.p)[0]) });
  }

  bite(x: number): void {
    this.play('stip', { gain: 0.66, pan: side(x), send: 0.2 });
    this.play('ouch', { gain: 0.6, delay: 0.13 });
  }

  sing(b: Bug, on: boolean): void {
    if (on) this.singers.set(b.id, { bug: b, t: 0, k: 0 });
    else this.singers.delete(b.id);
  }

  /** The trumpet blows a quarter tone off; the diva knows the chord and wants everybody to hear it. */
  private concert(dt: number, th: Theatre): void {
    for (const [id, s] of this.singers) {
      s.t -= dt;
      if (s.t > 0) continue;
      const pan = side(th.onPage(s.bug.p)[0]);
      if (!s.bug.kind.boss) {
        this.play('toot', { gain: 0.62, pan, vary: 0.03, send: 0.25 });
        s.t = 0.95;
      } else {
        const run = ARIA[s.k++ % ARIA.length]!;
        const inst = this.engine.has('diva') ? 'diva' : 'kazoo';
        run.forEach((i, k) => this.engine.play(inst, { midi: this.step(i, 69), delay: k * 0.17, dur: k === 3 ? 0.95 : 0.16, gain: 0.5 * this.closeness, vel: 0.85, pan, send: 0.4 }));
        s.t = 1.6;
      }
      if (s.bug.hp <= 0) this.singers.delete(id);
    }
  }

  // ---------------------------------------------------------------- dad

  smack(): void {
    this.play('smack', { gain: 0.6, vary: 0.06 });
  }

  stir(): void {
    this.play('mumble', { gain: 0.62, vary: 0.04, send: 0.12 });
  }

  /** One eye is open. The band holds its breath. */
  peek(): void {
    this.engine.duck(0.03, 5);
    this.play('snort', { gain: 0.62 });
    this.play('oko', { gain: 0.6, delay: 0.26, send: 0.2 });
  }

  phew(): void {
    this.engine.duck(1, 0.4);
    this.play('sigh', { gain: 0.62 });
    for (let i = 0; i < 5; i++) this.note('vibes', this.step(4 - i, 62), 0.3 + i * 0.09, 0.7, 0.26);
  }

  wake(): void {
    this.silence();
    this.hold(30, 0.05);
    this.play('halt', { gain: 0.7 });
    this.play('shout', { gain: 0.75, delay: 0.32, send: 0.35 });
  }

  // ---------------------------------------------------------------- gifts and moments

  drop(): void {
    this.play('listek', { gain: 0.6, send: 0.2 });
  }

  take(g: GiftId): void {
    this.play('pop', { gain: 0.6 });
    this.play('sparkle', { gain: 0.42, delay: 0.04 });
    const own: Record<GiftId, Said> = { velka: ['boing', { gain: 0.5 }], spunty: ['spunty', { gain: 0.7 }], sit: ['moskytiera', { gain: 0.7 }], sprej: ['sprej', { gain: 0.7 }], zaba: ['kvido', { gain: 0.6 }], lampa: ['sw-raketa', { gain: 0.4 }], hodinky: ['natahuje', { gain: 0.6 }] };
    const [id, o] = own[g];
    this.play(id, { ...o, delay: 0.16 });
    if (g === 'hodinky') this.player.tempo = 0.7;
    if (g === 'lampa') this.lamp ??= this.engine.loop('lampa', { gain: 0.4, bus: 'sfx', fade: 0.3 });
  }

  gone(g: GiftId): void {
    this.play('dodge', { gain: 0.3, rate: 0.7 });
    if (g === 'hodinky') this.player.tempo = 1;
    if (g === 'lampa') this.unplug();
  }

  private unplug(): void {
    this.lamp?.stop(0.2);
    this.lamp = null;
  }

  wasted(): void {
    this.play('smutek', { gain: 0.3 });
  }

  rush(room: RoomId, on: boolean): void {
    if (room === 'zahrada') {
      for (const a of this.air) a.loop.gain(a.gain * (on ? 4.6 : 1), on ? 0.6 : 1.4);
      return;
    }
    const r = RUSH[room];
    if (!on || !r) return;
    if (room === 'obyvak' && this.muted) return;
    this.play(r[0], { ...r[1], send: 0.1 });
    this.engine.duck(0.6, 5);
  }

  /** He has a fanfare of his own and then a tango. */
  boss(id: BossId): void {
    if (this.guest === id) return;
    this.hold(2.5, 0.25);
    this.guest = id;
    void this.bring(['tango', id]).then(() => {
      if (this.guest !== id) return;
      this.engine.loop('drone', { gain: 0.3, rate: 0.7, fade: 0.2 }).stop(1.6);
      for (const [inst, midi, at, dur, gain] of ENTRANCE[id]) this.engine.play(inst, { midi, delay: 0.25 + at, dur, gain, vel: 0.95, send: 0.4 });
    });
  }

  // ---------------------------------------------------------------- the end

  /** Hooray, but in a whisper. */
  won(): void {
    this.silence();
    this.hold(3.4, 0.5);
    this.play('sepot', { gain: 0.6 });
    const home = 60 + ((this.songs?.TONIC[this.guest ?? this.now.room] ?? 0) % 12);
    [[0, 0], [4, 0.17], [7, 0.34], [12, 0.51], [9, 0.85], [12, 1.02]].forEach(([n, at], i) => this.note('vibes', Math.min(88, home + n!), at!, i === 5 ? 1.8 : 0.3, 0.56));
    [0, 7, 12].forEach((n, i) => this.note('bass', home - 24 + (n % 12), [0, 0.51, 1.02][i]!, 0.4, 0.7));
    for (const at of [0.34, 0.85]) this.engine.play('snap', { gain: 0.4, delay: at, bus: 'music', send: 0.3 });
    this.note('kazoo', Math.min(86, home + 16), 1.02, 0.9, 0.2);
  }

  /** wah, wah, wah, waaaah */
  lost(): void {
    this.silence();
    this.hold(4.6, 0.1);
    [70, 69, 68, 67].forEach((m, i) => {
      this.note('wah', m, 0.1 + i * 0.44, i === 3 ? 1.7 : 0.36, 0.66);
      this.note('bass', m - 36 < 28 ? m - 24 : m - 36, 0.1 + i * 0.44, i === 3 ? 1.2 : 0.36, 0.5);
    });
    this.play('smack', { gain: 0.5, delay: 3 });
  }

  /** Nobody flies any more. */
  silence(): void {
    for (const w of this.wings.values()) w.loop.stop(0.12);
    for (const s of this.straws.values()) s.stop(0.08);
    this.wings.clear();
    this.straws.clear();
    this.singers.clear();
    this.unplug();
    this.snoring = false;
  }

  // ---------------------------------------------------------------- every frame

  tick(dt: number): void {
    this.clock += dt;
    const m = this.player.now();
    this.beat = m ? m.phase : (this.clock * 1.7) % 1;
    // the pause holds the night, so nobody tells the wings what to do
    if (this.fed > 0 && (this.fed -= dt) <= 0) this.silence();
    if (!this.playing && this.clock >= this.rest) this.choose(0.3);
  }

  /** The night runs: breath, wings, straws, how wild the band is. */
  night(n: Night, th: Theatre, dt: number): void {
    if (n.over === 'lost') return;
    this.fed = 0.15;
    this.breathing(n, dt);
    this.fly(n, th, dt);
    this.concert(dt, th);
    const { player } = this;
    const want = this.wildness(n);
    if (Math.abs(want - player.intensity) > 0.01) player.intensity += (want - player.intensity) * Math.min(1, dt * (want > player.intensity ? 0.9 : 0.35));
    if (this.now.mode === 'minuta' && this.now.page === 'hra') this.last(n);
  }

  /** The last seconds of a minute are counted on a pot. */
  private last(n: Night): void {
    const s = Math.ceil(n.left);
    if (s === this.second) return;
    this.second = s;
    if (s <= 10 && s > 0) this.play('houpa-hrnec', { gain: s <= 3 ? 0.6 : 0.36, rate: s <= 3 ? 1.9 : 1.5 });
    if (!n.active.has('hodinky')) this.player.tempo = s <= 10 ? 1.1 : s <= 20 ? 1.05 : 1;
  }

  /** He snores in the first bar and whistles in the second one. */
  private breathing(n: Night, dt: number): void {
    const { sleep } = n;
    const m = this.player.now();
    const s = this.player.song;
    if (m && s && this.playing && this.songs && sleep.state === 'sleep') {
      const beats = this.songs.BREATH(this.playing);
      const late = ((((m.beat % beats) / beats - sleep.phase) % 1) + 1.5) % 1 - 0.5;
      const want = (beats * 60) / (s.bpm * this.player.tempo) / (1 + Math.max(-0.28, Math.min(0.28, late * 1.4)));
      sleep.period += (want - sleep.period) * Math.min(1, dt * 4);
    }
    if (sleep.snoring === this.snoring) return;
    this.snoring = sleep.snoring;
    if (sleep.state !== 'sleep') return;
    const light = sleep.level / 52;
    if (this.snoring) this.play('snore', { gain: 0.6 - 0.3 * light, rate: Math.max(0.84, Math.min(1.2, 2.1 / (sleep.period * sleep.share))), send: 0.1 });
    else if (light < 1) this.engine.play('fiu', { midi: this.engine.inKey(80), gain: (0.36 - 0.2 * light) * this.closeness, send: 0.2 });
  }

  private fly(n: Night, th: Theatre, dt: number): void {
    const { wings, straws, engine } = this;
    const loud = this.closeness;
    const up = n.bugs.filter((b) => VOICE[b.kind.id] && b.state !== 'sit' && b.state !== 'suck' && b.hp > 0).sort((a, b) => b.p[2] + (b.kind.boss ? 9 : 0) - a.p[2] - (a.kind.boss ? 9 : 0)).slice(0, CHOIR);
    const crowd = 1 / Math.sqrt(Math.max(1, up.length * 0.7));
    for (const [id, w] of wings) {
      if (up.some((b) => b.id === id)) continue;
      w.loop.stop(0.14);
      wings.delete(id);
    }
    for (const b of up) {
      const near = Math.max(0, Math.min(1, b.p[2] / 7));
      const pan = side(th.onPage(b.p)[0]);
      const speed = Math.hypot(b.v[0], b.v[1], b.v[2]);
      // everybody hums a note of the present chord and slides over when the chord changes
      const goal = engine.inKey(VOICE[b.kind.id]! + Math.round((b.seed % 1) * 4 - 2)) + b.v[1] * 0.16 + (speed / b.kind.speed - 1) * 0.5;
      const gain = (b.kind.boss ? 0.62 : 0.2 + 0.5 * near * near) * crowd * loud * (b.kind.id === 'nindza' ? 0.35 + 0.5 * b.seen : 1) * (n.active.has('sprej') ? 0.7 : 1);
      let w = wings.get(b.id);
      if (!w) {
        w = { note: goal + 5, loop: engine.loop(b.kind.boss ? 'drone' : 'buzz', { gain, pan, rate: 1, fade: 0.25, send: 0.12 }) };
        wings.set(b.id, w);
      }
      w.note += (goal - w.note) * Math.min(1, dt * 7);
      w.loop.rate(2 ** ((w.note - (b.kind.boss ? 57 : 69)) / 12), 0.05);
      w.loop.gain(gain, 0.08);
      w.loop.pan(pan, 0.08);
      w.loop.cutoff(1500 + 6500 * near, 0.1);
    }
    const drinking = n.bugs.filter((b) => b.state === 'suck').slice(0, 3);
    for (const [id, s] of straws) {
      if (drinking.some((b) => b.id === id)) continue;
      s.stop(0.06);
      straws.delete(id);
    }
    for (const b of drinking) {
      const s = straws.get(b.id);
      if (s) s.rate(0.82 + 0.7 * b.full, 0.1);
      else straws.set(b.id, engine.loop('slurp', { gain: 0.5 * loud, rate: 0.82, pan: side(th.onPage(b.p)[0]), fade: 0.1 }));
    }
  }
}
