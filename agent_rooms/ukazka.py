"""Vymyšlená data pro --ukazka. Projekty, lidé i čísla jsou smyšlené."""
import time

from . import vzhled
from .obsah import motiv
from .pomucky import js, trva

ZACATEK = time.time()
VOLBY = {}                  # místnost → použitý nebo odmítnutý návrh vzhledu, jen do konce běhu
PROJEKTY = [
    # id, název, popis, hotových PR, vydání, typ, živý web, dní od práce
    ('kavarna', 'Kavárna U Mlýna', 'E-shop s kávou, objednávky a sklad', 64, 6, 'web', True, 0),
    ('hvezdarna', 'Hvězdárna', 'Věda pro veřejnost: hvězdy, výzkum a pozorování', 22, 2, 'web', True, 0),
    ('ucebnice', 'Učebnice matematiky', 'Výuka pro školy, písemky a testy', 12, 1, 'web', False, 1),
    ('pomocnik', 'Pomocník', 'AI agent pro automatizaci hlášení', 38, 21, 'nastroj', False, 0),
    ('drak', 'Dračí stezka', 'Hra pro hrdiny, bitvy a poklad', 5, 0, 'aplikace', False, 2),
    ('faktury', 'Faktury', 'Účetnictví a výkazy pro živnostníky', 9, 3, 'aplikace', False, 45),
    ('zahrada', 'Zahradní deník', 'Zápisky ze zahrady a stromy', 0, 0, 'web', False, 3),
]
AGENTI = [('tester', 'Tester', 'hlídá testy'), ('korektor', 'Korektor', 'čte texty'), ('grafik', 'Grafik', 'kreslí ikony'),
          ('spravce', 'Správce', 'vydává verze'),
          ('resersnik', 'Rešeršník', 'hledá zdroje'), ('prekladatel', 'Překladatel', 'překládá rozhraní')]


