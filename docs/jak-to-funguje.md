# Jak to funguje

Agent Rooms je malý program v Pythonu, který sbírá údaje z vašeho počítače, a stránka v prohlížeči, která je kreslí jako
3D kancelář. Nic neinstaluje, nemá databázi ani účet a do vašich projektů nezapisuje.

## Tok dat

```mermaid
flowchart LR
    A["Záznamy Claude Code a Codexu"] --> S
    B["Repozitáře a jejich popisy"] --> S
    C["GitHub přes gh"] --> S
    S["sber.py"] --> D["plocha-data.js<br/>v datové složce"]
    D --> W["server.py<br/>jen 127.0.0.1"]
    W --> P["stránka: plocha.js"]
    P -- "žádost o sběr, volba vzhledu" --> W
```

1. Stránka každé 4 sekundy požádá server o nový sběr (když nemá fokus, zhruba třikrát méně často; skrytá vůbec).
2. **Rychlý sběr** přečte živá sezení a běhy agentů a složí `plocha-data.js`.
3. **Pomalé zdroje** se obnovují na pozadí do mezipaměti, každý v jiném rytmu: výstupy a zprávy po 25 s, GitHub po
   90 s, projekty a agenti po 5 min, téma místností po 30 min, loga a snímky po hodině.
4. Stránka si hotový soubor načte a překreslí jen to, co se změnilo. Agent, který přešel do jiné místnosti, se přenese
   paprskem.

Selže-li jeden zdroj, ostatní běží dál a v panelu „Data“ je vidět, co se nenačetlo.

## Soubory programu

| Soubor | Úkol |
|---|---|
| `agent-rooms.py`, `agent_rooms/__main__.py` | příkazová řádka |
| `server.py` | místní server, klíč, tři požadavky: sběr, vzhled, ukázat soubor |
| `sber.py` | složí data pro stránku |
| `zaznamy.py` | čte záznamy agentů |
| `projekty.py` | hledá projekty a přiřazuje k nim cesty |
| `github.py` | pull requesty, kontroly, vydání |
| `agenti.py` | definice agentů a jejich deníky |
| `obsah.py`, `vzhled.py` | motivy, téma, návrhy vzhledu, loga |
| `nastaveni.py`, `pomucky.py` | cesty, nastavení, čtení a zápis, maskování |
| `ukazka.py` | vymyšlená data pro `--ukazka` |
| `web/index.html`, `web/plocha.js` | stránka |
| `web/three-plocha.js` | převzatá knihovna three.js |

## Kam se co ukládá

Vše je v datové složce: na macOS `~/Library/Application Support/agent-rooms`, na Linuxu `~/.local/share/agent-rooms`.
Jinou zadáte proměnnou `AGENT_ROOMS_DATA`.

| Položka | Obsah |
|---|---|
| `nastaveni.json` | vaše volby |
| `plocha-data.js`, `plocha-deniky.js`, `plocha-obrazky.js` | data pro stránku |
| `mezipamet/` | mezivýsledky pomalých zdrojů |
| `vzhled/` | uložené a navržené vzhledy místností |

Odložené a vyřízené úkoly, skrytá jména a podobné volby si pamatuje prohlížeč. Datovou složku můžete kdykoli smazat,
přijdete jen o nastavení a zvolené vzhledy.

## Zabezpečení

Server poslouchá jen na `127.0.0.1`. Při každém spuštění vytvoří klíč, bez kterého nic nevydá, kontroluje hlavičky
`Host` a `Origin` a stránka má přísnou bezpečnostní politiku: nic nenačítá z internetu. Soubory, které vypadají jako
tajemství, se nečtou a `git` se v cizích složkách spouští tak, aby jejich nastavení nemohlo spustit program.
