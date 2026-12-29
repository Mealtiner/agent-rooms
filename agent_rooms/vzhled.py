"""Vzhled místností podle skutečného obsahu projektu.

Recept místnosti = které hotové kusy v ní stojí, barvy a krátký nápis. Kusy kreslí web/plocha.js (KUSY, MOTIV), tady je jejich katalog.
Téma se pozná místně podle slov v popisu projektu, README, roadmapě a názvech dokumentů; nikam se nic neposílá.
Lepší návrh může napsat Claude: uloží ho příkazem `vzhled navrh <id>` a člověk ho na ploše potvrdí.
"""
import json
import math
import pathlib
import re
import shlex
import sys
import time

from .nastaveni import DATA
from .pomucky import zapis

RECEPTY = DATA / 'vzhled'
PRIKAZ = f'{shlex.quote(sys.executable)} {shlex.quote(str(pathlib.Path(__file__).resolve().parent.parent / "agent-rooms.py"))} vzhled'
MISTA = {'a': 'vlevo vzadu, vysoký kus', 'b': 'vzadu uprostřed, široký a nízký', 'c': 'u levé stěny, malý', 'd': 'vlevo vpředu, drobnost'}
PODLAHY = ('prkna', 'dlazba', 'koberec', 'beton', 'kamen')
# kus: (název, místo, slova, podle kterých se k projektu hodí)
KUSY = {
    'skola-a': ('skříňka s glóbem', 'a', r'škol|zeměpis|žák|gymnázi'), 'skola-b': ('školní lavice', 'b', r'škol|výuk|žák|třída|učitel'),
    'skola-c': ('koš s mapami', 'c', r'škol|zeměpis|výuk'),
    'veda-a': ('hvězdářský dalekohled', 'a', r'věd|výzkum|hvězd|astronom'),
    'veda-b': ('laboratorní stůl', 'b', r'věd|chemi|laborato|výzkum|pokus'), 'veda-c': ('model molekuly', 'c', r'chemi|věd|fyzik'),
    'laborator-a': ('robot', 'a', r'\bai\b|umělá intel|robot|agent|asistent'),
    'laborator-b': ('ovládací pult', 'b', r'\bai\b|agent|engine|automatiz|řízení'),
    'laborator-c': ('svítící válec', 'c', r'\bai\b|model|engine'),
    'larp-a': ('stojan se štíty a meči', 'a', r'larp|bitv|rytíř|hrdin|meč'),
    'larp-b': ('truhla a sud', 'b', r'larp|poklad|hospod|středov'), 'larp-c': ('ohniště na noze', 'c', r'larp|bitv|oheň'),
    'urad-a': ('kartotéky', 'a', r'evidenc|rejstřík|spis|úřad|agend'),
    'urad-b': ('přepážka s razítky', 'b', r'žádost|úřad|spis|razítk|formulář'),
    'urad-c': ('trezor', 'c', r'smlouv|citliv|osobní údaj|trezor|archivac'),
    'spolek-a': ('stojany s vlajkami', 'a', r'spolek|\brad[ay]\b|kraj|partnerst|česk'),
    'spolek-b': ('jednací stůl', 'b', r'schůz|jednán|valn|členov|spolek|porad'),
    'spolek-c': ('volební urna', 'c', r'hlasov|volb|valn|stanov'),
    'obchod-a': ('regál se zbožím', 'a', r'e-?shop|zboží|obchod|prodej'),
    'obchod-b': ('pult s pokladnou', 'b', r'obchod|prodej|pokladn|objednáv'),
    'obchod-c': ('vozík s krabicemi', 'c', r'\bsklad(?!b)|zásilk|doprav|logisti'),
    'dilna-a': ('stěna s nářadím', 'a', r'nářadí|nástroj|plugin|díln'),
    'dilna-b': ('pracovní stůl', 'b', r'nástroj|plugin|balík|vývoj|modul'),
    'dilna-c': ('bedna s nářadím a kola', 'c', r'nářadí|automatiz|nástroj|údržb'),
    'tiskarna-a': ('tiskařský lis', 'a', r'tisk|publikac|brožur|sazb'),
    'tiskarna-b': ('balíky výtisků', 'b', r'tisk|brožur|publikac|leták|výroční'), 'tiskarna-c': ('role papíru', 'c', r'tisk|papír|plakát'),
    'studio-a': ('stojan s návrhem webu', 'a', r'grafik|webdesign|redesign|šablon|\bdesign'),
    'studio-b': ('komoda se vzorníky', 'b', r'grafik|barv|design|značk|brand'),
    'studio-c': ('koš s výkresy', 'c', r'variant|prototyp|grafik|výkres'),
    'stavba-a': ('míchačka', 'a', r'\bstaveb|\bstavb[aouy] (dom|budov)|konstrukc|beton|staveniš'),
    'stavba-b': ('rozestavěná zeď', 'b', r'\bstaveb|konstrukc|zděn|cihl'),
    'stavba-c': ('zábrana s helmou', 'c', r'bezpečnost práce|bozp|staveniš|konstrukc'),
    'kancelar-a': ('skříňka s tiskárnou', 'a', r'kancelář|administrativ'),
    'kancelar-b': ('pohovka', 'b', r'konzultac|poradenst|kouč|terapi'), 'kancelar-c': ('výdejník vody', 'c', r'kancelář'),
    'kufry': ('regál s kufry', 'a', r'kufr|cestov|zavazadl|výjezd'), 'dvere': ('kulaté dveře', 'a', r'pohádk|fantasy|kouzl|fairy'),
    'stendr': ('štendr s oblečením', 'a', r'oblečen|trič|merch|kostým|textil|mikin'),
    'lekarna': ('lékárnička', 'a', r'první pomoc|zdrav|zdravotn|resuscit|lékař'),
    'stan': ('stan', 'a', r'tábor|\bstan[ůyu]?\b|příměst|outdoor|kempin'),
    'repro': ('reproduktory a světla', 'a', r'koncert|event|\bakc[ei]\b|projektor|hudb|festival|moderát'),
    'dum': ('model domu', 'a', r'nemovit|makléř|realit|\bdům|\bbyt'),
    'skrin-server': ('serverová skříň', 'a', r'server|\bvps\b|hosting|databáz|záloh'),
    'strom': ('strom v květináči', 'a', r'přírod|lesn|ekolog|zahrad|\bles\b'),
    'flipchart': ('flipchart', 'a', r'workshop|školen|lektor|metodik|seminář'),
    'hodiny': ('stojací hodiny', 'a', r'rozvrh|termín|kalendář|histori|archiv|ročník'),
    'kavovar': ('kávovar', 'a', r'káv|kavár|espresso|pražírn'),
    'knihovna': ('knihovna se žebříkem', 'a', r'knihovn|knih|znalost|wiki|encyklop|legislativ'),
    'recepce': ('recepce se zvonkem', 'b', r'hotel|recepc|ubytov|host[ůé]|rezervac'),
    'testy': ('stůl s opravenými testy', 'b', r'písemk|test[ůy]?\b|zkoušk|hodnocen|otáz'),
    'mapa': ('stůl s mapou', 'b', r'\bmap[ayuě]\b|region|tras|území|mapov'),
    'kostky': ('stavebnice', 'b', r'modul|základ|komponent|stavebnic|framework'),
    'karty': ('vitrína s kartami', 'b', r'kartičk|\bkaret|\bkart[ay]\b|odznak|certifik|osvědčen'),
    'balici': ('balicí stůl', 'b', r'e-?shop|zásilk|expedic|objednáv|dodávk'),
    'grafy': ('panel s grafy', 'b', r'report|statist|výkaz|analýz|měřen|financ|rozpoč'),
    'schranky': ('poštovní schránky', 'b', r'pošt|e-?mail|schránk|datov[áé] (schrán|zpráv)|newsletter'),
    'mixpult': ('mixážní pult', 'b', r'hudb|zvuk|projektor|moderát|koncert|video'),
    'police-krabic': ('police s označenými krabicemi', 'b', r'\bsklad(?!b)|inventur|vybaven|zápůjčk|půjč'),
    'jeviste': ('malé pódium', 'b', r'divad|vystoup|soutěž|přehlídk|slavnost|ples|svatb'),
    'zavazadla': ('hromádka kufrů', 'c', r'kufr|cestov|výjezd|erasmus'),
    'mince': ('sloupky mincí', 'c', r'finance|účetn|dotac|rozpoč|faktur|cenov|mzd'),
    'zamek': ('visací zámek a klíče', 'c', r'klíč|bezpečnost|tajemstv|hesl|přihlašov|oprávněn'),
    'obalka': ('velká obálka', 'c', r'pošt|e-?mail|zpráv|pozvánk|newsletter'),
    'lupa': ('lupa na stojanu', 'c', r'audit|kontrola|vyhledáv|monitoring|dohled'),
    'medaile': ('stupně vítězů', 'c', r'soutěž|ocenění|certifik|odznak|cen[ay] za'),
    'ctecka': ('čtečka kódů', 'c', r'\bqr\b|skenov|odbaven|vstupenk|registrac'),
    'mikrofon': ('mikrofon', 'c', r'podcast|rozhlas|moderát|rozhovor|hlas\b'),
    'fotak': ('fotoaparát na stativu', 'c', r'fotogra|fotk|galeri|kamer'),
    'kompas': ('kompas na podstavci', 'c', r'průvodc|orientac|tras|výprav|turist'),
    'vahy': ('váhy', 'c', r'právn|legal|zákon|advokát|legislativ|stanov'),
    'batoh': ('batoh a karimatka', 'd', r'tábor|výprav|erasmus|turist|outdoor|děti|mládež'),
    'balik': ('balík', 'd', r'zásilk|e-?shop|balík|plugin'), 'knihy': ('hromádka knih', 'd', r'knih|studi|publikac|znalost|příručk'),
    'mic': ('míč', 'd', r'sport|hřišt|děti|kroužk|volnočas'), 'vysavac': ('robotický vysavač', 'd', r'automatiz|úklid|agent|robot|údržb'),
    'kbelik': ('kbelík s barvou', 'd', r'grafik|design|barv|malb'), 'noviny': ('stojan na noviny', 'd',
            r'magazín|článk|novin|zpráv|aktualit'),
}
KATALOG = {k: {'n': n, 'misto': m} for k, (n, m, _) in KUSY.items()}
VZORY = {k: re.compile(v) for k, (_, _, v) in KUSY.items()}
BARVY = {'skola': ('#24503f', ['#3f7353', '#e4cfa2', '#3f7353'], 'prkna'),
         'veda': ('#2c3e66', ['#2c3e66', '#8fa8cf', '#2c3e66'], 'dlazba'),
         'laborator': ('#1d2b44', ['#233252', '#5ab4ff', '#233252'], 'dlazba'),
         'larp': ('#5a2230', ['#7a1f2b', '#d9a441', '#7a1f2b'], 'kamen'), 'urad': ('#3c5a4a', ['#3c5a4a', '#c9b98c', '#3c5a4a'], 'prkna'),
         'spolek': ('#1f5f8b', ['#1f5f8b', '#f0e4cc', '#d9772e'], 'prkna'),
         'obchod': ('#a8442f', ['#a8442f', '#f3e6c4', '#a8442f'], 'dlazba'),
         'dilna': ('#3f5872', ['#30373e', '#e0a92e', '#30373e'], 'beton'),
         'tiskarna': ('#7b3f2c', ['#7b3f2c', '#f0e4cc', '#2f6f73'], 'prkna'),
         'studio': ('#3d3f6b', ['#3d3f6b', '#f0a78f', '#f3e6c4'], 'prkna'),
         'stavba': ('#d08a1c', ['#8f8f8b', '#e58a1f', '#8f8f8b'], 'beton'),
         'kancelar': ('#4f6f8f', ['#4f6f8f', '#d5dee8', '#4f6f8f'], 'koberec')}
