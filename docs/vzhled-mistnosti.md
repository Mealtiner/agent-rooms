# Jak vzniká vzhled místností

Žádná grafika se nestahuje ani negeneruje jako obrázek. Celá scéna se **kreslí kódem** v prohlížeči z jednoduchých tvarů
(kvádry, válce, koule) knihovny three.js. Textury (podlahy, tabule, obrazovky) se malují za běhu na plátno. Vzhled
konkrétní místnosti je jen **výběr z hotových kusů**, barvy a krátký nápis.

## Co je v základu (má každá místnost)

- **Stavba:** podlaha, čtyři stěny (vidět jsou jen ty, které nezakrývají pohled), dveře, okno.
- **Pracoviště:** stoly s monitorem a židlemi; u stolu postava za každého běžícího agenta.
- **Postavy:** vzhled se odvodí ze jména, takže je pořád stejný; dá se přepsat v nastavení (`postavy`).
- **Krabice u stolů:** otevřené pull requesty, barva a znak ukazují stav kontrol.
- **Obálky:** soubory, které vám agent předal.
- **Obrazovka na stěně:** co agenti v místnosti právě dělají.
- **Klubovna:** společná místnost pro agenty, kteří zrovna nepracují.

## Motivy a katalog

- **12 motivů** (`MOTIV` v `web/plocha.js`): škola, věda, laboratoř, LARP, úřad, spolek, obchod, dílna, tiskárna,
  studio, stavba, kancelář. Motiv určuje podlahu, barvu stěn, tabule, koberce a stolu a tři kusy nábytku.
- **78 kusů** celkem: 36 kusů z motivů a 42 samostatných (`KUSY`).
- **4 místa** pro kus: `a` vlevo vzadu (vysoký), `b` vzadu uprostřed (široký), `c` u levé stěny (malý),
  `d` vpředu (drobnost).

## Hlavní funkce

| Funkce | Kde | Co dělá |
|---|---|---|
| `motiv()` | `obsah.py` | vybere motiv projektu |
| `casti_projektu()` | `obsah.py` | posbírá texty, podle kterých se pozná téma |
| `tema()`, `vzacnost()` | `vzhled.py` | spočítá, ke kterým kusům se projekt hodí |
| `navrhni()` | `vzhled.py` | sestaví návrh: na každé místo nejsilnější kus, barvy podle tématu |
| `vylepseni()` | `vzhled.py` | rozhodne, jestli se vás má zeptat |
| `over()` | `vzhled.py` | zkontroluje recept: jen kusy z katalogu a platné barvy |
| `zmena()` | `vzhled.py` | uloží vaši volbu (použít, odmítnout, vrátit) |
| `vzhledM()` | `plocha.js` | složí výsledný vzhled z motivu, receptu a loga |
| `vybaveni()`, `vybav()` | `plocha.js` | co už v místnosti stojí podle hotové práce |
| `postav()` | `plocha.js` | postaví celou scénu |

## Co se děje samo, bez ptaní

**Motiv** se určí v tomto pořadí: vaše volba (`motiv` v nastavení) → slova v názvu projektu → slova v popisu → typ
projektu → studio pro živý web, jinak kancelář. Kancelář dostane jednu ze šesti barev podle identifikátoru místnosti.

**Vybavení roste s prací.** Práce = počet sloučených PR, bez PR jedna osmina počtu commitů.

| Podmínka | Co přibude |
|---|---|
| práce začala | koberec, lampa, nástěnka |
| 1 hotová věc | hlavní kus (`a`), na zdi tabule se jménem |
| 3 | police, která se dál plní |
| 10 | druhý kus (`b`) |
| 30 | třetí kus (`c`) |
| běží dev | okno s výhledem a rostliny |
| živý web nebo provoz | cedule a světýlka |
| vydání nebo štítek verze | poháry |
| 30 dní bez práce a bez agenta | prach a pavučiny |

**Z vlastních souborů projektu:** logo se dá na tabuli a jeho výrazná barva tabuli a koberec obarví. Se zapnutým
`snimky_webu` visí vedle snímek živého webu.

## Kdy se to ptá

**Jak se pozná téma** (jednou za půl hodiny, jen na vašem počítači, bez AI): čte se název (váha 6), popis (4), úvod
README (2,5), nadpisy roadmapy a názvy dokumentů (0,7). Hledají se slova ze vzorů u jednotlivých kusů; opakování se
počítá tlumeně. Od 12 projektů se navíc oslabí slova, která má skoro každý.

Nad místností se objeví **zelená značka**, když:

1. **Claude uložil vlastní návrh** a ještě jste ho neodmítli, nebo
2. **obsah projektu ukazuje na jiný vzhled** a změna je dost zřetelná: buď by se vyměnily aspoň dva větší kusy, nebo
   jeden s opravdu výrazným tématem (skóre aspoň 9).

Po vašem rozhodnutí se z obsahu znovu zeptá, jen když se téma projektu výrazně změní (podobnost pod 0,62).

V okně návrhu můžete:

| Volba | Výsledek |
|---|---|
| Ukázat náhled | místnost se přestaví jen na zkoušku, se všemi kusy |
| Použít | návrh se uloží pro tuhle místnost |
| Teď ne | stejný návrh se znovu nenabídne |
| Upravit v Claude | otevře se Claude s předvyplněným zadáním; odešlete ho sami |

V panelu místnosti je po použití i **Vrátit původní**.

## Kdy vzniká vzhled podle konkrétní místnosti

| Způsob | Kdo ho skládá | Kdy se použije |
|---|---|---|
| motiv | aplikace sama | hned, bez ptaní |
| návrh z obsahu | aplikace podle slov v projektu | až po vašem „Použít“ |
| návrh od Claude | Claude po rozhovoru s vámi | až po vašem „Použít“ |

Claude nic nekreslí ani neprogramuje. Přečte popis projektu, vybere kusy z katalogu, zeptá se vás a po souhlasu recept
uloží příkazem:

```bash
python3 agent-rooms.py vzhled navrh <id-místnosti>
```

Pravidla a katalog vypíše:

```bash
python3 agent-rooms.py vzhled katalog
```

Recept smí obsahovat jen kusy `a` až `d`, barvy `tab`, `stena`, `stul` a `koberec`, typ podlahy, nápis (nejvýš 48 znaků)
a zdůvodnění. Cokoli jiného se zahodí, takže recept nemůže do stránky vnést kód.

## Jak přidat nový kus

Kresba patří do `agent_rooms/web/plocha.js` (`KUSY`), název, místo a hledaná slova do `agent_rooms/vzhled.py` (`KUSY`).
Zkouška hlídá, že oba katalogy souhlasí.
