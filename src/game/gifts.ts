/** What a golden mosquito drops. */

export type GiftId = 'velka' | 'spunty' | 'sit' | 'sprej' | 'zaba' | 'lampa' | 'hodinky';

export interface Gift {
  id: GiftId;
  name: string;
  line: string;
  /** seconds, 0 = works at once */
  time: number;
}

export const GIFTS: Record<GiftId, Gift> = {
  velka: { id: 'velka', name: 'Obří plácačka', line: 'Trefíš skoro všechno.', time: 9 },
  spunty: { id: 'spunty', name: 'Špunty do uší', line: 'Táta teď neslyší vůbec nic.', time: 9 },
  sit: { id: 'sit', name: 'Moskytiéra', line: 'K tátovi se nikdo nedostane.', time: 12 },
  sprej: { id: 'sprej', name: 'Smradlavý sprej', line: 'Všem se zatočí hlava.', time: 5 },
  zaba: { id: 'zaba', name: 'Žabák Kvido', line: 'Loví potichu a s chutí.', time: 11 },
  lampa: { id: 'lampa', name: 'Modrá lampa', line: 'Láká komáry, až to jiskří.', time: 9 },
  hodinky: { id: 'hodinky', name: 'Líné hodinky', line: 'Noc se na chvíli zastaví.', time: 6 },
};

export const GIFT_ORDER: readonly GiftId[] = ['velka', 'spunty', 'sit', 'sprej', 'zaba', 'lampa', 'hodinky'];

/** A gift on its way down, hanging from a leaf. */
export interface Falling {
  id: number;
  gift: GiftId;
  x: number;
  y: number;
  z: number;
  t: number;
}