HEX = re.compile(r'#[0-9a-fA-F]{6}\Z')
ID = re.compile(r'[a-z0-9][a-z0-9._-]{0,119}\Z')
DOST = 4.0          # pod tímhle skóre není téma dost zřetelné na návrh
ZRETELNE = 9.0      # jediná změna stojí za návrh, jen když je téma opravdu výrazné
JINE = 0.62         # podobnost témat, pod kterou se obsah projektu považuje za změněný


# ------------------------------------------------------------------ recept
def over(r):
    """→ (očištěný recept, seznam chyb). Neznámé klíče se zahodí, takže recept nemůže nést nic jiného než výběr z katalogu."""
    chyby, ven = [], {}
    if not isinstance(r, dict):
        return {}, ['recept musí být objekt JSON']
    for m in MISTA:
        k = r.get(m)
        if k in (None, ''):
            continue
        if not isinstance(k, str) or k not in KATALOG:
            chyby.append(f'{m}: kus „{str(k)[:40]}“ v katalogu není')
        elif KATALOG[k]['misto'] != m:
            chyby.append(f'{m}: kus „{k}“ patří na místo {KATALOG[k]["misto"]}')
        else:
            ven[m] = k
    for k in ('tab', 'stena', 'stul'):
        if r.get(k):
            if isinstance(r[k], str) and HEX.match(r[k]):
                ven[k] = r[k].lower()
            else:
                chyby.append(f'{k}: barva musí být ve tvaru #rrggbb')
    if r.get('koberec'):
        b = r['koberec']
        if isinstance(b, list) and 2 <= len(b) <= 5 and all(isinstance(x, str) and HEX.match(x) for x in b):
            ven['koberec'] = [x.lower() for x in b]
        else:
            chyby.append('koberec: 2 až 5 barev ve tvaru #rrggbb')
    if r.get('podlaha'):
        if r['podlaha'] in PODLAHY:
            ven['podlaha'] = r['podlaha']
        else:
            chyby.append('podlaha: ' + ', '.join(PODLAHY))
    for k, n in (('napis', 48), ('proc', 400)):
        if r.get(k):
            t = ' '.join(str(r[k]).split())
            if len(t) > n:
                chyby.append(f'{k}: nejvýš {n} znaků')
            else:
                ven[k] = t
    if not any(m in ven for m in MISTA):
        chyby.append('recept nemá žádný kus (a, b, c, d)')
    return ven, chyby


