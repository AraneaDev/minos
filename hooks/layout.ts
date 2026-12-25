/**
 * What stands where in the pane, built from the AraneaDev UI kit. Pure: the
 * words, numbers and times all come from `minos ledger --json`; this only
 * places them, and pane.tsx draws them.
 */
import type { MinosEdit, MinosHead, MinosHistory, MinosLedger, MinosSession } from '../types'
import { cells, clean, fit, wrap } from './kit/cells'
import type { Tone } from './kit/colours'
import { BLANK, MARKS, SIGNS, clip, columns, footer, header, panel, roomIn, sizeOf, table, tiles } from './kit/parts'
import type { PanelRow, Row, Screen, State } from './kit/parts'
import { fitPath } from './text'

/** A row of text. What a segment presses is an id, which is its address too. */
export type TextRow = Row<string>
/** A change Claude Code draws with its own renderer. `isNumbered` says that the diff knows its lines. */
export type Block = { source: string; isNumbered: boolean }
/** One line of what scrolls. */
export type Line = TextRow | Block
/** The pane in its three parts: the middle one scrolls. */
export type MinosScreen = Screen<string, Line>

/** What the pane is like now. */
export interface View {
  width: number
  /** Whether there is space for air around the text. */
  roomy: boolean
  /** The address of the button that has the keyboard, or null. */
  focused: string | null
  /** Whether there are keys to name. */
  isTerminal: boolean
}

/** Everything there is to show. */
export interface Content {
  ledger: MinosLedger
  notes: string[]
  history: MinosHistory | null
  earlier: MinosSession[]
  /** Whether a list shows whole, or through its window. */
  allFiles: boolean
  allPrompts: boolean
  windows: Windows
  where: MinosHead | null
}

/** Each class of change in its own colour, as the report's cards colour them. */
const CLASS: Readonly<Record<string, State>> = { decided: 'fine', auto: 'look', subagent: 'neutral', undone: 'wrong' }
const TONE: Readonly<Record<string, Tone>> = { decided: 'good', auto: 'look', subagent: 'second', undone: 'wrong' }

/** A press that opens a file's history: its id carries the absolute path. */
export const FILE_PRESS = 'file:'
/** A press that opens another session's ledger: its id carries the session id. */
export const SESSION_PRESS = 'session:'
/** A press that shows one prompt's files: its id carries the prompt's reference. */
export const PROMPT_PRESS = 'prompt:'
/** The press that shows every prompt, or folds the list back. */
export const PROMPTS_PRESS = 'prompts:toggle'
/** The fewest prompts the card lists before it folds the rest; a taller pane lists more. */
export const PROMPTS_FOLDED = 6
/** The press that shows every changed file, or folds the list back. */
export const FILES_PRESS = 'files:toggle'
/** The fewest changed files the card lists before it folds the rest behind a press; a taller pane lists more. */
export const FILES_FOLDED = 10
/** Which rows of one list a card shows: from the `from`th, `rows` of them. */
export type Window = { from: number; rows: number }
/** The windows over the changed files and the prompts, each at least its fold. */
export type Windows = { files: Window; prompts: Window }
/** The windows a pane too short to grow them shows: the first rows, up to each fold. */
export const FOLDED: Windows = { files: { from: 0, rows: FILES_FOLDED }, prompts: { from: 0, rows: PROMPTS_FOLDED } }
/** The press that closes an open file history. */
export const CLOSE_PRESS = 'history:close'

/** How many rows a line takes. Claude Code leaves out the line that only says where a change stands. */
export const rowsOf = (line: Line): number =>
  Array.isArray(line) ? 1 : line.source.split('\n').filter((l) => !line.isNumbered || !l.startsWith('@@')).length

/** `w` kept inside a list of `n`: never past its end, never above its top. */
export function within(w: Window, n: number): Window {
  const rows = Math.max(0, Math.min(w.rows, n))
  return { from: Math.max(0, Math.min(w.from, n - rows)), rows }
}

const many = (n: number, one: string): string => `${n} ${n === 1 ? one : `${one}s`}`

/** A pressable text. It is the button, so it carries no space of its own. */
const button = (text: string, id: string, tone?: Tone): Row<string>[number] => ({ text, press: id, key: id, ...(tone === undefined ? {} : { tone }) })

const space = (n: number): Row<string>[number] => ({ text: ' '.repeat(Math.max(0, n)) })

/** How far text stands from the edge of a panel, and a diff from the margin. */
export const inset = ({ roomy }: { roomy: boolean }): number => (roomy ? 3 : 2)

