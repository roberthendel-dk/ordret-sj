# ORDRET

Fra lyd til tekst. Webapp til journalister, der skriver interviews og møder ud, retter teksten mod lyden, finder citater og eksporterer. Alt sker i browseren, og lyd og tekst bliver aldrig sendt nogen steder.

- Appen: `index.html` (kræver `sw.js`, `manifest.webmanifest` og mapperne `lib` og `ikoner`)
- [Dokumentation](dokumentation.md)

Søsterværktøj til [TEKSTRENS](https://github.com/roberthendel-dk/tjektekst), [Video-værksted](https://github.com/roberthendel-dk/videoficering) og [Kort-værksted](https://github.com/roberthendel-dk/maptool).

## Installation

**GitHub Pages**
1. Læg alle filer i repoet `ordret-sj`.
2. Vælg Settings, Pages, "Deploy from a branch", `main` og `/ (root)`.
3. Åbn `https://roberthendel-dk.github.io/ordret-sj/`, når siden er klar.

**Webhotel**
1. Upload `index.html`, `sw.js`, `manifest.webmanifest`, `lib` og `ikoner` til en mappe, fx `/SJ/ordret/`.
2. Siden skal åbnes med `https`. Ellers virker mikrofon og offlinebrug ikke.
3. Giver modellen en fejl, så tjek, at webhotellet sender `.wasm` og `.mjs` med de rigtige filtyper (`application/wasm` og `text/javascript`).

Appen kan ikke bruges ved at dobbeltklikke på `index.html`. Den skal ligge på en hjemmeside.

**SJ-værktøjerne på tools.roberthendel.dk/SJ/**
1. Kør `python3 tools/byg.py --sj`. Udgaven ligger i `dist/SJ/ordret`.
2. Upload indholdet til `/SJ/ordret/`.
3. ORDRET skal stå på listen i den fælles `/SJ/nav.js`, som ikke ligger i dette repo.

Den er ens med GitHub-udgaven, men har den fælles navigation. Her hedder knappen til højre panel "Sidepanel", og Alt+K skifter værktøj, når du ikke skriver i teksten. `NAV=nav.js python3 tests/test_sj.py` prøver den.

**Som program på computeren:** Åbn siden i Chrome eller Edge, og tryk på installér-ikonet i adresselinjen.

## Byg og test

`python3 tools/byg.py` samler `src/` til `index.html` og `sw.js`. Kør den efter hver ændring, også i `lib/`, ellers får brugerne ikke den nye version. `--zip` laver en færdig pakke i `dist/`.

`MODELLER=mappe python3 tests/test.py` prøver appen i Chrome med rigtige modeller.

## Biblioteker

| Bibliotek | Version | Licens | Bruges til |
|---|---|---|---|
| [Mediabunny](https://github.com/Vanilagy/mediabunny) | 1.66.8 | MPL-2.0 | Læser lyd- og videofiler |
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) | 1.31.1 | MIT | Kører modellerne |
| [Transformers.js](https://github.com/huggingface/transformers.js) | 4.4.0 | Apache-2.0 | Whisper |
| [pdf-lib](https://github.com/Hopding/pdf-lib) | 1.17.1 | MIT | PDF |

Alle er uændrede. Licenserne ligger i `lib/licenser/`. `lib/tale.js` bygger på samme fil i Video-værksted.

Modellerne ligger ikke i repoet. De hentes fra Hugging Face, når brugeren siger ja, og har egne vilkår. Se [dokumentationen](dokumentation.md#modeller-og-vilkår).

Udviklet af RH.
