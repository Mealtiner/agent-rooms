# Sběr dat

Formáty záznamů Claude Code, aplikace Claude a Codexu nejsou veřejné rozhraní. Po aktualizaci některého z nich může část
sběru přestat fungovat.

## Co se čte

| Zdroj | Co se z něj bere |
|---|---|
| `~/.claude/sessions/` | živá sezení: název, složka, jestli pracují |
| `~/.claude/projects/` | přepisy a běhy pomocných agentů: názvy nástrojů, jména souborů, popisy kroků, otázky, předané soubory, zprávy mezi sezeními |
| data sezení aplikace Claude | název, shrnutí, co po vás sezení chce (jen macOS) |
| `~/.codex/` | běžící úkoly Codexu: název, složka, počet kroků |
| `~/.claude/agents/`, `.claude/agents/` v projektech | jména a role agentů |
| repozitáře | README, roadmapa, názvy dokumentů, historie Gitu, logo |
| GitHub | otevřené a sloučené PR, kontroly, štítky |
| deníky z nastavení | zápisy s datem v nadpisu |

Konverzace, příkazy ani obsah souborů se nezobrazují. Co se maskuje a co ne, popisuje [README](../README.cs.md).

## Které projekty jsou na ploše

- repozitáře nalezené ve složkách `koreny`,
- projekty uvedené v `projekty`,
- složky, kde v posledním měsíci pracoval agent (vypíná `ze_sezeni`).

Vynechává se domovská složka, dočasné a skryté složky. Místnost má projekt s běžícím agentem, s něčím, co na vás čeká,
a deset naposledy rozpracovaných za posledních 30 dní. Do 3D se vejde deset, všechny jsou v seznamu.

## Stavy agentů

| Stav | Kdy |
|---|---|
| pracuje | sezení nebo běh právě něco dělá |
| čeká na vás | položil otázku, na kterou nemá odpověď |
| nejspíš stojí | 12 minut bez nového kroku; může jít i o dlouhý příkaz |
| odpočívá | definovaný agent, který zrovna neběží; sedí v klubovně |

Běh bez kroku déle než hodinu a bez ukončení se nepočítá.

## Co čeká na vás

| Druh | Odkud |
|---|---|
| Rozhodnout | PR, kterému prošly kontroly a nemá zapnuté automatické sloučení |
| Zkontrolovat | agent, který nejspíš stojí; spadlé kontroly na hlavní větvi |
| Odpovědět | otázka agenta; věc, kterou po vás chce skončené sezení (nejdéle 72 hodin) |
| Prohlédnout | soubor, který vám agent předal (nejdéle 72 hodin) |

## Stav krabice s PR

Spadlá kontrola nebo konflikt = červená, běžící kontroly = modrá, bez kontrol = šedá. Zelená: koncept, sloučí se samo,
čeká na správce nebo aktualizace knihovny. Oranžová: rozhodnout musíte vy. PR, jehož commity jsou celé v jiném otevřeném
PR, se k rozhodnutí nenabízí.
