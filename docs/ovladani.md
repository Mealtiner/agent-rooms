# Plocha a ovládání

## Spuštění

```bash
python3 agent-rooms.py
```

| Volba | Význam |
|---|---|
| `--ukazka` (`--demo`) | vymyšlená data |
| `--port 8765` | port na 127.0.0.1; `0` = volný |
| `--bez-okna` | neotevírat prohlížeč, jen vypsat adresu |
| `--version` | verze |

## Co vidíte

| Prvek | Význam |
|---|---|
| místnost | projekt; zhasnutá = teď v ní nikdo nepracuje |
| postava u stolu | běžící agent |
| krabice | otevřený pull request |
| obálka | soubor pro vás |
| oranžový vykřičník a rám | čeká na vaše rozhodnutí |
| červený rám | něco selhalo nebo stojí |
| zelená značka | návrh nového vzhledu |
| komunikátor vpravo nahoře | seznam všeho, co na vás čeká |
| knihovna „Deníky“ | deníky agentů z nastavení |
| nástěnka vlevo | předávky úkolů a zprávy mezi sezeními |

## Ovládání

- Kolečko přibližuje, tažení otáčí, pravé tlačítko posouvá.
- Kliknutí na agenta otevře kartu, na místnost ji přiblíží, na krabici ji rozbalí.
- `⌘K` nebo `Ctrl+K` hledá agenta, projekt nebo PR. `Esc` zavírá.
- „Seznam“ ukáže všechny projekty v tabulce.
- U úkolu: **Odložit** ho schová do zítřejšího rána, **Vyřízeno** dotaz smaže, dokud se agent nezeptá znovu.

Krajina kolem místností mění denní dobu a roční období podle hodin počítače. Dá se skrýt.

Plocha jen čte. Nic nespouští, neslučuje ani nenasazuje; rozhoduje se v sezení nebo na GitHubu.
