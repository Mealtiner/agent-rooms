"""Co je na tomhle počítači vidět o práci agentů: sezení Claude, běhy pomocných agentů a úkoly Codexu. Jen čtení.

Formáty těchto záznamů nejsou veřejně zaručené a mohou se s novou verzí nástrojů změnit. Z přepisů se bere jen název nástroje,
jméno souboru a popis, který agent k příkazu napsal; příkazy, obsah souborů ani konverzace ne.
"""
import datetime as dt
import glob
import json
import os
import pathlib
import re

from .nastaveni import CLAUDE, CODEX, MEZI, SEZENI_APP
from .pomucky import bezpecna, cas_iso, cti, konec_souboru, kratce, maska, mtime, uloz

STOJI_S = 12 * 60          # bez nového kroku déle → „nejspíš stojí“
ZTRACEN_S = 60 * 60        # bez kroku hodinu a bez ukončení → běh se nepočítá
OKNO_S = 72 * 3600         # jak staré výstupy a otázky sezení se ukazují


NAZVY = {'Read': 'čte', 'Edit': 'upravuje', 'Write': 'zapisuje', 'MultiEdit': 'upravuje', 'NotebookEdit': 'upravuje'}


def popis_kroku(b):
    """Jeden krok česky, bez obsahu: nástroj + jméno souboru nebo popis příkazu."""
    n, i = b.get('name') or '', b.get('input') if isinstance(b.get('input'), dict) else {}
    if n in NAZVY:
        c = i.get('file_path') or i.get('notebook_path') or ''
        return f'{NAZVY[n]} {pathlib.Path(c).name}' if bezpecna(c) else f'{NAZVY[n]} soubor'
    if n == 'Bash':
        return kratce(maska(i.get('description') or 'spouští příkaz'), 90)
    if n in ('Grep', 'Glob'):
        return 'hledá v souborech'
    if n in ('Agent', 'Task'):
        return 'předává úkol: ' + kratce(maska(i.get('description') or ''), 70)
    if n == 'Skill':
        return f'načítá postup {kratce(i.get("skill"), 50)}'
    if n in ('WebSearch', 'WebFetch'):
        return 'hledá na webu'
    if n == 'SendMessage':
        return 'píše jinému sezení'
    if n == 'SendUserFile':
        return 'předává soubor'
    if n == 'AskUserQuestion':
        return 'ptá se vás'
    if n in ('ToolSearch', 'TodoWrite'):
        return ''
    if n.startswith('mcp__'):
        return 'používá ' + re.sub(r'^[0-9a-f-]{30,}$', 'konektor', n.split('__')[1]).replace('_', ' ')
    return n


def cesty_kroku(b):
    i = b.get('input') if isinstance(b.get('input'), dict) else {}
    ven = [i[k] for k in ('file_path', 'notebook_path', 'path') if isinstance(i.get(k), str)]
    if isinstance(i.get('command'), str):
        ven += re.findall(r'(?<![\w.])/(?:[^\s\'"$;|&)/]+/)+[^\s\'"$;|&)/]+', i['command'])[:4]
    return [c for c in ven if c.startswith('/') and bezpecna(c)]


def rozbor(cesta, bajtu=160_000):
    """→ {kroky: [[stav, text]], cesty: [...], ceka: otázka nebo '', cwd}"""
    kroky, cesty, nahled, cwd, otevrene = [], [], {}, '', {}
    for d in konec_souboru(cesta, bajtu):
        if d.get('type') not in ('assistant', 'user'):
            continue
        cwd = d.get('cwd') or cwd
        obsah = (d.get('message') or {}).get('content') if isinstance(d.get('message'), dict) else None
        if not isinstance(obsah, list):
            continue
        for b in obsah:
            if not isinstance(b, dict):
                continue
            if b.get('type') == 'tool_use':
                cesty += cesty_kroku(b)
                if b.get('name') == 'AskUserQuestion':
                    q = ((b.get('input') or {}).get('questions') or [{}])[0]
                    otevrene[b.get('id')] = kratce(maska(q.get('question') or ''), 220)
                t = popis_kroku(b)
                if t:
                    nahled[b.get('id')] = len(kroky)
                    kroky.append(['bezi', t])
            elif b.get('type') == 'tool_result':
                otevrene.pop(b.get('tool_use_id'), None)
                k = nahled.get(b.get('tool_use_id'))
                if k is not None:
                    kroky[k][0] = 'ne' if b.get('is_error') else 'ok'
    return {'kroky': kroky[-12:], 'cesty': cesty[-40:], 'ceka': next(iter(otevrene.values()), ''), 'cwd': cwd}


def zije(pid):
    try:
        os.kill(int(pid), 0)
        return True
    except (OSError, TypeError, ValueError):
        return False


