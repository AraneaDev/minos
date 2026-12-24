# Development

```bash
bun install
bun run check      # lint, lint:docs, typecheck, knip, then the full suite with coverage
bun run fp         # the attribution harness: plants a known answer, asserts Minos finds it
bun run test:mod   # the live view's own tests, under claude plugin test
bun run scripts/session-svg.ts <transcript> <session> <project> docs/images/session.svg <file>
                   # redraws the README's session image from a real session
                   # with `light` after the file, in Claude Code's light theme (session-light.svg)
```
