"""Malý místní server. Poslouchá jen na 127.0.0.1 a data vydá jen prohlížeči, který přišel s klíčem vygenerovaným při spuštění."""
import hmac
import http.cookies
import http.server
import json
import os
import pathlib
import secrets
import subprocess
import threading

from . import sber, ukazka, vzhled
from .nastaveni import DATA, MAC, MEZI, WEB
from .pomucky import bezpecna, cti, zapis

STATICKE = {'/': ('index.html', 'text/html'), '/plocha.js': ('plocha.js', 'text/javascript'),
            '/three-plocha.js': ('three-plocha.js', 'text/javascript'),
            '/ikona.svg': ('ikona.svg', 'image/svg+xml')}
DATOVE = {'/plocha-data.js', '/plocha-deniky.js', '/plocha-obrazky.js'}
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; "
       "frame-ancestors 'none'; base-uri 'none'; form-action 'none'")


def ukaz_soubor(cesta):
    """Ukáže soubor nebo složku ve správci souborů. Jen výstupy a deníky, které plocha sama nabízí; nic se nespouští."""
    c = pathlib.Path(cesta)
    povolene = {s['c'] for s in (cti(MEZI / 'prepisy.json', {}) or {}).get('soubory')
                or []} | set((cti(MEZI / 'deniky.json', {}) or {}).get('soubory') or [])
    if str(c) not in povolene or not bezpecna(c) or not c.exists():
        return False
    subprocess.Popen(['/usr/bin/open', '-R', str(c)] if MAC else ['xdg-open', str(c.parent)], stdin=subprocess.DEVNULL,
                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return True


class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, port, ukazkovy=False):
        super().__init__(('127.0.0.1', port), Obsluha)
        self.klic, self.ukazkovy, self.zamek, self.soubory = secrets.token_urlsafe(24), ukazkovy, threading.Lock(), {}
        self.adresy = {f'127.0.0.1:{self.server_port}', f'localhost:{self.server_port}'}
        self.susenka = f'agent_rooms_{self.server_port}'

    @property
    def adresa(self):
        return f'http://127.0.0.1:{self.server_port}/?klic={self.klic}'

    def seber(self):
        with self.zamek:
            if self.ukazkovy:
                self.soubory = ukazka.soubory()
            else:
                sber.rychle()


class Obsluha(http.server.BaseHTTPRequestHandler):
    server_version, sys_version = 'agent-rooms', ''

    def log_message(self, *a):
        pass

    def odpovez(self, kod, telo=b'', typ='text/plain', **hlavicky):
        self.send_response(kod)
        for k, v in {'Content-Type': f'{typ}; charset=utf-8', 'Content-Length': str(len(telo)), 'Cache-Control': 'no-store',
                     'X-Content-Type-Options': 'nosniff',
                     'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin', 'Content-Security-Policy': CSP,
                     **hlavicky}.items():
            self.send_header(k.replace('_', '-'), v)
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(telo)

    def smi(self):
        c = http.cookies.SimpleCookie()
        try:
            c.load(self.headers.get('Cookie') or '')
        except http.cookies.CookieError:
            return False
        k = c.get(self.server.susenka)
        return bool(k) and hmac.compare_digest(k.value.encode(), self.server.klic.encode())

    def do_GET(self):
        cesta, _, dotaz = self.path.partition('?')
        if self.headers.get('Host') not in self.server.adresy:            # obrana proti cizí doméně nasměrované na localhost
            return self.odpovez(403)
        if cesta == '/' and dotaz.startswith('klic='):
            if not hmac.compare_digest(dotaz[5:].encode(), self.server.klic.encode()):
                return self.odpovez(403, 'Neplatný klíč. Otevřete adresu, kterou program vypsal při spuštění.'.encode())
            return self.odpovez(303, Location='/',
                                Set_Cookie=f'{self.server.susenka}={self.server.klic}; HttpOnly; SameSite=Strict; Path=/')
        if not self.smi():
            return self.odpovez(403, 'Otevřete adresu, kterou program vypsal při spuštění.'.encode())
        if cesta in STATICKE:
            f, typ = STATICKE[cesta]
            return self.odpovez(200, (WEB / f).read_bytes(), typ)
        if cesta in DATOVE:
            jmeno = cesta[1:]
            if self.server.ukazkovy:
                return self.odpovez(200, self.server.soubory.get(jmeno, '').encode(), 'text/javascript')
            f = DATA / jmeno
            return self.odpovez(200, f.read_bytes() if f.is_file() else b'', 'text/javascript')
        return self.odpovez(404)

    do_HEAD = do_GET

    def do_POST(self):
        if self.headers.get('Host') not in self.server.adresy or not self.smi() or self.headers.get(
                'Origin') != f'http://{self.headers.get("Host")}':
            return self.odpovez(403)
        try:
            n = int(self.headers.get('Content-Length') or 0)
            d = json.loads(self.rfile.read(n) or b'{}') if 0 <= n <= 20000 else None
        except ValueError:
            d = None
        if not isinstance(d, dict):
            return self.odpovez(400)
        try:
            if self.path == '/api/sber':
                self.server.seber()
            elif self.path == '/api/vzhled' and self.server.ukazkovy:
                ukazka.zvol(d)
            elif self.path == '/api/vzhled':
                with self.server.zamek:
                    chyba = vzhled.zmena(d, (cti(MEZI / 'tema.json', {}) or {}).get('p') or {})
                if chyba:
                    return self.odpovez(409, chyba.encode())
            elif self.path == '/api/ukaz' and not self.server.ukazkovy:
                if not ukaz_soubor(str(d.get('cesta') or '')):
                    return self.odpovez(404)
            else:
                return self.odpovez(404)
        except Exception as e:                                            # stránka dostane chybu, server běží dál
            print(f'agent-rooms: {self.path}: {type(e).__name__}: {e}', flush=True)
            return self.odpovez(500)
        return self.odpovez(204)


def zapis_vzor():
    """Založí nastaveni.json s výchozími hodnotami, když ještě není."""
    from .nastaveni import VYCHOZI
    f = DATA / 'nastaveni.json'
    if not os.path.exists(f):
        zapis(f, json.dumps(VYCHOZI, ensure_ascii=False, indent=2) + '\n')
    return f
