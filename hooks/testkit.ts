import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'

/** What the mod's tests hand the CLI stand-in: the argv after `bun cli.ts`, and the run's options. */
export type Run = { argv: readonly string[]; init?: { stdin?: string; timeoutMs?: number } }

/** The model-facing name of the ledger tool. */
export const LEDGER = 'mcp__minos__minos_ledger'

/** An undo note as `minos undoes` words one. */
export const NOTE = 'Minos: this replaced the change to src/a.ts made at 18:52 for prompt 2'

/** What the CLI stand-in answers a run with. */
type Answer = { exitCode: number; stdout?: string; stderr?: string }

/** The engine beneath the plugin: a session, a CLI whose answers the test picks, and the toasts and focus moves it saw. */
export function engine(on: On, cli: (run: Run) => Answer | Error | Promise<Answer>, options: { toastFails?: boolean; theme?: string; env?: Record<string, string>; version?: string } = {}) {
  const runs: Run[] = []
  const toasts: string[] = []
  const focus: unknown[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => ({ value: { command: (e as { name: string }).name } }))
  on('tool.register', (_, e) => ({ value: { tool: `mcp__minos__${(e as { name: string }).name}` } }))
  on('session.id', () => ({ value: 'sess-1' }))
  on('session.version', () => ({ value: { version: options.version ?? '2.1.358' } }) as never)
  on('config.list', () => ({ value: [{ key: 'theme', value: options.theme ?? 'dark' }] }) as never)
  on('config.set', (_, e) => ({ value: (e as { value: unknown }).value }) as never)
  on('env.get', (_, e) => ({ value: (options.env ?? { COLORTERM: 'truecolor' })[(e as { name: string }).name] }) as never)
  on('ui.focus', () => ({}))
  // The plugin's own calls arrive under its name.
  on('ui.focus', { plugin: 'minos' }, (_, e) => {
    focus.push(e.element ?? (e as { key?: unknown }).key)
    return {}
  })
  on('session.cwd', () => ({ value: '/repo' }))
  on('ui.toast', (_, e) => {
    if (options.toastFails === true) throw new Error('no surface to toast on')
    toasts.push(String((e as { text?: string }).text ?? e))
    return { value: undefined }
  })
  on('process.run', async (_, e) => {
    const run = e as Run
    runs.push(run)
    const answer = await cli(run)
    if (answer instanceof Error) throw answer
    return { value: { exitCode: answer.exitCode, stdout: answer.stdout ?? '', stderr: answer.stderr ?? '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  return { runs, toasts, focus }
}

/** Starts an interactive terminal session in /repo, which registers the mod's tool and command. */
export const start = ($: Engine) =>
  $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

