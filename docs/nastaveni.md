# Nastavení

```bash
python3 agent-rooms.py nastaveni
```

Příkaz založí `nastaveni.json` s výchozími hodnotami a vypíše jeho cestu. Po změně aplikaci spusťte znovu.
Bez nastavení funguje také: projekty pozná z nedávné práce agentů.

## Příklad

```json
{
  "koreny": ["~/projekty"],
  "vynechat": ["~/projekty/soukrome"],
  "projekty": {
    "~/projekty/eshop": {"nazev": "E-shop", "typ": "web", "zivy": "example.org", "motiv": "obchod"}
  },
  "github_ucty": {"nazev-organizace": "ucet-v-gh"},
  "deniky": {"Tester": "~/projekty/eshop/denik-testera.md"},
  "postavy": {"Tester": {"triko": "#2f6da8", "vlasy": "#3a2a20", "bryle": true}},
  "poloha": [50.0, 15.0]
}
```

## Volby

| Klíč | Výchozí | Význam |
|---|---|---|
| `koreny` | prázdné | složky, ve kterých se hledají repozitáře |
| `hloubka` | 3 | kolik úrovní se pod nimi prohledá |
| `ze_sezeni` | zapnuto | přidat projekty, kde nedávno pracoval agent |
| `vynechat` | prázdné | složky, které nedostanou místnost |
| `zakazane` | prázdné | další části cest, jejichž soubory se nečtou |
| `projekty` | prázdné | údaje o projektu podle cesty |
| `github` | zapnuto | dotazy na PR a kontroly přes `gh` |
| `github_ucty` | prázdné | vlastník repozitáře → přihlášený účet `gh` |
| `deniky` | prázdné | jméno agenta → soubor `.md` |
| `postavy` | prázdné | jméno agenta → vzhled: `triko`, `vlasy`, `kalhoty` (barvy), `zena`, `vousy`, `bryle`, `kratky`, `klobouk` |
| `poloha` | odhad | `[šířka, délka]` pro východ a západ slunce |
| `snimky_webu` | vypnuto | jednou za týden snímek živého webu (macOS s Chromem) |

## Údaje o projektu

`nazev`, `popis`, `typ` (`web`, `aplikace`, `nastroj`, `balik`, `publikace`, `agenda`), `stav` (`aktivni` a `udrzba`
znamenají provoz), `motiv`, `dev` a `zivy` (adresy). Stejné údaje může mít projekt v souboru `.agent-room.json`;
vaše nastavení má přednost.