const paragraph = (text: string, view: View): PanelRow<string>[] =>
  wrap(clean(text), roomIn(view.width, view)).map((l) => ({ cells: [{ text: l, tone: 'quiet' }] }))

/** A column as wide as what is in it. */
const column = (name: string, values: string[]): { name: string; width: number } => ({ name, width: Math.max(cells(name), ...values.map(cells)) + 2 })

/** Sets the columns against the right edge of a row that starts with `left`. */
function across(left: TextRow, right: Row, room: number): TextRow {
  return [...left, space(room - sizeOf(left) - sizeOf(right)), ...right]
}

const top = (context: string, state: State, status: string, view: View): TextRow[] =>
  [header({ mark: MARKS.minos, name: 'minos', context: clean(context), status: { state, text: status } }, view.width), BLANK]

/**
 * The pane when there is no ledger to show.
 * @param state How that stands.
 * @param status The short form, for the header.
 * @param text The sentence.
 * @param view The pane.
 * @returns The screen.
 */
export function notice(state: State, status: string, text: string, view: View): MinosScreen {
  return { head: top('', state, status, view), body: panel({ title: 'Ledger', rows: paragraph(text, view) }, view.width, view), foot: [] }
}

/** The header's verdict: what nobody was asked about comes first. */
function verdict({ decided, auto, subagent, undone }: MinosLedger['counts']): [State, string] {
  if (auto > 0) return ['look', `${auto} not asked`]
  if (subagent > 0) return ['neutral', `${subagent} by subagents`]
  return decided + undone > 0 ? ['fine', 'nothing unasked'] : ['neutral', 'no changes']
}

/** A folded list's last row: the press that shows it all or folds it back, and where the window stands. */
function toggleRow(press: string, all: boolean, n: number, at: Window, view: View): PanelRow<string> {
  const below = n - at.from - at.rows
  const rest = all ? '' : at.from === 0 ? ` · ${below} more` : ` · ${at.from} above · ${below} below`
  return { selected: view.focused === press, cells: [button(all ? 'show fewer' : `show all ${n}`, press, 'accent'), { text: rest, tone: 'quiet' }] }
}

/** The files changed without being asked, the most recent first. */
function filesTable({ ledger, allFiles, windows }: Content, view: View): TextRow[] {
  const room = roomIn(view.width, view)
  const n = ledger.files.length
  const at = within(windows.files, n)
  const count = (f: MinosLedger['files'][number]): string => f.changes.replace(/ changes?$/, '')
  // Sixteen cells are kept for the name of a file.
  const right = columns([column('By', ledger.files.map((f) => f.label)), column('Changes', ledger.files.map(count))], room - 16)
  const rows = (allFiles ? ledger.files : ledger.files.slice(at.from, at.from + at.rows)).map((f): PanelRow<string> => {
    const id = `${FILE_PRESS}${f.file}`
    const { dir, name } = fitPath(clean(f.shown), Math.max(4, room - right.width - 2))
    const left: TextRow = [{ text: `${SIGNS.neutral} `, tone: TONE[f.label] ?? 'second' }, { text: dir, tone: 'quiet' }, button(name.trimEnd(), id)]
    return { selected: view.focused === id, cells: across(left, right.cells([{ text: f.label, tone: TONE[f.label] ?? 'second' }, { text: count(f) }]), room) }
  })
  if (n > at.rows) rows.push(toggleRow(FILES_PRESS, allFiles, n, at, view))
  return table({ title: 'Changed without asking', note: many(n, 'file'), heads: right.heads, rows }, view.width, view)
}

/** The prompts that changed something, with their words as far as they fit. */
function promptsTable({ ledger, allPrompts, windows }: Content, view: View): TextRow[] {
  const room = roomIn(view.width, view)
  const n = ledger.prompts.length
  const at = within(windows.prompts, n)
  const refs = Math.max(...ledger.prompts.map((p) => cells(p.ref)))
  const right = columns([column('Changed', ledger.prompts.map((p) => p.summary))], room - refs - 2)
  const said = room - refs - 2 - right.width
  const rows = (allPrompts ? ledger.prompts : ledger.prompts.slice(at.from, at.from + at.rows)).map((p): PanelRow<string> => {
    const id = `${PROMPT_PRESS}${p.ref}`
    const left: TextRow = [button(p.ref, id), space(refs - cells(p.ref) + 2), ...(said >= 8 ? [{ text: fit(clean(p.text), said) }] : [])]
    return { selected: view.focused === id, cells: across(left, right.cells([{ text: p.summary }]), room) }
  })
  if (n > at.rows) rows.push(toggleRow(PROMPTS_PRESS, allPrompts, n, at, view))
  return table({ title: 'By prompt', note: many(n, 'prompt'), heads: right.heads, rows }, view.width, view)
}

