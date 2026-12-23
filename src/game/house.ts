/** The house: six places where dad falls asleep, five nights in each, the last one with somebody important. */
import { Rng } from '../core/rng';
import type { GiftId } from './gifts';
import type { KindId } from './kinds';
import type { Plan } from './night';
import type { Depth } from './sleep';

export type RoomId = 'kuchyn' | 'obyvak' | 'koupelna' | 'loznice' | 'zahrada' | 'tabor';

export interface Rush {
  every: number;
  lasts: number;
  /** how much noise gets through meanwhile */
  cover: number;
  gust?: boolean;
  /** word over the picture */
  word: string;
}

export interface NightDef {
  title: string;
  /** yellow box at the start */
  note: string;
  /** who flies tonight, letters may repeat to come more often */
  mix: string;
  /** share of the usual number for this place in the house, 1 = usual */
  many?: number;
  /** special guests: letter and the group they come with */
  guests?: string;
  boss?: string;
  /** how lightly he sleeps against other nights */
  ear?: number;
  gifts?: GiftId[];
}

export interface RoomDef {
  id: RoomId;
  name: string;
  /** „Táta usnul …“ */
  where: string;
  /** what is special about it, one sentence */
  tip: string;
  rush: Rush;
  nights: NightDef[];
}

const LETTERS: Record<string, KindId> = { k: 'komar', r: 'rychlik', t: 'tygrik', n: 'nindza', y: 'rytir', b: 'trubac', z: 'zlatak', s: 'svetluska', B: 'baron', P: 'primadona', C: 'kapitan', H: 'hrabe', D: 'dvojce', Q: 'kralovna' };

const mix2 = (a: number, b: number, k: number): number => a + (b - a) * k;

export interface Pace {
  /** how many come during the night */
  n: number;
  /** biggest group */
  group: number;
  /** how many go for dad at once */
  bold: number;
  speed: number;
  patience: number;
  ear: number;
  snore: number;
}

/** What a night is like by its place in the house: `u` = 0 at the first one, 1 at the last. */
export function pace(u: number, d: NightDef): Pace {
  return {
    n: Math.round(mix2(13, 42, u ** 0.85) * (d.boss ? 0.66 : 1) * (d.many ?? 1)),
    group: Math.round(mix2(3, 8, u ** 0.8)),
    bold: u < 0.12 ? 1 : u < 0.62 ? 2 : 3,
    speed: mix2(0.84, 1.14, u),
    patience: mix2(1.2, 0.55, u),
    ear: (u === 0 ? 0.7 : mix2(0.86, 1.04, u)) * (d.ear ?? 1),
    snore: mix2(0.52, 0.43, u),
  };
}

/** The same night always brings the same company. */
export function company(d: NightDef, p: Pace): KindId[][] {
  const rng = Rng.fromString(d.title);
  const out: KindId[][] = [];
  let left = p.n;
  while (left > 0) {
    const size = Math.min(left, out.length < 2 ? Math.min(2 + out.length, p.group) : rng.int(Math.max(2, p.group - 2), p.group));
    out.push(Array.from({ length: size }, () => LETTERS[d.mix[Math.floor(rng.next() * d.mix.length)]!]!));
    left -= size;
  }
  // guests are given by tenths of the night
  for (const g of d.guests?.split(' ') ?? []) out[Math.min(out.length - 1, Math.floor((Number(g.slice(1)) / 10) * out.length))]!.push(LETTERS[g[0]!]!);
  if (d.boss) out.push([...d.boss].map((c) => LETTERS[c]!));
  return out;
}

