import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { engine, start } from './testkit'
import type { Run } from './testkit'

const PANE = {
  plugin: 'minos',
  component: 'Pane',
  requestId: 'minos-ledger',
  props: { title: 'Minos', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} },
} as const

/** The `/minos` command as a person runs it at the terminal prompt. */
const OPEN = { command: 'minos', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 160 } } as const

const UNITS = 'counts are changes: one Edit, Write or NotebookEdit tool call each, deduplicated by tool_use id'
const DISPLAY = {
  session: 'sess-1',
  since: '2026-10-23 18:50',
  counts: { decided: 0, auto: 1, subagent: 0, undone: 1 },
  units: UNITS,
  files: [{ file: '/repo/src/a.ts', shown: 'src/a.ts', label: 'auto', changes: '1 change' }],
  undone: [{ shown: 'src/a.ts', kind: 'overwritten', verb: 'replaced', at: '18:51', prompt: 'prompt 2', endedAt: '18:58' }],
  caveats: [],
  empty: null,
  legend: [],
  prompts: [{ ref: 'prompt 1', text: 'fix the login', summary: '1 file · 1 change', files: ['src/a.ts'] }],
}
const LEDGER_JSON = JSON.stringify({ text: 'unused by the pane', display: DISPLAY })

/** A CLI stand-in: the ledger as JSON, a file's history, and no undo findings. */
const cli = (run: Run) =>
  run.argv[0] === 'git'
    ? { exitCode: 0, stdout: '857857fdaa51da44adfc88b8194d7bf81e9ddbba\nmain\n' }
    : run.argv[2] === 'sessions'
    ? { exitCode: 0, stdout: JSON.stringify({ sessions: [{ id: 'old-1', short: 'old-1', first: '2026-10-22 09:00', last: '2026-10-22 10:00', counts: { decided: 0, auto: 2, subagent: 0, undone: 0 } }] }) }
    : run.argv[2] === 'ledger' && run.argv.includes('old-1')
      ? { exitCode: 0, stdout: 'MINOS  ledger  session old-1  earlier session text\n' }
      : run.argv[2] === 'ledger'
        ? { exitCode: 0, stdout: LEDGER_JSON }
        : run.argv[2] === 'file'
      ? { exitCode: 0, stdout: JSON.stringify({ file: run.argv[3], edits: [{ at: '18:52', kind: 'edit', attestation: 'auto', prompt: 'prompt 1', diff: '@@ -3,1 +3,1 @@\n-old line\n+new line', numbered: true, cut: 0 }] }) }
      : { exitCode: 0, stdout: '[]' }

const ledgerRuns = (runs: Run[]) => runs.filter((r) => r.argv[2] === 'ledger').length

test('/minos opens the pane and it shows the ledger the CLI prints, on every surface', async ($, on) => {
  engine(on, cli)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const clock = mock.clock(on)
  await start($)
  expect(JSON.stringify(await $.command.run(OPEN))).toContain('Minos pane opened.')
  await clock.settle()
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect((await ui.find({ type: 'Text', text: /main · 857857f/ }))?.text).toBe('repo · main · 857857f')
    expect(await ui.find({ type: 'Text', text: /session sess-1/ })).toBeUndefined()
    expect((await ui.find({ key: 'file:/repo/src/a.ts' }))?.text).toContain('a.ts')
    expect((await ui.find({ type: 'Text', text: /replaced 18:58/ }))?.text).toMatch(/replaced 18:58$/)
    expect((await ui.find({ type: 'Text', text: /18:51 \(prompt 2\)/ }))?.text).toMatch(/18:51 \(prompt 2\)$/)
    await ui.unmount()
  }
})

test('pressing a file shows its changes as diffs, and pressing a prompt shows its files', async ($, on) => {
  const { runs } = engine(on, cli)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const clock = mock.clock(on)
  await start($)
  await $.command.run(OPEN)
  await clock.settle()
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  await ui.press({ key: 'file:/repo/src/a.ts' })
  expect(runs.some((r) => r.argv[2] === 'file' && r.argv[3] === '/repo/src/a.ts' && r.argv.includes('--json'))).toBe(true)
  expect(await ui.find({ type: 'Code' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /18:52/ })).toBeDefined()
  await ui.press({ key: 'history:close' })
  expect(await ui.find({ type: 'Code' })).toBeUndefined()
  // A prompt opens its files from the ledger the pane already holds.
  await ui.press({ key: 'prompt:prompt 1' })
  expect(await ui.find({ type: 'Text', text: /fix the login/ })).toBeDefined()
  await ui.unmount()
})

test('the pane says so when Minos could not run', async ($, on) => {
  engine(on, () => ({ exitCode: 2, stderr: 'minos: something broke\n' }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const clock = mock.clock(on)
  await start($)
  await $.command.run(OPEN)
  await clock.settle()
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /Minos could not run/ }))?.text).toContain('minos: something broke')
  await ui.unmount()
})

