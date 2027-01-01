# Dokumentation til ORDRET 1.4

[Åbn ORDRET](index.html)

Installationen står i [README](README.md).

## Sådan bruges den

1. Træk en lyd- eller videofil ind, eller tryk "Optag lyd".
2. Tryk "Skriv ud". Første gang henter browseren en model på 162 MB.
3. Ret teksten. Klik på en tid for at høre stedet.
4. Gå listen "Lyt efter" igennem.
5. Markér et citat i teksten, tryk "Gem som citat", hør det, og sæt status til "Kontrolleret".
6. Tryk "Print/PDF", hvis du kun vil have teksten på papir eller som PDF. Tryk "Eksportér" for Word, undertekster og andre formater.

**Lyt altid til det, du vil bruge.** Maskinen hører forkert, også når teksten ser rigtig ud.

## Nyt i 1.4

- "Gem og opdatér teksten" i ordbogen viser med det samme, hvad der kan rettes i den åbne udskrift.
- Ejefald bliver bevaret, så "Nestveds" bliver til "Næstveds".

## Nyt i 1.3

- Alle menuer har titel og kryds. På telefon kommer de op fra bunden, så man kan se, hvad de hører til.
- Et tryk mere på den samme knap lukker menuen.
- Menuen bliver åben, mens du ændrer tekststørrelsen.
- Dialogerne har også et kryds.

## Nyt i 1.2

- På telefon og små skærme har sidepanelet og menuen et kryds. De kan også lukkes ved at trykke ved siden af.
- Pilene til fortryd vises rigtigt på iPhone.

## Nyt i 1.1

- Modellen vælges direkte under sproget, og den anbefalede er markeret.
- "Skriv ud igen" laver en ny udskrift af samme lyd.
- "Print/PDF" printer eller gemmer selve teksten.
- Modellerne har fået tydeligere navne: "Hurtig dansk" hedder nu "Dansk", og "Flere sprog, grundig" hedder "Fremmedsprog, grundig". Det er de samme modeller, så du skal ikke hente dem igen.

## Valg af model

Vælg model, før du trykker "Skriv ud". Til dansk er "Dansk" altid valgt fra start, også hvis du brugte en anden model sidst.

| Model | Fylder | Brug den til | Målt her |
|---|---|---|---|
| Dansk | 162 MB | Dansk | 12,8 procent ordfejl på oplæst dansk. Cirka 11 gange hurtigere end lyden |
| Fremmedsprog, hurtig | 80 MB | Engelsk, norsk, svensk, tysk | 76 procent ordfejl på dansk, så den kan ikke vælges til dansk |
| Fremmedsprog, grundig | 252 MB | Engelsk, norsk, svensk, tysk og optagelser, hvor du ikke kender sproget | 42 procent ordfejl på dansk. Kun lidt hurtigere end lyden |
| Forslag til talere | 33 MB | Deler udskriften op efter stemmer | Se herunder |

Tallene er fra en lille maskine med to kerner og 7,6 minutters oplæst dansk fra datasættet FLEURS (2,5 minutter for Whisper). Forskelle i skrivemåde, fx "30" og "tredive", tæller som fejl. Engelsk er prøvet, men ikke målt. Norsk, svensk og tysk er ikke prøvet.

**Spontan samtale er sværere.** RyeAI oplyser selv 23,88 procent ordfejl på samtale for den danske model. Det har vi ikke kunnet måle. Støj, dialekt, telefonlyd og folk langt fra mikrofonen giver flere fejl.

**Ikke med:**
- Whisper medium og large-v3-turbo. Large-v3-turbo blev prøvet på et simuleret grafikkort og blev ikke færdig inden for ni minutter. Den kan komme med, når den er prøvet på en rigtig computer. Indtil da bruger appen ikke grafikkortet.
- Edda v0.2 fra Danish Foundation Models er det bedste bud på en grundigere dansk model. Siden oplyser 15,54 procent ordfejl på samtale og fri licens. Den skal konverteres og lægges på nettet først.
- Røst og Hviske: de store udgaver er for tunge til browseren, eller de findes ikke i et format, vi har prøvet.

## Skriv ud igen

Under "Om" og "Visning" kan du skrive en optagelse ud igen med en anden model eller et andet sprog. Det bliver et nyt projekt, som ender på "(ny udskrift)". Den gamle udskrift og citaterne bliver ikke rørt. Under "Sammenlign" kan du se forskellene mellem de to. Lyden bliver gemt i begge projekter, så slet det, du ikke skal bruge.

