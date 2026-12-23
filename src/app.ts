/** The flow of the game. */
import { Sound } from './audio/sound';
import { Gestures } from './core/gestures';
import { Input } from './core/input';
import { HOUSE, planOf, roomDef } from './game/house';
import { GameUi } from './kit/game/ui';
import { Play } from './play';
import { Theatre } from './scene/theatre';
import { Hud } from './ui/hud';
import { Words } from './ui/words';

export class App {
  readonly input = new Input();
  readonly sound = new Sound();
  readonly ui: GameUi;
  readonly theatre: Theatre;
  readonly words = new Words();
  readonly hud: Hud;
  play: Play | null = null;
  private gestures = new Gestures();
  private box: DOMRect | null = null;

  constructor(private root: HTMLElement) {
    const canvas = root.querySelector('canvas')!;
    this.theatre = new Theatre(canvas, (dt) => this.frame(dt));
    this.ui = new GameUi({ app: 'komari', root, sound: (n) => this.sound.ui(n), outMs: 260 });
    this.hud = new Hud({ pause: () => {} });
    canvas.after(this.words.el);
    this.ui.screen('hra', { el: this.hud.el, back: () => {} });
    this.pointer(canvas);
    new ResizeObserver(() => {
      this.box = null;
      this.hud.measure();
    }).observe(root);
  }

  async boot(): Promise<void> {
    await Promise.all([document.fonts.load('40px Bangers', 'PLESK'), document.fonts.load('500 18px "Shantell Sans Variable"', 'ž')]).catch(() => undefined);
    const [, id = 'kuchyn', n = '0'] = /^#(\w+)-(\d)/.exec(location.hash) ?? [];
    this.root.querySelector('.boot')?.remove();
    this.start(id, Number(n));
    this.theatre.stage.start();
  }

  start(id: string, n: number): void {
    this.play?.dispose();
    const room = roomDef(id);
    this.theatre.show(id);
    this.ui.go('hra');
    this.input.playing = true;
    const seen = new Set<string>();
    this.play = new Play(this.theatre, this.words, this.hud, this.sound, this.input, {
      plan: planOf(room, n, 'normal'),
      room,
      swatter: 'placacka',
      knows: (k) => seen.has(k),
      learn: (k) => seen.add(k),
      meet: () => {},
      end: () => this.start(id, (n + 1) % HOUSE[0]!.nights.length),
      touch: () => this.root.hasAttribute('data-touch'),
    });
    this.theatre.panel = null;
  }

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
      if (!this.play) return;
      e.preventDefault();
      const touch = e.pointerType !== 'mouse';
      if (!touch && e.button === 2) return void this.play.wave(0, ...at(e), 'mouse');
      if (!touch && e.button !== 0) return;
      if (touch) canvas.setPointerCapture(e.pointerId);
      g.down(idOf(e), e.clientX, e.clientY, e.timeStamp, touch);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.play) return;
      const touch = e.pointerType !== 'mouse';
      if (!touch) this.play.hover(0, ...at(e), 'mouse');
      g.move(idOf(e), e.clientX, e.clientY, e.timeStamp, touch);
    });
    const up = (e: PointerEvent) => g.up(idOf(e));
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', (e) => g.cancel(idOf(e)));
    canvas.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && this.play?.leave(0));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private frame(dt: number): void {
    const th = this.theatre;
    this.input.tick();
    this.gestures.tick(performance.now());
    this.play?.step(dt);
    th.press.u.uFlash.value = Math.max(0, th.press.u.uFlash.value - dt * 3.4);
    th.update(dt);
    th.panel = this.play ? this.hud.window(this.rect()) : null;
    th.print();
  }
}
