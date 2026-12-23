/** What dad says without waking up, what he says when he does, and the captions of the game. */
import { Rng } from '../core/rng';

const rng = new Rng();
let last = '';
export const pick = (list: readonly string[]): string => {
  let s = rng.pick(list);
  if (s === last && list.length > 1) s = rng.pick(list.filter((x) => x !== last));
  last = s;
  return s;
};

/** mumbling when the sleep gets lighter */
export const MUMBLE: Record<string, readonly string[]> = {
  kuchyn: ['Hmm… ještě knedlík…', 'Kdo mi sahal na gril…', 'Pět minut, šéfe…', 'Lednici… zavírat…'],
  obyvak: ['Gól… góóól…', 'To byl ofsajd…', 'Já se na to koukám…', 'Nepřepínat…'],
  koupelna: ['Kachno… doleva…', 'Je to… hluboké…', 'Obsazeno…', 'Kdo mi vzal mýdlo…'],
  loznice: ['Zhasni… stojí to peníze…', 'Ještě pět minut…', 'Není pondělí… že ne…', 'Vyneste koš…'],
  zahrada: ['Trávu… posekám zítra…', 'Neotáčej to maso…', 'Hmm… dovolená…', 'Trpaslíku… ty ne…'],
  tabor: ['Medvěd… hodný medvěd…', 'Kdo hlídá oheň…', 'Stan stojí… nesahat…', 'Buřty… ještě dva…'],
};
/** after the open eye closes again */
export const PHEW: readonly string[] = ['Hm. Asi kočka…', 'Nic. Jen vítr…', 'Zdálo se mi to…', 'Hmm… hezký strop…'];
/** a bite */
export const OUCH: readonly string[] = ['Au… šimrá to…', 'Hele… nech toho…', 'Mmm… au…', 'Kdo to píchá…'];
/** somebody slapped him */
export const SMACK: readonly string[] = ['Hej…!', 'Mm?!', 'To… bylo co…?', 'Nešťouchej…'];
/** the television went dark */
export const TV = 'Hej! Já to sleduju!';
export const AWAKE: Record<'noise' | 'caught', readonly string[]> = {
  noise: ['KDO TU DĚLÁ RÁMUS?!', 'CO SE TO TU DĚJE?!', 'JE NOC, LIDI!'],
  caught: ['MÁM TĚ!', 'CO DĚLÁŠ S TOU PLÁCAČKOU?!', 'JÁ TĚ VIDÍM!'],
};
export const CLEAN: readonly string[] = ['TICHO. KRÁSNÉ TICHO.', 'KLID JAK V BAVLNCE!', 'ANI BZZ!'];
export const MULTI = ['', '', 'DVA NARÁZ!', 'TŘI NARÁZ!', 'ČTYŘI NARÁZ!', 'PĚT NARÁZ!', 'CELÁ RODINA!'];
