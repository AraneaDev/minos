# Install Minos

## Install

In Claude Code, as a plugin, which is where `/minos` and `/minos:report` come from:

Install from the Aranea marketplace:

```sh
claude plugin marketplace add https://github.com/AraneaDev/aranea-marketplace
claude plugin install minos@aranea
```

On the command line, from this repository, since Minos is not on npm yet:

```bash
bun install -g github:AraneaDev/minos
minos report
```

Nothing has to be installed before the session you want to read. Minos runs against the
transcript store as it stands, so it answers for sessions that happened weeks earlier.

Minos needs [Bun](https://bun.sh/) 1.1.0 or newer, and a Claude Code transcript store at
`~/.claude/projects`, or wherever `CLAUDE_CONFIG_DIR` points. The pane and the agent's tool need
Claude Code 2.1.309 or newer.
