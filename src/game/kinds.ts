/** Who flies at night. Numbers for the rules, names and lines for the atlas. */

export type KindId = 'komar' | 'rychlik' | 'tygrik' | 'nindza' | 'rytir' | 'trubac' | 'zlatak' | 'svetluska' | BossId;
export type BossId = 'baron' | 'primadona' | 'kapitan' | 'hrabe' | 'dvojce' | 'kralovna';

export interface Kind {
  id: KindId;
  name: string;
  /** one line for the atlas and for the first meeting */
  line: string;
  tip: string;
  hp: number;
  /** units per second */
  speed: number;
  size: number;
  points: number;
  /** seconds between two visits to dad at most */
  patience: number;
  /** seconds of sitting before he flies on */
  sit: number;
  /** seconds from sitting down to the bite */
  suck: number;
  boss?: boolean;
  /** never bites */
  tame?: boolean;
}

const K = (id: KindId, name: string, line: string, tip: string, n: Partial<Kind> = {}): Kind => ({ id, name, line, tip, hp: 1, speed: 2.1, size: 1, points: 10, patience: 4, sit: 1.7, suck: 2, ...n });

export const KINDS: Record<KindId, Kind> = {
  komar: K('komar', 'Komár obecný', 'Umí jen jednu písničku. Zato ji zná nazpaměť.', 'Počkej, až si sedne, nebo ho chytni v letu.'),
  rychlik: K('rychlik', 'Rychlík', 'Vždycky má zpoždění, a proto tak letí.', 'Mířit musíš kousek před něj.', { speed: 3.5, size: 0.92, points: 20, sit: 1, patience: 3.6 }),
  tygrik: K('tygrik', 'Tygřík', 'Cvičí skoky. Plácačku nad sebou pozná.', 'Neváhej nad ním, nebo uskočí.', { speed: 2.6, size: 1.02, points: 20, sit: 1.6 }),
  nindza: K('nindza', 'Nindža', 'Tady nikdy nebyl. A ty jsi ho neviděl.', 'Mizí, ale šátek ho prozradí.', { speed: 2.4, size: 0.96, points: 25, patience: 3.6 }),
  rytir: K('rytir', 'Rytíř Náprstek', 'Našel náprstek a od té doby se nebojí.', 'První rána mu shodí helmu. Cinkne to!', { hp: 2, speed: 1.6, size: 1.12, points: 30, sit: 2.4, suck: 2.4 }),
  trubac: K('trubac', 'Trubač', 'Chce hrát tátovi u ucha. Bohužel to umí.', 'Budí tátu troubením. Na něj první!', { speed: 1.8, size: 1.04, points: 25, patience: 3, sit: 1.6 }),
  zlatak: K('zlatak', 'Zlaťák', 'Nekouše. Nosí dárky a bojí se vlastního stínu.', 'Spěchá pryč. Když ho trefíš, něco upustí.', { speed: 3.1, size: 0.96, points: 50, tame: true, sit: 0.9 }),
  svetluska: K('svetluska', 'Světluška', 'Kamarádka. Jen si jde posvítit na cestu.', 'Neplácat! Kdo ji nechá být, dostane body.', { speed: 1.1, size: 0.9, points: 30, tame: true, sit: 3 }),
  baron: K('baron', 'Baron Sosák', 'Prý má modrou krev. Od koho, to neřekne.', 'Hodně toho vydrží a volá si sluhy.', { hp: 8, speed: 1.9, size: 1.85, points: 150, boss: true, patience: 8, sit: 2.2, suck: 3 }),
  primadona: K('primadona', 'Primadona Bzzerenáda', 'Nejvyšší tón drží, dokud neprasknou skleničky.', 'Když zpívá, budí tátu. Přeruš ji!', { hp: 9, speed: 1.6, size: 1.9, points: 170, boss: true, patience: 9, sit: 2.4, suck: 3 }),
  kapitan: K('kapitan', 'Kapitán Žahadlo', 'Přeplul kaluž a teď hledá poklad. V tátovi.', 'Útočí střemhlav. Odežeň ho včas.', { hp: 9, speed: 2.9, size: 1.8, points: 190, boss: true, patience: 5, sit: 1.6, suck: 2.4 }),
  hrabe: K('hrabe', 'Hrabě Krkoštíp', 'Pije jenom po půlnoci a jen z krku.', 'Mizí a objeví se jinde. Sleduj plášť.', { hp: 10, speed: 2.2, size: 1.85, points: 210, boss: true, patience: 7, sit: 2, suck: 2.8 }),
  dvojce: K('dvojce', 'Dvojčata Píchalova', 'Jeden začne větu a druhý ji doštípne.', 'Jsou dva. Když jednoho omráčíš, vem druhého.', { hp: 6, speed: 2.4, size: 1.45, points: 120, boss: true, patience: 6, sit: 1.8, suck: 2.6 }),
  kralovna: K('kralovna', 'Královna Komárie', 'Celé léto čekala na tuhle jedinou noc.', 'Umí všechno co ostatní. A je jí hodně.', { hp: 16, speed: 2.3, size: 2.1, points: 400, boss: true, patience: 6, sit: 1.8, suck: 2.8 }),
};

export const COMMON: readonly KindId[] = ['komar', 'rychlik', 'tygrik', 'nindza', 'rytir', 'trubac', 'zlatak', 'svetluska'];
export const BOSSES: readonly BossId[] = ['baron', 'primadona', 'kapitan', 'hrabe', 'dvojce', 'kralovna'];