def nacti_sezeni():
    """Živá sezení Claude z registru; klíčové soubory (*.key) se nečtou."""
    ven = []
    for c in glob.glob(str(CLAUDE / 'sessions/*.json')):
        z = cti(c)
        if isinstance(z, dict) and z.get('sessionId'):
            ven.append({'id': z['sessionId'], 'app': z.get('hostSessionId') or '', 'n': kratce(z.get('name') or 'Sezení', 90),
                        'cwd': z.get('cwd') or '', 'pracuje': z.get('status') in ('busy', 'running', 'working'), 'zije': zije(z.get('pid')),
                        'od': (z.get('promptedAt') or z.get('statusUpdatedAt') or z.get('startedAt') or 0) / 1000})
    return ven


def nacti_behy(sid, ted):
    """Běhy agentů jednoho sezení za posledních 24 h."""
    ven = []
    for koren in glob.glob(str(CLAUDE / f'projects/*/{glob.escape(sid)}/subagents')):
        for c in glob.glob(koren + '/**/*.meta.json', recursive=True):
            prepis = c[:-len('.meta.json')] + '.jsonl'
            zmena = max(mtime(prepis), mtime(c))
            if ted - zmena > 24 * 3600:
                continue
            m = cti(c) or {}
            try:
                od = os.stat(c).st_birthtime
            except (OSError, AttributeError):
                od = mtime(c)
            ven.append({'id': pathlib.Path(prepis).stem, 'typ': m.get('agentType') or '',
                        'u': kratce(maska(m.get('description') or ''), 140),
                        'model': m.get('model') or '', 'hotovo': bool(m.get('finished') or m.get('stoppedByUser')
                                                                      or m.get('stoppedForCopy')),
                        'zastaven': bool(m.get('stoppedByUser')), 'od': od, 'zmena': zmena, 'prepis': prepis, 'sezeni': sid})
    return ven


def nacti_codex(ted):
    """Právě běžící úkoly ChatGPT (Codex)."""
    nazvy, ven = {}, []
    for r in konec_souboru(CODEX / 'session_index.jsonl', 400_000):
        nazvy[r.get('id')] = r.get('thread_name')
    for i in range(3):
        d = dt.datetime.fromtimestamp(ted) - dt.timedelta(days=i)
        for c in glob.glob(str(CODEX / d.strftime('sessions/%Y/%m/%d/*.jsonl'))):
            if ted - mtime(c) > ZTRACEN_S:
                continue
            od, cwd, kroku = None, '', 0
            try:
                with open(c, encoding='utf-8', errors='replace') as f:
                    cwd = ((json.loads(f.readline()) or {}).get('payload') or {}).get('cwd') or ''
            except (OSError, ValueError):
                pass
            for r in konec_souboru(c, 600_000):
                p = r.get('payload') if isinstance(r.get('payload'), dict) else {}
                if p.get('type') == 'task_started':
                    od, kroku = p.get('started_at') or cas_iso(r.get('timestamp')), 0
                elif p.get('type') in ('task_complete', 'turn_aborted'):
                    od = None
                elif p.get('type') in ('custom_tool_call', 'function_call'):
                    kroku += 1
            if od:
                i_ = pathlib.Path(c).stem[-36:]
                ven.append({'id': i_, 'n': kratce(nazvy.get(i_) or 'Úkol v ChatGPT', 90), 'cwd': cwd, 'od': od, 'zmena': mtime(c),
                            'kroku': kroku})
    return ven


def model_cesky(m):
    x = re.search(r'(opus|sonnet|haiku|fable)-?(\d+)?-?(\d+)?', m or '')
    return (x[1].capitalize() + (f' {x[2]}.{x[3]}' if x[2] and x[3] else f' {x[2]}' if x[2] else '')) if x else ''


def sber_prepisy(ted):
    """Soubory předané člověku a zprávy mezi sezeními. Přepisy se čtou jen od místa, kde se minule skončilo."""
    stav = cti(MEZI / 'prepisy.json', {}) or {}
    pozice, soubory, zpravy = stav.get('pozice') or {}, stav.get('soubory') or [], stav.get('zpravy') or []
    nove = {}
    for c in glob.glob(str(CLAUDE / 'projects/*/*.jsonl')):
        if ted - mtime(c) > OKNO_S:
            continue
        od, velikost = pozice.get(c, 0), os.path.getsize(c)
        od = od if od <= velikost else 0
        with open(c, 'rb') as f:
            f.seek(od)
            for r in f:
                if not r.endswith(b'\n'):
                    break
                od += len(r)
                if b'"tool_use"' not in r or (b'"SendUserFile"' not in r and b'"SendMessage"' not in r):
                    continue
                try:
                    d = json.loads(r.decode('utf-8', 'replace'))
                except ValueError:
                    continue
                if d.get('type') != 'assistant':                # technické kopie zpráv (api-request-blob) nemají čas
                    continue
                t = cas_iso(d.get('timestamp')) or ted
                for b in ((d.get('message') or {}).get('content') or []) if isinstance((d.get('message') or {}).get('content'),
                        list) else []:
                    if not isinstance(b, dict) or b.get('type') != 'tool_use' or not isinstance(b.get('input'), dict):
                        continue
                    i = b['input']
                    if b.get('name') == 'SendUserFile':
                        for s in i.get('files') or []:
                            s = s if str(s).startswith('/') else os.path.join(d.get('cwd') or '/', str(s))
                            if bezpecna(s):
                                soubory.append({'c': os.path.normpath(s), 'n': kratce(maska(i.get('caption') or ''), 160), 'kdy': t,
                                                'sezeni': d.get('sessionId')})
                    elif b.get('name') == 'SendMessage' and i.get('to'):
                        zpravy.append({'od': d.get('sessionId'), 'komu': str(i['to']),
                                       't': kratce(maska(i.get('summary') or str(i.get('message') or '').split('\n')[0]), 200), 'kdy': t})
        nove[c] = od
    jeden = {}
    for s in soubory:                                         # stejný soubor předaný vícekrát → jen naposledy
        if ted - s['kdy'] < OKNO_S:
            if s['c'] not in jeden or s['kdy'] >= jeden[s['c']]['kdy']:
                jeden[s['c']] = s
    uloz('prepisy', {'cas': ted, 'pozice': nove, 'soubory': list(jeden.values()),
                     'zpravy': [z for z in zpravy if ted - z['kdy'] < 24 * 3600][-200:]})