export const HOUSE: readonly RoomDef[] = [
  {
    id: 'kuchyn',
    name: 'Kuchyň',
    where: 'nad novinami',
    tip: 'Hrnce zvoní, kaktus padá. Miř vedle nich.',
    rush: { every: 26, lasts: 3.4, cover: 0.12, word: 'DRRRNN' },
    nights: [
      { title: 'Poslední drobek', note: 'Táta zavřel oči jen na chviličku. A někdo nechal otevřené okno.', mix: 'k' },
      { title: 'Hrnce na háčku', note: 'Hrnce zpívají, když se do nich praští. Táta tu písničku nemá rád.', mix: 'k' },
      { title: 'Zlatý host', note: 'V noci prý létá komár, který nosí dárky. Kdo ho chytí, dostane.', mix: 'kkkkr', guests: 'z2 z6', gifts: ['velka', 'spunty'] },
      { title: 'Koncert u ucha', note: 'Někdo si přinesl trumpetu. Hádej, komu chce zahrát.', mix: 'kkkr', guests: 'b1 z3 b5 b8', gifts: ['spunty'] },
      { title: 'Baron Sosák', note: 'Okno vrzlo samo. Takhle chodí jenom šlechta.', mix: 'kkkr', guests: 'z2', boss: 'B', gifts: ['zaba'] },
    ],
  },
  {
    id: 'obyvak',
    name: 'Obývák',
    where: 'u fotbalu',
    tip: 'Při gólu plácej, jak chceš. Ale nevypni televizi!',
    rush: { every: 17, lasts: 3.6, cover: 0.05, word: 'GÓÓÓL!' },
    nights: [
      { title: 'Druhý poločas', note: 'Táta fandí se zavřenýma očima. Prý se tak líp soustředí.', mix: 'kkkr', guests: 'r1' },
      { title: 'Rychlá rota', note: 'Tihle mají naspěch. Miř tam, kde budou, ne tam, kde byli.', mix: 'rrrk', guests: 'z2 z6', gifts: ['hodinky', 'velka'] },
      { title: 'Kdo sáhl na televizi', note: 'Hlavně ji nevypni. On se na to přece dívá!', mix: 'kkrr', guests: 'b2 z4 b7', gifts: ['spunty'] },
      { title: 'Tygři na koberci', note: 'Pruhovaní hosté uskočí, když nad nimi moc dlouho váháš.', mix: 'ttkk', guests: 'z2 z6', gifts: ['sit', 'lampa'] },
      { title: 'Primadona Bzzerenáda', note: 'Dnes večer jediné vystoupení. Vstup na vlastní nebezpečí.', mix: 'kkrt', guests: 'z2', boss: 'P', gifts: ['spunty'] },
    ],
  },
  {
    id: 'koupelna',
    name: 'Koupelna',
    where: 've vaně',
    tip: 'Všechno se tu rozléhá. Nejlíp je plácat ve vzduchu.',
    rush: { every: 24, lasts: 3.6, cover: 0.1, word: 'GLO GLO' },
    nights: [
      { title: 'Ozvěna', note: 'Kap. Kap. V koupelně je každý rámus dvakrát tak velký.', mix: 'kkkrt', guests: 'z3 z7', gifts: ['zaba'] },
      { title: 'Rytíř v náprstku', note: 'Babička hledá náprstek celý týden. Teď už víš, kdo ho má.', mix: 'kkkr', guests: 'y1 y3 z4 y6 y8', gifts: ['zaba'] },
      { title: 'Pěna až po uši', note: 'Kachna hlídá příď. Ty hlídáš všechno ostatní.', mix: 'kkrty', guests: 'z2 b4 z7', gifts: ['sprej', 'zaba'] },
      { title: 'Voňavá police', note: 'Šampon spadne měkce. Kolínská ne.', mix: 'ktrky', guests: 'b2 z4 z7', gifts: ['sit', 'hodinky'] },
      { title: 'Kapitán Žahadlo', note: 'Mezi bublinami se vynořila černá vlajka. Velká jako poštovní známka.', mix: 'kkrt', guests: 'y2 z3', boss: 'C', gifts: ['sit'] },
    ],
  },
  {
    id: 'loznice',
    name: 'Ložnice',
    where: 'v posteli',
    tip: 'Je tma. Baterka svítí tam, kam míříš. A budík zvoní!',
    rush: { every: 23, lasts: 4.6, cover: 0.08, word: 'TU-DUM TU-DUM' },
    nights: [
      { title: 'Baterka', note: 'Zhasnuto. Jejich oči ale svítí samy.', mix: 'kkkr', guests: 't3' },
      { title: 'Kdo tu není', note: 'Nindža tu nebyl, není a nebude. Dej si na něj pozor.', mix: 'kkn', guests: 'n1 z4', gifts: ['lampa'] },
      { title: 'Noční vlak', note: 'Když jede vlak, drnčí okna a plácání nikdo neslyší.', mix: 'kkrn', guests: 'b2 z4 z7', gifts: ['velka', 'sprej'] },
      { title: 'Kamarádka s lucerničkou', note: 'Světluška ti posvítí. Světlušky se neplácají!', mix: 'kkrtn', guests: 's1 z3 s5 y7', gifts: ['velka'] },
      { title: 'Hrabě Krkoštíp', note: 'Kukačky odbily půlnoc. Potom se schovaly pod postel.', mix: 'kkrn', guests: 'z2', boss: 'H', gifts: ['lampa'] },
    ],
  },
  {
    id: 'zahrada',
    name: 'Zahrada',
    where: 'v houpací síti',
    tip: 'Do vzduchu plácneš potichu. Trpaslíka ale nech stát.',
    rush: { every: 18, lasts: 3.8, cover: 0.25, gust: true, word: 'FÍÍÍÍ' },
    nights: [
      { title: 'Vítr', note: 'Když foukne, komáři letí tam, kam nechtějí. To je tvoje chvíle.', mix: 'kkkrt', guests: 'z3 z7', gifts: ['spunty'] },
      { title: 'Trpaslík na stráži', note: 'Trpaslík všechno viděl. Nic neřekne, je z pálené hlíny.', mix: 'kkrty', guests: 'z2 b4 z7', gifts: ['zaba', 'sprej'] },
      { title: 'Žárovky a stíny', note: 'Světlušky přišly na návštěvu. Komáři se přidali bez pozvání.', mix: 'kkrtn', guests: 's1 z3 s4 s7', gifts: ['hodinky'] },
      { title: 'Velká letní', note: 'Dnes tu mají všichni sraz. Jen tátu nikdo nevaroval.', mix: 'kkrtny', guests: 'z2 b4 z7', gifts: ['velka', 'lampa'] },
      { title: 'Dvojčata Píchalova', note: '„Já ho štípnu do nosu!“ – „A já do druhého!“', mix: 'kkrt', guests: 'z2', boss: 'DD', gifts: ['sit'] },
    ],
  },
  {
    id: 'tabor',
    name: 'Tábor',
    where: 've spacáku',
    tip: 'Až spustí žáby, neslyší táta ani sám sebe.',
    rush: { every: 18, lasts: 4.4, cover: 0.08, word: 'KVÁK KVÁK' },
    nights: [
      { title: 'Oheň a žáby', note: 'Táta chtěl spát v přírodě. Příroda si toho všimla.', mix: 'kkkrtn', guests: 'z3', gifts: ['hodinky'] },
      { title: 'Kotlík', note: 'Guláš se dovařil sám. Do kotlíku nebouchej.', mix: 'kkrty', guests: 'z2 b4 z7', gifts: ['zaba', 'hodinky'] },
      { title: 'Budíček na kytaru', note: 'Kdo zavadí o kytaru, zahraje tátovi budíček.', mix: 'kkrtny', guests: 's1 b3 z5 s7', gifts: ['spunty'] },
      { title: 'Poslední noc', note: 'Ticho. Moc velké ticho. Tohle je klid před bzukotem.', mix: 'krtnyb', guests: 'z2 z6', gifts: ['sit', 'sprej'] },
      { title: 'Královna Komárie', note: 'Rybník se zachvěl. Královna přiletěla osobně.', mix: 'kkrtn', guests: 'z3', boss: 'Q', gifts: ['lampa'] },
    ],
  },
];

