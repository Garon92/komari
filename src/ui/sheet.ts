/** Which picture sits where in src/ui/icons.webp (lab/icons.ts draws them from the models of the game). */
export const COLS = 8;
export const SHEET = [
  'velka', 'spunty', 'sit', 'sprej', 'zaba', 'lampa', 'hodinky', 'hvezda',
  'komar', 'rychlik', 'tygrik', 'nindza', 'rytir', 'trubac', 'zlatak', 'svetluska',
  'baron', 'primadona', 'kapitan', 'hrabe', 'dvojce', 'kralovna', 'boule', 'oko',
  's-placacka', 's-noviny', 's-varecka', 's-backora', 's-srdce', 's-klepac', 's-raketa', 's-kure',
  's-panev', 's-ruka', 'tata', 'budik', 'mesic', 'polstar', 'dum', 'album',
  'hrnec', 'kachna', 'trpaslik', 'televize', 'darek', 'pohar', 'koruna', 'blesk',
] as const;
export type IconId = (typeof SHEET)[number];
export const ROWS = Math.ceil(SHEET.length / COLS);

export const KIND_ICONS = SHEET.slice(8, 22);
/** the villains from up close, src/assets/karty.webp */
export const CARDS = KIND_ICONS;
export const CARD_COLS = 5;
