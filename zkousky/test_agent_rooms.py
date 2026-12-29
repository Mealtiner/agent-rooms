"""Zkoušky bez sítě a bez skutečných dat. Spuštění: python3 -B -m unittest discover -s zkousky"""
import http.client
import json
import os
import pathlib
import re
import subprocess
import sys
import tempfile
import threading
import unittest

KOREN = pathlib.Path(__file__).resolve().parent.parent
_docasna = tempfile.TemporaryDirectory()
DOMOV = pathlib.Path(os.path.realpath(_docasna.name)) / 'domov'
DOMOV.mkdir()
os.environ.update(AGENT_ROOMS_DOMOV=str(DOMOV), AGENT_ROOMS_DATA=str(DOMOV / 'data'))
sys.path.insert(0, str(KOREN))

from agent_rooms import agenti, github, obsah, pomucky, projekty, sber, server, ukazka, vzhled, zaznamy  # noqa: E402

TED = 1_800_000_000


def tearDownModule():
    _docasna.cleanup()


class Maskovani(unittest.TestCase):
    def test_tajemstvi_zmizi(self):
        for t in ('ghp' + '_' + 'a1' * 12, 'token: ' + 'x' * 12, 'jana@' + 'example.com', '192.0.2' + '.7', '+420 ' + '601 602 603',
                  'ab' * 20):
            self.assertNotIn(t.split(': ')[-1], pomucky.maska(f'něco {t} dál'), t)

    def test_zakazane_soubory(self):
        for c in ('/a/.env', '/a/.ENV.local', '/a/klic.pem', '/a/.ssh/config', '/a/credentials.json'):
            self.assertFalse(pomucky.bezpecna(c), c)
        self.assertTrue(pomucky.bezpecna('/a/README.md'))

    def test_data_nerozbiji_skript(self):
        self.assertNotIn('<', pomucky.js('X', {'a': '</script><b>'}))


class Zaznamy(unittest.TestCase):
    def test_prikaz_ani_obsah_se_neberou(self):
        with tempfile.TemporaryDirectory() as t:
            f = pathlib.Path(t) / 'p.jsonl'
            kroky = [{'type': 'tool_use', 'id': '1', 'name': 'Bash', 'input': {'command': 'cat /x/tajny-prikaz',
                    'description': 'Spustit testy'}},
                     {'type': 'tool_use', 'id': '2', 'name': 'Write', 'input': {'file_path': '/x/y/a.py', 'content': 'tajny-obsah'}},
                     {'type': 'text', 'text': 'tajna-konverzace'}]
            f.write_text(json.dumps({'type': 'assistant', 'cwd': '/x/y', 'message': {'content': kroky}}) + '\n')
            r = zaznamy.rozbor(f)
        self.assertEqual([k[1] for k in r['kroky']], ['Spustit testy', 'zapisuje a.py'])
        self.assertNotRegex(json.dumps(r['kroky']), 'tajn')

    def test_otevrena_otazka(self):
        with tempfile.TemporaryDirectory() as t:
            f = pathlib.Path(t) / 'p.jsonl'
            q = {'type': 'tool_use', 'id': '1', 'name': 'AskUserQuestion', 'input': {'questions': [{'question': 'Modrou?'}]}}
            f.write_text(json.dumps({'type': 'assistant', 'message': {'content': [q]}}) + '\n')
            self.assertEqual(zaznamy.rozbor(f)['ceka'], 'Modrou?')
            with f.open('a') as g:
                g.write(json.dumps({'type': 'user', 'message': {'content': [{'type': 'tool_result', 'tool_use_id': '1'}]}}) + '\n')
            self.assertEqual(zaznamy.rozbor(f)['ceka'], '')