test('nothing is refreshed while the pane has not been opened', async ($, on) => {
  const { runs } = engine(on, cli)
  on('tool.call', () => ({ result: { filePath: '/repo/a.ts' } }))
  const clock = mock.clock(on)
  await start($)
  await $.tool.call({ tool: 'Write', file_path: '/repo/a.ts', content: 'x' })
  await clock.advance(2000)
  expect(ledgerRuns(runs)).toBe(0)
})

test('while open, a burst of changes of every kind and a turn end become one refresh', async ($, on) => {
  const { runs } = engine(on, cli)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('tool.call', () => ({ result: { filePath: '/repo/a.ts' } }))
  on('turn.complete', () => ({ text: '', reason: 'answer', category: null, explanation: null }))
  const clock = mock.clock(on)
  await start($)
  await $.command.run(OPEN)
  await clock.settle()
  const opened = ledgerRuns(runs)
  await $.tool.call({ tool: 'Write', file_path: '/repo/a.ts', content: '1' })
  await $.tool.call({ tool: 'NotebookEdit', notebook_path: '/repo/n.ipynb', new_source: 'x' } as never)
  await $.tool.call({ tool: 'Agent', description: 'd', prompt: 'p', subagent_type: 'general-purpose' } as never)
  expect(ledgerRuns(runs)).toBe(opened)
  await clock.advance(1000)
  expect(ledgerRuns(runs)).toBe(opened + 1)
  // The end of a turn asks for a refresh of its own.
  await $.turn.complete({ answer: '', durationMs: 0, isAborted: false, turnId: 't1', reason: 'answer' })
  await clock.advance(1000)
  expect(ledgerRuns(runs)).toBe(opened + 2)
})

test('a malformed ledger is shown as a failure, not drawn', async ($, on) => {
  engine(on, () => ({ exitCode: 0, stdout: JSON.stringify({ display: { session: 's', counts: null, files: [], undone: [] } }) }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const clock = mock.clock(on)
  await start($)
  await $.command.run(OPEN)
  await clock.settle()
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /Minos could not run/ }))?.text).toContain('did not read as JSON')
  await ui.unmount()
})

test('a refresh asked for while one runs causes exactly one more after it', async ($, on) => {
  let release: () => void = () => {}
  const held = new Promise<void>((r) => (release = r))
  // The first ledger run holds until released, so the later requests land while it runs.
  const { runs } = engine(on, async (run) => {
    if (run.argv[2] === 'ledger' && ledgerRuns(runs) === 1) await held
    return cli(run)
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const clock = mock.clock(on)
  await start($)
  await $.command.run(OPEN)
  await $.command.run(OPEN)
  await $.command.run(OPEN)
  expect(ledgerRuns(runs)).toBe(1)
  release()
  await clock.settle()
  expect(ledgerRuns(runs)).toBe(2)
})

test('a session with no transcript yet reads as No changes yet., not as a failure', async ($, on) => {
  engine(on, () => ({ exitCode: 1, stderr: 'minos: no transcript found for /repo\n' }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const clock = mock.clock(on)
  await start($)
  await $.command.run(OPEN)
  await clock.settle()
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /No changes yet/ }))?.text).toBe('No changes yet.')
  expect(await ui.find({ type: 'Text', text: /could not run/ })).toBeUndefined()
  await ui.unmount()
})

test('the pane lists the earlier sessions of the project, and pressing one shows its ledger', async ($, on) => {
  const { runs } = engine(on, cli)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const clock = mock.clock(on)
  await start($)
  await $.command.run(OPEN)
  await clock.settle()
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await ui.find({ key: 'session:old-1' })).toBeDefined()
  await ui.press({ key: 'session:old-1' })
  expect(runs.some((r) => r.argv[2] === 'ledger' && r.argv.includes('old-1'))).toBe(true)
  expect(await ui.find({ type: 'Text', text: /earlier session text/ })).toBeDefined()
  await ui.unmount()
})

test('/minos opens the pane transparent, on the terminal background as the chat is', async ($, on) => {
  engine(on, cli)
  const backgrounds: (string | undefined)[] = []
  on('ui.open', (_$, e) => {
    backgrounds.push((e as { backgroundColor?: string }).backgroundColor)
    return { value: { isPlaced: true } }
  })
  await start($)
  await $.command.run(OPEN)
  expect(backgrounds).toEqual(['transparent'])
})

test('a Claude Code that refuses backgroundColor still opens the pane, on its own fill', async ($, on) => {
  engine(on, cli)
  const backgrounds: (string | undefined)[] = []
  on('ui.open', (_$, e) => {
    const background = (e as { backgroundColor?: string }).backgroundColor
    if (background !== undefined) return { deny: 'unknown option backgroundColor' }
    backgrounds.push(background)
    return { value: { isPlaced: true } }
  })
  await start($)
  expect(JSON.stringify(await $.command.run(OPEN))).toContain('Minos pane opened.')
  expect(backgrounds).toEqual([undefined])
})

