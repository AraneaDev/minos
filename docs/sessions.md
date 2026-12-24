# Review current and earlier sessions

## Live in a session

- `/minos` opens the pane. Its header names the project, its branch and its commit, and says
  how many changes nobody was asked about. Four tiles count the decided, auto, subagent and undone changes. Under it are the files changed
  without you being asked, the prompts that changed something, the changes that did not survive,
  and this repository's earlier sessions. It refreshes after each change and at the end of each
  turn while it is open.
- The lists of files and prompts grow to fill the pane. A longer list scrolls with the mouse wheel
  over it, or opens in full with `show all`.
- Press a file and the pane shows each of its changes as a diff, drawn by Claude Code's own diff
  view, with the time, the class and the prompt behind it. Press a prompt to see the files it
  changed, or an earlier session to see its ledger.
- With the keyboard in the pane, `tab` moves and `enter` opens. The header and the keys stay in view
  while the rest scrolls, from Claude Code 2.1.337. In an older version the whole pane scrolls.
- In a terminal with true colour, Claude Code's dark and light themes give the pane the AraneaDev
  colours. Any other theme, tmux and the desktop app use the colours of Claude Code itself.
- The agent gets a `minos_ledger` tool with the same ledger as text. Its description asks the
  agent to call it before saying the work is done, and before writing a commit message or a PR
  description, so a summary cannot leave out what a subagent changed.
- When an Edit or Write undoes a change the session made earlier, the agent reads one line about
  it with that tool's result, and you get the same line as a toast and in the pane. Nothing is
  ever blocked. The check covers Edit and Write, not NotebookEdit, and it gives up after 1.5
  seconds, so on a transcript of hundreds of megabytes the line can be missing.

The pane, the tool and the undo line all ask the CLI and show what it prints, so they use the same
counts and wording as `minos report`. The pane can trail the transcript by a second or so after a change.
They need Claude Code 2.1.309 or newer, which runs a plugin's hooks module. On an older version
the CLI and `/minos:report` work as before.

## After the fact

`/minos:report`, or `minos report` on the command line, prints the whole account of a session,
including one that ended weeks ago:

![The minos report for a staged demo session: 2 files and 8 changes, none of them decided, 6
applied without asking and 2 inside a subagent, and 3 changes that did not survive the
session](./images/report.svg)

Minos reporting on a staged demo session. Times are in the timezone Minos runs in rather than
the transcript's UTC, and a `+1d` marks a time that falls on the calendar day after the session
began.
