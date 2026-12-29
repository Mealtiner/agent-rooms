# Agent Rooms

[Česky](README.cs.md)

A 3D office on your own computer that shows what your AI coding agents are doing. Every project is a room, every running agent is a person in it, every open pull request is a box on the floor. The floor shows up to ten rooms; the rest are in the list view.

![Demo with made-up projects](docs/demo.jpg)

It reads the local records of **Claude Code** (and the Claude desktop app) and **Codex**, your projects' Git history and, if you use it, the GitHub CLI. It only watches: it never starts agents, merges, deploys or changes your projects.

> The interface is in Czech for now. An English interface is planned.

## Try it

You need Python 3.9 or newer on macOS or Linux, Git and a current browser. There are no packages to install.

```bash
git clone https://github.com/Mealtiner/agent-rooms.git
```

```bash
cd agent-rooms && python3 agent-rooms.py --demo
```

The demo uses made-up data and reads none of your agent records or projects. Leave out `--demo` to see your own agents.

## What you see

- **Rooms that grow.** Furniture appears as work gets done: merged pull requests or commits fill the shelves, releases and version tags add trophies, a month without work brings dust.
- **Rooms that match the project.** The app reads the project's description, README, roadmap and document names, recognises the topic locally and suggests furniture and colours. A green badge marks a suggestion; you preview it and decide.
- **Ask Claude for a design.** The badge can open the Claude desktop app with a prefilled request (in Czech). Claude proposes a room from the catalogue of 78 pieces, you confirm it. Nothing is sent until you press send.
- **What waits for you.** The communicator lists questions from agents, pull requests ready to merge, failed checks, agents that look stuck and files handed to you.

## Privacy

- The app has no telemetry and no account. What it collects is cached in its data folder on your computer.
- From transcripts it takes the tool name, the file name, the short description the agent wrote for a command or subtask, and the paths it needs to tell which project is concerned. It does not show conversations, commands or file contents.
- It does show some text written by you or your agents: questions agents ask you, the summary or first line of messages between sessions, captions of files handed to you, session titles and summaries from the Claude app, pull request titles, and the agent diaries you list in the settings.
- E-mails, phone numbers, IP addresses and common token formats are masked in descriptions, questions, messages, summaries, pull request titles and diaries. Session titles, file names and paths are not masked. Masking is a safety net, not a guarantee, so look before you share a screenshot.
- Files whose path looks like a secret (`.env`, `.pem`, `.key`, SSH and cloud credential folders, `credentials`, `secrets`) are not read.
- Network access: read-only GitHub queries through `gh` for the GitHub repositories of the projects it finds (turn off with `"github": false`), and, only if you turn on `snimky_webu`, loading your live websites in a headless Chrome.
- The page is served on `127.0.0.1` only and needs a key generated at each start. The key is passed to your browser in the address, so on a computer shared with other users treat it with care.

## Settings

```bash
python3 agent-rooms.py nastaveni
```

This creates `nastaveni.json` and prints its path. Restart the app after a change.

| Key | Meaning |
|---|---|
| `koreny` | folders to search for repositories |
| `hloubka` | how many levels deep to search (3) |
| `ze_sezeni` | also show projects where an agent worked in the last month (on) |
| `vynechat` | folders that never get a room; agents working there still appear under “Mimo projekty” (outside projects) |
| `zakazane` | extra path fragments whose files are never read |
| `projekty` | path → `nazev`, `popis`, `typ`, `stav`, `motiv`, `dev`, `zivy` |
| `github`, `github_ucty` | GitHub on or off; repository owner → `gh` account |
| `deniky` | agent name → Markdown diary shown in the bookcase |
| `postavy` | agent name → look, for example `{"triko": "#2f6da8", "vlasy": "#3a2a20", "bryle": true}` |
| `poloha` | `[latitude, longitude]` for sunrise and sunset |
| `snimky_webu` | weekly picture of a live website on the wall (off; macOS with Chrome) |

A project can carry the same values as `projekty` in its own `.agent-room.json`; your settings take precedence.

## Documentation

More detail on how things work (in Czech) is in [docs](docs/README.md).

## Limits

- The record formats of Claude Code and Codex are not a public interface and may change with any release. When that happens, a source stops working until the app is updated.
- "Probably stuck" means 12 minutes without a new step. It can also be a long command.
- Opening a Claude session from a card needs the Claude desktop app.
- Windows is not supported.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as described in [SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE). Bundled code is listed in [THIRD-PARTY.md](THIRD-PARTY.md). Claude, ChatGPT, Codex and GitHub are trademarks of their owners; this project is not affiliated with them.
