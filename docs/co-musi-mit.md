# Co musí mít agenti, projekty a skilly, aby je plocha přečetla

Nic se nikam neregistruje. Stačí, aby věci ležely na správném místě a měly tvar popsaný níže.

## Zkráceně

| Co | Nutné minimum |
|---|---|
| agent | soubor `.md` v `~/.claude/agents/` nebo `<projekt>/.claude/agents/` s hlavičkou a řádkem `name:` |
| projekt | repozitář Git ve složce z `koreny`, nebo zápis v `projekty`, nebo nedávná práce agenta v té složce |
| skill | nic; skilly se nenačítají, ukáže se jen jejich název, když je agent použije |

## Agent

### Minimum

```markdown
---
name: Tester - hlídá testy
description: Pouští zkoušky a hlásí, co spadlo.
---

Pokyny pro agenta…
```

- Hlavička začíná **hned na prvním řádku** a je mezi dvěma `---`.
- `name` je povinné a na **jednom řádku**. Tvar `Jméno - role` (pomlčka s mezerami) se rozdělí na jméno a roli.
- Bez role v názvu se jako role vezme první věta z `description`.
- `description` pište taky na jeden řádek. Víceřádkový zápis (`>` nebo `|`) se nepřečte.
- Dlouhé jméno se zkrátí na 34 znaků, role na 80.

### Kdy se agent ukáže

| Stav | Kde |
|---|---|
| má definici a neběží | sedí v klubovně (vejde se jich 20, nejnedávněji aktivní mají přednost) |
| běží jako pomocný agent sezení | v místnosti projektu; typ běhu se musí **přesně shodovat** s `name` |
| běží bez definice | jako „Pomocník“ |
| hlavní sezení Claude | postava s názvem sezení; definici nepotřebuje |
| úkol v Codexu | postava, jen dokud úkol běží |

Definice agentů jiných nástrojů než Claude Code se nečtou.

### Vzhled a deník (volitelné)

V `nastaveni.json` pod jménem agenta (první slovo jména pro `postavy`):

```json
{
  "postavy": {"Tester": {"triko": "#2f6da8", "vlasy": "#3a2a20", "bryle": true}},
  "deniky": {"Tester": "~/projekty/eshop/denik-testera.md"}
}
```

Deník je soubor `.md`. Zápis se pozná podle nadpisu `##` nebo `###` s datem a musí mít pod sebou text:

```markdown
## 2026-01-15 Zkoušky košíku

Doplněno 12 zkoušek.
```

Datum může být `2026-01-15` nebo `15. 1. 2026`. Ukáže se posledních 8 zápisů.

## Projekt

### Jak se dostane na plochu

Stačí jedna z cest:

1. **složka z `koreny`** – musí v ní být `.git` jako složka (nejvýš 3 úrovně hluboko, mění `hloubka`);
2. **zápis v `projekty`** – libovolná složka;
3. **práce agenta** v posledním měsíci (volba `ze_sezeni`).

Domovská složka, dočasné a skryté složky se jako projekt neberou.

### Kdy dostane místnost

Když v něm běží agent, něco na vás čeká, je tam soubor pro vás, nebo patří mezi deset naposledy commitovaných za 30 dní.
Projekt bez Gitu má místnost jen z prvních tří důvodů.

### Co zlepší jeho místnost (nic z toho není povinné)

| Co v projektu je | K čemu to je |
|---|---|
| `README.md` | první obyčejná věta je popis; z popisu a úvodu se pozná téma |
| `ROADMAP.md` nebo `ROADMAPA.md` | nadpisy pomáhají určit téma |
| soubory v `docs/`, `content/`, `obsah/` | jejich názvy pomáhají určit téma |
| logo (`logo` v názvu `.svg` nebo `.png`, nebo favicon) | visí na tabuli a obarví ji |
| vzdálené úložiště na GitHubu a přihlášené `gh` | pull requesty, kontroly, vydání |
| commity, štítky verzí | vybavení místnosti a poháry |
| `.agent-room.json` | vlastní údaje o projektu |

Logo se hledá v kořeni, `public/`, `static/`, `assets/` a totéž pod `web/`, `app/` a `docs/`. Musí mít 200 B až 400 kB,
SVG nejvýš 120 kB a bez skriptů; bílé varianty se přeskakují.

### `.agent-room.json`

```json
{
  "nazev": "E-shop",
  "popis": "Prodej kávy",
  "typ": "web",
  "stav": "aktivni",
  "motiv": "obchod",
  "dev": "dev.example.org",
  "zivy": "example.org"
}
```

`motiv` je jeden z: `skola`, `veda`, `laborator`, `larp`, `urad`, `spolek`, `obchod`, `dilna`, `tiskarna`, `studio`,
`stavba`, `kancelar`. Vyplněné `dev` a `zivy` přidají do místnosti okno a cedule.

## Skilly

Plocha skilly **nečte ani nevypisuje**. Když si agent skill načte, v jeho krocích se objeví „načítá postup <název>“.
Skillu proto stačí to, co po něm chce nástroj, který ho používá.

## Když něco chybí

- Panel „Data“ nahoře ukáže, který zdroj se nepodařilo načíst.
- Nový projekt nebo agent se ukáže do 5 minut.
- Soubory, jejichž cesta vypadá jako tajemství, se nečtou. Agent nebo deník uložený v takové složce se neukáže.
- Po změně `nastaveni.json` aplikaci spusťte znovu.