# ------------------------------------------------------------------ téma
def tema(casti):
    """[(váha, text)] → {kus: skóre}. Opakování slova se počítá tlumeně, aby jeden dlouhý soubor nepřebil název projektu."""
    ven = {}
    for vaha, text in casti:
        t = (text or '').lower()
        for k, v in VZORY.items():
            n = len(v.findall(t))
            if n:
                ven[k] = ven.get(k, 0) + vaha * (1 + math.log(n))
    return {k: round(x, 2) for k, x in ven.items()}


def vzacnost(vsechna):
    """Kus, ke kterému se hodí skoro každý projekt, o tématu nic neříká → násobek 0,15–1 podle toho, kolik projektů ho má."""
    n = max(1, len(vsechna))
    return {k: max(.15, min(1.0, math.log(n / d) / math.log(12))) for k,
            d in ((k, sum(1 for s in vsechna if s.get(k, 0) >= 1.5)) for k in KUSY) if d}


def slova(casti, kus, kolik=3):
    """Slova z obsahu, kvůli kterým se kus vybral. Jen shody se slovníkem, ne věty z projektu."""
    n = {}
    for vaha, text in casti:
        for m in VZORY[kus].finditer((text or '').lower()):
            a, b = m.span()
            t = text.lower()
            while a and (t[a - 1].isalpha()):
                a -= 1
            while b < len(t) and t[b].isalpha():
                b += 1
            n[t[a:b].strip()] = n.get(t[a:b].strip(), 0) + vaha
    ven = []
    for s in sorted(n, key=lambda s: -n[s]):
        if not any(s[:5] == x[:5] for x in ven):
            ven.append(s)
    return ven[:kolik]


