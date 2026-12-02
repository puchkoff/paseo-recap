Recap adds two buttons to each agent's composer.

- **Recap** sends your recap prompt to the agent, so you can catch up on a long chat in one tap. It is greyed out while the agent is working, so it never lands in the middle of a turn.
- **More** opens a menu of other prompts (first prompt, what is blocked on you, PRs and commits) and a **Quiet summary**. The quiet summary reads the chat on the daemon and asks a small Claude model to answer your recap prompt. The answer appears in the menu. Nothing is sent to the agent, so it adds nothing to its context and works while the agent is busy.

Settings > Plugins > Recap holds the recap prompt, the menu prompts (one per line, `title | prompt`) and the quiet-summary model.

The quiet summary needs the `claude` CLI on the daemon machine. It sends up to the last 400 chat messages (user and agent text only, about 60,000 characters) to Claude through that CLI. Requires Paseo 0.18.2 or later.
