/** What dad says without waking up, what he says when he does, and the captions of the game. */
import { Rng } from '../core/rng';
import type { RoomId } from '../game/house';
import type { Cause } from '../game/night';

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

// ---------------------------------------------------------------- the morning after

export const SLEPT: Record<RoomId, readonly string[]> = {
  kuchyn: ['Ráno bude mít na čele otisk novin.', 'Zdá se mu o knedlících. Nech ho.'],
  obyvak: ['Zápas skončil. Vyhrál spánek.', 'Ráno se zeptá, kdo dal gól.'],
  koupelna: ['Voda vystydla. Táta ne.', 'Kachna přebírá velení.'],
  loznice: ['Teď už ho vzbudí jedině pondělí.', 'Ráno bude hledat polštář. Má ho na hlavě.'],
  zahrada: ['Trpaslík zvedl palec. Nebo ne?', 'Ráno mu budou zpívat kosi.'],
  tabor: ['Žáby zakvákaly potlesk.', 'Příroda uznale mlčí.'],
};

const BY: Partial<Record<string, string>> = {
  stipnuti: 'Vzbudily ho štípance. Odháněj komáry dřív, než se napijou.',
  zpev: 'Vzbudila ho árie. Koncert se musí přerušit!',
  trubka: 'Vzbudil ho trubač. Na něj vždycky první!',
  tata: 'Vzbudilo ho plácnutí. Komáry na tátovi jen odháněj!',
  helma: 'Vzbudil ho náprstek. Rytíře plácej, když táta chrápe.',
  oko: 'Měl otevřené oko a uviděl tě. Příště ani hnout!',
  ':air': 'Vzbudilo ho plácání. V tichu radši počkej, až zachrápe.',
  ':wall': 'Vzbudily ho rány do zdi. Zkus to ve vzduchu.',
  ':tile': 'Vzbudily ho rány do kachliček. Tady se všechno rozléhá.',
  ':wood': 'Vzbudily ho rány do dřeva. Počkej, až zachrápe.',
  ':metal': 'Vzbudilo ho řinčení. Plech je nejhlučnější ze všeho.',
  ':glass': 'Vzbudilo ho řinčení skla.',
  ':china': 'Vzbudil ho rachot porcelánu.',
  ':water': 'Vzbudilo ho šplouchání.',
  '#hrnek': 'Vzbudil ho hrnek. Ten s modrým puntíkem už není.',
  '#talire': 'Vzbudily ho talíře. Zazvonily všechny najednou.',
  '#kaktus': 'Vzbudil ho kaktus. A kaktus měl taky těžkou noc.',
  '#hrnec': 'Vzbudil ho hrnec. Ty nad linkou opravdu zvoní.',
  '#panev': 'Vzbudila ho pánev. Gong na večeři to nebyl.',
  '#nabera': 'Vzbudila ho naběračka.',
  '#radio': 'Vzbudilo ho rádio. Ani si nestihl přeladit.',
  '#sklenice': 'Vzbudila ho zavařenina. Byla meruňková.',
  '#konvice': 'Vzbudila ho konvice.',
  '#hodiny': 'Vzbudily ho hodiny. Přesně.',
  '#televize': 'Vzbudilo ho ticho. Někdo mu vypnul televizi!',
  '#pohar': 'Vzbudil ho pohár za druhé místo v kuželkách.',
  '#lod': 'Vzbudil ho obraz. Loď šla ke dnu.',
  '#kartacky': 'Vzbudily ho kartáčky.',
  '#zrcadlo': 'Vzbudilo ho zrcadlo. Naštěstí je celé.',
  '#sampon': 'Vzbudil ho šampon.',
  '#kolinska': 'Vzbudila ho kolínská. Aspoň to tu teď voní.',
  '#kachna': 'Vzbudila ho kachna. Kvákla ze služby.',
  '#budik': 'Vzbudil ho budík. Má to v popisu práce.',
  '#sklenicka': 'Vzbudila ho sklenička vody.',
  '#kukacky': 'Vzbudily ho kukačky. Bylo jich nějak moc.',
  '#obraz': 'Vzbudil ho obraz. Kopečky jsou na zemi.',
  '#trpaslik': 'Vzbudil ho trpaslík. Poslední slovo bylo „křáp“.',
  '#konev': 'Vzbudila ho konev.',
  '#dzban': 'Vzbudil ho džbán. Limonáda už nebude.',
  '#kotlik': 'Vzbudil ho kotlík.',
  '#kytara': 'Vzbudila ho kytara. Nebyla naladěná.',
};
export const culprit = (c: Cause | null): string => (c && BY[c]) || 'Vzbudil ho hluk. Plácej, když táta chrápe.';
