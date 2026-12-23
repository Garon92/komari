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
  /** how many of them */
  n: number;
  /** special guests: letter and the group they come with */
  guests?: string;
  boss?: string;
  /** biggest group */
  group?: number;
  bold?: number;
  speed?: number;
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

/** The same night always brings the same company. */
export function company(d: NightDef): KindId[][] {
  const rng = Rng.fromString(d.title);
  const out: KindId[][] = [];
  const most = d.group ?? 4;
  let left = d.n;
  while (left > 0) {
    const size = Math.min(left, out.length < 2 ? Math.min(2, most) : rng.int(2, most));
    out.push(Array.from({ length: size }, () => LETTERS[d.mix[Math.floor(rng.next() * d.mix.length)]!]!));
    left -= size;
  }
  for (const g of d.guests?.split(' ') ?? []) {
    const at = Math.min(out.length - 1, Number(g.slice(1)));
    out[at]!.push(LETTERS[g[0]!]!);
  }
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
      { title: 'Poslední drobek', note: 'Táta zavřel oči jen na chviličku. A někdo nechal otevřené okno.', mix: 'k', n: 11, group: 3, speed: 0.8, ear: 0.75 },
      { title: 'Hrnce na háčku', note: 'Hrnce zpívají, když se do nich praští. Táta tu písničku nemá rád.', mix: 'k', n: 17, group: 4, speed: 0.88, ear: 0.85 },
      { title: 'Zlatý host', note: 'V noci prý létá komár, který nosí dárky. Kdo ho chytí, dostane.', mix: 'kkkkr', n: 19, guests: 'z2 z5', speed: 0.94, ear: 0.9, gifts: ['velka', 'spunty'] },
      { title: 'Koncert u ucha', note: 'Někdo si přinesl trumpetu. Hádej, komu chce zahrát.', mix: 'kkkr', n: 20, guests: 'b1 z3 b4 b6', speed: 0.97, gifts: ['spunty'] },
      { title: 'Baron Sosák', note: 'Okno vrzlo samo. Takhle chodí jenom šlechta.', mix: 'kkkr', n: 11, guests: 'z2', boss: 'B', speed: 0.96, gifts: ['zaba'] },
    ],
  },
  {
    id: 'obyvak',
    name: 'Obývák',
    where: 'u fotbalu',
    tip: 'Při gólu plácej, jak chceš. Ale nevypni televizi!',
    rush: { every: 17, lasts: 3.6, cover: 0.05, word: 'GÓÓÓL!' },
    nights: [
      { title: 'Druhý poločas', note: 'Táta fandí se zavřenýma očima. Prý se tak líp soustředí.', mix: 'kkkr', n: 21, guests: 'r1', speed: 0.96, ear: 0.95 },
      { title: 'Rychlá rota', note: 'Tihle mají naspěch. Miř tam, kde budou, ne tam, kde byli.', mix: 'rrrk', n: 22, guests: 'z2 z5', speed: 0.96, gifts: ['hodinky', 'velka'] },
      { title: 'Kdo sáhl na televizi', note: 'Hlavně ji nevypni. On se na to přece dívá!', mix: 'kkrr', n: 23, guests: 'b2 z4 b5', speed: 1, gifts: ['spunty'] },
      { title: 'Tygři na koberci', note: 'Pruhovaní hosté uskočí, když nad nimi moc dlouho váháš.', mix: 'ttkk', n: 22, guests: 'z2 z5', speed: 1, gifts: ['sit', 'lampa'] },
      { title: 'Primadona Bzzerenáda', note: 'Dnes večer jediné vystoupení. Vstup na vlastní nebezpečí.', mix: 'kkrt', n: 12, guests: 'z2', boss: 'P', speed: 1, gifts: ['spunty'] },
    ],
  },
  {
    id: 'koupelna',
    name: 'Koupelna',
    where: 've vaně',
    tip: 'Všechno se tu rozléhá. Nejlíp je plácat ve vzduchu.',
    rush: { every: 24, lasts: 3.6, cover: 0.1, word: 'GLO GLO' },
    nights: [
      { title: 'Ozvěna', note: 'Kap. Kap. V koupelně je každý rámus dvakrát tak velký.', mix: 'kkkrt', n: 22, guests: 'z4', speed: 1, ear: 0.9, gifts: ['zaba'] },
      { title: 'Rytíř v náprstku', note: 'Babička hledá náprstek celý týden. Teď už víš, kdo ho má.', mix: 'kkkr', n: 19, guests: 'y1 y3 y5 y6', speed: 1 },
      { title: 'Pěna až po uši', note: 'Kachna hlídá příď. Ty hlídáš všechno ostatní.', mix: 'kkrty', n: 23, guests: 'z2 b4 z6', speed: 1.03, gifts: ['sprej', 'zaba'] },
      { title: 'Voňavá police', note: 'Šampon spadne měkce. Kolínská ne.', mix: 'ktrky', n: 25, guests: 'b2 z3 z6', speed: 1.05, bold: 2, gifts: ['sit', 'hodinky'] },
      { title: 'Kapitán Žahadlo', note: 'Mezi bublinami se vynořila černá vlajka. Velká jako poštovní známka.', mix: 'kkrt', n: 13, guests: 'y2 z3', boss: 'C', speed: 1, gifts: ['sit'] },
    ],
  },
  {
    id: 'loznice',
    name: 'Ložnice',
    where: 'v posteli',
    tip: 'Je tma. Baterka svítí tam, kam míříš. A budík zvoní!',
    rush: { every: 23, lasts: 4.6, cover: 0.08, word: 'TU-DUM TU-DUM' },
    nights: [
      { title: 'Baterka', note: 'Zhasnuto. Jejich oči ale svítí samy.', mix: 'kkkr', n: 20, guests: 't3', speed: 0.92, ear: 0.9 },
      { title: 'Kdo tu není', note: 'Nindža tu nebyl, není a nebude. Dej si na něj pozor.', mix: 'kkn', n: 21, guests: 'n1 z4', speed: 0.98, gifts: ['lampa'] },
      { title: 'Noční vlak', note: 'Když jede vlak, drnčí okna a plácání nikdo neslyší.', mix: 'kkrn', n: 24, guests: 'b2 z3 z6', speed: 1.02, gifts: ['velka', 'sprej'] },
      { title: 'Kamarádka s lucerničkou', note: 'Světluška ti posvítí. Světlušky se neplácají!', mix: 'kkrtn', n: 24, guests: 's1 s4 y5', speed: 1.03, bold: 2 },
      { title: 'Hrabě Krkoštíp', note: 'Kukačky odbily půlnoc. Potom se schovaly pod postel.', mix: 'kkrn', n: 13, guests: 'z2', boss: 'H', speed: 1, gifts: ['lampa'] },
    ],
  },
  {
    id: 'zahrada',
    name: 'Zahrada',
    where: 'v houpací síti',
    tip: 'Do vzduchu plácneš potichu. Trpaslíka ale nech stát.',
    rush: { every: 18, lasts: 3.8, cover: 0.25, gust: true, word: 'FÍÍÍÍ' },
    nights: [
      { title: 'Vítr', note: 'Když foukne, komáři letí tam, kam nechtějí. To je tvoje chvíle.', mix: 'kkkrt', n: 25, guests: 'z4', speed: 1.03, gifts: ['spunty'] },
      { title: 'Trpaslík na stráži', note: 'Trpaslík všechno viděl. Nic neřekne, je z pálené hlíny.', mix: 'kkrty', n: 26, guests: 'z2 b4 z6', speed: 1.05, bold: 2, gifts: ['zaba', 'sprej'] },
      { title: 'Žárovky a stíny', note: 'Světlušky přišly na návštěvu. Komáři se přidali bez pozvání.', mix: 'kkrtn', n: 26, guests: 's1 s3 s5', speed: 1.06, bold: 2 },
      { title: 'Velká letní', note: 'Dnes tu mají všichni sraz. Jen tátu nikdo nevaroval.', mix: 'kkrtny', n: 30, guests: 'z2 b4 z7', group: 5, speed: 1.08, bold: 2, gifts: ['velka', 'lampa'] },
      { title: 'Dvojčata Píchalova', note: '„Já ho štípnu do nosu!“ – „A já do druhého!“', mix: 'kkrt', n: 14, guests: 'z2', boss: 'DD', speed: 1.02, bold: 2, gifts: ['sit'] },
    ],
  },
  {
    id: 'tabor',
    name: 'Tábor',
    where: 've spacáku',
    tip: 'Až spustí žáby, neslyší táta ani sám sebe.',
    rush: { every: 18, lasts: 4.4, cover: 0.08, word: 'KVÁK KVÁK' },
    nights: [
      { title: 'Oheň a žáby', note: 'Táta chtěl spát v přírodě. Příroda si toho všimla.', mix: 'kkkrtn', n: 27, guests: 'z3', speed: 1.06, bold: 2, gifts: ['hodinky'] },
      { title: 'Kotlík', note: 'Guláš se dovařil sám. Do kotlíku nebouchej.', mix: 'kkrty', n: 28, guests: 'z2 b3 z6', speed: 1.08, bold: 2, gifts: ['zaba', 'hodinky'] },
      { title: 'Budíček na kytaru', note: 'Kdo zavadí o kytaru, zahraje tátovi budíček.', mix: 'kkrtny', n: 29, guests: 's1 b3 z4 s6', speed: 1.1, bold: 2, gifts: ['spunty'] },
      { title: 'Poslední noc', note: 'Ticho. Moc velké ticho. Tohle je klid před bzukotem.', mix: 'krtnyb', n: 32, guests: 'z2 z6', group: 5, speed: 1.12, bold: 2, gifts: ['sit', 'sprej'] },
      { title: 'Královna Komárie', note: 'Rybník se zachvěl. Královna přiletěla osobně.', mix: 'kkrtn', n: 16, guests: 'z3', boss: 'Q', speed: 1.08, bold: 2, gifts: ['lampa'] },
    ],
  },
];

export const roomDef = (id: string): RoomDef => HOUSE.find((r) => r.id === id) ?? HOUSE[0]!;
export const NIGHTS = HOUSE.reduce((n, r) => n + r.nights.length, 0);

export function planOf(room: RoomDef, night: number, depth: Depth): Plan {
  const n = room.nights[night]!;
  return { mode: 'dum', depth, ear: n.ear ?? 1, waves: company(n), bold: n.bold ?? 1, speed: n.speed ?? 1, rush: room.rush, gifts: n.gifts };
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
