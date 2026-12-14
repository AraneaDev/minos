# Understand attribution and its limits

## The three classes

| Class | What it means |
|---|---|
| `decided` | The prompt this change descends from was submitted in `default` or `plan` mode, so Claude Code would have stopped and asked. Read off the mode, never off an approval |
| `auto` | Submitted under `acceptEdits`, `bypassPermissions` or `auto`, the mode most real changes run under. A mode this build does not recognise, or one the transcript never recorded, is counted here too, rather than guessed in your favour |
| `subagent` | Applied inside a subagent. No diff reached your terminal in any form |

`subagent` wins over the other two, because even in `default` mode a subagent's edits are not
rendered to you. Every view counts the classes in changes: one `Edit`, `Write` or `NotebookEdit`
call each, counted once by its tool_use id. Each change has exactly one class, so the three counts
add up to the total, and `report`, `sessions`, `sessions --all`, `export` and `ledger` give the
same numbers for the same sessions. Where a view counts files, the column or line says `files`.

What Minos can see at all is what the transcript holds, which is the `Edit`, `Write` and
`NotebookEdit` tools. A file rewritten by a shell command, by `MultiEdit` or by an MCP server of
your own leaves nothing to read and appears in none of the counts.

## What it will not tell you

Minos reports whether Claude Code **put a change to you as a decision**. It does not report
whether you read it, it cannot know that, and nothing on your machine records it. A change you
approved in half a second is still counted as one you were asked about.

It is no softer on itself. A `decided` label is read off the permission mode alone, never off a
recorded approval, so a standing allow rule can mean a `default` turn put nothing on screen at all.
The report says so under its own figures, and names the allow rules it found in force at the moment
you ran it.

That line matters more than any feature below it. A tool that implies it knows what your eyes did
is worth less than one that says plainly where its knowledge stops.

## What it does not do

- It does not review the code it reports on. Momus, Chaos and Knossos do that.
- It does not touch git. Nothing is staged, nothing is committed, nothing is reverted.
- It writes nothing under `~/.claude` and nothing in your working tree. It reads the transcripts,
  and the allow rules in your `settings.json` so it can name the ones that let a `default` turn
  apply a change without showing it, and nothing else.
- It makes no network request, runs no daemon, and sends no telemetry.
