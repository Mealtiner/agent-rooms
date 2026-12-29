"""Složení dat pro plochu. Rychlý sběr čte sezení a běhy, pomalé zdroje se obnovují na pozadí do mezipaměti."""
import fcntl
import glob
import os
import sys
import threading
import time

from . import agenti, github, obsah, projekty, vzhled, zaznamy
from .nastaveni import CLAUDE, CODEX, DATA, MEZI, N
from .pomucky import cesky_kdy, cti, js, kratce, mtime, trva, uloz, zapis
from .zaznamy import STOJI_S, ZTRACEN_S, model_cesky, rozbor

STARI = {'projekty': 300, 'prepisy': 25, 'agenti': 300, 'github': 90, 'tema': 1800, 'obrazky': 3600}


# ------------------------------------------------------------------ pomalé zdroje
def pozadi(ted):
    """Obnoví zastaralé mezipaměti. Zámek drží jen jeden běh, i když je aplikace spuštěná dvakrát."""
    MEZI.mkdir(parents=True, exist_ok=True)
    with open(MEZI / 'zamek', 'w') as zamek:
        try:
            fcntl.flock(zamek, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            return
        def lide():
            proj = projekty.Projekty()
            agenti.sber_deniky(ted, agenti.sber_agenti(ted, proj))
            zaznamy.sber_naposledy(ted)
        kroky = {'projekty': lambda: projekty.sber(ted), 'prepisy': lambda: (zaznamy.sber_prepisy(ted), zaznamy.sber_shrnuti(ted)),
                 'agenti': lide,
                 'github': lambda: github.sber(ted, projekty.Projekty()), 'tema': lambda: obsah.sber_tema(ted, projekty.Projekty()),
                 'obrazky': lambda: obsah.sber_obrazky(ted, projekty.Projekty())}
        chyby = {}
        for k, f in kroky.items():
            if ted - ((cti(MEZI / f'{k}.json', {}) or {}).get('cas') or 0) < STARI[k]:
                continue
            try:
                f()
            except Exception as e:                            # jeden vadný zdroj nesmí shodit ostatní
                chyby[k] = f'{type(e).__name__}: {e}'[:200]
                print(f'agent-rooms: zdroj {k} selhal: {chyby[k]}', file=sys.stderr)
        uloz('chyby', chyby)


_bezi = threading.Lock()


def spust_pozadi(ted):
    if all(ted - ((cti(MEZI / f'{k}.json', {}) or {}).get('cas') or 0) < s for k, s in STARI.items()) or not _bezi.acquire(blocking=False):
        return

    def beh():
        try:
            pozadi(ted)
        finally:
            _bezi.release()
    threading.Thread(target=beh, daemon=True).start()


# ------------------------------------------------------------------ složení
def vyvoj(p, g, posledni, ted):
    """Co v místnosti stojí. Každé vybavení má vlastní podmínku, takže nic nepředstírá postup, který nenastal."""
    pr, commitu = g.get('pr') or 0, p.get('commitu') or 0
    provoz = p.get('stav') in ('aktivni', 'udrzba')
    na_zivo = bool(p.get('zivy')) or provoz
    prace, z = max((pr, 'PR'), (commitu // 8, 'commity'))     # bez PR se počítají commity
    posledni = max(posledni or 0, p.get('commit') or 0)
    return {'zacalo': bool(p.get('git') or posledni), 'prace': prace, 'z': z, 'pr': pr, 'commitu': commitu,
            'dev': na_zivo or bool(p.get('dev')), 'zivy': na_zivo,
            'web': p.get('typ') == 'web' or bool(p.get('zivy') or p.get('dev')), 'vydani': max(g.get('vydani') or 0, p.get('stitku') or 0),
            'dni': int((ted - posledni) / 86400) if posledni else 0}


def sestav(ted):
    proj = projekty.Projekty()
    registr = (cti(MEZI / 'agenti.json', {}) or {}).get('a') or {}
    podle_jmena = {}
    for v in registr.values():
        podle_jmena.setdefault(v['cele'], v)
    gh = cti(MEZI / 'github.json', {}) or {}
    gh_repa = gh.get('repa') or {}
    prepisy, shrnuti = cti(MEZI / 'prepisy.json', {}) or {}, (cti(MEZI / 'shrnuti.json', {}) or {}).get('s') or {}
    denik = cti(MEZI / 'deniky.json', {}) or {}
    naposledy = (cti(MEZI / 'naposledy.json', {}) or {}).get('n') or {}
    sezeni = zaznamy.nacti_sezeni()
    nazev = {v['id']: v['n'] for v in shrnuti.values() if v.get('id')}
    nazev.update({s['id']: s['n'] for s in sezeni})
    app_id = {v['id']: k for k, v in shrnuti.items() if v.get('id')}
    app_id.update({s['id']: s['app'] for s in sezeni if s['app']})
    ucet = zaznamy.prihlaseny_ucet(shrnuti)
    cizi = {k for k, v in shrnuti.items() if ucet and v.get('ucet') != ucet}      # sezení jiného účtu aplikace neotevře

    def odkaz(sid):
        a = app_id.get(sid)
        return f'claude://claude.ai/epitaxy/{a}' if a and a not in cizi else ''

    lide, vzkazy, ukoly, hotove, pouzita = [], [], [], [], {}

    def jmeno(j):
        pouzita[j] = pouzita.get(j, 0) + 1
        return j if pouzita[j] == 1 else f'{j} {pouzita[j]}'

    for s in sorted((x for x in sezeni if x['zije']), key=lambda x: x['od']):
        prepis = next(iter(glob.glob(str(CLAUDE / f'projects/*/{glob.escape(s["id"])}.jsonl'))), '')
        r, z = rozbor(prepis), shrnuti.get(s['app'], {})
        pid = proj.z_cest(r['cesty']) or proj.najdi(s['cwd']) or proj.z_cest(z.get('slozky') or [])
        behy = zaznamy.nacti_behy(s['id'], ted)
        bezi = [b for b in behy if not b['hotovo'] and ted - b['zmena'] < ZTRACEN_S]
        for b in behy:
            a = podle_jmena.get(b['typ'])
            vzkazy.append({'a': kratce(s['n'], 40), 'b': a['jmeno'] if a else 'pomocník', 'x': b['u'] or 'úkol bez popisu', 'kdy': b['od'],
                           'typ': 'predavka', 'pid': pid,
                           'stav': 'běží' if b in bezi else 'zastaveno' if b['zastaven'] else 'hotovo' if b['hotovo'] else 'bez konce'})
            if b['hotovo'] and a:
                hotove.append({'n': f'{a["jmeno"]}: {b["u"] or "úkol"}', 'kdy': b['zmena'], 'pid': a['projekt'] or pid})
        for b in bezi:
            a, rb = podle_jmena.get(b['typ']), rozbor(b['prepis'])
            lide.append({'id': b['id'], 'j': jmeno(a['jmeno'] if a else 'Pomocník'), 'k': a['soubor'] if a else '',
                         'r': a['role'] if a else f'pomocník ({b["typ"] or "obecný"})',
                         's': 'st' if ted - b['zmena'] > STOJI_S else 'pr', 'od': b['od'], 'krok': b['zmena'],
                         'u': b['u'] or 'úkol bez popisu', 'ai': 'claude',
                         'm': model_cesky(b['model']), 'zadal': s['n'], 'kroky': rb['kroky'],
                         'pid': proj.z_cest(rb['cesty']) or (a or {}).get('projekt') or proj.najdi(rb['cwd']) or pid,
                         'url': odkaz(s['id'])})
        ceka = r['ceka']
        if s['pracuje'] or ceka:
            stoji = s['pracuje'] and not bezi and not ceka and ted - max(s['od'], mtime(prepis)) > STOJI_S
            lide.append({'id': s['id'], 'j': jmeno(kratce(s['n'], 34)), 'k': '', 'r': 'řídicí sezení Claude', 'sez': 1,
                         's': 'ce' if ceka else 'st' if stoji else 'pr',
                         'od': s['od'], 'krok': 0, 'u': s['n'], 'ai': 'claude', 'm': model_cesky(z.get('model')), 'zadal': 'vy',
                         'kroky': r['kroky'], 'pid': pid,
                         'url': odkaz(s['id']), 'du': ceka})
            if ceka:
                ukoly.append({'t': 'Odpovědět', 'n': ceka, 'p': f'ptá se sezení {s["n"]}', 'pid': pid, 'url': odkaz(s['id']),
                              'jak': 'Odpovědět v sezení', 'k': 'otazka:' + s['id']})
    for c in zaznamy.nacti_codex(ted):
        lide.append({'id': c['id'], 'j': jmeno(kratce(c['n'], 34)), 'k': '', 'r': 'úkol v ChatGPT (Codex)', 'sez': 1,
                     's': 'st' if ted - c['zmena'] > STOJI_S else 'pr', 'od': c['od'],
                     'krok': c['zmena'], 'u': c['n'], 'ai': 'chatgpt', 'm': 'GPT', 'zadal': 'vy',
                     'kroky': [['ok', f'zatím kroků: {c["kroku"]}']], 'pid': proj.najdi(c['cwd']), 'url': ''})
    for x in lide:
        if x['s'] == 'st':
            x['du'] = f'Bez nového kroku {trva(ted - (x["krok"] or x["od"]))}. Může jít i o dlouhý příkaz.'
            ukoly.append({'t': 'Zkontrolovat', 'n': f'{x["j"]} nejspíš stojí', 'p': x['du'], 'pid': x['pid'], 'ag': x['id'],
                          'url': x['url'], 'jak': 'Sezení', 'k': f'stoji:{x["id"]}:{int(x["od"])}'})

    # co po vás chtějí sezení, která skončila tah
    otazky, z_jineho_uctu = zaznamy.rozdel_otazky(shrnuti, {app_id.get(x['id']) for x in lide if x.get('sez')}, ted)
    jinde = [{'n': v['chce'], 'p': f'{v["n"]} · {cesky_kdy(v["kdy"], ted)}', 'pid': proj.z_cest(v['slozky']),
              'k': f'chce:{k}:{int(v["kdy"])}'}
             for k, v in sorted(z_jineho_uctu, key=lambda x: -x[1]['kdy'])]
    for k, v in otazky:
        ukoly.append({'t': 'Odpovědět', 'n': v['chce'], 'p': f'{v["n"]} · {cesky_kdy(v["kdy"], ted)}', 'pid': proj.z_cest(v['slozky']),
                      'jak': 'Otevřít sezení',
                      'url': f'claude://claude.ai/epitaxy/{k}', 'k': f'chce:{k}:{int(v["kdy"])}', 'kdy': v['kdy']})

    m = {}                                                    # projekt → místnost

    def mistnost(pid):
        if pid not in m:
            p = proj.p[pid]
            m[pid] = {'id': pid, 'n': p['nazev'], 'org': p['org'], 'motiv': obsah.motiv(p), 'cesta_slozky': p['cesta'], 'l': [], 'pr': [],
                      'vy': []}
        return m[pid]

    neprirazene, ostatni_vy = [], []
    for x in lide:
        (mistnost(x['pid'])['l'] if x['pid'] in proj.p else neprirazene).append(x)
    for p in gh.get('pr') or []:
        pid = proj.repo.get(p['repo'].lower())
        if pid not in proj.p:
            continue
        z = dict(p, d=trva(ted - (p['od'] or ted)))
        mistnost(pid)['pr'].append(z)
        if p['s'] == 'clovek':
            spolu = f' Obsahuje i PR {", ".join(p["zahrnuje"])}, který pak stačí zavřít.' if p.get('zahrnuje') else ''
            ukoly.append({'t': 'Rozhodnout', 'n': f'Sloučit PR {p["c"]}: {p["n"]}',
                          'p': f'{proj.p[pid]["nazev"]} · otevřeno {z["d"]} · {p["proc"]}{spolu}', 'ucet': p['ucet'],
                          'pid': pid, 'pr': p['repo'] + '#' + p['c'], 'url': p['url'], 'jak': 'GitHub', 'k': f'pr:{p["repo"]}#{p["c"]}',
                          'kdy': p['zmena']})
    for repo, g in gh_repa.items():
        pid = proj.repo.get(repo.lower())
        if pid in proj.p and g['smim'] and g['ci'] in ('FAILURE', 'ERROR'):
            ukoly.append({'t': 'Zkontrolovat', 'n': f'{proj.p[pid]["nazev"]}: kontroly na hlavní větvi spadly', 'p': repo, 'pid': pid,
                          'url': f'https://github.com/{repo}/actions',
                          'jak': 'GitHub', 'ucet': g['ucet'], 'k': f'main:{repo}:{g["main"]}'})
    for s in sorted(prepisy.get('soubory') or [], key=lambda x: -x['kdy']):
        if not os.path.exists(s['c']):
            continue
        pid = proj.najdi(s['c']) or proj.z_cest(shrnuti.get(app_id.get(s['sezeni']) or '', {}).get('slozky') or [])
        v = {'n': s['n'] or os.path.basename(s['c']), 'soubor': os.path.basename(s['c']), 'cesta': os.path.dirname(s['c']),
             'kdy': cesky_kdy(s['kdy'], ted), 't': s['kdy'],
             'kdo': nazev.get(s['sezeni'], ''), 'k': f'{s["c"]}@{int(s["kdy"])}'}
        (mistnost(pid)['vy'] if pid in proj.p else ostatni_vy).append(v)
    for u in ukoly:
        if u['pid'] in proj.p:
            mistnost(u['pid'])
    # nedávno rozpracované projekty bez agenta: deset nejčerstvějších
    for pid in sorted((i for i, p in proj.p.items() if ted - (p.get('commit') or 0) < 30 * 86400), key=lambda i: -proj.p[i]['commit'])[:10]:
        mistnost(pid)

    temata, vz_stav, vz_navrhy = (cti(MEZI / 'tema.json', {}) or {}).get('p') or {}, vzhled.cti('stav.json'), vzhled.cti('navrhy.json')
    jini = zaznamy.jiny_ucet(shrnuti, proj.z_cest)
    for z in m.values():
        i, p = z['id'], proj.p[z['id']]
        g = gh_repa.get(p['remote']) or {}
        z['kd'] = max([v['kdy'] for v in shrnuti.values() if proj.z_cest(v['slozky']) == i] + [x['zmena'] or 0
                for x in z['pr']] + [p.get('commit') or 0])
        z['kdy'] = cesky_kdy(z['kd'], ted)
        z['vz'] = (vz_stav.get(i) or {}).get('recept')
        z['vzz'] = (vz_stav.get(i) or {}).get('zdroj') or '' if z['vz'] else ''
        z['kusy'] = {k: vzhled.KATALOG[x]['n'] for k, x in dict(vzhled.vychozi(z['motiv']),
                                                                **{k: x for k, x in (z['vz'] or {}).items() if k in vzhled.MISTA}).items()
                                                                if x in vzhled.KATALOG}
        z['lv'] = vzhled.vylepseni(i, z['motiv'], temata.get(i), vz_stav, vz_navrhy)
        z['jiny'], z['gh'] = i in jini, g.get('ucet') or ''
        z['v'] = vyvoj(p, g, z['kd'], ted)
        u = [x['t'] for x in ukoly if x['pid'] == i]
        z['vaha'] = round(1000 * bool(z['l']) + 100 * min(3, u.count('Rozhodnout')) + 150 * bool(u.count('Zkontrolovat')) + 60 * min(3,
                u.count('Odpovědět'))
                          + 40 * bool(z['vy']) + max(0, 100 - (ted - z['kd']) / 3600), 1)
        z['pr'].sort(key=lambda x: ({'clovek': 0, 'chyba': 1, 'bezi': 2, 'ok': 3, 'bez': 4}[x['s']], -(x['zmena'] or 0)))

    for z in prepisy.get('zpravy') or []:
        komu = shrnuti.get(z['komu'].split(' ')[0], {}).get('n') or next((n for n in nazev.values() if n == z['komu']), '')
        if komu:                                              # zpráva vlastnímu pomocníkovi je už mezi předávkami
            vzkazy.append({'a': kratce(nazev.get(z['od'], 'sezení'), 40), 'b': kratce(komu, 40), 'x': z['t'], 'kdy': z['kdy'],
                           'typ': 'zprava', 'stav': 'odesláno', 'pid': None})
    vzkazy.sort(key=lambda v: -v['kdy'])

    pracuji = {x['k'] for x in lide if x['k']}
    klub = [{'id': 'volno:' + k, 'j': v['jmeno'], 'k': k, 'r': v['role'], 'kdy': naposledy.get(v['cele'], 0)} for k,
            v in registr.items() if k not in pracuji]
    klub.sort(key=lambda x: -x['kdy'])
    for x in klub:
        x['j'] = jmeno(x['j'])
        x['naposledy'] = cesky_kdy(x['kdy'], ted)

    nove = [{'z': 'ok', 'n': f'Sloučeno: {p["n"]}', 'p': f'{p["repo"]} · PR {p["c"]}', 'kdy': p['kdy'],
             'pid': proj.repo.get(p['repo'].lower()), 'url': p['url']} for p in gh.get('slouceno') or []]
    nove += [{'z': 'ag', 'n': h['n'], 'p': 'agent dokončil úkol', 'kdy': h['kdy'], 'pid': h['pid'], 'url': ''} for h in hotove]
    nove += [{'z': 'vy', 'n': v['n'], 'p': f'nový výstup · {v["soubor"]}', 'kdy': v['t'], 'pid': z['id'], 'url': ''} for z in m.values()
             for v in z['vy']]
    nove.sort(key=lambda x: -(x['kdy'] or 0))
    for x in vzkazy + nove:
        x['cas'] = cesky_kdy(x['kdy'], ted)

    poradi = {'Rozhodnout': 0, 'Zkontrolovat': 1, 'Odpovědět': 2}
    ukoly.sort(key=lambda u: (poradi[u['t']], -(u.get('kdy') or ted)))
    chyby = cti(MEZI / 'chyby.json', {}) or {}
    gh_chyba = '; '.join(f'{k}: {v}' for k, v in (gh.get('chyby') or {}).items()) or chyby.get('github', '')
    zdroje = [{'n': 'Sezení a agenti v Claude', 'ok': CLAUDE.is_dir(), 't': ted,
               'p': '' if CLAUDE.is_dir() else 'složka ~/.claude tu není'},
              {'n': 'ChatGPT (Codex)', 'ok': True if (CODEX / 'sessions').is_dir() else None, 't': ted,
               'p': 'jen úkoly, které běží na tomhle počítači'},
              {'n': 'PR a CI z GitHubu', 'ok': None if not N['github'] else not gh_chyba, 't': gh.get('cas') or 0, 'p': gh_chyba},
              {'n': 'Projekty', 'ok': 'projekty' not in chyby, 't': (cti(MEZI / 'projekty.json', {}) or {}).get('cas') or 0,
               'p': chyby.get('projekty', '')},
              {'n': 'Výstupy a zprávy', 'ok': 'prepisy' not in chyby, 't': prepisy.get('cas') or 0, 'p': chyby.get('prepisy', '')}]
    return {'verze': 1, 'cas': ted, 'mistnosti': sorted(m.values(), key=lambda z: z['id']), 'nezarazene': neprirazene,
            'nezarazene_vy': ostatni_vy, 'klub': klub,
            'ukoly': ukoly, 'jinde': jinde, 'prikaz': vzhled.PRIKAZ, 'postavy': N['postavy'], 'poloha': N['poloha'],
            'obrazky': (cti(MEZI / 'obrazky.json', {}) or {}).get('verze') or 0, 'vzkazy': vzkazy[:60], 'nove': nove[:80],
            'zdroje': zdroje, 'deniky': denik.get('verze') or 0}


def rychle(ted=None):
    """Jeden rychlý sběr → plocha-data.js; pomalé zdroje si obnoví na pozadí."""
    ted = ted or time.time()
    d = sestav(ted)
    zapis(DATA / 'plocha-data.js', js('PLOCHA_DATA', d))
    spust_pozadi(ted)
    return d
