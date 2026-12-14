# Find edits that disappeared

## The changes that did not survive

Three shapes, reported by name rather than merged into one count:

- **overwritten**: content an earlier operation introduced is gone after a later one
- **reverted**: a later edit is the exact inverse of the earlier one, putting back the text it had
  replaced
- **discarded**: a later whole-file `Write` no longer carries what an earlier operation introduced

Each one names both times, and the prompt on either side wherever the transcript allows it, because
what you want to read is that what you asked for in prompt 4 did not survive prompt 9. A change
that cannot be traced back to a prompt is marked `(unattributed)` rather than guessed at, and
subagent operations often are.

Detection follows the lines each change added through every later change to the same file. A
change did not survive when more than half of the lines it added are gone, which catches an agent
taking a change back with a small edit, and does not count a file rewritten with most of its lines
kept. Lines of only braces and punctuation are not counted. It works on the text of the changes
themselves, so read it as a strong indication rather than a proof: a file whose final state cannot
be reconstructed can produce a finding that does not hold, and text that turns up again elsewhere
in a file can hide one that does.

![minos file src/report.ts: six changes that did not survive, above the 23 operations that touched
the file, every one of them inside a subagent](./images/file.svg)

`minos file` puts one file's whole history in that session in front of you. Every operation on
`src/report.ts` ran inside a subagent, so none of its 23 changes was ever rendered.
