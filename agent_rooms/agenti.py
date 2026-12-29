"""Agenti z definic Claude Code a jejich deníky. Deník má jen agent, kterému ho člověk zapíše do nastavení."""
import glob
import os
import pathlib
import re

from .nastaveni import CLAUDE, DATA, N
from .pomucky import js, kratce, maska, mtime, smi_cist, uloz, zapis

DATUM = re.compile(r'(20\d\d)-(\d\d)-(\d\d)(?:[ T]+(\d\d)[:.](\d\d))?')
DATUM_CZ = re.compile(r'(?<!\d)(\d{1,2})\. ?(\d{1,2})\. ?(20\d\d)')


def hlavicka(soubor):
    """name a description z hlavičky definice agenta."""
    try:
        t = pathlib.Path(soubor).read_text('utf-8', 'replace')[:6000]
    except OSError:
        return {}
    m = re.match(r'---\s*\n(.*?)\n---', t, re.S)
    return {k: v.strip().strip('"\'') for k, v in re.findall(r'^(name|description):[ \t]*(.+)$', m[1], re.M)} if m else {}


def sber_agenti(ted, proj):
    """Definice agentů uživatele a projektů → {klíč: {jmeno, role, cele, projekt}}. Název „Jméno - role“ se rozdělí."""
    ven = {}
    zdroje = [('', CLAUDE / 'agents')] + [(i, pathlib.Path(p['cesta']) / '.claude/agents') for i, p in proj.p.items()]
    for pid, slozka in zdroje:
        for f in sorted(glob.glob(glob.escape(str(slozka)) + '/**/*.md', recursive=True)):
            h = hlavicka(f) if smi_cist(f) else {}
            if not h.get('name'):
                continue
            jmeno, _, role = h['name'].partition(' - ')
            klic = pathlib.Path(f).stem if pathlib.Path(f).stem not in ven else f'{pid}:{pathlib.Path(f).stem}'
            ven[klic] = {'soubor': klic, 'cele': h['name'], 'jmeno': kratce(jmeno, 34), 'projekt': pid,
                         'role': kratce(role or re.split(r'(?<=[.!?])\s', h.get('description') or 'agent')[0], 80)}
    uloz('agenti', {'cas': ted, 'a': ven})
    return ven


def rozdel_denik(text, kolik=8, delka=2200):
    """→ (počet zápisů, datum posledního RRRRMMDD…, [[nadpis, text]] od nejnovějšího)."""
    z = []
    for b in re.split(r'(?m)^(?=#{2,3} )', text):
        h, _, x = b.partition('\n')
        m, c = DATUM.search(h), DATUM_CZ.search(h)
        if not (m or c) or not x.strip():
            continue
        d = m[1] + m[2] + m[3] + (m[4] or '00') + (m[5] or '00') if m else f'{c[3]}{int(c[2]):02}{int(c[1]):02}0000'
        z.append((d, len(z), maska(h.lstrip('# ').strip()), x.strip()))
    n = len(z)
    z.sort(reverse=True)
    ven = []
    for _, _, h, x in z:
        x = maska(x)
        if len(x) > delka:
            x = x[:delka].rsplit('\n', 1)[0] + '\n\nZápis pokračuje v souboru.'
        if [h, x] not in ven:
            ven.append([h, x])
        if len(ven) == kolik:
            break
    return n, (z[0][0] if z else ''), ven


def sber_deniky(ted, agenti):
    """Deníky z nastavení do vlastního skriptu pro stránku; přepíše se jen při změně."""
    ven = []
    for jmeno, soubor in sorted(N['deniky'].items()):
        f = pathlib.Path(soubor).expanduser()
        a = next((x for k, x in agenti.items() if jmeno in (k, x['cele'], x['jmeno'])), None)
        try:
            t = f.read_text('utf-8') if f.suffix == '.md' and smi_cist(f) else ''
        except (OSError, UnicodeDecodeError):
            t = ''
        if not t:
            continue
        n, d, z = rozdel_denik(t)
        ven.append({'k': a['soubor'] if a else jmeno, 'j': a['jmeno'] if a else jmeno, 'r': a['role'] if a else 'agent', 'c': str(f),
                    'n': n, 'v': len(t) // 1024, 'z': z,
                    'p': f'{int(d[6:8])}. {int(d[4:6])}. {d[:4]}' if d else ''})
    text, cil = js('PLOCHA_DENIKY', ven), DATA / 'plocha-deniky.js'
    if not os.path.exists(cil) or cil.read_text('utf-8') != text:
        zapis(cil, text)
    uloz('deniky', {'cas': ted, 'verze': int(mtime(cil)) if ven else 0, 'soubory': [x['c'] for x in ven]})
