"""Otevřené PR, kontroly a vydání z GitHubu. Jen dotazy přes nainstalovaný nástroj gh a jen na repozitáře projektů z plochy."""
import json
import os
import re
import shutil
import subprocess

from .nastaveni import MEZI, N
from .pomucky import cas_iso, cti, kratce, maska, uloz

NAJEDNOU = 12               # kolik repozitářů jde do jednoho dotazu
JMENO = re.compile(r'[\w.-]+/[\w.-]+\Z')
CAST_PR = '''number title url isDraft mergeable createdAt updatedAt author{login} autoMergeRequest{enabledAt} headRefOid
 vsechny:commits(last:20){nodes{commit{oid}}}
 commits(last:1){nodes{commit{statusCheckRollup{state contexts(first:60){nodes{__typename ... on CheckRun{name conclusion status}
 ... on StatusContext{context state}}}}}}}'''
CAST_REPO = '''nameWithOwner viewerPermission
 otevrene:pullRequests(states:OPEN,first:25,orderBy:{field:UPDATED_AT,direction:DESC}){nodes{''' + CAST_PR + '''}}
 slouceno:pullRequests(states:MERGED,first:10,orderBy:{field:UPDATED_AT,direction:DESC}){totalCount nodes{number title url mergedAt}}
 stitky:refs(refPrefix:"refs/tags/"){totalCount}
 defaultBranchRef{target{... on Commit{oid statusCheckRollup{state}}}}'''


def cesta_gh():
    return shutil.which('gh') or next((c for c in ('/opt/homebrew/bin/gh', '/usr/local/bin/gh', '/usr/bin/gh') if os.path.exists(c)), None)


def spust(args, token='', timeout=30):
    """→ (výstup, chyba)"""
    gh = cesta_gh()
    if not gh:
        return '', 'nástroj gh není nainstalovaný'
    env = dict(os.environ, GH_PROMPT_DISABLED='1', **({'GH_TOKEN': token} if token else {}))
    try:
        r = subprocess.run([gh, *args], capture_output=True, text=True, timeout=timeout, env=env)
    except (OSError, subprocess.SubprocessError):
        return '', 'GitHub neodpověděl'
    if r.returncode and 'auth login' in r.stderr:
        return '', 'gh není přihlášené (gh auth login)'
    return r.stdout, '' if r.returncode == 0 else (r.stderr.strip().splitlines() or ['neznámá chyba gh'])[-1][:200]


def stav_pr(p, smim=True):
    """→ (stav krabice, důvod). clovek = kontroly prošly a sloučit ho můžete vy."""
    c = (((p.get('commits') or {}).get('nodes') or [{}])[0].get('commit') or {}).get('statusCheckRollup') or {}
    kontroly = (c.get('contexts') or {}).get('nodes') or []
    padle = [k.get('name') or k.get('context') for k in kontroly if (k.get('conclusion') or k.get('state')) in ('FAILURE', 'ERROR',
            'TIMED_OUT', 'STARTUP_FAILURE')]
    if padle:
        return 'chyba', 'Spadlo: ' + ', '.join(dict.fromkeys(padle))[:160]
    if any((k.get('status') or 'COMPLETED') != 'COMPLETED' or k.get('state') in ('PENDING', 'EXPECTED') for k in kontroly):
        return 'bezi', 'Kontroly ještě běží.'
    if p.get('mergeable') == 'CONFLICTING':
        return 'chyba', 'Konflikt s hlavní větví.'
    if not kontroly:
        return 'bez', 'PR nemá žádné kontroly.'
    if p.get('isDraft'):
        return 'ok', 'Zatím koncept.'
    if p.get('autoMergeRequest'):
        return 'ok', 'Prošlo, sloučí se samo.'
    if not smim:
        return 'ok', 'Prošlo, čeká na správce repozitáře.'
    if (p.get('author') or {}).get('login', '').startswith('dependabot'):
        return 'ok', 'Aktualizace knihovny od Dependabota.'
    return 'clovek', 'Kontroly prošly a automatické sloučení není zapnuté.'


