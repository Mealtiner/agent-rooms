# Cesta změny: lokál → git → dev → živý

Obecný postup pro práci na webu nebo aplikaci s AI agenty: co dělá automatika a umělá inteligence a kde musí být člověk.
Není vázaný na konkrétní hosting ani nástroje. Agent Rooms k němu nic nepotřebuje.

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

## Jak to zavádět

Nemusí být všechno hned. Rozumné pořadí:

1. chráněná větev `main`, pull requesty a automatické zkoušky;
2. kontrola tajemství před každým commitem a odesláním;
3. automatický dev z `main` s kontrolou zdraví a návratem na předchozí verzi;
4. podepsaný balík, záloha a potvrzení člověkem před živým webem.

Dokud některý krok automatický není, dělá ho AI skriptem (jen po dev) nebo člověk (cokoli na živém webu).

## Projekty, které nejsou weby

Místní nástroje a skripty nemají dev ani živý web. Hotovou a ověřenou práci může AI sama sloučit; kontrola tajemství
platí i tady. Kde nejde nasazovat z gitu (typicky redakční systémy spravované přes administraci), mění automatika jen
místní instalaci a na živý web změnu přenáší člověk.
