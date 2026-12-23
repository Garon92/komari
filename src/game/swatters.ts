/** Things to slap with: how far they reach, how loud they are and what they can do. */

export type SwatterId = 'placacka' | 'noviny' | 'backora' | 'srdce' | 'raketa' | 'klepac' | 'varecka' | 'panev' | 'kure' | 'ruka';

export interface Swatter {
  id: SwatterId;
  name: string;
  line: string;
  /** half of the width of the blow */
  reach: number;
  /** share of the usual noise */
  noise: number;
  /** seconds between two blows */
  rest: number;
  /** needed stars */
  stars: number;
  trait?: 'combo' | 'zap' | 'crush' | 'scare';
  /** what the trait does, for the shelf */
  note?: string;
  word: string;
}

export const SWATTERS: readonly Swatter[] = [
  { id: 'placacka', name: 'Plácačka', line: 'Klasika. Děda s ní vyhrál osm lét za sebou.', reach: 0.42, noise: 1, rest: 0.2, stars: 0, word: 'PLESK!' },
  { id: 'noviny', name: 'Včerejší noviny', line: 'Dnešní ještě nikdo nedočetl.', reach: 0.37, noise: 0.72, rest: 0.2, stars: 4, word: 'PLÁC!', note: 'Tišší' },
  { id: 'varecka', name: 'Vařečka', line: 'Babička ji zatím nehledá.', reach: 0.33, noise: 0.85, rest: 0.11, stars: 9, word: 'KLAP!', note: 'Hodně rychlá' },
  { id: 'backora', name: 'Tátova bačkora', line: 'Ta levá. Pravá je pod postelí od Vánoc.', reach: 0.42, noise: 0.5, rest: 0.34, stars: 15, word: 'PLESK!', note: 'Nejtišší ze všech' },
  { id: 'srdce', name: 'Srdíčko', line: 'Plácá s láskou.', reach: 0.44, noise: 0.9, rest: 0.2, stars: 22, trait: 'combo', word: 'CMUK!', note: 'Série vydrží déle' },
  { id: 'klepac', name: 'Klepač na koberce', line: 'Koberce se ho bojí dodnes.', reach: 0.6, noise: 1.3, rest: 0.32, stars: 30, word: 'BUM!', note: 'Velká, ale hlučná' },
  { id: 'raketa', name: 'Elektrická raketa', line: 'Forhend jiskří, bekhend taky.', reach: 0.42, noise: 0.8, rest: 0.24, stars: 39, trait: 'zap', word: 'BZZT!', note: 'Výboj přeskočí na souseda' },
  { id: 'kure', name: 'Gumové kuře', line: 'Nikdo neví, kde se tu vzalo.', reach: 0.46, noise: 1.1, rest: 0.22, stars: 49, trait: 'scare', word: 'KVÍÍÍK!', note: 'Komáry kolem zmate' },
  { id: 'panev', name: 'Pánev', line: 'Dnes budou lívance. Možná.', reach: 0.5, noise: 1.9, rest: 0.3, stars: 60, trait: 'crush', word: 'BONG!', note: 'Dvojnásobná rána' },
  { id: 'ruka', name: 'Holá ruka', line: 'Pro ty, kdo už všechno dokázali.', reach: 0.35, noise: 0.45, rest: 0.13, stars: 75, trait: 'combo', word: 'PLESK!', note: 'Rychlá a tichá' },
];

export const swatterById = (id: string): Swatter => SWATTERS.find((s) => s.id === id) ?? SWATTERS[0]!;
