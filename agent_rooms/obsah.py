"""Obsah projektů pro vzhled místností: motiv, téma, logo a volitelně snímek živého webu. Vše zůstává na tomhle počítači."""
import base64
import glob
import os
import pathlib
import re
import subprocess
import tempfile

from . import vzhled
from .nastaveni import DATA, MAC, MEZI, N
from .pomucky import bezpecna, cti, js, smi_cist, uloz, zapis

# pořadí rozhoduje: první shoda v názvu má přednost před shodou v popisu
ZAMERENI = (
    ('stavba', r'konstrukc|stavebn|staveniš|construction'),
    ('laborator', r'\bai\b|agent|umělá intel|\bllm\b|machine learning|claude|codex'),
    ('larp', r'larp|hrdin|\bdrak|fantasy|\brpg\b|dungeon'),
    ('skola', r'škol|výuk|písemk|kurz|lektor|vzděláv|studi(?!o)|\bschool|course|lesson|teach'),
    ('veda', r'\bvěd|výzkum|znalostn|research|science|dataset'),
    ('obchod', r'e-?shop|obchod|prodej|půjč|realit|nemovit|\bsklad|\bkáv|hotel|\bstore\b|commerce'),
    ('urad', r'certifik|dokumentac|rejstřík|výkaz|účetn|faktur|právn|legal|financ|invoice|accounting'),
    ('spolek', r'spolek|mládež|komunit|členov|community'),
    ('tiskarna', r'publikac|časopis|brožur|\bblog\b|magazine'),
    ('dilna', r'plugin|balíč|nástroj|knihovna pro|konektor|automat|\bcli\b|library|framework|\btool'),
)
PODLE_TYPU = {'publikace': 'tiskarna', 'balik': 'dilna', 'nastroj': 'dilna', 'web': 'studio', 'aplikace': 'dilna', 'agenda': 'kancelar'}
CHROME = pathlib.Path('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
SLOZKY = ('', 'web/', 'app/', 'docs/')
LOGA = tuple(s + v for v in ('public/*logo*.svg', 'public/images/*logo*.svg', 'static/*logo*.svg', 'assets/*logo*.svg', '*logo*.svg',
                             'public/favicon.svg', 'favicon.svg',
                             'public/apple-touch-icon.png', 'public/*logo*.png', 'assets/*logo*.png', '*logo*.png', 'public/favicon.png')
                             for s in SLOZKY)
DOMENA = re.compile(r'([a-z0-9-]+\.)+[a-z]{2,}\Z')
WEB_STARI, WEB_NAJEDNOU = 7 * 86400, 3


def motiv(p):
    """Motiv místnosti: vlastní volba → zaměření podle názvu, pak popisu → typ projektu."""
    if p.get('motiv') in vzhled.BARVY:
        return p['motiv']
    for text in (p.get('nazev') or '', p.get('popis') or ''):
        for m, vzor in ZAMERENI:
            if re.search(vzor, text.lower()):
                return m
    return PODLE_TYPU.get(p.get('typ'), 'studio' if p.get('zivy') else 'kancelar')


def zacatek(c, znaku=2500):
    """Úvod dokumentu: nadpis a text před druhým oddílem, bez tabulek, kódu a technických seznamů."""
    try:
        t = c.read_text('utf-8', 'replace')[:20000] if c.is_file() and smi_cist(c) else ''
    except OSError:
        return ''
    t = re.sub(r'```.*?(```|\Z)', ' ', t, flags=re.S)
    t = re.sub(r'https?://\S+|`[^`]*`|\([^)]*/[^)]*\)', ' ', t)
    radky, nadpisu = [], 0
    for r in t.splitlines():
        if r.startswith('## '):
            nadpisu += 1
            if nadpisu > 1:
                break
        if not r.startswith('|'):
            radky.append(r)
    return '\n'.join(radky)[:znaku]


def casti_projektu(p):
    """[(váha, text)]: o čem projekt je. Čtou se jen popisy, ne kód ani konverzace."""
    c, jmena, nadpisy = pathlib.Path(p['cesta']), [], ''
    for d in ('docs', 'content', 'obsah'):
        try:
            jmena += [re.sub(r'[-_.\d]+', ' ', x.name) for x in os.scandir(c / d) if not x.name.startswith('.') and bezpecna(x.path)][:60]
        except OSError:
            pass
    for n in ('ROADMAP.md', 'ROADMAPA.md'):
        if not smi_cist(c / n):
            continue
        try:
            nadpisy += ' '.join(r for r in (c / n).read_text('utf-8', 'replace').splitlines() if r.startswith('#'))[:3000]
        except OSError:
            pass
    return [(6, p.get('nazev') or ''), (4, p.get('popis') or ''), (2.5, zacatek(c / 'README.md')), (.7, nadpisy), (.7, ' '.join(jmena))]


def sber_tema(ted, proj):
    """Téma projektů z jejich popisů → návrh vzhledu místnosti. Ukládají se jen skóre a jednotlivá slova."""
    ven = {}
    for i, p in proj.p.items():
        if os.path.isdir(p['cesta']):
            casti = casti_projektu(p)
            ven[i] = (vzhled.tema(casti), casti, motiv(p))
    vz = vzhled.vzacnost([x[0] for x in ven.values()]) if len(ven) >= 12 else {}      # z pár projektů se vzácnost poznat nedá
    for i, (sk, casti, m) in list(ven.items()):
        sk = {k: round(x * vz.get(k, 1), 2) for k, x in sk.items()}
        r, proc_ = vzhled.navrhni(sk, casti, m)
        ven[i] = {'skore': sk, 'recept': r, 'proc': proc_}
    uloz('tema', {'cas': ted, 'p': ven})


def data_uri(cesta, typ):
    return f'data:{typ};base64,' + base64.b64encode(pathlib.Path(cesta).read_bytes()).decode()


def zmensi(zdroj, cil, sirka, typ):
    """Zmenšení nástrojem sips, který je jen v macOS."""
    if not MAC:
        return False
    r = subprocess.run(['/usr/bin/sips', '-Z', str(sirka), '-s', 'format', typ, *(['-s', 'formatOptions', '70'] if typ == 'jpeg' else []),
                        str(zdroj), '--out', str(cil)], capture_output=True, timeout=20)
    return r.returncode == 0 and cil.is_file()


def barva_svg(t):
    """Nejčastější výrazná barva loga, ztmavená tak, aby na ní byl čitelný bílý text."""
    n = {}
    for h in re.findall(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b', t):
        h = h if len(h) == 6 else ''.join(x * 2 for x in h)
        r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
        if max(r, g, b) - min(r, g, b) > 50:
            n[(r, g, b)] = n.get((r, g, b), 0) + 1
    if not n:
        return ''
    jas = lambda c: .2126 * c[0] + .7152 * c[1] + .0722 * c[2]      # noqa: E731
    tmave = {c: k for c, k in n.items() if jas(c) <= 115}
    c = max(tmave or n, key=(tmave or n).get)
    while jas(c) > 115:
        c = tuple(int(x * .9) for x in c)
    return '#%02x%02x%02x' % c


def logo(c):
    """→ {logo: data URI, barva} z vlastních souborů projektu, nebo {}"""
    for vzor in LOGA:
        for f in sorted(glob.glob(glob.escape(str(c)) + '/' + vzor)):
            v = os.path.getsize(f)
            if not smi_cist(f) or re.search(r'white|bil[ay]|nega', f.lower()) or not 200 < v < 400_000:
                continue
            if f.endswith('.svg'):
                t = pathlib.Path(f).read_text('utf-8', 'replace')
                m = re.search(r'<svg\b[^>]*>', t)
                if not m or v > 120_000 or re.search(r'<script|<foreignObject|\son\w+\s*=|(?:href|src)\s*=\s*["\'](?!#|data:)', t):
                    continue
                if not re.search(r'\swidth\s*=', m[0]):       # bez rozměrů by ho WebKit nenakreslil
                    vb = re.search(r'viewBox\s*=\s*["\']([-\d.\s,]+)', m[0])
                    x = re.split(r'[\s,]+', vb[1].strip()) if vb else []
                    if len(x) != 4:
                        continue
                    t = t.replace(m[0], m[0].replace('<svg', f'<svg width="{x[2]}" height="{x[3]}"', 1), 1)
                return {'logo': 'data:image/svg+xml;base64,' + base64.b64encode(t.encode()).decode(), 'barva': barva_svg(t)}
            if v < 60_000:
                return {'logo': data_uri(f, 'image/png')}
            cil = MEZI / 'obrazky' / 'logo.png'
            if zmensi(f, cil, 256, 'png'):
                return {'logo': data_uri(cil, 'image/png')}
    return {}


def snimek(domena, cil):
    """Úvodní stránka veřejného webu jako malý obrázek. Prohlížeč se spustí s prázdným profilem, takže bez přihlášení a cookies."""
    with tempfile.TemporaryDirectory() as t:
        f = pathlib.Path(t) / 'web.png'
        try:
            subprocess.run([str(CHROME), '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions', '--hide-scrollbars',
                            '--window-size=1280,860', '--virtual-time-budget=7000',
                            f'--user-data-dir={t}/profil', f'--screenshot={f}', f'https://{domena}/'], capture_output=True, timeout=40)
        except (OSError, subprocess.SubprocessError):
            pass
        return f.is_file() and f.stat().st_size > 6000 and zmensi(f, cil, 560, 'jpeg')


def sber_obrazky(ted, proj):
    """Loga ze souborů projektů a při zapnutém nastavení jednou za týden snímek živého webu (nejvýš tři za běh)."""
    (MEZI / 'obrazky').mkdir(parents=True, exist_ok=True)
    weby, ven, zbyva = dict((cti(MEZI / 'obrazky.json', {}) or {}).get('w') or {}), {}, WEB_NAJEDNOU
    for i, p in proj.p.items():
        if not os.path.isdir(p['cesta']):
            continue
        o = logo(p['cesta'])
        d = re.sub(r'^https?://|/.*$', '', (p.get('zivy') or '').lower())
        if N['snimky_webu'] and MAC and CHROME.is_file() and DOMENA.match(d):
            f, w = MEZI / 'obrazky' / f'{d}.jpg', weby.get(d) or {}
            if zbyva and ted - (w.get('kdy') or 0) > (WEB_STARI if w.get('ok') else 86400):
                zbyva -= 1
                weby[d] = {'kdy': ted, 'ok': bool(snimek(d, f)) or bool(w.get('ok') and f.is_file())}
            if (weby.get(d) or {}).get('ok') and f.is_file():
                o['web'] = data_uri(f, 'image/jpeg')
        if o:
            ven[i] = o
    zapis(DATA / 'plocha-obrazky.js', js('PLOCHA_OBRAZKY', ven))
    uloz('obrazky', {'cas': ted, 'w': weby, 'verze': ted})
