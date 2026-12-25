import { expect, test } from 'claude-code/testing'

import type { MinosLedger } from '../types'
import { cells } from './kit/cells'
import { FOLDED, fitWindows, notice, rowsOf, screenOf, wheel } from './layout'
import type { Content, Line, MinosScreen, View } from './layout'
import { fitPath } from './text'

const LEDGER: MinosLedger = {
  session: 'ab263592',
  since: '2026-10-23 21:31',
  counts: { decided: 0, auto: 12, subagent: 3, undone: 2 },
  units: 'counts are changes: one Edit, Write or NotebookEdit tool call each, deduplicated by tool_use id',
  files: [
    { file: '/repo/src/a.ts', shown: 'src/a.ts', label: 'auto', changes: '3 changes' },
    { file: '/repo/content/en/blog/a-very-long-directory-name/judging-an-ai-safety-sprint.md', shown: 'content/en/blog/a-very-long-directory-name/judging-an-ai-safety-sprint.md', label: 'subagent', changes: '1 change' },
  ],
  undone: [{ shown: 'src/a.ts', kind: 'overwritten', verb: 'replaced', at: '21:32', prompt: 'prompt 1', endedAt: '21:33' }],
  caveats: ['decided is inferred from permission mode alone, not from a recorded approval; a standing allow rule can mean nothing was ever put on screen.'],
  empty: null,
  legend: ['decided   made in default or plan mode', 'auto      applied without asking'],
  prompts: [
    { ref: 'prompt 2', text: 'make the mailer use the queue, and retry twice before giving up on a message', summary: '1 file · 2 changes', files: ['src/mail.ts'] },
    { ref: 'prompt 1', text: 'fix the login redirect', summary: '1 file · 1 change · 1 undone', files: ['src/a.ts'] },
  ],
}
const EARLIER = [
  { id: 'aaaa1111-x', short: 'aaaa1111', first: '2026-10-22 09:00', last: '2026-10-22 10:00', counts: { decided: 0, auto: 4, subagent: 2, undone: 1 } },
  { id: 'ab263592-x', short: 'ab263592', first: '2026-10-23 21:31', last: '2026-10-23 21:40', counts: { decided: 0, auto: 1, subagent: 0, undone: 0 } },
]
const NOTES = ['Minos: this replaced the change to src/a.ts made at 21:32 for prompt 1']
const HISTORY = {
  file: '/repo/src/a.ts',
  text: '',
  edits: [
    { at: '21:32', kind: 'edit', attestation: 'auto', prompt: 'prompt 1', diff: '@@ -3,1 +3,1 @@\n-a\n+b', numbered: true, cut: 0 },
    { at: '21:33', kind: 'edit', attestation: 'subagent', prompt: '(unattributed)', diff: '-x\n+y', numbered: false, cut: 4 },
  ],
}
const MANY: MinosLedger = {
  ...LEDGER,
  files: Array.from({ length: 30 }, (_, i) => ({ file: `/repo/f${i}.ts`, shown: `f${i}.ts`, label: 'auto' as const, changes: '1 change' })),
  prompts: Array.from({ length: 20 }, (_, i) => ({ ref: `prompt ${i + 1}`, text: `ask ${i + 1}`, summary: '1 file · 1 change', files: [`f${i}.ts`] })),
}

const of = (over: Partial<Content> = {}): Content => ({ ledger: LEDGER, notes: [], history: null, earlier: [], allFiles: false, allPrompts: false, windows: FOLDED, where: null, ...over })
const at = (over: Partial<View> = {}): View => ({ width: 100, roomy: false, focused: null, isTerminal: true, ...over })
const lines = ({ head, body, foot }: MinosScreen): Line[] => [...head, ...body, ...foot]
const textOf = (line: Line): string => (Array.isArray(line) ? line.map((s) => s.text).join('') : '')
const text = (screen: MinosScreen): string => lines(screen).map(textOf).join('\n')
const presses = (screen: MinosScreen): string[] => lines(screen).flatMap((l) => (Array.isArray(l) ? l.flatMap((s) => (s.press === undefined ? [] : [s.press])) : []))
const found = (screen: MinosScreen, part: string): string => text(screen).split('\n').find((l) => l.includes(part)) ?? ''