class Projekty(unittest.TestCase):
    def test_vlastnik(self):
        for u in ('https://github.com/abc/de-f.git', 'git@github.com:abc/de-f.git', 'ssh://git@github.com/abc/de-f'):
            self.assertEqual(projekty.vlastnik_a_repo(u), 'abc/de-f', u)
        self.assertEqual(projekty.vlastnik_a_repo('https://gitlab.com/a/b.git'), '')

    def test_nejdelsi_cesta_vyhrava(self):
        p = projekty.Projekty({'a': {'cesta': '/p/a'}, 'b': {'cesta': '/p/a/vnitrni', 'kopie': ['/jinde/b']}})
        self.assertEqual([p.najdi(x) for x in ('/p/a/x.py', '/p/a/vnitrni/x.py', '/jinde/b/x', '/p/ab', None)], ['a', 'b', 'b', None, None])


class GitHub(unittest.TestCase):
    @staticmethod
    def pr(kontroly, **k):
        return dict({'mergeable': 'MERGEABLE', 'commits': {'nodes': [{
                                                                      'commit': {'statusCheckRollup': {
                                                                              'contexts': {'nodes': kontroly}}}}]}}, **k)

    def test_stavy(self):
        ok, ne, bezi = {'name': 't', 'conclusion': 'SUCCESS', 'status': 'COMPLETED'}, {'name': 't', 'conclusion': 'FAILURE'}, {'name': 't',
                'status': 'IN_PROGRESS'}
        for p, smim, ceka in ((self.pr([ok]), True, 'clovek'), (self.pr([ok]), False, 'ok'), (self.pr([ok, ne]), True, 'chyba'),
                              (self.pr([bezi]), True, 'bezi'), (self.pr([]), True, 'bez'),
                              (self.pr([ok], mergeable='CONFLICTING'), True, 'chyba'),
                              (self.pr([ok], autoMergeRequest={'enabledAt': 'x'}), True, 'ok')):
            self.assertEqual(github.stav_pr(p, smim)[0], ceka)

    def test_stoh(self):
        a, b = {'repo': 'r', 'c': '1', 's': 'clovek', 'hlava': 'x', 'commity': ['x']}, {'repo': 'r', 'c': '2', 's': 'clovek', 'hlava': 'y',
                'commity': ['x', 'y']}
        github.oznac_stohy([a, b])
        self.assertEqual((a['soucast'], b['zahrnuje']), ('2', ['1']))


class Vzhled(unittest.TestCase):
    def test_katalog_odpovida_strance(self):
        t = (KOREN / 'agent_rooms/web/plocha.js').read_text('utf-8')
        kusy = set(re.findall(r"^ '?([a-z-]+)'?\(g\)\{", t[t.index('const KUSY={'):t.index('const KUS=')], re.M))
        motivy = set(re.findall(r'^ ([a-z]+):\{podl', t, re.M))
        self.assertEqual(kusy | {f'{m}-{x}' for m in motivy for x in 'abc'}, set(vzhled.KATALOG))
        self.assertEqual(motivy, set(vzhled.BARVY))
        self.assertLessEqual({m for m, _ in obsah.ZAMERENI} | set(obsah.PODLE_TYPU.values()), motivy)

    def test_recept_jen_z_katalogu(self):
        r, chyby = vzhled.over({'a': 'kavovar', 'skript': 'x', 'tab': '#112233'})
        self.assertEqual((r, chyby), ({'a': 'kavovar', 'tab': '#112233'}, []))
        self.assertTrue(vzhled.over({'a': '<script>'})[1])
        self.assertTrue(vzhled.over({'a': 'lupa'})[1])

    def test_tema_z_popisu(self):
        casti = [(6, 'Pražírna'), (4, 'káva, kávovar, e-shop, objednávky a zásilky')]
        r, proc = vzhled.navrhni(vzhled.tema(casti), casti, 'obchod')
        self.assertEqual(r['a'], 'kavovar')
        self.assertIn('káva', proc)

    def test_volba_se_ulozi(self):
        t = {'x': {'recept': {'a': 'kavovar'}, 'skore': {'kavovar': 9}}}
        self.assertEqual(vzhled.zmena({'id': 'x', 'akce': 'pouzit'}, t), '')
        self.assertEqual(vzhled.cti('stav.json')['x']['recept'], {'a': 'kavovar'})
        self.assertTrue(vzhled.zmena({'id': '../x', 'akce': 'pouzit'}, t))