/** One change: a line that says when, how, under which class and prompt, and its diff. */
function editLines(e: MinosEdit, view: View): Line[] {
  const heading: TextRow = [
    space(inset(view)),
    { text: clean(e.at), bold: true },
    { text: `  ${clean(e.kind)} · `, tone: 'quiet' },
    { text: clean(e.attestation), tone: TONE[e.attestation] ?? 'quiet' },
    { text: ` · ${clean(e.prompt)}${e.cut > 0 ? ` · ${e.cut} more lines not shown` : ''}`, tone: 'quiet' },
  ]
  return [BLANK, clip(heading, view.width), { source: e.diff, isNumbered: e.numbered }]
}

/** What the person opened: a file's changes, a prompt's files or another session's ledger. */
function opened(history: MinosHistory, ledger: MinosLedger, view: View): Line[] {
  const edits = history.edits ?? []
  const isText = history.file.startsWith('session ') || history.file.startsWith('prompt ')
  const title = history.file.startsWith('session ') ? `Ledger of ${history.file}` : isText ? history.file : 'Edits'
  const shown = ledger.files.find((f) => f.file === history.file)?.shown ?? history.file
  const note = isText ? undefined : clean(edits.length > 0 ? `${shown} · ${many(edits.length, 'change')}` : shown)
  const close: PanelRow<string> = { selected: view.focused === CLOSE_PRESS, cells: [button(`${SIGNS.wrong} close`, CLOSE_PRESS, 'accent')] }
  const said = history.text === '' ? [] : history.text.split('\n').map((l): PanelRow<string> => ({ cells: [{ text: clean(l) }] }))
  // Claude Code draws a diff on the pane's own ground, so a panel above it would end right after its first row.
  const block = edits.length > 0 ? table : panel
  return [
    ...block({ title: clean(title), ...(note === undefined ? {} : { note }), rows: [close, ...said] }, view.width, view),
    ...edits.flatMap((e) => editLines(e, view)),
  ]
}

/** The changes that were replaced or removed later. */
function undoneTable({ undone }: MinosLedger, view: View): TextRow[] {
  const room = roomIn(view.width, view)
  const ended = (u: MinosLedger['undone'][number]): string => `${u.verb} ${u.endedAt}`
  const made = (u: MinosLedger['undone'][number]): string => `${u.at} (${u.prompt})`
  const right = columns([column('Ended', undone.map(ended)), column('Made', undone.map(made))], room - 16)
  const rows = undone.map((u): PanelRow<string> => {
    const { dir, name } = fitPath(clean(u.shown), Math.max(4, room - right.width - 2))
    const left: TextRow = [{ text: `${SIGNS.wrong} `, tone: 'wrong' }, { text: dir, tone: 'quiet' }, { text: name }]
    return { cells: across(left, right.cells([{ text: ended(u), tone: 'wrong' }, { text: made(u) }]), room) }
  })
  return table({ title: 'Did not survive', note: many(undone.length, 'change'), heads: right.heads, rows }, view.width, view)
}

/** The project's other sessions, the latest first. */
function sessionsTable(others: MinosSession[], view: View): TextRow[] {
  const room = roomIn(view.width, view)
  const kinds = ['decided', 'auto', 'subagent', 'undone'] as const
  const lead = Math.max(...others.map((s) => cells(s.short) + 2 + cells(s.first)))
  const right = columns(kinds.map((k) => column(k, others.map((s) => String(s.counts[k])))), room - lead)
  const rows = others.map((s): PanelRow<string> => {
    const id = `${SESSION_PRESS}${s.id}`
    const figures = right.cells(kinds.map((k) => ({ text: String(s.counts[k]), ...(s.counts[k] > 0 ? { tone: TONE[k]!, bold: true } : {}) })))
    return { selected: view.focused === id, cells: across([button(s.short, id), { text: `  ${s.first}`, tone: 'quiet' }], figures, room) }
  })
  return table({ title: 'This project', note: many(others.length, 'earlier session'), heads: right.heads, rows }, view.width, view)
}

/** What each count means, for a session that has none yet. */
function legendPanel(legend: string[], view: View): TextRow[] {
  const rows = legend.map((line): PanelRow<string> => {
    const [word = '', ...rest] = clean(line).split(/(?<=^\S+)\s+/)
    return { cells: [{ text: word.padEnd(10), tone: TONE[word] ?? 'text' }, { text: rest.join(' '), tone: 'quiet' }] }
  })
  return panel({ title: 'What the counts mean', rows }, view.width, view)
}

