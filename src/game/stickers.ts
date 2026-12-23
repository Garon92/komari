/** Stickers for the album: small deeds nobody asked for and everybody wants. */
import type { IconId } from '../ui/sheet';
import { GIFT_ORDER, type GiftId } from './gifts';
import type { BossId, KindId } from './kinds';
import type { Mode, Night } from './night';

export type Shape = 'star' | 'round' | 'square' | 'shield' | 'burst' | 'drop';
export interface Sticker {
  id: string;
  name: string;
  /** what to do for it */
  how: string;
  icon: IconId;
  shape: Shape;
  color: string;
}

const S = (id: string, name: string, how: string, icon: IconId, shape: Shape, color: string): Sticker => ({ id, name, how, icon, shape, color });
const [Y, R, B, C, M, P, O] = ['#ffd93b', '#ff5b68', '#4f6bff', '#5fd9ff', '#7ee08a', '#c99bff', '#ff9a3c'];

export const STICKERS: readonly Sticker[] = [
  S('prvni', 'První plesk', 'Zaplácni prvního komára.', 's-placacka', 'star', Y!),
  S('dva', 'Dva jednou ranou', 'Tref dva komáry naráz.', 'komar', 'round', C!),
  S('tri', 'Rodinné balení', 'Tref tři komáry naráz.', 'blesk', 'burst', O!),
  S('serie', 'Na vlně', 'Udělej sérii 10.', 's-varecka', 'round', M!),
  S('serie2', 'K nezastavení', 'Udělej sérii 25.', 's-raketa', 'burst', R!),
  S('vzduch', 'Stíhačka', 'Za jednu noc jich chytni 10 ve vzduchu.', 'rychlik', 'shield', C!),
  S('chrapot', 'Do rytmu', 'Za jednu noc jich 12 zaplácni během chrápání.', 'tata', 'round', P!),
  S('nos', 'O chlup', 'Odežeň komára těsně předtím, než štípne.', 'boule', 'burst', Y!),
  S('socha', 'Socha', 'Vydrž ani se nehnout, dokud táta zase nezavře oko.', 'oko', 'shield', C!),
  S('presne', 'Oko jako rys', 'Vyhraj noc bez jediné rány mimo.', 'hvezda', 'star', M!),
  S('slon', 'Slon v porcelánu', 'Za jednu noc shoď nebo rozezvuč 4 věci.', 'hrnec', 'burst', O!),
  S('telka', 'Já to sleduju!', 'Vypni tátovi televizi.', 'televize', 'square', B!),
  S('trpaslik', 'To už tak bylo', 'Shoď trpaslíka na zahradě.', 'trpaslik', 'drop', R!),
  S('kachna', 'Kvák!', 'Plácni ve vaně kachničku.', 'kachna', 'round', Y!),
  S('darky', 'Vánoce v létě', 'Vyzkoušej všech sedm dárků.', 'darek', 'square', M!),
  S('zlato', 'Zlatá horečka', 'Chyť celkem 10 zlaťáků.', 'zlatak', 'star', O!),
  S('lucerna', 'Kamarádka do tmy', 'Vyhraj noc se světluškou a neubliž jí.', 'svetluska', 'round', P!),
  S('oko', 'Po špičkách', 'Vyhraj noc, když táta spí na půl oka.', 's-backora', 'shield', B!),
  S('baron', 'Modrá krev', 'Poraz Barona Sosáka.', 'baron', 'shield', B!),
  S('primadona', 'Opona dolů', 'Poraz Primadonu Bzzerenádu.', 'primadona', 'shield', P!),
  S('kapitan', 'Loď se potápí', 'Poraz Kapitána Žahadlo.', 'kapitan', 'shield', C!),
  S('hrabe', 'Hodina po půlnoci', 'Poraz Hraběte Krkoštípa.', 'hrabe', 'shield', R!),
  S('dvojce', 'Dva na jednoho', 'Poraz Dvojčata Píchalova.', 'dvojce', 'shield', M!),
  S('kralovna', 'Koruna dolů', 'Poraz Královnu Komárii.', 'kralovna', 'shield', Y!),
  S('dvojka', 'Ve dvou je to rámus', 'Vyhraj noc se dvěma plácačkami v ruce.', 's-srdce', 'round', R!),
  S('pulnoc', 'Hodina duchů', 'V režimu Do rána vydrž aspoň do půlnoci.', 'mesic', 'round', B!),
  S('rano', 'Kohout zakokrhal', 'V režimu Do rána vydrž až do šesti.', 'pohar', 'burst', Y!),
  S('minuta', 'Šedesát vteřin slávy', 'V Minutovce jich zaplácni 40.', 'budik', 'round', O!),
  S('pohoda', 'Klídek', 'V Pohodě jich zaplácni 100 bez přestávky.', 'polstar', 'drop', C!),
  S('sto', 'Stovka', 'Zaplácni celkem 100 komárů.', 'tygrik', 'star', C!),
  S('tisic', 'Tisícovka', 'Zaplácni celkem 1000 komárů.', 'koruna', 'star', P!),
  S('hvezdy', 'Táta vyspaný do růžova', 'Posbírej všech 90 hvězd.', 'dum', 'burst', M!),
];
export const stickerById = (id: string): Sticker | undefined => STICKERS.find((s) => s.id === id);

