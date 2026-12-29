"""Které projekty na ploše jsou: repozitáře v zadaných složkách a složky, kde nedávno pracoval agent. Jen čtení, bez sítě."""
import datetime as dt
import glob
import hashlib
import json
import os
import pathlib
import re

from .nastaveni import CLAUDE, CODEX, DOMOV, MEZI, N
from .pomucky import bezpecna, cti, git, mtime, smi_cist, uloz

MESIC = 30 * 86400
PRESKOCIT = {'node_modules', 'vendor', 'dist', 'build', 'target', '__pycache__', 'venv'}
UDAJE = ('nazev', 'popis', 'typ', 'stav', 'motiv', 'dev', 'zivy')
DOCASNE = ('/tmp/', '/private/', '/var/')


def vynechana(c):
    c = str(c).rstrip('/') + '/'
    return not bezpecna(c) or any(c.startswith(str(pathlib.Path(x).expanduser()).rstrip('/') + '/') for x in N['vynechat'])


def v_korenech():
    """Repozitáře pod složkami z nastavení."""
    for k in N['koreny']:
        koren = pathlib.Path(k).expanduser()
        for c, slozky, _ in os.walk(koren):
            hloubka = len(pathlib.Path(c).relative_to(koren).parts)
            if '.git' in slozky:
                yield c
                slozky[:] = []
            else:
                slozky[:] = [] if hloubka >= N['hloubka'] else [s for s in slozky if not s.startswith('.') and s not in PRESKOCIT]


def cwd_zaznamu(soubor):
    """Pracovní složka ze začátku přepisu."""
    try:
        with open(soubor, encoding='utf-8', errors='replace') as f:
            for _, r in zip(range(40), f):
                try:
                    d = json.loads(r)
                except ValueError:
                    continue
                if not isinstance(d, dict):
                    continue
                p = d.get('payload')
                c = d.get('cwd') or (p.get('cwd') if isinstance(p, dict) else '')
                if c:
                    return c
    except OSError:
        pass
    return ''


def ze_sezeni(ted):
    """Složky, ve kterých v posledním měsíci pracoval Claude nebo Codex."""
    ven = {(cti(c) or {}).get('cwd') for c in glob.glob(str(CLAUDE / 'sessions/*.json'))}
    for slozka in glob.glob(str(CLAUDE / 'projects/*')):
        prepisy = sorted(glob.glob(glob.escape(slozka) + '/*.jsonl'), key=mtime)
        if prepisy and ted - mtime(prepisy[-1]) < MESIC:
            ven.add(cwd_zaznamu(prepisy[-1]))
    for i in range(30):
        d = dt.datetime.fromtimestamp(ted) - dt.timedelta(days=i)
        ven |= {cwd_zaznamu(c) for c in glob.glob(str(CODEX / d.strftime('sessions/%Y/%m/%d/*.jsonl')))}
    return {c for c in ven if c}


def koren_projektu(c):
    """Hlavní pracovní kopie repozitáře (i když agent pracoval ve vedlejší), jinak složka sama. Domovská a dočasné složky → None."""
    if not os.path.isdir(c):
        return None
    spolecna = git(c, 'rev-parse', '--path-format=absolute', '--git-common-dir')
    if spolecna.endswith('/.git'):
        c = spolecna[:-5]
    c = os.path.realpath(c)
    domov = os.path.realpath(DOMOV)
    if c in ('/', domov) or '/.' in c or '/Library/' in c:
        return None
    return c if c.startswith(domov + '/') or not c.startswith(DOCASNE) else None


def vlastnik_a_repo(url):
    """Adresa vzdáleného repozitáře → „vlastnik/repo“, jen pro github.com."""
    m = re.search(r'github\.com[:/]([\w.-]+)/([\w.-]+?)(?:\.git)?/?$', url or '')
    return f'{m[1]}/{m[2]}' if m else ''


