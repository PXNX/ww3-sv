# Docs for agents

Deep dives for anyone (human or AI) changing this repository. Start with
[`AGENTS.md`](../../AGENTS.md) at the root for the working agreements, then read the file that
matches the job:

| File                                   | Read it when                                                               |
| -------------------------------------- | -------------------------------------------------------------------------- |
| [`architecture.md`](architecture.md)   | You need the overall layout of the app, the routes and the shared services |
| [`game-modes.md`](game-modes.md)       | You add or change a game mode, its rules, its store or its page            |
| [`ui-and-motion.md`](ui-and-motion.md) | You touch components, styling, animation, sound or haptics                 |
| [`i18n.md`](i18n.md)                   | You add or change user-visible text                                        |
| [`testing.md`](testing.md)             | You run or write tests, or a test fails after a balance change             |
| [`changelog.md`](changelog.md)         | You write changelog entries or commit messages                             |
| [`collaboration.md`](collaboration.md) | You run parallel agents, browser checks or heavy jobs on a shared machine  |

The short version of what every agent must know:

- The dev server runs on **port 3021** (`strictPort`); do not pass another port.
- Run heavy commands with **`bun --smol`** and a `timeout`, and check `free -h` first; the host is
  shared with other always-on services.
- **Never commit secrets or private infrastructure.** This repository is public: no host names,
  user names, SSH commands, private URLs, IP addresses or tokens in code, comments, docs or commit
  messages. `.env`, `*-db.env` and `config.local.json` are git-ignored.
- Keep the suite green: `bun --smol run test` (CI runs it on every push and pull request).
- The changelog is a list of UTC days, not SemVer releases; see [`changelog.md`](changelog.md).
