# Vývoj a poznámky

Pravidla pro příspěvky jsou v [CONTRIBUTING](../CONTRIBUTING.md).

## Ověření

```bash
python3 -B -m unittest discover -s zkousky
```

```bash
node --check agent_rooms/web/plocha.js
```

Vzhled a chování ověřte na ukázce (`python3 agent-rooms.py --demo`).

## Pojistka proti úniku dat

`pojistka/kontrola.py` hledá klíče, tokeny, hesla, cesty z počítače, e-maily, IP adresy a telefony. K tomu si můžete vést
vlastní soukromý seznam slov, která do repozitáře nesmí (jeden výraz na řádek, mimo repozitář):

```bash
git config core.hooksPath pojistka
```

```bash
git config pojistka.zakazane /cesta/k/seznamu.txt
```

Od té chvíle se kontroluje každé odeslání. Krátká slova se hledají celá, delší i uvnitř jiných slov, takže občas
ohlásí planý poplach.

## Poznámky, na co narazíte

- **Python 3.9 musí zůstat funkční.** Žádné závislosti mimo standardní knihovnu.
- **Hodnoty z dat jdou do stránky přes `textContent`, nebo přes `ues()`.** Odkazy jen `https:` a `claude:`.
- **Nový kus nábytku** má kresbu v `plocha.js` (`KUSY`) a záznam ve `vzhled.py` (`KUSY`); zkouška je porovnává podle
  tvaru řádků, tak ho dodržte.
- **`plocha.js` má v hlavičce mapu částí.** Kresby nábytku jsou psané hustě, řídicí logika po řádcích.
- **Nový stav agenta** přidávejte na obou stranách: stav, který sběr nevydává, ve stránce nemá co dělat.
- **Ukázka musí mít stejný tvar dat jako skutečný sběr**; hlídá to zkouška.
- **Jiné časy a počty** (kdy agent „stojí“, jak často se co obnovuje) jsou konstanty v `zaznamy.py` a `sber.py`.
- **Windows** nejsou podporované, sběr používá `fcntl`.