export const roomDef = (id: string): RoomDef => HOUSE.find((r) => r.id === id) ?? HOUSE[0]!;
export const NIGHTS = HOUSE.reduce((n, r) => n + r.nights.length, 0);

export function planOf(room: RoomDef, night: number, depth: Depth): Plan {
  const d = room.nights[night]!;
  const p = pace((HOUSE.indexOf(room) * 5 + night) / (NIGHTS - 1), d);
  return { mode: 'dum', depth, ear: p.ear, snore: p.snore, waves: company(d, p), keep: Math.max(1, Math.round(p.group * 0.42)), bold: p.bold, speed: p.speed, patience: p.patience, rush: room.rush, gifts: d.gifts };
}

/** Waves without end: `level` grows from 0. */
export function endless(level: number, pick: (list: readonly KindId[]) => KindId): KindId[] {
  const size = Math.min(6, 2 + Math.floor(level / 3));
  const pool: KindId[] = ['komar', 'komar', 'komar'];
  if (level > 1) pool.push('rychlik');
  if (level > 3) pool.push('tygrik', 'rychlik');
  if (level > 5) pool.push('trubac');
  if (level > 6) pool.push('nindza');
  if (level > 8) pool.push('rytir', 'tygrik');
  const out = Array.from({ length: size }, () => pick(pool));
  if (level % 4 === 2) out.push('zlatak');
  if (level % 7 === 5) out.push('svetluska');
  return out;
}
