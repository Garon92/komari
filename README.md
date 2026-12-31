# Komáři – Nevzbuď tátu!

Táta usne kdekoliv: nad novinami, ve vaně i pod stanem. Komáři to vědí a ty máš plácačku. Jenže každá rána je
slyšet. Dokud táta chrápe, plácej, co to dá. Když je ticho, jen je odháněj. A když otevře jedno oko, ani se nehni.

**Hraj:** https://garon.cz/komari/ (jde nainstalovat jako aplikace a pak běží i bez internetu)

## Co ve hře je

- **Dům o šesti pokojích**, v každém pět nocí a jeden hlavní záporák: kuchyň, obývák, koupelna, ložnice, zahrada
  a tábor u rybníka. Každý pokoj má vlastní chvilku, kdy je hluk zadarmo: rozdrnčí se lednice, padne gól, jede vlak.
- **Sedm druhů komárů** a každý na něco hraje. Rychlík je rychlý, tygřík uskočí, nindža se schovává, rytíř nosí
  náprstek, trubač budí tátu troubením. Světlušku nechej být, je kamarádka.
- **Věci, které padají, zvoní a kvákají.** Do hrnce plácneš jen jednou.
- **Deset plácaček** od včerejších novin po gumové kuře, každá jinak rychlá, dlouhá a hlučná. Otevírají se za hvězdy.
- **Dárky:** špunty do uší, moskytiéra, smradlavý sprej, žabák Kvido, modrá lampa, líné hodinky a obří plácačka.
- **Tři režimy navíc:** Do rána (táta je náměsíčný a chodí z pokoje do pokoje), Minutovka a Pohoda, kde se nedá prohrát.
- **Album** se samolepkami, vizitkami všech, kdo létají, a s průkazem plácala.
- **Hudba**, do které táta chrápe v rytmu a komáři bzučí v harmonii. Každý pokoj i každý záporák má svou skladbu.
- Hrát můžou i **dva najednou**. Jak tvrdě táta spí, se vybírá před každou nocí.

## Ovládání

| | Myš a klávesnice | Dotyk |
|---|---|---|
| Plácnout | klik, `Enter` nebo mezerník | ťuknutí |
| Odehnat | rychle přejet myší, `Shift` | přejet prstem |
| Hýbat plácačkou | myš, šipky | |
| Druhá plácačka | `W A S D` a mezerník, druhý ovladač | další prst |
| Pauza, zvuk | `Esc` nebo `P`, `M` | tlačítko vpravo nahoře |

Hrát se dá i s ovladačem.

## Vývoj

```bash
npm install
npm run dev        # http://localhost:5176/komari/
npm test           # pravidla, obtížnost, celé noci i se zvukem, gesta, postup a hudba
npm run typecheck
npm run build      # dist/ včetně service workeru
```

Vite a TypeScript bez frameworku, scéna v three.js (WebGL 2), vzhled a společné věci ze sdíleného kitu v `src/kit/`.
Ten se tady needituje: mění se v `g92-kit` v repu `garon` a kopíruje skriptem `g92-kit/kit/sync.sh`.

```
src/
  app.ts, play.ts     stránky komiksu a jedna noc
  game/               pravidla: spánek, komáři, plácačky, dárky, dům, režimy (bez obrazovky, otestované)
  scene/              pokoje, táta, komáři a tisk: obrysy, rastr a papír se počítají v jednom průchodu
  ui/                 panely, bubliny, slova a album
  audio/              nástroje, zvuky a skladby; všechno se počítá v prohlížeči, žádné nahrávky
lab/                  dílna: obrázky panelů (obrazky), ikonky (icons), ikona aplikace (ikona) a náhledy pokojů
```

- Obrázky na stránkách tiskne sama hra: `node lab/obrazky.mjs`, `node lab/icons.mjs` a `node lab/ikona.mjs`
  (potřebují běžící `npm run dev`, adresu berou z proměnné `LAB`).
- Obtížnost hlídá ospalý robot v `tests/balance.test.ts`. Tabulku všech nocí vypíše
  `RUNS=20 OUT=tabulka.txt npx vitest run tests/balance.test.ts`.
- Postup hráče je v `localStorage` pod klíči `g92:komari:*`.
- V konzoli je hra pod `window.komari`.

Nasazení: GitHub Actions při pushi do `main` spustí kontrolu typů, testy a build a výsledek zveřejní na GitHub Pages.

---

Součást rodiny her a appek na [garon.cz](https://garon.cz/).