test('no line is ever wider than the pane, and no name gets control over the terminal', () => {
  const odd = { ...LEDGER, files: [...LEDGER.files, { file: '/repo/🇳🇱/𠮷𠮷𠮷𠮷.md', shown: '🇳🇱/𠮷𠮷\u001b[31m𠮷𠮷.md', label: 'auto' as const, changes: '1 change' }] }
  const wrong: string[] = []
  for (let width = 20; width <= 160; width++) {
    const view = at({ width, roomy: width >= 60 })
    for (const screen of [
      screenOf(of({ ledger: odd, notes: NOTES, history: HISTORY, earlier: EARLIER, where: { project: 'minos', git: { branch: 'main', rev: '857857fdaa51' } } }), view),
      screenOf(of({ history: { file: 'session ab', text: 'x'.repeat(200) } }), view),
      screenOf(of({ ledger: { ...LEDGER, files: [], prompts: [], undone: [], empty: 'No changes yet.' }, earlier: EARLIER }), view),
      notice('wrong', 'could not run', 'y'.repeat(300), view),
    ]) wrong.push(...lines(screen).map(textOf).filter((t) => cells(t) > width || t.includes('\u001b')))
  }
  expect(wrong).toEqual([])
})

test('the header names the project, where its checkout stands, and what nobody was asked about', () => {
  const first = (where: Content['where'], counts = LEDGER.counts) => textOf(screenOf(of({ where, ledger: { ...LEDGER, counts } }), at()).head[0]!)
  expect(first({ project: 'minos', git: { branch: 'main', rev: '857857fdaa51' } })).toMatch(/^記 {2}minos {2}minos · main · 857857f .*▲ 12 not asked$/u)
  expect(first({ project: 'minos', git: { branch: null, rev: '857857fdaa51' } })).toContain('minos · @ 857857f')
  expect(first(null)).toMatch(/^記 {2}minos +▲/u)
  expect(first(null, { decided: 3, auto: 0, subagent: 0, undone: 0 })).toContain('● nothing unasked')
  expect(first(null, { decided: 3, auto: 0, subagent: 2, undone: 0 })).toContain('● 2 by subagents')
  expect(first(null, { decided: 0, auto: 0, subagent: 0, undone: 0 })).toContain('● no changes')
})

test('the four counts are tiles in the colour of what they mean, and quiet at zero', () => {
  const edges = (counts: MinosLedger['counts']) => (screenOf(of({ ledger: { ...LEDGER, counts } }), at({ roomy: true })).body[0] as { text: string; tone?: string }[]).filter((s) => s.text === '▎').map((s) => s.tone)
  expect(edges({ decided: 1, auto: 1, subagent: 1, undone: 1 })).toEqual(['good', 'look', 'second', 'wrong'])
  expect(edges({ decided: 0, auto: 0, subagent: 0, undone: 0 })).toEqual(['second', 'second', 'second', 'second'])
})

test('a long path is cut in its folders, never in the file name', () => {
  const { dir, name } = fitPath('content/en/blog/a-very-long-directory-name/judging-an-ai-safety-sprint.md', 50)
  expect(name).toBe('judging-an-ai-safety-sprint.md')
  expect(dir.startsWith('…')).toBe(true)
  expect(cells(dir) + cells(name)).toBeLessThanOrEqual(50)
})

test('when only the file name fits, an ellipsis stands for the dropped folders', () => {
  expect(fitPath('a/b/name.ts', 8)).toEqual({ dir: '…', name: 'name.ts' })
  expect(fitPath('a/b/name.ts', 6)).toEqual({ dir: '', name: 'name.…' })
})

test('each file name is pressable, with who changed it and how often at the right', () => {
  const screen = screenOf(of(), at())
  expect(presses(screen).filter((p) => p.startsWith('file:'))).toEqual(['file:/repo/src/a.ts', 'file:/repo/content/en/blog/a-very-long-directory-name/judging-an-ai-safety-sprint.md'])
  expect(found(screen, 'CHANGED WITHOUT ASKING')).toMatch(/2 files .*BY +CHANGES $/)
  expect(found(screen, 'src/a.ts')).toMatch(/● src\/a\.ts +auto +3 $/)
})

