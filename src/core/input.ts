/** Keys and gamepads: two more hands besides the mouse and the fingers. */
export interface Stick {
  /** −1 … 1, y up */
  x: number;
  y: number;
}
export type MenuAction = 'left' | 'right' | 'up' | 'down' | 'press' | 'back';
type Two = 0 | 1;

const AIM: Record<string, [hand: Two, x: number, y: number]> = {
  KeyA: [0, -1, 0], KeyD: [0, 1, 0], KeyW: [0, 0, 1], KeyS: [0, 0, -1],
  ArrowLeft: [1, -1, 0], ArrowRight: [1, 1, 0], ArrowUp: [1, 0, 1], ArrowDown: [1, 0, -1],
};
const SLAP: Record<string, Two> = { Space: 0, KeyF: 0, Enter: 1, NumpadEnter: 1, Numpad0: 1 };
const WAVE: Record<string, Two> = { KeyE: 0, KeyQ: 0, ShiftLeft: 0, ShiftRight: 1, NumpadDecimal: 1 };

export class Input {
  /** somebody plays; otherwise the keys belong to the menus */
  playing = false;
  readonly sticks: [Stick, Stick] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  onSlap: (hand: Two) => void = () => {};
  onWave: (hand: Two) => void = () => {};
  onPause: () => void = () => {};
  onMenu: (a: MenuAction) => void = () => {};
  private down = new Set<string>();
  private pads: { held: boolean[]; stick: string }[] = [];

  constructor(target: Window = window) {
    target.addEventListener('keydown', this.press, { capture: true });
    target.addEventListener('keyup', this.lift, { capture: true });
    target.addEventListener('blur', () => this.reset());
  }

  private press = (e: KeyboardEvent): void => {
    if (!this.playing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyP' && !e.repeat) return this.onPause();
    const s = SLAP[e.code];
    const w = WAVE[e.code];
    if (AIM[e.code] || s !== undefined || w !== undefined) e.preventDefault();
    if (e.repeat || this.down.has(e.code)) return;
    this.down.add(e.code);
    if (s !== undefined) this.onSlap(s);
    if (w !== undefined) this.onWave(w);
    this.sum();
  };

  private lift = (e: KeyboardEvent): void => {
    if (this.down.delete(e.code)) this.sum();
  };

  private sum(): void {
    for (const s of this.sticks) s.x = s.y = 0;
    for (const k of this.down) {
      const a = AIM[k];
      if (!a) continue;
      this.sticks[a[0]].x += a[1];
      this.sticks[a[0]].y += a[2];
    }
  }

  reset(): void {
    this.down.clear();
    this.sum();
  }

  /** Gamepads are asked once per frame. */
  tick(): void {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let n = 0;
    for (const p of pads) {
      if (!p?.connected || n > 1) continue;
      const i = n++ as Two;
      const was = (this.pads[i] ??= { held: [], stick: '' });
      const b = p.buttons.map((x) => x.pressed);
      const hit = (k: number) => !!b[k] && !was.held[k];
      const dead = (v: number) => (Math.abs(v) > 0.16 ? Math.sign(v) * ((Math.abs(v) - 0.16) / 0.84) ** 1.4 : 0);
      const x = dead(p.axes[0] ?? 0) || (b[15] ? 1 : 0) - (b[14] ? 1 : 0);
      const y = -dead(p.axes[1] ?? 0) || (b[12] ? 1 : 0) - (b[13] ? 1 : 0);
      if (this.playing) {
        if (x || y || was.stick) {
          this.sticks[i].x = x;
          this.sticks[i].y = y;
        }
        was.stick = x || y ? 'on' : '';
        if (hit(0) || hit(7)) this.onSlap(i);
        if (hit(2) || hit(1) || hit(6)) this.onWave(i);
        if (hit(9)) this.onPause();
      } else {
        if (hit(0)) this.onMenu('press');
        if (hit(1)) this.onMenu('back');
        const way = Math.abs(x) > 0.5 ? (x > 0 ? 'right' : 'left') : Math.abs(y) > 0.5 ? (y > 0 ? 'up' : 'down') : '';
        if (way && way !== was.stick) this.onMenu(way);
        was.stick = way;
      }
      was.held = b;
    }
  }
}
