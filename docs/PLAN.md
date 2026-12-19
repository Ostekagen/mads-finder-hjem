# Mads Finder Hjem - Plan

Et 2D-platformspil i pixel-art, lavet som fødselsdagsgave til Mads, en fransk
bulldog. Mads er stukket af fra Rema 1000 efter en ond kat og skal finde hjem til
William, Frederik, mor og far i Solbjerg, hvor fødselsdagen venter.

## Teknik

- Bygget på motoren fra Chicken Run Away: Phaser 3 og TypeScript med Vite, lagt på
  GitHub Pages
- 32x32 tiles på en 640x360 skærm, skaleret op
- Banerne laves af scripts i `tools/` og tjekkes af `npm run check:levels`
- Grafik og lyd laves af scripts i `tools/art/`
- Spilles på computer og med touch-knapper på tablet/telefon

## Regler

- **Styring:** gå med pile/A-D, hop med mellemrum, gø med X, prut med C (kræver
  bønner), snus med S
- **Liv:** 3 hjerter, 2-3 checkpoints (dannebrogsflag) pr. bane og ingen game over
- **Samle:** hundekiks (100 giver et hjerte) og 3 skjulte gaver pr. bane, som giver
  1-3 stjerner
- **Sværhed:** nem til mellem, så en 10-årig kan gennemføre

## Evner og power-ups

| Navn    | Hvordan              | Effekt                                                  |
| ------- | -------------------- | ------------------------------------------------------- |
| Gø      | Altid, X             | En "WUF"-bølge, der gør fjenden foran svimmel            |
| Snus    | Altid, S             | En pil viser vejen hjem et øjeblik                       |
| Lagkage | Power-up             | Dobbelthop og svæv, og den tager et slag for Mads        |
| Bønner  | Power-up, C          | Et stort prut, der gør alt på skærmen svimmelt, også katten |

## Banerne

1. **Rema 1000:** hylderækker, indkøbsvogne, der kører, og en ansat med kost. Til
   sidst jager Kaos-Katten Mads ud på parkeringspladsen.
2. **Søen:** stier, siv og en træbro, hvor William kaster kiks. Sure svaner, måger
   og ænder, vand at hoppe over og en kort kattejagt langs bredden.
3. **Legepladsen:** sand, dækgynger med William og Frederik som platforme,
   klatrestativ og guirlander med flag.
4. **Kaos-Katten (boss):** katten hopper rundt i klatrestativet og kaster
   garnnøgler. Mads hopper på den, når den er svimmel, og efter 6 hop løber den
   hvæsende væk. Drengene hepper fra siden.
5. **Slutscene:** Mads løber hjem til huset, hvor familien venter med dannebrog,
   lagkage og balloner. "Tillykke med fødselsdagen, Mads!"

Der er dannebrog, flagguirlander og balloner på alle baner, og Mads har
fødselsdagshat på hele vejen.

## Privatliv

Familiebillederne i `Pictures/` bruges kun som forlæg og kommer aldrig i git. Der
er ingen adresse, koordinater eller nummerplade i spillet eller i repo'et.

## Faser

1. **Fundament (koordinator):** kopi af motoren, Mads i stedet for kyllingen, dansk
   tekst, `docs/CONTRACTS.md` og spilbare baner med pladsholdergrafik.
2. **Fire agenter parallelt,** hver i sit eget git worktree og med sin egen pull
   request. De arbejder i hver deres filer efter `docs/CONTRACTS.md`:
   - **A, grafik og lyd:** figurer, fjender, ting, tilesets, baggrunde, lyde og
     musik
   - **B, gameplay:** Mads' evner, power-ups, fjender, kattejagt og kattebossen
   - **C, baner:** de 4 baner, checkpoints, kiks og gaver, drengene som hjælpere,
     flag og balloner
   - **D, historie og skærme:** intro, menu, HUD, skærmen efter hver bane og
     slutscenen
3. **Samling (koordinator):** merge, gennemspilning af alle baner i browseren,
   finjustering og udgivelse på GitHub Pages.
