/** What is heard when. (The sounds come next, for now everything is silent.) */
import type { GiftId } from '../game/gifts';
import type { RoomId } from '../game/house';
import type { KindId } from '../game/kinds';
import type { Bug, Ev, Mode, Night } from '../game/night';
import type { SwatterId } from '../game/swatters';
import type { G92Settings } from '../kit/settings';
import type { Theatre } from '../scene/theatre';

export interface Scene {
  /** name of the screen */
  page: string;
  room: RoomId;
  mode: Mode;
  boss: boolean;
  /** a sheet lies over it */
  covered: boolean;
}

export class Sound {
  /** 0 … 1 place in the beat */
  beat = 0;
  load(): void {}
  tune(_s: G92Settings): void {}
  sleep(_on: boolean): void {}
  scene(_s: Scene): void {}
  walk(_room: RoomId): void {}
  tick(_dt: number): void {}
  ui(_name: string): void {}
  come(_b: Bug, _th: Theatre): void {}
  slap(_e: Extract<Ev, { t: 'slap' }>, _s: SwatterId, _x: number): void {}
  hit(_b: Bug, _combo: number, _x: number): void {}
  clink(_x: number): void {}
  hurt(_x: number): void {}
  friend(_x: number): void {}
  dodge(_x: number): void {}
  shoo(_x: number): void {}
  wave(): void {}
  knock(_id: string, _x: number): void {}
  sit(_b: Bug, _th: Theatre): void {}
  bite(_x: number): void {}
  smack(): void {}
  sing(_b: Bug, _on: boolean): void {}
  stir(): void {}
  peek(): void {}
  phew(): void {}
  wake(): void {}
  drop(): void {}
  take(_g: GiftId): void {}
  gone(_g: GiftId): void {}
  wasted(): void {}
  rush(_room: string, _on: boolean): void {}
  combo(_n: number): void {}
  broken(): void {}
  multi(_n: number): void {}
  boss(_id: KindId): void {}
  won(): void {}
  lost(): void {}
  night(_n: Night, _th: Theatre, _dt: number): void {}
  silence(): void {}
}
