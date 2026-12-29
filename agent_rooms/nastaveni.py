"""Cesty a nastavení. Všechno osobní patří do nastaveni.json v datové složce, nikdy do kódu."""
import json
import os
import pathlib
import sys

DOMOV = pathlib.Path(os.environ.get('AGENT_ROOMS_DOMOV') or pathlib.Path.home())
MAC = sys.platform == 'darwin'


def vychozi_data():
    if MAC:
        return DOMOV / 'Library/Application Support/agent-rooms'
    return pathlib.Path(os.environ.get('XDG_DATA_HOME') or DOMOV / '.local/share') / 'agent-rooms'


DATA = pathlib.Path(os.environ.get('AGENT_ROOMS_DATA') or vychozi_data()).expanduser()
MEZI = DATA / 'mezipamet'
WEB = pathlib.Path(__file__).resolve().parent / 'web'
CLAUDE = DOMOV / '.claude'
CODEX = DOMOV / '.codex'
SEZENI_APP = DOMOV / 'Library/Application Support/Claude/claude-code-sessions'

VYCHOZI = {
    'koreny': [],               # složky, ve kterých se hledají repozitáře
    'hloubka': 3,               # kolik úrovní pod kořenem se hledá
    'ze_sezeni': True,          # přidat i projekty, ve kterých v posledním měsíci pracoval Claude nebo Codex
    'vynechat': [],             # složky, které se na ploše neukážou a nečtou
    'zakazane': [],             # další části cest, které se nikdy nečtou
    'projekty': {},             # cesta → {nazev, popis, typ, stav, motiv, dev, zivy}
    'github': True,             # dotazy na PR a CI přes gh
    'github_ucty': {},          # vlastník repozitáře → přihlášený účet gh
    'deniky': {},               # jméno agenta → soubor .md s deníkem
    'postavy': {},              # jméno agenta → {triko, vlasy, kalhoty, zena, vousy, bryle, kratky, klobouk}
    'poloha': None,             # [šířka, délka] pro východ a západ slunce; None = odhad z časového pásma
    'snimky_webu': False,       # jednou za týden vyfotit úvodní stránku živých webů (jen macOS s Chromem)
}


def nacti():
    """Výchozí hodnoty přebité souborem nastaveni.json. Klíče se špatným typem se přeskočí."""
    ven = dict(VYCHOZI)
    try:
        d = json.loads((DATA / 'nastaveni.json').read_text('utf-8'))
    except FileNotFoundError:
        return ven
    except (OSError, ValueError) as e:
        print(f'agent-rooms: nastaveni.json nejde přečíst ({e}), platí výchozí hodnoty', file=sys.stderr)
        return ven
    for k, v in (d if isinstance(d, dict) else {}).items():
        if k in VYCHOZI and (VYCHOZI[k] is None or type(v) is type(VYCHOZI[k])):
            ven[k] = v
    return ven


N = nacti()