class Obsah(unittest.TestCase):
    def test_logo_se_skriptem_se_odmitne(self):
        with tempfile.TemporaryDirectory() as t:
            f = pathlib.Path(t) / 'logo.svg'
            telo = '<svg viewBox="0 0 9 9">' + '<path fill="#c02020" d="M0 0h9v9z"/>' * 8
            f.write_text(telo + '</svg>')
            self.assertIn('logo', obsah.logo(t))
            f.write_text(telo + '<script>1</script></svg>')
            self.assertEqual(obsah.logo(t), {})

    def test_denik(self):
        n, d, z = agenti.rozdel_denik('# D\n\n## 2026-01-02 druhý\nb\n\n## 1. 1. 2026 první\na\n')
        self.assertEqual((n, d[:8], [x[0] for x in z]), (2, '20260102', ['2026-01-02 druhý', '1. 1. 2026 první']))


class CelySber(unittest.TestCase):
    def test_projekt_ze_sezeni(self):
        """Repozitář, ve kterém běží sezení, dostane místnost i bez jakéhokoli nastavení."""
        p = DOMOV / 'prace/kavarna'
        p.mkdir(parents=True)
        (p / 'README.md').write_text('# Kavárna\n\nE-shop s kávou a kávovary.\n')
        g = ['git', '-c', 'user.name=x', '-c', 'user.email=x@example.com', '-c', 'commit.gpgsign=false', '-C', str(p)]
        for a in (['init', '-q'], ['add', '.'], ['commit', '-qm', 'x']):
            subprocess.run([*g, *a], check=True)
        (DOMOV / '.claude/sessions').mkdir(parents=True)
        (DOMOV / '.claude/sessions/1.json').write_text(json.dumps({'sessionId': 's1', 'name': 'Košík', 'cwd': str(p), 'status': 'busy',
                                                                   'pid': os.getpid(), 'startedAt': TED * 1000}))
        projekty.sber(TED)
        d = sber.sestav(TED + 60)
        self.assertEqual([(m['id'], m['motiv'], [a['j'] for a in m['l']]) for m in d['mistnosti']], [('kavarna', 'obchod', ['Košík'])])


class MistniServer(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.s = server.Server(0, True)
        threading.Thread(target=cls.s.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.s.shutdown()
        cls.s.server_close()

    def dotaz(self, metoda, cesta, klic=True, host=None, puvod=True):
        c = http.client.HTTPConnection('127.0.0.1', self.s.server_port, timeout=5)
        adresa = f'127.0.0.1:{self.s.server_port}'
        h = {'Host': host or adresa}
        if klic:
            h['Cookie'] = f'{self.s.susenka}={self.s.klic}'
        if puvod and metoda == 'POST':
            h['Origin'] = 'http://' + adresa
        c.request(metoda, cesta, '{}' if metoda == 'POST' else None, h)
        r = c.getresponse()
        telo = r.read()
        c.close()
        return r.status, telo

    def test_bez_klice_nic(self):
        for cesta in ('/', '/plocha-data.js', '/?klic=spatny'):
            self.assertEqual(self.dotaz('GET', cesta, klic=False)[0], 403)
        self.assertEqual(self.dotaz('POST', '/api/sber', klic=False)[0], 403)

    def test_cizi_host_a_puvod(self):
        self.assertEqual(self.dotaz('GET', '/', host='utok.example')[0], 403)
        self.assertEqual(self.dotaz('POST', '/api/sber', puvod=False)[0], 403)

    def test_ukazka_se_vyda(self):
        self.assertEqual(self.dotaz('POST', '/api/sber')[0], 204)
        kod, telo = self.dotaz('GET', '/plocha-data.js')
        self.assertEqual(kod, 200)
        self.assertIn('Kavárna'.encode(), telo)
        self.assertEqual(self.dotaz('GET', '/../LICENSE')[0], 404)

    def test_ukazat_jde_jen_nabizeny_soubor(self):
        self.assertFalse(server.ukaz_soubor('/etc/hosts'))

    def test_ukazka_ma_stejny_tvar(self):
        self.assertEqual(set(ukazka.data(TED)), set(sber.sestav(TED)))


if __name__ == '__main__':
    unittest.main()
