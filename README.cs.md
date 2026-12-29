# Agent Rooms

[English](README.md)

3D kancelář na vašem počítači, která ukazuje, co právě dělají vaši AI agenti. Projekt je místnost, běžící agent je postava v ní, otevřený pull request je krabice na podlaze. Ve 3D je nejvýš deset místností, ostatní jsou v seznamu.

![Ukázka s vymyšlenými projekty](docs/demo.jpg)

Čte místní záznamy **Claude Code** (a aplikace Claude pro počítač) a **Codexu**, historii Gitu vašich projektů a, když ho používáte, i nástroj GitHub CLI. Jen se dívá: nespouští agenty, neslučuje, nenasazuje ani nemění vaše projekty.

## Vyzkoušení

Potřebujete Python 3.9 nebo novější na macOS nebo Linuxu, Git a současný prohlížeč. Žádné balíčky se neinstalují.

```bash
git clone https://github.com/Mealtiner/agent-rooms.git
```

```bash
cd agent-rooms && python3 agent-rooms.py --ukazka
```

Ukázka má vymyšlená data a vaše záznamy ani projekty nečte. Bez `--ukazka` uvidíte vlastní agenty.

## Co na ploše je

- **Místnosti, které rostou.** Vybavení přibývá s prací: sloučené PR nebo commity plní police, vydání a štítky verzí přidávají poháry, měsíc bez práce přinese prach.
- **Místnosti podle obsahu.** Aplikace přečte popis, README, roadmapu a názvy dokumentů projektu, místně pozná téma a navrhne vybavení a barvy. Návrh ohlásí zelená značka, prohlédnete si ho a rozhodnete.
- **Návrh od Clauda.** Ze značky otevřete aplikaci Claude pro počítač s předvyplněným zadáním. Claude složí místnost ze 78 kusů v katalogu a vy ji potvrdíte. Nic se neodešle, dokud to neodešlete sami.
- **Co na vás čeká.** Komunikátor ukazuje dotazy agentů, PR připravené ke sloučení, spadlé kontroly, agenty, kteří nejspíš stojí, a soubory, které vám agenti předali.

## Soukromí

- Aplikace nemá telemetrii ani účet. Co nasbírá, ukládá do své datové složky na vašem počítači.
- Z přepisů bere název nástroje, jméno souboru, krátký popis, který agent napsal k příkazu nebo dílčímu úkolu, a cesty, podle kterých pozná projekt. Konverzace, příkazy ani obsah souborů neukazuje.
- Některý text od vás nebo od agentů ale ukazuje: otázky, které vám agenti kladou, shrnutí nebo první řádek zpráv mezi sezeními, popisky předaných souborů, názvy sezení a shrnutí z aplikace Claude, názvy pull requestů a deníky agentů, které zapíšete do nastavení.
- E-maily, telefony, IP adresy a běžné tvary tokenů se maskují v popisech, otázkách, zprávách, shrnutích, názvech PR a denících. Názvy sezení, jména souborů a cesty se nemaskují. Maskování je pojistka, ne záruka, proto si snímek obrazovky před sdílením prohlédněte.
- Soubory, jejichž cesta vypadá jako tajemství (`.env`, `.pem`, `.key`, složky s přístupy SSH a cloudů, `credentials`, `secrets`), se nečtou.
- Do sítě jdou čtecí dotazy na GitHub přes `gh`, a to na repozitáře nalezených projektů (vypnete `"github": false`), a jen se zapnutým `snimky_webu` i načtení vašich živých webů v Chromu bez okna.
- Stránka běží jen na `127.0.0.1` a potřebuje klíč, který vzniká při každém spuštění. Klíč se prohlížeči předává v adrese, na počítači sdíleném s dalšími uživateli s tím počítejte.

## Nastavení

```bash
python3 agent-rooms.py nastaveni
```

Příkaz založí `nastaveni.json` a vypíše jeho cestu. Po změně aplikaci spusťte znovu.

| Klíč | Význam |
|---|---|
| `koreny` | složky, ve kterých se hledají repozitáře |
| `hloubka` | kolik úrovní se prohledá (3) |
| `ze_sezeni` | ukázat i projekty, kde v posledním měsíci pracoval agent (zapnuto) |
| `vynechat` | složky, které nedostanou místnost; agenti, kteří v nich pracují, se dál ukazují pod „Mimo projekty“ |
| `zakazane` | další části cest, jejichž soubory se nikdy nečtou |
| `projekty` | cesta → `nazev`, `popis`, `typ`, `stav`, `motiv`, `dev`, `zivy` |
| `github`, `github_ucty` | dotazy na GitHub; vlastník repozitáře → účet v `gh` |
| `deniky` | jméno agenta → deník v Markdownu do knihovny |
| `postavy` | jméno agenta → vzhled, třeba `{"triko": "#2f6da8", "vlasy": "#3a2a20", "bryle": true}` |
| `poloha` | `[šířka, délka]` pro východ a západ slunce |
| `snimky_webu` | jednou za týden snímek živého webu na zeď (vypnuto; macOS s Chromem) |

Stejné údaje jako `projekty` může mít projekt ve vlastním souboru `.agent-room.json`; vaše nastavení má přednost.

## Dokumentace

Podrobnější popis, jak co funguje, je ve složce [docs](docs/README.md).

## Meze

- Formáty záznamů Claude Code a Codexu nejsou veřejné rozhraní a mohou se změnit s každou verzí. Zdroj pak přestane fungovat, dokud se aplikace neupraví.
- „Nejspíš stojí“ znamená 12 minut bez nového kroku. Může jít i o dlouhý příkaz.
- Otevření sezení z karty agenta potřebuje aplikaci Claude pro počítač.
- Windows nejsou podporované.

## Přispívání

Viz [CONTRIBUTING.md](CONTRIBUTING.md). Bezpečnostní chyby hlaste podle [SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE). Převzaté části jsou v [THIRD-PARTY.md](THIRD-PARTY.md). Názvy Claude, ChatGPT, Codex a GitHub jsou ochranné známky svých vlastníků a projekt s nimi není spojený.