def podobnost(a, b):
    s = sum(x * b.get(k, 0) for k, x in (a or {}).items())
    n = math.sqrt(sum(x * x for x in (a or {}).values())) * math.sqrt(sum(x * x for x in (b or {}).values()))
    return s / n if n else 0.0


def lepsi(skore, novy, dnesni):
    """Nový kus musí sedět zřetelně líp než ten, který v místnosti už stojí."""
    return skore.get(novy, 0) >= 1.5 * skore.get(dnesni, 0) + .5


def navrhni(skore, casti, motiv):
    """Návrh bez AI: na každé místo nejsilnější kus, barvy podle hlavního motivu. → (recept, zdůvodnění) nebo (None, '')"""
    r, duvody, pouzita = {}, [], set()
    for m in MISTA:
        kand = sorted((k for k in skore if KATALOG[k]['misto'] == m and skore[k] >= (DOST if m != 'd' else DOST / 2)),
                      key=lambda k: (-skore[k], k.rsplit('-', 1)[0] != motiv, k))
        dnes = vychozi(motiv).get(m)
        if kand and kand[0] != dnes and dnes and not lepsi(skore, kand[0], dnes):
            kand = [dnes]
        if kand:
            r[m] = kand[0]
            w = [x for x in slova(casti, kand[0]) if x not in pouzita]
            pouzita.update(w)
            duvody.append((skore[kand[0]], w))
    if not any(m in r for m in 'abc'):
        return None, ''
    rodiny = {}
    for k, x in skore.items():
        z = k.rsplit('-', 1)[0]
        if z in BARVY:
            rodiny[z] = rodiny.get(z, 0) + x
    hlavni = max(rodiny, key=lambda z: (rodiny[z], z == motiv)) if rodiny else motiv if motiv in BARVY else 'studio'
    r['tab'], r['koberec'], r['podlaha'] = BARVY[hlavni]
    w = [x for _, l in sorted(duvody, key=lambda d: -d[0]) for x in l][:5]
    return r, 'V popisu projektu se nejvíc opakuje: ' + ', '.join(w) + '.' if w else ''