def popis_z_readme(c):
    """První věta README po nadpisu."""
    for n in ('README.md', 'readme.md', 'README'):
        f = pathlib.Path(c) / n
        if not f.is_file() or not smi_cist(f):
            continue
        try:
            text = f.read_text('utf-8', 'replace')[:6000]
        except OSError:
            return ''
        for r in text.splitlines():
            r = r.strip()
            if r and r[0] not in '#[!<|>-*=`':
                return r[:300]
    return ''


def udaje(c):
    """Vlastní údaje projektu: soubor .agent-room.json v projektu, přes něj nastavení uživatele."""
    ven = {}
    vlastni = next((v for k, v in N['projekty'].items() if os.path.realpath(pathlib.Path(k).expanduser()) == c), None)
    for d in (cti(pathlib.Path(c) / '.agent-room.json'), vlastni):
        if isinstance(d, dict):
            ven.update({k: str(d[k])[:300] for k in UDAJE if d.get(k)})
    return ven


def sber(ted):
    cesty = list(v_korenech()) + [pathlib.Path(c).expanduser() for c in N['projekty']] + (sorted(ze_sezeni(ted)) if N['ze_sezeni'] else [])
    ven = {}
    for c in dict.fromkeys(koren_projektu(str(c)) for c in cesty):
        if not c or vynechana(c):
            continue
        u, je_git = udaje(c), os.path.exists(os.path.join(c, '.git'))
        jmeno = os.path.basename(c)
        i = re.sub(r'[^a-z0-9._-]+', '-', jmeno.lower()).strip('-._') or 'projekt'
        if i in ven or i in ('mimo', 'klubovna'):
            i += '-' + hashlib.sha256(c.encode()).hexdigest()[:6]
        remote = vlastnik_a_repo(git(c, 'remote', 'get-url', 'origin')) if je_git else ''
        kopie = [r[9:] for r in git(c, 'worktree', 'list', '--porcelain').splitlines() if r.startswith('worktree ')] if je_git else []
        ven[i] = {'id': i, 'cesta': c, 'org': remote.split('/')[0], 'remote': remote, 'git': je_git, 'kopie': kopie, 'nazev': jmeno,
                  'commit': int(git(c, 'log', '-1', '--format=%ct') or 0) if je_git else 0,
                  'commitu': int(git(c, 'rev-list', '--count', 'HEAD') or 0) if je_git else 0,
                  'stitku': len(git(c, 'tag').split()) if je_git else 0, 'popis': popis_z_readme(c), **u}
    uloz('projekty', {'cas': ted, 'p': ven})


class Projekty:
    """Hledání projektu podle cesty souboru nebo podle repozitáře."""

    def __init__(self, p=None):
        self.p = p if p is not None else (cti(MEZI / 'projekty.json', {}) or {}).get('p') or {}
        self.cesty = sorted(((k.rstrip('/') + '/', i) for i, x in self.p.items() for k in [x['cesta'], *x.get('kopie', [])]),
                            key=lambda x: -len(x[0]))
        self.repo = {}
        for i, x in self.p.items():
            if x.get('remote'):
                self.repo.setdefault(x['remote'].lower(), i)
        self._pamet = {}

    def najdi(self, cesta):
        cesta = str(cesta or '')
        if not cesta.startswith('/'):
            return None
        if cesta not in self._pamet:
            self._pamet[cesta] = next((i for c in dict.fromkeys((cesta, os.path.realpath(cesta))) for k,
                                       i in self.cesty if (c + '/').startswith(k)), None)
        return self._pamet[cesta]

    def z_cest(self, cesty):
        """Projekt, na kterém se podle posledních cest pracovalo nejvíc (novější cesty mají přednost)."""
        body = {}
        for i, c in enumerate(cesty):
            p = self.najdi(c)
            if p:
                body[p] = body.get(p, 0) + 1 + i / 10
        return max(body, key=body.get) if body else None