## Print og PDF

"Print/PDF" tager den udgave, du står i: udskriften, originalen eller den renskrevne. Tider og talernavne kommer med, når de er slået til under "Visning". Citater og noter kommer ikke med. Linjen "Maskinelt udskrevet" står øverst, til projektet er sat til "Færdig". Ctrl+P eller ⌘P giver det samme.

## Talere

Forslaget finder skift mellem stemmer. Det ved ikke, hvem der taler. Prøvet på ti minutter af rigtige engelske møder:

| Prøve | Talere i alt | Appen fandt | Rigtig taler, når én talte |
|---|---|---|---|
| Møde med fire | 4 | 6 | 90 procent |
| Samme møde, antal angivet | 4 | 4 | 91 procent |
| Møde med fire | 4 | 5 | 98,5 procent |
| To stemmer, antal angivet | 2 | 2 | 100 procent |
| To stemmer, antal ikke angivet | 2 | 1 | Overså den, der kun talte 12 sekunder |

Angiv antallet, hvis du kender det. Folk, der siger meget lidt, bliver let overset. Dansk er kun prøvet med korte oplæste stykker.

Vælg selv taler med tasterne 1-9, eller vælg flere afsnit med felterne til venstre. Det, du selv har valgt, bliver ikke ændret af et nyt forslag.

## Tekstens udgaver

- **Udskrift:** den, du retter i. Citater og undertekster kommer herfra.
- **Original:** maskinens tekst. Den bliver aldrig ændret.
- **Renskrevet:** en kopi, hvor faste regler foreslår at fjerne øh og gentagne småord. Ord som "ikke", "måske", "nok" og "vist" og tal bliver aldrig fjernet. Den er ikke ordret og må ikke bruges til citater uden kontrol.
- **Sammenlign:** viser, hvad der er fjernet og tilføjet.

Appen retter ikke selv stavefejl og tegnsætning i den renskrevne udgave. Det gør du med "Ret selv". Der er ingen AI-renskrivning.

## Lyt efter

Hvert punkt siger, hvor det kommer fra:

- **Fra modellen:** ord, den selv var i tvivl om. Kun "Dansk" giver det. Det vises aldrig som et tal.
- **Faste regler:** tal, beløb og datoer, navne, gentagelser, lyd uden tekst, for meget tekst til tiden og meget støj eller svag lyd.
- **Fra talerforslaget:** flere, der taler samtidig.

Listen finder kun en del af fejlene. Ordbogen hjælper ikke selve genkendelsen. Den foreslår rettelser bagefter, og du godkender dem.

## Ordbog

Skriv navne, steder og fagord, ét på hver linje, og tryk "Gem og opdatér teksten". Appen viser de steder, der ligner ordene, og du vælger, hvad der skal rettes. De mest usikre er ikke valgt på forhånd. Alt kan fortrydes på én gang. Originalen bliver ikke ændret.

Appen lytter ikke til optagelsen igen. Den sammenligner kun stavemåder. Er et navn hørt helt forkert, så brug Søg og erstat. Ordbogen gælder også for nye optagelser, hvor forslagene står under "Lyt efter".

## Genveje

Se dem under Indstillinger. De vigtigste virker, mens du skriver: Esc afspiller og holder pause, Alt+J og Alt+L spoler fem sekunder, og Alt+1-9 vælger taler. På Mac er det ⌥ i stedet for Alt.

## Dine data

- Lyd, tekst, citater og noter ligger i browseren på din computer (IndexedDB). Der er ingen server, ingen login og ingen statistik.
- Appen må kun kontakte sin egen adresse og Hugging Face, hvor modellerne hentes. Det er spærret i både siden og service workeren. Hugging Face kan se din IP-adresse, når du henter en model, men ikke din lyd.
- Hver modelfil har en fast version og kontrolsum. En ombyttet fil bliver afvist.
- **Browseren kan slette data**, fx hvis der mangler plads. Gem en sikkerhedskopi under "Om". Den indeholder også lyden, så pas på den.
- Andre, der bruger din bruger på computeren, kan åbne projekterne.

- Projekterne hører til den adresse, appen ligger på. Flytter du adresse, skal du tage dem med som ZIP og ordbogen som tekstfil.
- Andre værktøjer på samme domæne kan teknisk set læse de samme browserdata. Læg kun værktøjer dér, som du stoler på.

**Fortrolig tilstand:** Nyt arbejde ligger kun i hukommelsen, ordbogen kan ikke ændres, og appen bruger ikke nettet. Hent modellen først. Browseren og computeren kan stadig lægge midlertidige filer på disken.