def vychozi(motiv):
    return {m: f'{motiv}-{m}' for m in 'abc'} if motiv in BARVY else {}


# ------------------------------------------------------------------ uložený stav
def cti(jmeno):
    try:
        d = json.loads((RECEPTY / jmeno).read_text('utf-8'))
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def uloz(jmeno, d):
    zapis(RECEPTY / jmeno, json.dumps(d, ensure_ascii=False, indent=1))


def vylepseni(pid, motiv, t, stav, od_clauda):
    """Má se u místnosti ukázat značka vylepšení? → {recept, proc, zdroj, zmeny, k} nebo None"""
    s = (stav or {}).get(pid) or {}
    ted = dict(vychozi(motiv), **{m: s['recept'][m] for m in MISTA if (s.get('recept') or {}).get(m)}) if s.get('recept') else vychozi(
            motiv)
    c = (od_clauda or {}).get(pid)
    if c:
        r, chyby = over(c.get('recept'))
        if not chyby and c.get('kdy') != s.get('odmitnuto_kdy'):
            return {'recept': r, 'proc': r.get('proc') or '', 'zdroj': 'claude', 'zmeny': zmeny(ted, r), 'k': f'claude:{c.get("kdy")}'}
    if not t or not t.get('recept'):
        return None
    posledni = s.get('tema')                                  # téma, nad kterým člověk naposledy rozhodl (použil nebo odmítl)
    if posledni and podobnost(posledni, t['skore']) >= JINE:
        return None
    z = zmeny(ted, t['recept'])
    sila = sorted((t['skore'].get(t['recept'][x[0]], 0) for x in z if x[0] != 'd'), reverse=True)
    if not sila or not (sila[0] >= ZRETELNE or len(sila) > 1):
        return None
    return {'recept': t['recept'], 'proc': t.get('proc') or '', 'zdroj': 'obsah', 'zmeny': z, 'k': 'obsah', 'znovu': bool(posledni)}


def zmeny(ted, r):
    return [[m, KATALOG[ted[m]]['n'] if ted.get(m) in KATALOG else '', KATALOG[r[m]]['n']] for m in MISTA
            if r.get(m) and r.get(m) != ted.get(m)]


