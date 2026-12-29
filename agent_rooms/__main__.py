"""Příkazová řádka.

  python3 agent-rooms.py                     spustí plochu a otevře ji v prohlížeči
  python3 agent-rooms.py --ukazka            plocha s vymyšlenými daty, vaše záznamy ani projekty se nečtou
  python3 agent-rooms.py nastaveni           založí a vypíše cestu k souboru s nastavením
  python3 agent-rooms.py vzhled katalog      pravidla a kusy pro návrh vzhledu místnosti
  python3 agent-rooms.py vzhled navrh <id>   uloží návrh vzhledu (JSON na vstupu) ke schválení na ploše
"""
import argparse
import sys
import webbrowser

from . import __version__, server, vzhled


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if argv[:1] == ['vzhled']:
        return vzhled.main(argv[1:])
    if argv == ['nastaveni']:
        print(server.zapis_vzor())
        return 0
    p = argparse.ArgumentParser(prog='agent-rooms.py', description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--ukazka', '--demo', action='store_true', help='vymyšlená data')
    p.add_argument('--port', type=int, default=8765, help='port na 127.0.0.1 (0 = volný)')
    p.add_argument('--bez-okna', action='store_true', help='neotevírat prohlížeč')
    p.add_argument('--version', action='version', version=__version__)
    a = p.parse_args(argv)
    try:
        s = server.Server(a.port, a.ukazka)
    except OSError as e:
        print(f'Port {a.port} nejde otevřít ({e.strerror}). Zkuste --port 0.', file=sys.stderr)
        return 1
    print(f'Plocha běží na {s.adresa}\nUkončíte ji klávesami Ctrl+C.', flush=True)
    if not a.bez_okna:
        webbrowser.open(s.adresa)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        s.server_close()
    return 0


if __name__ == '__main__':
    sys.exit(main())