export interface Totals {
  hits: number;
  kinds: Partial<Record<KindId, number>>;
  gifts: readonly GiftId[];
  stars: number;
}

export interface Now {
  night: Night;
  mode: Mode;
  /** how many swatters have been in the game */
  hands: number;
  /** minutes since ten in the evening (Do rána) */
  late?: number;
}

/** Everything earned right now; the caller leaves out what is in the album already. `t` = totals with this night in them. */
export function earned(n: Now, t: Totals): string[] {
  const s = n.night.score;
  const { sleep, over } = n.night;
  const won = over === 'won' && n.mode === 'dum';
  const k = (id: BossId): boolean => (s.kinds[id] ?? 0) > 0;
  const test: Record<string, boolean> = {
    prvni: t.hits >= 1,
    dva: s.multi >= 2,
    tri: s.multi >= 3,
    serie: s.best >= 10,
    serie2: s.best >= 25,
    vzduch: s.air >= 10 && n.mode !== 'pohoda',
    chrapot: s.covered >= 12,
    nos: s.late >= 1,
    socha: sleep.peeks > 0 && sleep.state === 'sleep',
    presne: won && s.misses === 0 && s.hits >= 8,
    slon: s.knocks.length >= 4,
    telka: s.knocks.includes('televize'),
    trpaslik: s.knocks.includes('trpaslik'),
    kachna: s.knocks.includes('kachna'),
    darky: GIFT_ORDER.every((g) => t.gifts.includes(g)),
    zlato: (t.kinds.zlatak ?? 0) >= 10,
    lucerna: won && s.friends > 0 && s.hurtFriends === 0,
    oko: won && n.night.plan.depth === 'oko',
    baron: k('baron'),
    primadona: k('primadona'),
    kapitan: k('kapitan'),
    hrabe: k('hrabe'),
    dvojce: (s.kinds.dvojce ?? 0) >= 2,
    kralovna: k('kralovna'),
    dvojka: won && n.hands > 1,
    pulnoc: n.mode === 'rano' && (n.late ?? 0) >= 120,
    rano: n.mode === 'rano' && over === 'won',
    minuta: n.mode === 'minuta' && s.hits >= 40,
    pohoda: n.mode === 'pohoda' && s.hits >= 100,
    sto: t.hits >= 100,
    tisic: t.hits >= 1000,
    hvezdy: t.stars >= 90,
  };
  return STICKERS.filter((x) => test[x.id]).map((x) => x.id);
}
