#!/usr/bin/env python3
"""Pojistka před odesláním do veřejného repozitáře. Při nálezu (i při chybě) skončí kódem 1 a odeslání zastaví.

  kontrola.py --strom <složka>            soubory ve složce
  kontrola.py --pre-push <url>            jako git hook: všechny nové commity (obsah, zprávy, autoři, značky)
  --seznam <soubor>   soukromý seznam zakázaných výrazů (jinak POJISTKA_ZAKAZANE nebo git config pojistka.zakazane)
  --jen-obecne        bez soukromého seznamu (jen pro CI ve veřejném repozitáři)
Nalezenou hodnotu nikdy nevypisuje, jen místo a druh nálezu.
"""
import argparse
import hashlib
import os
import pathlib
import re
import subprocess
import sys
import unicodedata

KOREN = pathlib.Path(__file__).resolve().parent.parent
PRAVIDLA = [(n, re.compile(v)) for n, v in (
    ('soukromý klíč', r'BEGIN [A-Z ]*PRIVATE KEY'),
    ('token', r'\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}'
               r'|sk-(?:ant-)?[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|xox[bp]-[\w-]{10,}|AIza[\w-]{30,})'),
    ('heslo v přiřazení', r'(?i)\b(?:heslo|password|secret|api[_-]?key)["\']?\s*[:=]\s*["\'][^"\']{6,}["\']'),
    ('cesta v domovské složce', r'/Users/[A-Za-z0-9._-]+'),
    ('cesta na disku', r'/Volumes/[A-Za-z0-9._-]+'),
    ('e-mail', r'[\w.+-]+@(?!example\.|users\.noreply\.github\.com|github\.com|anthropic\.com)'
               r'[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}'),
    ('IP adresa', r'(?<![\d.])(?!127\.|0\.0\.0\.0|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)(?:\d{1,3}\.){3}\d{1,3}(?![\d.])'),
    ('telefon', r'(?<!\d)\+?420 ?\d{3} ?\d{3} ?\d{3}(?!\d)'),
)]
ZAKAZANA_JMENA = re.compile(r'(^|/)(\.env(\..*)?|.*\.(pem|key|p12|pfx)|plocha-(data|deniky|obrazky)\.js'
                           r'|nastaveni\.json|.*\.jsonl|denik\.md|DENIK[^/]*\.md)$', re.I)


VYJIMKY = set()   # přesné řádky ze soukromého seznamu; platí jen pro zakázané výrazy, ne pro obecná pravidla


# zveřejněná kontaktní adresa autora; jiná adresa dál neprojde
POVOLENE_ADRESY = ('mealtiner@mealtiner.net',)


def bez_hacku(t):
    return ''.join(c for c in unicodedata.normalize('NFD', t) if not unicodedata.combining(c)).casefold()


def git(repo, *a):
    return subprocess.run(['git', '-C', str(repo), *a], capture_output=True, check=True).stdout


def seznam_vyrazu(cesta, repo):
    cesta = cesta or os.environ.get('POJISTKA_ZAKAZANE')
    if not cesta:
        try:
            cesta = git(repo, 'config', '--get', 'pojistka.zakazane').decode().strip()
        except (subprocess.CalledProcessError, OSError):
            cesta = ''
    if not cesta or not pathlib.Path(cesta).expanduser().is_file():
        raise SystemExit('pojistka: chybí soukromý seznam zakázaných výrazů (git config pojistka.zakazane <soubor>), nic neodesílám')
    ven = []
    VYJIMKY.clear()
    for r in pathlib.Path(cesta).expanduser().read_text(encoding='utf-8').splitlines():
        r = r.strip()
        if r.startswith('povolit:'):                # povolit: <soubor nebo autor> | <celý přesný řádek>
            kde, _, text = r[len('povolit:'):].partition('|')
            VYJIMKY.add((kde.strip(), text.strip()))
        elif r and not r.startswith('#'):
            v = re.escape(bez_hacku(r))
            ven.append((r, re.compile(rf'(?<![a-z0-9]){v}(?![a-z0-9])' if len(r) <= 4 else v)))
    if not ven:
        raise SystemExit('pojistka: seznam zakázaných výrazů je prázdný, nic neodesílám')
    return ven


def povolene():
    """sha256 převzatých souborů, které se neprocházejí (minifikované knihovny, obrázky)."""
    f = KOREN / 'pojistka/povolene-soubory.txt'
    return {r.split()[0] for r in f.read_text(encoding='utf-8').splitlines()
            if r.strip() and not r.startswith('#')} if f.is_file() else set()