def oznac_stohy(prs):
    """PR, jehož poslední commit je i v jiném otevřeném PR stejného repozitáře, nemá smysl slučovat zvlášť."""
    for a in prs:
        nad = [b for b in prs if b is not a and b['repo'] == a['repo'] and a.get('hlava') and a['hlava'] in b.get('commity', [])
               and a['hlava'] != b.get('hlava')]
        if nad:
            b = max(nad, key=lambda x: len(x['commity']))
            b.setdefault('zahrnuje', []).append(a['c'])
            if a['s'] == 'clovek':
                a.update(s='ok', soucast=b['c'], proc=f'Celý je i v PR {b["c"]}, slučte rovnou ten.')
    for p in prs:
        p.pop('commity', None)


def sber(ted, proj):
    stare = cti(MEZI / 'github.json', {}) or {}
    ven = {'cas': ted, 'pr': [], 'slouceno': [], 'repa': {}, 'chyby': {}}
    ucty = {k.lower(): v for k, v in N['github_ucty'].items()}
    skupiny = {}
    for r in sorted({p['remote'] for p in proj.p.values() if JMENO.match(p.get('remote') or '')}) if N['github'] else []:
        skupiny.setdefault(ucty.get(r.split('/')[0].lower(), ''), []).append(r)
    for ucet, repa in skupiny.items():
        token = spust(['auth', 'token', '--user', ucet])[0].strip() if ucet else ''
        if ucet and not token:
            ven['chyby'][ucet] = 'účet není v gh přihlášený'
        for i in range(0, len(repa), NAJEDNOU):
            cast = repa[i:i + NAJEDNOU]
            dotaz = 'query{' + ' '.join(f'r{n}:repository(owner:"{r.split("/")[0]}",name:"{r.split("/")[1]}"){{{CAST_REPO}}}' for n,
                                        r in enumerate(cast)) + '}'
            text, chyba = ('', ven['chyby'][ucet]) if ucet in ven['chyby'] else spust(['api', 'graphql', '-f', 'query=' + dotaz], token)
            try:                                              # nedostupný repozitář vrátí chybu, ostatní v odpovědi přesto jsou
                d = json.loads(text or '{}').get('data') or {}
            except (ValueError, AttributeError):
                d = {}
            if not d:
                ven['chyby'][ucet or 'GitHub'] = chyba or 'neúplná odpověď'
                for k in ('pr', 'slouceno'):                  # poslední známý stav zůstane
                    ven[k] += [x for x in stare.get(k, []) if x.get('repo') in cast]
                ven['repa'].update({k: v for k, v in (stare.get('repa') or {}).items() if k in cast})
                continue
            for n, repo in enumerate(cast):
                r = d.get(f'r{n}')
                if not r:
                    continue
                smim = r.get('viewerPermission') in ('WRITE', 'MAINTAIN', 'ADMIN')
                h = (r.get('defaultBranchRef') or {}).get('target') or {}
                ven['repa'][repo] = {'pr': r['slouceno']['totalCount'], 'vydani': (r.get('stitky') or {}).get('totalCount') or 0,
                                     'smim': smim,
                                     'ci': (h.get('statusCheckRollup') or {}).get('state') or '', 'main': (h.get('oid') or '')[:7],
                                     'ucet': ucet}
                for p in r['otevrene']['nodes']:
                    s, proc = stav_pr(p, smim)
                    ven['pr'].append({'repo': repo, 'c': str(p['number']), 'n': kratce(maska(p['title']), 120), 'url': p['url'], 's': s,
                                      'proc': proc, 'ucet': ucet,
                                      'od': cas_iso(p['createdAt']), 'zmena': cas_iso(p['updatedAt']), 'hlava': p.get('headRefOid') or '',
                                      'commity': [x['commit']['oid'] for x in (p.get('vsechny') or {}).get('nodes') or []]})
                for p in r['slouceno']['nodes']:
                    kdy = cas_iso(p['mergedAt'])
                    if kdy and ted - kdy < 7 * 86400:
                        ven['slouceno'].append({'repo': repo, 'c': str(p['number']), 'n': kratce(maska(p['title']), 120), 'url': p['url'],
                                                'kdy': kdy})
    oznac_stohy([p for p in ven['pr'] if 'commity' in p])
    uloz('github', ven)