/** The open pane, `bodyRows` high beside the chat and with the keyboard. */
async function opened($: Engine, on: On, bodyRows = 60) {
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const clock = mock.clock(on)
  await start($)
  await $.command.run(OPEN)
  await clock.settle()
  return $.ui.mount({ ...PANE, surface: 'terminal', props: { ...PANE.props, isFocused: true, scroll: { offset: 0, bodyRows } } })
}

test('the pane has the brand colours in the dark and light themes, and follows a theme picked while it is open', async ($, on) => {
  engine(on, cli)
  const ui = await opened($, on)
  const mark = async () => (await ui.find({ type: 'Text', text: /^記$/u }))?.props.color
  expect(await mark()).toBe('#3bff9e')
  await $.config.set({ key: 'theme', value: 'light' } as never)
  expect(await mark()).toBe('#00744a')
  await $.config.set({ key: 'theme', value: 'auto' } as never)
  expect(await mark()).toBe('suggestion')
  await ui.unmount()
})

test('the keyboard goes along: into what a button opens, and back to that button', async ($, on) => {
  const { focus } = engine(on, cli)
  const ui = await opened($, on)
  for (const id of ['file:/repo/src/a.ts', 'prompt:prompt 1', 'session:old-1']) {
    await ui.press({ key: id })
    await ui.press({ key: 'history:close' })
    expect(focus.splice(0)).toEqual(['history:close', id])
  }
  await ui.unmount()
})

test('the row with the keyboard is lit', async ($, on) => {
  engine(on, cli)
  const ui = await opened($, on)
  const lit = async () => (await ui.findAll({ type: 'Text' })).filter((t) => t.text === '▎' && t.props.backgroundColor === '#16352d').length
  expect(await lit()).toBe(0)
  await $.ui.focus({ requestId: 'minos-ledger', element: 'file:/repo/src/a.ts', origin: { kind: 'person' } } as never)
  expect(await lit()).toBe(1)
  await ui.unmount()
})

for (const [version, scrolls] of [['2.1.337', 1], ['2.1.336', 0]] as const) {
  test(`on ${version} the keys stand on the last row, and a long pane ${scrolls ? 'scrolls between header and keys' : 'scrolls whole'}`, async ($, on) => {
    engine(on, cli, { version })
    const high = await opened($, on, 70)
    const rows = async (ui: typeof high) => (await ui.findAll({ type: 'Box' })).filter((b) => b.props.height === 1)
    const inside = async (ui: typeof high) => (await ui.findAll({ type: 'Box' })).filter((b) => b.props.overflowY === 'scroll').length
    expect(await rows(high)).toHaveLength(70)
    expect((await rows(high)).at(-1)?.text).toMatch(/enter/)
    expect(await inside(high)).toBe(0)
    await high.unmount()
    const low = await $.ui.mount({ ...PANE, surface: 'terminal', props: { ...PANE.props, scroll: { offset: 0, bodyRows: 12 } } })
    expect(await inside(low)).toBe(scrolls)
    await low.unmount()
  })
}

test('the wheel moves the list under the pointer, also when the pane itself is scrolled', async ($, on) => {
  const files = Array.from({ length: 30 }, (_, i) => ({ file: `/repo/f${i}.ts`, shown: `f${i}.ts`, label: 'auto', changes: '1 change' }))
  const long = JSON.stringify({ display: { ...DISPLAY, files } })
  engine(on, (run) => (run.argv[2] === 'ledger' && run.argv[0] !== 'git' ? { exitCode: 0, stdout: long } : cli(run)))
  on('ui.scroll', () => ({}))
  await (await opened($, on, 20)).unmount()
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal', props: { ...PANE.props, scroll: { offset: 4, bodyRows: 20 } } })
  const first = async () => (await ui.findAll({ type: 'Button' })).find((b) => b.key?.startsWith('file:'))?.key
  const wheelAt = (row: number) => $.ui.scroll({ requestId: 'minos-ledger', by: 3, origin: { kind: 'person' }, pointer: { column: 5, row } } as never)
  expect(await first()).toBe('file:/repo/f0.ts')
  // Row 0 is the header and the last one the keys: both stand still over the list that scrolls beneath them.
  await wheelAt(0)
  await wheelAt(19)
  expect(await first()).toBe('file:/repo/f0.ts')
  await wheelAt(8)
  expect(await first()).toBe('file:/repo/f3.ts')
  await ui.unmount()
})

test('the light follows the keyboard when the pane moves it itself', async ($, on) => {
  engine(on, cli)
  const ui = await opened($, on)
  const lit = async () => (await ui.findAll({ type: 'Button' })).filter((b) => JSON.stringify(b).includes('#16352d')).map((b) => b.key)
  await $.ui.focus({ requestId: 'minos-ledger', element: 'file:/repo/src/a.ts', origin: { kind: 'person' } } as never)
  expect(await lit()).toEqual(['file:/repo/src/a.ts'])
  await ui.press({ key: 'file:/repo/src/a.ts' })
  expect(await lit()).toEqual(['history:close'])
  await ui.unmount()
})
