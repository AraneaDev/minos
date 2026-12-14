# Commands and reports

## Commands

```text
minos report        the default; the latest session for this directory
minos file <path>   one file's operation history in that session
minos undone        the changes that did not survive, on their own
minos sessions      sessions with headline counts, to pick one
minos sessions --all
                    every project under ~/.claude/projects, with totals
minos export        the ledger as data, JSON
minos export --all  every project's counts as data, JSON
minos ledger        the session's ledger in short, as text or (--json) data
minos undoes        which earlier changes one Edit or Write ends, read as JSON on stdin
```

`report`, `file`, `undone`, `export`, `ledger` and `undoes` each take `--session <id>` and
`--project <path>`.
`sessions` takes `--project` and `--limit <n>`. `sessions` and `export` also take `--since
YYYY-MM-DD` and `--until YYYY-MM-DD`, which bound the listing to local calendar days, both
inclusive. Any other command rejects them. `--all` takes the same two flags, and also
`--exclude <glob>`, which you can repeat, and `--include-temp`.

The report is coloured when stdout is a terminal, on the same scheme the cards above use: one
colour per class, one for the undone kinds, and grey for the caveats. A pipe, a redirect,
`minos export` and any environment with `NO_COLOR` set get plain text, so what a script reads is
what the tool means.

![minos sessions: two sessions of this repository with their decided, auto, subagent and undone
changes, their total, and auto broken down by permission mode](./images/sessions.svg)

`minos sessions` gives you the headline counts per session, so you can pick the one you mean before
asking for the full report. It prints a units line and a header first, and every count is changes.
Each session shows its first and last local time. Under the rows come a total and the auto changes
per permission mode. The total counts each change once, so a change that a resumed or forked
session copied from its parent counts in both rows but once in the total, and a line says how many
there were. When the listing reads every transcript of the project, that total is the project's
row in `sessions --all`. When `--limit` leaves older transcripts unread, the total does not cover
them, so the two can differ, and a line says how many were left unread. If the
project moved on disk, the first line reads `recorded under N paths:` followed by the paths, and
the sessions under all of them are listed together. A project is found when any of its transcripts
records the directory, so a moved repository is not reported as having no transcript.

### Across every project

`minos sessions --all` and `minos export --all` cover every project under `~/.claude/projects`.
They count changes the same way, so a forked or resumed session does not count the same call twice.

- **Left out by default:** a project whose every recorded directory is under the temp directory
  (the system one, and `/tmp`), since that is where test runs and agent scratchpads live.
  `--include-temp` lists them. `--exclude <glob>` leaves out a project whose every recorded
  directory matches the glob. A line counts the projects skipped either way.
- **Rows:** a long project path is cut in the middle, so the row keeps both where it lives and
  which checkout it is. A project with no session in the window gets no row; one line under the
  table counts those projects instead. With no window, that line counts the projects that had no
  session with a known time.
- **Lines under the table:** auto per recorded permission mode, how many duplicates were dropped,
  and a history line with the oldest and newest transcript and the project directories that have
  no transcripts left.
- **Pruning:** Claude Code prunes old transcripts (`cleanupPeriodDays`), so `--all` only covers
  what has not been pruned yet, and the totals will shrink as that happens.
- **Failed calls:** an Edit or Write whose tool call failed or was refused wrote nothing, so it is
  left out of every count, here and in the single-session views, and a line says how many.
- **Shell writes:** a separate line counts shell commands that look like file writes. A command is
  left out of it only when it never ran: a permission denial, a `PreToolUse` hook block, a
  classifier refusal or missing verdict, or a user rejection. A command that ran and exited
  non-zero (`Exit code N`) stays in, since it may have written before it failed. It is a loose
  heuristic, and those commands are never counted in the classes.
