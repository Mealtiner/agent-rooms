# Jak nasazuji: local → git → dev → živý

Popis toho, jak u mě putuje změna od mého počítače na živý web, co dělá automatika a umělá inteligence a kde musí být
člověk. Je anonymizovaný: bez názvů organizací, webů, serverů a lidí. Agent Rooms k němu nic nepotřebuje, je to jen
ukázka způsobu práce s AI agenty. Stav k prosinci 2026.

Kontakt: mealtiner@mealtiner.net

## Jedna věta

Hotový a ověřený úkol jde **sám** přes jeden pull request až na dev. **Na živý web ho pouští člověk.**

## Schéma

```mermaid
flowchart TD
    A["Zadání úkolu<br/>(člověk)"] --> B["Lokál: větev, úpravy, testy<br/>(AI)"]
    B --> C["Jeden pull request<br/>(AI)"]
    C --> D{"Automatické kontroly<br/>a kontrolní agent"}
    D -- neprošlo --> B
    D -- prošlo --> E["Sloučení do main<br/>(automatika)"]
    E --> F["Sestavení jednoho balíku<br/>(automatika)"]
    F --> G["Nasazení na dev a kontrola zdraví<br/>(automatika)"]
    G --> H{"Člověk si změnu<br/>prohlédne na dev"}
    H -- chci úpravu --> B
    H -- nasadit na živý --> I["Značka verze a podpis balíku<br/>(člověk)"]
    I --> J["Záloha a nasazení téhož balíku<br/>(člověk potvrzuje)"]
    J --> K["Živý web a sledování chyb"]

    classDef clovek fill:#fbe3b4,stroke:#e39a1c,color:#4a3203
    class A,H,I,J clovek
```

Žluté kroky dělá člověk.

## Vrstvy

| Vrstva | K čemu je | Jak se do ní dostane kód |
|---|---|---|
| **Lokál** | náhled při práci, změna je vidět hned po uložení; není to stupeň nasazení | pracovní kopie gitu |
| **Git** | jediná cesta ven; hlavní větev `main` je chráněná | větev → pull request → sloučení |
| **Dev** | zkušební web za přihlášením, neindexovaný | sám z `main` |
| **Živý** | to, co vidí lidé | jen na výslovný příkaz člověka |

Platí **lokál ≥ dev ≥ živý**: po sloučení se lokál vrátí na `main`, takže není nikdy starší než dev.

## Kdo co dělá

| Krok | Automatika nebo AI | Člověk |
|---|---|---|
| Zadat úkol | | ✔ |
| Větev, úpravy, ověření na lokálu | ✔ | |
| Testy, styl, statická analýza, zkouška databázových migrací tam a zpět | ✔ | |
| Commit, push, jeden pull request za úkol | ✔ | |
| Kontrola tajemství a zakázaných souborů (hooky) | ✔ | |
| Posouzení změny kontrolním agentem | ✔ | |
| Sloučení do `main` | ✔ (až projdou kontroly, AI ručně neslučuje) | |
| Sestavení balíku a jeho otisk | ✔ | |
| Nasazení na dev, kontrola zdraví, návrat při chybě | ✔ | |
| Prohlédnout změnu na dev | | ✔ |
| Příkaz „nasadit na živý“ | | ✔ |
| Značka verze, podpis balíku | | ✔ |
| Potvrzení nasazení na živý web (dvoufázové ověření) | | ✔ |
| Přístupy k serverům, hesla a klíče | | ✔ (AI k nim nemá přístup) |

## Pravidla, na kterých to stojí

1. **Jedna cesta.** Žádná změna přímo na serveru, ani „jen jeden řádek“.
2. **Jeden balík.** Sestaví se jednou. Na živý web jde tentýž soubor, který prošel devem.
3. **Kód nahoru, data dolů.** Vývojová vrstva si může stáhnout kopii dat z živého webu, opačně se data v provozu neposílají.
   Chybná data se opravují kódem (migrací nebo příkazem) stejnou cestou jako cokoli jiného.
4. **Žádný klíč od živého webu v pracovním prostředí.** AI ani vývojový počítač se k živé databázi nedostanou.
5. **AI dovede změnu na dev, na živý web ji pouští člověk.** Souhlas jiného agenta se za souhlas člověka nepočítá.
6. **Zrání na dev.** Před živým webem běží změna nějakou dobu na dev bez nových chyb.
7. **Upozornění nezdržují dev.** Když kontrola pustí změnu s podmínkami, člověk je dostane jako seznam, co ověřit před
   živým webem. Zamítnutí nebo neúplný výsledek změnu zastaví.

## Když se něco pokazí

- Neprojdou kontroly: oprava začíná znovu od commitu.
- Nasazení na dev selže nebo neprojde kontrola zdraví: vrátí se předchozí verze.
- Chyba na živém webu: návrat na předchozí verzi. Databáze se ze zálohy obnovuje jen po nevratné migraci.

## Co ještě není hotové

Popsaná cesta je cíl, který zavádím postupně:

- Automatický dev běží jen u projektů, které jsou v něm zapnuté. Jinde nasadí na dev AI skriptem daného projektu.
- U živého webu se brána, která sama ověřuje podpis a zálohu, teprve zavádí. Do té doby spouští nasazení člověk skriptem.
- Stahování dat z živého webu dnes spouští člověk a jde jen na lokál.
- Některé obsahové úpravy u vybraných webů jdou samostatnou cestou obsahových dávek, bez nové verze aplikace. I ty
  musí nejdřív projít devem a na živý web je pouští člověk.

## Projekty, které nejsou weby

Místní nástroje, agenti a skripty nemají dev ani živý web. Hotovou a ověřenou práci AI sama commitne, sloučí a nasadí.
Kontrola tajemství platí i tady.

Weby na WordPressu jdou jinak: automaticky se mění jen místní instalace a na živý web změnu přenáší člověk.