def rozdel_otazky(shrnuti, aktivni_app, ted):
    """Co chtějí sezení, která skončila tah → (otázky účtu, který je teď v aplikaci přihlášený; otázky jiných účtů).
    Sezení jiného účtu se z aplikace nedá otevřít a jeho stav se už nemění, i když je věc dávno hotová."""
    ucet = prihlaseny_ucet(shrnuti)
    ven = ([], [])
    for k, v in shrnuti.items():
        if v['archiv'] or not v['chce'] or k in aktivni_app or ted - v['kdy'] > OKNO_S or v.get('odpoved', 0) > v['kdy']:
            continue
        ven[1 if ucet and v.get('ucet') != ucet else 0].append((k, v))
    return ven


def jiny_ucet(shrnuti, najdi):
    """Projekty, na kterých naposledy pracovalo sezení jiného účtu Claude, než je teď v aplikaci přihlášený."""
    ucet, posledni = prihlaseny_ucet(shrnuti), {}
    for v in shrnuti.values():
        p = najdi(v['slozky'])
        if p and v.get('ucet') and v['kdy'] > posledni.get(p, (0, ''))[0]:
            posledni[p] = (v['kdy'], v['ucet'])
    return {p for p, (_, u) in posledni.items() if ucet and u != ucet}


def prihlaseny_ucet(shrnuti):
    """Složka účtu, jehož sezení měl člověk otevřené naposledy."""
    return max(shrnuti.values(), key=lambda v: v.get('videl', 0), default={}).get('ucet') or ''


def sber_shrnuti(ted):
    """Shrnutí sezení z aplikace Claude: název, co je hotové a co je potřeba od člověka. Čtou se jen změněné soubory."""
    stare = (cti(MEZI / 'shrnuti.json', {}) or {}).get('s') or {}
    ven = {}
    for c in glob.glob(str(SEZENI_APP / '**/local_*.json'), recursive=True):
        m = mtime(c)
        if ted - m > OKNO_S:
            continue
        k = pathlib.Path(c).stem
        if stare.get(k, {}).get('m') == m and 'ucet' in stare[k]:
            ven[k] = stare[k]
            continue
        d = cti(c) or {}
        s, w = d.get('postTurnSummary') or {}, d.get('turnWrapUp') or {}
        ven[k] = {'m': m, 'id': d.get('cliSessionId'), 'n': kratce(d.get('title') or 'Sezení', 90), 'archiv': bool(d.get('isArchived')),
                  'ucet': str(pathlib.Path(c).parent.relative_to(SEZENI_APP)), 'videl': (d.get('lastFocusedAt') or 0) / 1000,
                  'odpoved': (d.get('latestUserFrameAt') or 0) / 1000,
                  'stav': s.get('status_category') or '', 'chce': kratce(maska(s.get('needs_action') or ''), 260),
                  'hotovo': kratce(maska(w.get('description') or s.get('status_detail') or ''), 260),
                  'kdy': (d.get('lastActivityAt') or 0) / 1000,
                  'slozky': [x for x in (d.get('shellFolders') or []) if isinstance(x, str) and bezpecna(x)][-12:],
                  'model': d.get('model') or ''}
    uloz('shrnuti', {'cas': ted, 's': ven})


def sber_naposledy(ted):
    """Kdy který agent naposledy běžel (ze všech uložených běhů)."""
    stare = cti(MEZI / 'naposledy.json', {}) or {}
    ven, od = dict(stare.get('n') or {}), stare.get('cas') or 0
    for c in glob.glob(str(CLAUDE / 'projects/*/*/subagents/**/*.meta.json'), recursive=True):
        m = mtime(c)
        if m < od - 60:
            continue
        t = (cti(c) or {}).get('agentType')
        if t and m > ven.get(t, 0):
            ven[t] = m
    uloz('naposledy', {'cas': ted, 'n': ven})
