# Contributing

Issues and pull requests are welcome in English or Czech. This is a spare-time project, so a reply may take a while.

- Run the tests: `python3 -B -m unittest discover -s zkousky`
- Check the page with `python3 agent-rooms.py --demo`.
- The app has no runtime dependencies. Please keep it that way.
- **Never include real data**: no session records, screenshots of your own floor, paths from your computer or names of clients. Use made-up examples.
- New furniture has two parts: a drawing in `agent_rooms/web/plocha.js` (`KUSY`) and an entry in `agent_rooms/vzhled.py` (`KUSY`). A test checks that they match.
- `pojistka/` is a check against leaking private data. CI runs its general rules; `git config core.hooksPath pojistka` runs it before every push together with your own private list of words (`git config pojistka.zakazane <file>`).
