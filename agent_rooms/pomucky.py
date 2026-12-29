"""Drobnosti pro všechny sběrače: čtení a zápis, maskování tajemství, časy."""
import datetime as dt
import json
import os
import pathlib
import re
import subprocess

from .nastaveni import MEZI, N

# části cest, které se nikdy nečtou ani neukazují
ZAKAZANE = ('.env', '.pem', '.key', '.p12', 'id_rsa', 'id_ed25519', '.ssh/', '.aws/', '.gnupg/', '.netrc', 'credentials', 'secrets',
            *N['zakazane'])


def cti(cesta, vychozi=None):
    try:
        return json.loads(pathlib.Path(cesta).read_text(encoding='utf-8'))
    except (OSError, ValueError, UnicodeDecodeError):
        return vychozi


def zapis(cesta, text):
    """Atomicky a jen pro vlastníka (600)."""
    cesta = pathlib.Path(cesta)
    cesta.parent.mkdir(parents=True, exist_ok=True)
    tmp = cesta.with_name(f'{cesta.name}.{os.getpid()}.tmp')
    fd = os.open(str(tmp), os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        f.write(text)
    os.replace(str(tmp), str(cesta))


def uloz(jmeno, obj):
    zapis(MEZI / f'{jmeno}.json', json.dumps(obj, ensure_ascii=False))


def js(nazev, obj):
    """JSON jako skript pro stránku; „<“ a oddělovače řádků nesmí rozbít skript."""
    t = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return f'window.{nazev}=' + t.replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029') + ';'


def mtime(c):
    try:
        return os.path.getmtime(c)
    except OSError:
        return 0


def bezpecna(c):
    return not any(z.lower() in str(c).lower() for z in ZAKAZANE)


def smi_cist(c):
    """Jako bezpecna(), ale hlídá i cíl symbolického odkazu, aby cizí projekt nenasměroval čtení na soubor s přístupy."""
    return bezpecna(c) and bezpecna(os.path.realpath(c))


def cas_iso(t):
    """ISO čas (i se Z) → sekundy; None při chybě."""
    try:
        return dt.datetime.fromisoformat(str(t).replace('Z', '+00:00')).timestamp()
    except ValueError:
        return None


def kratce(t, n=140):
    t = re.sub(r'\s+', ' ', str(t or '')).strip()
    return t if len(t) <= n else t[:n - 1].rstrip() + '…'


def maska(t):
    """Skryje e-maily, telefony, IP adresy, dlouhé otisky a tokeny."""
    t = re.sub(r'\b(?:gh[pousr]_|github_pat_|sk-|xox[bp]-|AKIA)[\w-]+', '[tajemství]', t)
    t = re.sub(r'(?i)\b(heslo|password|token|secret|api[_-]?key)(\s*[:=]\s*)\S{6,}', r'\1\2[tajemství]', t)
    t = re.sub(r'[\w.+-]+@[\w-]+\.[\w.]+', '[e-mail]', t)
    t = re.sub(r'(?<![\d.])\+?\d{1,3}[ ]?\d{3}[ ]\d{3}[ ]\d{3}(?!\d)|(?<!\d)\d{3}[ ]\d{3}[ ]\d{3}(?!\d)', '[telefon]', t)
    t = re.sub(r'\b\d{1,3}(?:\.\d{1,3}){3}\b', '[adresa]', t)
    return re.sub(r'\b[0-9a-fA-F]{32,}\b', '[otisk]', t)


def konec_souboru(cesta, bajtu=160_000):
    """Poslední celé řádky JSONL."""
    try:
        with open(cesta, 'rb') as f:
            f.seek(0, 2)
            velikost = f.tell()
            f.seek(max(0, velikost - bajtu))
            data = f.read()
    except OSError:
        return []
    radky = data.split(b'\n')
    if velikost > bajtu:
        radky = radky[1:]
    ven = []
    for r in radky:
        if r.startswith(b'{'):
            try:
                ven.append(json.loads(r.decode('utf-8', 'replace')))
            except ValueError:
                pass
    return ven


# Procházejí se i cizí repozitáře: jejich .git/config nesmí při čtení spustit žádný program (podpisy, fsmonitor, hooky).
GIT_BEZPECNE = ('-c', 'log.showSignature=false', '-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null')


def git(repo, *a):
    try:
        r = subprocess.run(['git', *GIT_BEZPECNE, '-C', str(repo), *a], capture_output=True, text=True, timeout=12)
        return r.stdout.strip() if r.returncode == 0 else ''
    except (OSError, subprocess.SubprocessError):
        return ''


def cesky_kdy(t, ted):
    if not t:
        return ''
    d, n = dt.datetime.fromtimestamp(t), dt.datetime.fromtimestamp(ted)
    h = f'{d.hour}.{d.minute:02}'
    if d.date() == n.date():
        return f'dnes v {h}'
    if d.date() == (n - dt.timedelta(days=1)).date():
        return f'včera v {h}'
    return f'{d.day}. {d.month}. v {h}' if d.year == n.year else f'{d.day}. {d.month}. {d.year}'


def trva(s):
    s = max(0, int(s))
    if s < 3600:
        return f'{max(1, s // 60)} min'
    if s < 86400:
        return f'{s // 3600} h'
    d = s // 86400
    return f'{d} {"den" if d == 1 else "dny" if d < 5 else "dní"}'
