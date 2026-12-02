<p align="center"><img src="assets/icon.png" width="96" alt="Recap logo"></p>

# Recap — a Paseo plugin

![Recap: Paseo plugin screen (illustration)](docs/hero.svg)

Adds a Recap button to every agent's composer. It opens a menu: send your recap prompt or another saved prompt to the agent, or get a quiet summary that a small Claude model writes from the chat without interrupting the agent.

![The Recap button, outlined, in an agent's composer](assets/screenshot-recap.png)

Prompts, menu entries and the summary model are set in Settings > Plugins > Recap. The quiet summary needs the `claude` CLI on the daemon machine.

The button shows only in chats with an existing agent, because Paseo does not draw plugin pills in a new-agent draft.

## Install

Requires Paseo 0.18.2 or later.

```bash
paseo plugin install https://github.com/puchkoff/paseo-recap
```

Or from a local clone: `paseo plugin install ./paseo-recap`. Check with `paseo plugin ls`.

## Develop

```bash
npm install
npm run typecheck
```

The in-app description shown by Paseo lives in [OVERVIEW.md](OVERVIEW.md).