def zmena(d, temata):
    """Volba ze stránky: {akce: pouzit|odmitnout|vratit, id}. Recept se bere z uložených návrhů, nikdy ze vstupu."""
    pid, akce = str(d.get('id') or ''), d.get('akce')
    if not ID.match(pid) or akce not in ('pouzit', 'odmitnout', 'vratit'):
        return 'neplatná volba'
    stav, navrhy = cti('stav.json'), cti('navrhy.json')
    s, t, c = dict(stav.get(pid) or {}), temata.get(pid) or {}, navrhy.get(pid)
    if akce == 'vratit':
        s.pop('recept', None)
        s.pop('zdroj', None)
    else:
        r, chyby = over(c.get('recept')) if c and c.get('kdy') != s.get('odmitnuto_kdy') else (t.get('recept'), [])
        if akce == 'pouzit':
            if chyby or not r:
                return 'návrh už není k dispozici'
            s.update(recept=r, zdroj='claude' if c else 'obsah', kdy=int(time.time()))
            navrhy.pop(pid, None)
            uloz('navrhy.json', navrhy)
        elif c:
            s['odmitnuto_kdy'] = c.get('kdy')
    s['tema'] = t.get('skore') or s.get('tema') or {}
    stav[pid] = s
    uloz('stav.json', stav)
    return ''


NAVOD = '''# Vzhled místnosti na Ploše agentů

Navrhni místnost podle toho, o čem projekt doopravdy je. Místnost se skládá jen z kusů v katalogu, nic se nekreslí ani neprogramuje.

1. Přečti README, roadmapu a názvy dokumentů. Nečti soubory `.env`, klíče ani složky s přístupy.
2. Vyber pro každé místo kus, který projekt vystihuje. Když nic nesedí, místo vynech; zůstane tam dnešní kus.
3. Ukaž člověku návrh v jedné až dvou větách a zeptej se, jestli ho uložit.
4. Ulož ho příkazem (soubory projektu neměň):

```
{prikaz} navrh <id> <<'KONEC'
{{"a": "kavovar", "b": "obchod-b", "c": "lupa", "d": "balik", "tab": "#7a4a2c", "koberec": ["#7a4a2c", "#e9d9b8", "#7a4a2c"], "podlaha": "prkna", "napis": "Pražírna kávy", "proc": "Proč to k projektu sedí."}}
KONEC
```

Příkaz návrh zkontroluje a vypíše chyby. Na ploše se pak ukáže značka vylepšení a člověk návrh potvrdí.

**Barvy:** `tab` tabule, `stena`, `stul` a `koberec` (2 až 5 barev), vždy `#rrggbb`. Text na tabuli je bílý, proto `tab` tmavší. **Podlaha:** {podlahy}.
**Nápis** nejvýš 48 znaků, **proč** nejvýš 400. Bez osobních údajů.

## Katalog

{katalog}
'''


def navod():
    k = '\n\n'.join(f'**Místo `{m}`** ({p})\n\n' + '\n'.join(f'- `{i}` {x["n"]}' for i, x in KATALOG.items() if x['misto'] == m) for m,
                    p in MISTA.items())
    return NAVOD.format(prikaz=PRIKAZ, podlahy=', '.join(PODLAHY), katalog=k)


def main(a):
    if a[:1] == ['katalog']:
        print(navod())
        return 0
    try:
        d = json.loads(sys.stdin.read(20000) or '{}')
    except ValueError as e:
        print(f'Neplatný JSON: {e}')
        return 1
    if a[:1] == ['navrh'] and len(a) == 2 and ID.match(a[1]):
        r, chyby = over(d)
        if chyby:
            print('Návrh se neuložil:\n- ' + '\n- '.join(chyby))
            return 1
        n = cti('navrhy.json')
        n[a[1]] = {'recept': r, 'kdy': int(time.time())}
        uloz('navrhy.json', n)
        print('Návrh je uložený. Na Ploše agentů se u místnosti ukáže značka vylepšení, tam ho člověk potvrdí.')
        return 0
    print(__doc__)
    return 2