def data(ted):
    kroky = [['ok', 'čte README.md'], ['ok', 'upravuje kosik.py'], ['ne', 'spouští testy'], ['ok', 'upravuje test_kosik.py'],
             ['bezi', 'spouští testy']]

    def clovek(i, j, r, pid, s, minut, u, ai='claude', **k):
        return dict({'id': i, 'j': j, 'k': '', 'r': r, 's': s, 'od': ZACATEK - minut * 60, 'krok': ted, 'u': u, 'ai': ai,
                     'm': 'Opus' if ai == 'claude' else 'GPT', 'zadal': 'vy',
                     'kroky': kroky[:2 + int(ted / 9) % 4], 'pid': pid, 'url': ''}, **k)
    lide = [clovek('a1', 'Košík', 'řídicí sezení Claude', 'kavarna', 'pr', 14, 'Oprava součtu v košíku', sez=1),
            clovek('a2', 'Tester', 'hlídá testy', 'kavarna', 'pr', 6, 'Doplnit testy slev', k='tester'),
            clovek('a3', 'Mapa hvězd', 'řídicí sezení Claude', 'hvezdarna', 'ce', 31, 'Mapa letní oblohy', sez=1,
                   du='Má mapa ukazovat i planety?'),
            clovek('a4', 'Hlášení', 'úkol v ChatGPT (Codex)', 'pomocnik', 'pr', 3, 'Zrychlit denní hlášení', 'chatgpt', sez=1)]
    pr = {'kavarna': [('41', 'Slevové kódy', 'clovek', 'Kontroly prošly a automatické sloučení není zapnuté.'),
                      ('42', 'Rychlejší hledání', 'bezi', 'Kontroly ještě běží.')],
          'pomocnik': [('108', 'Nový formát hlášení', 'chyba', 'Spadlo: testy')],
          'hvezdarna': [('17', 'Kalendář akcí', 'ok', 'Prošlo, sloučí se samo.')]}
    ukoly = [{'t': 'Rozhodnout', 'n': 'Sloučit PR 41: Slevové kódy', 'p': 'Kavárna U Mlýna · otevřeno 5 h', 'pid': 'kavarna',
              'pr': 'ukazka/kavarna#41', 'url': '', 'jak': 'GitHub', 'k': 'pr:41'},
             {'t': 'Odpovědět', 'n': 'Má mapa ukazovat i planety?', 'p': 'ptá se sezení Mapa hvězd', 'pid': 'hvezdarna', 'url': '',
              'jak': '', 'k': 'otazka:a3'}]
    mistnosti, skore = [], {}
    for i, n, popis, hotovo, vydani, typ, zivy, dni in PROJEKTY:
        p = {'nazev': n, 'popis': popis, 'typ': typ, 'zivy': 'example.org' if zivy else ''}
        casti, m = [(6, n), (4, popis)], motiv(p)
        skore[i] = vzhled.tema(casti)
        r, proc = vzhled.navrhni(skore[i], casti, m)
        l_ = [x for x in lide if x['pid'] == i]
        mistnosti.append({
            'id': i, 'n': n, 'org': 'ukázka', 'motiv': m, 'cesta_slozky': f'/ukazka/{i}', 'l': l_, 'vy': [], 'jiny': False, 'gh': '',
            'kd': ted - dni * 86400,
            'kdy': 'dnes' if not dni else f'před {trva(dni * 86400)}', 'vz': r if VOLBY.get(i) == 'pouzit' else None, 'vzz': '',
            'kusy': {k: vzhled.KATALOG[x]['n'] for k, x in vzhled.vychozi(m).items()},
            'lv': None if i in VOLBY else vzhled.vylepseni(i, m, {'skore': skore[i], 'recept': r, 'proc': proc}, {}, {}),
            'pr': [{'repo': 'ukazka/' + i, 'c': c, 'n': t, 'url': '', 's': s, 'proc': d, 'd': '5 h', 'ucet': '', 'zmena': ted} for c, t, s,
                   d in pr.get(i, [])],
            'v': {'zacalo': True, 'prace': hotovo, 'z': 'PR', 'pr': hotovo, 'commitu': hotovo * 8, 'dev': zivy, 'zivy': zivy,
                  'web': typ == 'web', 'vydani': vydani, 'dni': dni},
            'vaha': 1000 * bool(l_) + 100 - dni})
    vzkazy = [{'a': 'Košík', 'b': 'Tester', 'x': 'Doplnit testy slev', 'kdy': ZACATEK - 360, 'typ': 'predavka', 'pid': 'kavarna',
               'stav': 'běží', 'cas': 'před chvílí'}]
    nove = [{'z': 'ok', 'n': 'Sloučeno: Tmavý režim', 'p': 'ukazka/kavarna · PR 40', 'kdy': ZACATEK - 7200, 'pid': 'kavarna', 'url': '',
             'cas': 'dnes'}]
    klub = [{'id': 'volno:' + k, 'j': j, 'k': k, 'r': r, 'kdy': 0, 'naposledy': 'včera v 16.20'} for k, j, r in AGENTI if k != 'tester']
    return {'verze': 1, 'cas': ted, 'mistnosti': mistnosti, 'nezarazene': [], 'nezarazene_vy': [], 'klub': klub, 'ukoly': ukoly,
            'jinde': [], 'prikaz': vzhled.PRIKAZ,
            'postavy': {}, 'poloha': None, 'obrazky': 0, 'vzkazy': vzkazy, 'nove': nove,
            'zdroje': [{'n': 'Ukázková data', 'ok': True, 't': ted, 'p': 'vymyšlená'}], 'deniky': int(ZACATEK)}


def soubory():
    ted = time.time()
    denik = [{'k': 'tester', 'j': 'Tester', 'r': 'hlídá testy', 'c': '', 'n': 1, 'v': 1, 'p': '1. 1. 2026',
              'z': [['1. 1. 2026: testy košíku', 'Doplněno **12 testů**. Součet se slevou se zaokrouhluje správně.']]}]
    return {'plocha-data.js': js('PLOCHA_DATA', data(ted)), 'plocha-deniky.js': js('PLOCHA_DENIKY', denik),
            'plocha-obrazky.js': js('PLOCHA_OBRAZKY', {})}


def zvol(d):
    if d.get('akce') == 'vratit':
        VOLBY.pop(d.get('id'), None)
    elif d.get('akce') in ('pouzit', 'odmitnout') and d.get('id') in {p[0] for p in PROJEKTY}:
        VOLBY[d['id']] = d['akce']