def zkontroluj_text(kde, text, vyrazy):
    ven = []
    for i, radek in enumerate(text.split('\n'), 1):
        proverit = radek
        for adresa in POVOLENE_ADRESY:
            proverit = re.sub(rf'(?<![\w.+-]){re.escape(adresa)}(?![\w-])', '', proverit)
        ven += [f'{kde}:{i}: {n}' for n, v in PRAVIDLA if v.search(proverit)]
        klic = 'autor' if kde.endswith('(autor a zpráva)') else kde
        if (klic, radek.strip()) in VYJIMKY:
            continue
        holy = bez_hacku(radek)
        ven += [f'{kde}:{i}: zakázaný výraz „{n}“' for n, v in vyrazy if v.search(holy)]
    return ven


def zkontroluj_soubor(cesta, data, vyrazy, ok):
    ven = zkontroluj_text(f'{cesta} (jméno)', cesta, vyrazy)
    if ZAKAZANA_JMENA.search(cesta):
        ven.append(f'{cesta}: soubor tohoto druhu do veřejného repozitáře nepatří')
    if hashlib.sha256(data).hexdigest() in ok:
        return ven
    try:
        if b'\0' in data:
            raise UnicodeDecodeError('utf-8', b'', 0, 1, '')
        return ven + zkontroluj_text(cesta, data.decode('utf-8'), vyrazy)
    except UnicodeDecodeError:
        return ven + [f'{cesta}: binární soubor není v povolene-soubory.txt']


def strom(koren, vyrazy, ok):
    koren, ven = pathlib.Path(koren), []
    for f in sorted(koren.rglob('*')):
        r = f.relative_to(koren).as_posix()
        if '.git' in f.parts or '__pycache__' in f.parts:
            continue
        if f.is_symlink():
            ven.append(f'{r}: symbolický odkaz do veřejného repozitáře nepatří')
        elif f.is_file():
            ven += zkontroluj_soubor(r, f.read_bytes(), vyrazy, ok)
    return ven


def commity(repo, novy, stary, vyrazy, ok):
    """Každý nový commit zvlášť: co bylo přidáno a později smazáno, zůstává v historii."""
    ven = []
    rozsah = [novy, '--not', '--remotes'] if set(stary) == {'0'} else [f'{stary}..{novy}']
    for h in git(repo, 'rev-list', *rozsah).decode().split():
        ven += zkontroluj_text(f'commit {h[:7]} (autor a zpráva)', git(repo, 'show', '-s', '--format=%an <%ae>%n%cn <%ce>%n%B',
                h).decode('utf-8', 'replace'), vyrazy)
        for c in git(repo, 'diff-tree', '-r', '-m', '--root', '--no-commit-id', '--no-renames', '--diff-filter=AMT', '--name-only', '-z',
                     h).split(b'\0'):
            if c:
                c = c.decode('utf-8', 'surrogateescape')
                ven += [f'commit {h[:7]}: {x}' for x in zkontroluj_soubor(c, git(repo, 'cat-file', 'blob', f'{h}:{c}'), vyrazy, ok)]
    return ven


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument('--strom')
    p.add_argument('--pre-push', nargs='?', const='')
    p.add_argument('--seznam')
    p.add_argument('--jen-obecne', action='store_true')
    a, _ = p.parse_known_args(argv)
    repo = '.' if a.pre_push is not None else (a.strom or '.')
    vyrazy = [] if a.jen_obecne else seznam_vyrazu(a.seznam, repo)
    ok, nalezy = povolene(), []
    if a.pre_push is not None:
        for radek in sys.stdin.read().split('\n'):
            x = radek.split()
            if len(x) != 4 or set(x[1]) == {'0'}:      # smazání větve nic nezveřejňuje
                continue
            nalezy += zkontroluj_text('jméno větve nebo značky', x[2], vyrazy)
            if git('.', 'cat-file', '-t', x[1]).strip() == b'tag':
                nalezy += zkontroluj_text('anotovaná značka', git('.', 'cat-file', 'tag', x[1]).decode('utf-8', 'replace'), vyrazy)
            nalezy += commity('.', x[1], x[3], vyrazy, ok)
    elif a.strom:
        nalezy = strom(a.strom, vyrazy, ok)
    else:
        p.error('chybí --strom nebo --pre-push')
    nalezy = list(dict.fromkeys(nalezy))
    for n in nalezy[:60]:
        print(n, file=sys.stderr)
    if nalezy:
        sys.exit(f'pojistka: {len(nalezy)} nálezů, ODESLÁNÍ ZASTAVENO')
    print('pojistka: bez nálezů' + (' (jen obecná pravidla)' if a.jen_obecne else ''))


if __name__ == '__main__':
    main()