**Sletning** fjerner data fra browseren. Det er ikke en garanti for, at de aldrig kan gendannes. Filer i Overførsler, sikkerhedskopier og originalfilen bliver ikke slettet. Udvidelser i browseren kan læse det, der står på siden.

**Talerforslaget** bruger tal, der beskriver stemmerne. De findes kun i hukommelsen, mens der regnes, og bliver ikke sammenlignet med andre optagelser.

## Modeller og vilkår

| Model | Vilkår |
|---|---|
| [ekko-v1-tiny](https://huggingface.co/RyeAI/ekko-v1-tiny) | NVIDIA Open Model License, CC BY 4.0 og vilkårene fra CoRal og FTSpeech |
| [ekko-pnc](https://huggingface.co/RyeAI/ekko-pnc) | CC BY 4.0 og egne vilkår |
| [Whisper base](https://huggingface.co/onnx-community/whisper-base_timestamped) og [small](https://huggingface.co/onnx-community/whisper-small_timestamped) | Se modellernes sider |
| [pyannote segmentation 3.0](https://huggingface.co/onnx-community/pyannote-segmentation-3.0) | MIT |
| [WeSpeaker ResNet34-LM](https://huggingface.co/onnx-community/wespeaker-voxceleb-resnet34-LM) | CC BY 4.0 |

CoRals vilkår forbyder at sprede maskinskabt indhold uden at oplyse, at det er maskinskabt, og at bruge modellen til at udlede, hvem en person er. Derfor står linjen "Maskinelt udskrevet" som standard i eksporten. Læs vilkårene, før redaktionen bruger appen fast.

## Begrænsninger

- Lange optagelser skal have fanen åben. Luk ikke computeren imens.
- Projekter over 4 GB kan ikke gemmes som ZIP.
- PDF kan ikke vise alle tegn, fx græske og kyrilliske bogstaver. Brug Word til dem.
- Fremhævning af ord og søgefund kræver en nyere browser.
- Ældre Safari skal pakke lyden ud først. Det tager ekstra tid og plads.
- Appen er åbnet og brugt på en iPhone, men den er ikke testet systematisk på telefon. Brug helst en computer til lange optagelser.

## Test

Prøvet 1. januar 2027 i Chrome på Linux. `tests/test.py` har 106 kontroller, og alle bestod.

| Prøvet | Resultat |
|---|---|
| MP3, WAV, M4A, AAC, FLAC, OGG, OPUS, MP4, MOV, WEBM | Læses, skrives ud og spoler inden for 0,15 sekunder |
| Ordtider | Halvdelen inden for 0,12 sekunder, 36 af 40 inden for 0,16 |
| Optagelse på 4 timer og 4 minutter (samme 7,6 minutter gentaget) | 26 minutter, højst 1,1 GB hukommelse, samme fejlprocent hele vejen |
| Pause, afbrydelse, genoptagelse, kø | Bestået |
| Redigering, fortryd, søgning, citater, ordbog | Bestået |
| Word, PDF, tekst, Markdown, JSON, CSV, SRT, VTT, ZIP | Åbnet og læst igen af andre programmer |
| Modelvalg, ny udskrift, sammenligning | Bestået |
| Print | Opsætningen er prøvet som PDF, ikke på en rigtig printer |
| Optagelse | Med en simuleret mikrofon |
| Offline, sletning, Fortrolig tilstand | Bestået |
| Netværk | Ingen kald ud af huset under arbejdet. Modellen til talere er også hentet rigtigt fra Hugging Face, og kun derfra |

**Delvist prøvet:** WebKitGTK bruger samme motor som Safari. Her virkede udskrift af WAV. De andre formater kunne ikke prøves, fordi testmaskinen mangler lydunderstøttelse. Reserven til ældre Safari er prøvet i Chrome med alle ti formater.

**Ikke prøvet:** Firefox, Edge, rigtig Safari, rigtig mikrofon, Android, grafikkort, spontan dansk samtale og den offentliggjorte side på GitHub Pages.

## Opbygning

`src/` samles af `tools/byg.py`. `lib/lyd.js` læser lyd i bidder og klipper i pauser. `lib/tale.js` er dansk, `lib/whisper.js` er andre sprog, og `lib/talere.js` er talerforslaget. De kører hver for sig i baggrunden, så siden ikke fryser. `sw.js` gemmer appen til offlinebrug og giver adgang til flere tråde, som GitHub Pages ikke selv kan.