test('an empty session shows what the counts mean, and the project lists the other sessions, pressable', () => {
  const empty = { ...LEDGER, files: [], prompts: [], undone: [], empty: 'No changes yet.' }
  const screen = screenOf(of({ ledger: empty, earlier: EARLIER }), at())
  expect(text(screen)).toContain('No changes yet.')
  expect(text(screen)).toContain('WHAT THE COUNTS MEAN')
  // The current session is left out of the list.
  expect(presses(screen)).toEqual(['session:aaaa1111-x'])
  expect(found(screen, 'THIS PROJECT')).toMatch(/DECIDED +AUTO +SUBAGENT +UNDONE $/)
  expect(found(screen, 'aaaa1111')).toMatch(/2026-10-22 09:00 +0 +4 +2 +1 $/)
  // With changes in the session, the legend gives way to them.
  expect(text(screenOf(of(), at()))).not.toContain('WHAT THE COUNTS MEAN')
})

test('a long file list folds after ten, behind a press that shows them all', () => {
  const many = { ...LEDGER, files: MANY.files.slice(0, 14) }
  const files = (screen: MinosScreen) => presses(screen).filter((p) => p.startsWith('file:'))
  const folded = screenOf(of({ ledger: many }), at())
  expect(files(folded)).toHaveLength(10)
  expect(text(folded)).toContain('show all 14 · 4 more')
  expect(presses(folded)).toContain('files:toggle')
  const open = screenOf(of({ ledger: many, allFiles: true }), at())
  expect(files(open)).toHaveLength(14)
  expect(text(open)).toContain('show fewer')
})

test('the prompts are listed, pressable, with what each changed against the right edge', () => {
  const screen = screenOf(of(), at())
  expect(presses(screen)).toContain('prompt:prompt 2')
  expect(found(screen, 'prompt 2')).toMatch(/make the mailer.* 1 file · 2 changes $/)
})

test('an opened file shows each change as a header and a diff block for Claude Code to draw', () => {
  const screen = screenOf(of({ history: HISTORY }), at())
  const blocks = screen.body.filter((l) => !Array.isArray(l))
  expect(blocks).toEqual([
    { source: '@@ -3,1 +3,1 @@\n-a\n+b', isNumbered: true },
    { source: '-x\n+y', isNumbered: false },
  ])
  // Claude Code does not draw the line that only says where the change stands.
  expect(blocks.map(rowsOf)).toEqual([2, 2])
  expect(found(screen, 'EDITS')).toContain('src/a.ts · 2 changes')
  expect(found(screen, '21:33')).toContain('4 more lines not shown')
  expect(presses(screen)).toContain('history:close')
})

test('changes stand on the ground of the pane, so no panel ends before them', () => {
  const grounds = (history: MinosHistory) => {
    const body = screenOf(of({ history }), at({ roomy: true })).body
    const from = body.findIndex((l) => Array.isArray(l) && textOf(l).includes('close')) - 2
    return body.slice(from, from + 3).flatMap((l) => (Array.isArray(l) ? l.map((s) => s.fill) : []))
  }
  expect(grounds(HISTORY)).not.toContain('panel')
  expect(grounds({ file: 'prompt 2', text: 'src/a.ts', edits: [] })).toContain('panel')
})