/** Everything the pane shows. */
export function screenOf(content: Content, view: View): MinosScreen {
  const { ledger, notes, history, earlier, where } = content
  const { width } = view
  const git = where?.git ?? null
  const place = git === null ? '' : git.branch === null ? ` · @ ${git.rev.slice(0, 7)}` : ` · ${git.branch} · ${git.rev.slice(0, 7)}`
  const counts = (['decided', 'auto', 'subagent', 'undone'] as const).map((k) => ({
    label: k,
    figure: String(ledger.counts[k]),
    remark: ledger.counts[k] === 1 ? 'change' : 'changes',
    state: ledger.counts[k] > 0 ? CLASS[k]! : 'neutral' as State,
  }))
  const others = earlier.filter((s) => s.short !== ledger.session).reverse()
  const parts: Line[][] = [
    tiles(counts, width, view),
    ...(ledger.empty === null ? [] : [panel<string>({ title: 'This session', rows: paragraph(ledger.empty, view) }, width, view)]),
    ...(ledger.empty === null || ledger.legend.length === 0 ? [] : [legendPanel(ledger.legend, view)]),
    ...(ledger.files.length === 0 ? [] : [filesTable(content, view)]),
    ...(ledger.prompts.length === 0 ? [] : [promptsTable(content, view)]),
    ...(history === null ? [] : [opened(history, ledger, view)]),
    ...(ledger.undone.length === 0 ? [] : [undoneTable(ledger, view)]),
    ...(notes.length === 0 ? [] : [panel<string>({ title: 'Noted this session', rows: notes.flatMap((n) => paragraph(n.replace(/^Minos: this /, ''), view)) }, width, view)]),
    ...(others.length === 0 ? [] : [sessionsTable(others, view)]),
    ...(ledger.caveats.length === 0 ? [] : [panel<string>({ title: 'Good to know', rows: ledger.caveats.flatMap((c) => paragraph(c, view)) }, width, view)]),
  ]
  const body = parts.flatMap((part, i): Line[] => (i === 0 ? part : [BLANK, ...part]))
  const canPress = body.some((l) => Array.isArray(l) && l.some((s) => s.press !== undefined))
  const enter = view.focused === CLOSE_PRESS ? 'close' : 'open'
  return {
    head: top(where === null ? '' : `${where.project}${place}`, ...verdict(ledger.counts), view),
    body,
    foot: view.isTerminal && canPress ? [BLANK, footer([{ key: 'tab', does: 'move' }, { key: 'enter', does: enter }], width)] : [],
  }
}

/**
 * The windows that fill a pane `rows` tall: the rows the folded pane leaves
 * empty go to the changed files first, then to the prompts, so the lists grow
 * before anything has to scroll. `from` is kept as given.
 */
export function fitWindows(rows: number, from: { files: number; prompts: number }, content: Content, view: View): Windows {
  const { ledger, allFiles, allPrompts } = content
  const { head, body, foot } = screenOf({ ...content, windows: FOLDED }, view)
  let spare = rows - head.length - foot.length - body.reduce((sum, line) => sum + rowsOf(line), 0)
  const grow = (n: number, fold: number, all: boolean): number => {
    const base = Math.min(n, fold)
    // A list shown whole already has its rows, and keeps its press to fold it back.
    if (all || spare <= 0 || n <= base) return base
    const grown = Math.min(n, base + spare)
    // A list shown whole drops its toggle row, which the next list may take.
    spare -= grown - base - (grown === n ? 1 : 0)
    return grown
  }
  const files = grow(ledger.files.length, FILES_FOLDED, allFiles)
  const prompts = grow(ledger.prompts.length, PROMPTS_FOLDED, allPrompts)
  return { files: { from: from.files, rows: files }, prompts: { from: from.prompts, rows: prompts } }
}

/**
 * Where a wheel tick `by` over a line moves a list: the list and its window's
 * new first row, or null when that line is in no list, the list shows whole,
 * or its window is already at that end, so the pane scrolls instead. `counts`
 * holds each list's length, 0 for one shown whole.
 */
export function wheel(line: Line | undefined, by: number, windows: Windows, counts: { files: number; prompts: number }): { list: keyof Windows; from: number } | null {
  const id = (Array.isArray(line) ? line.find((s) => s.press !== undefined)?.press : undefined) ?? ''
  const list = id.startsWith(FILE_PRESS) || id === FILES_PRESS ? 'files' : id.startsWith(PROMPT_PRESS) || id === PROMPTS_PRESS ? 'prompts' : null
  if (list === null) return null
  const now = within(windows[list], counts[list])
  const from = within({ ...now, from: now.from + by }, counts[list]).from
  return from === now.from ? null : { list, from }
}