test('a tall pane grows the lists into the rows the folded pane leaves empty, files first', () => {
  const size = (screen: MinosScreen) => lines(screen).length
  const folded = size(screenOf(of({ ledger: MANY }), at()))
  const fitted = (rows: number, over: Partial<Content> = {}) => fitWindows(rows, { files: 0, prompts: 0 }, of({ ledger: MANY, ...over }), at())
  const some = fitted(folded + 12)
  expect(some.files.rows).toBe(22)
  expect(some.prompts.rows).toBe(6)
  expect(size(screenOf(of({ ledger: MANY, windows: some }), at()))).toBe(folded + 12)
  // A list grown whole drops its toggle, and the row it frees goes to the next list.
  const whole = fitted(folded + 25)
  expect([whole.files.rows, whole.prompts.rows]).toEqual([30, 12])
  expect(presses(screenOf(of({ ledger: MANY, windows: whole }), at()))).not.toContain('files:toggle')
  expect(size(screenOf(of({ ledger: MANY, windows: whole }), at()))).toBe(folded + 25)
  // Too short: folded, and the pane scrolls. Shown whole: it keeps its fold back and takes no spare rows.
  expect(fitted(10)).toEqual(FOLDED)
  expect(fitted(500, { allFiles: true }).files.rows).toBe(10)
})

test('a window scrolled down shows its rows and says how many lie above and below', () => {
  const screen = screenOf(of({ ledger: MANY, windows: { ...FOLDED, files: { from: 5, rows: 10 } } }), at())
  expect(presses(screen).filter((p) => p.startsWith('file:/'))).toEqual(Array.from({ length: 10 }, (_, i) => `file:/repo/f${i + 5}.ts`))
  expect(text(screen)).toContain('show all 30 · 5 above · 15 below')
})

test('the wheel over a list moves its window, and stops at its ends so the pane scrolls instead', () => {
  const { body } = screenOf(of({ ledger: MANY }), at())
  const line = (press: string) => body.find((l) => Array.isArray(l) && l.some((s) => s.press === press))
  const counts = { files: 30, prompts: 20 }
  expect(wheel(line('file:/repo/f3.ts'), 3, FOLDED, counts)).toEqual({ list: 'files', from: 3 })
  expect(wheel(line('files:toggle'), 3, FOLDED, counts)).toEqual({ list: 'files', from: 3 })
  expect(wheel(line('prompt:prompt 2'), 1, FOLDED, counts)).toEqual({ list: 'prompts', from: 1 })
  expect(wheel(line('file:/repo/f3.ts'), -1, FOLDED, counts)).toBeNull()
  expect(wheel(line('file:/repo/f3.ts'), 100, { ...FOLDED, files: { from: 20, rows: 10 } }, counts)).toBeNull()
  expect(wheel(line('file:/repo/f3.ts'), 100, FOLDED, counts)).toEqual({ list: 'files', from: 20 })
  expect(wheel(body[0], 1, FOLDED, counts)).toBeNull()
  expect(wheel(undefined, 1, FOLDED, counts)).toBeNull()
  expect(wheel(line('file:/repo/f3.ts'), 1, FOLDED, { ...counts, files: 0 })).toBeNull()
})

test('focus lights one row, every button has its own address, and is its text alone', () => {
  const full = of({ ledger: MANY, history: HISTORY, earlier: EARLIER })
  const all = lines(screenOf(full, at())).flatMap((l) => (Array.isArray(l) ? l.filter((s) => s.press !== undefined) : []))
  expect(new Set(all.map((s) => s.key)).size).toBe(all.length)
  expect(all.filter((s) => s.text !== s.text.trimEnd())).toEqual([])
  const lit = (focused: string | null) => lines(screenOf(full, at({ focused }))).filter((l) => Array.isArray(l) && l[0]?.fill === 'selected').length
  expect([lit(null), lit('file:/repo/f3.ts'), lit('prompt:prompt 2'), lit('session:aaaa1111-x'), lit('history:close')]).toEqual([0, 1, 1, 1, 1])
})

test('the keys are the last row, say what enter does there, and are named only when they work', () => {
  expect(textOf(screenOf(of(), at()).foot.at(-1)!)).toBe('tab move   enter open')
  expect(textOf(screenOf(of({ history: HISTORY }), at({ focused: 'history:close' })).foot.at(-1)!)).toBe('tab move   enter close')
  expect(screenOf(of(), at({ isTerminal: false })).foot).toEqual([])
  expect(screenOf(of({ ledger: { ...LEDGER, files: [], prompts: [], undone: [], empty: 'No changes yet.' } }), at()).foot).toEqual([])
})
