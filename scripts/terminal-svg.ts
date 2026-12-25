/**
 * Renders captured `minos` output as an SVG card for the README.
 *
 * The report is space-aligned text whose columns carry meaning, so the card
 * has to be monospaced and cannot reflow. Each line becomes one `<text>` with
 * `xml:space="preserve"`, and coloured runs inside it become `<tspan>`s whose
 * characters each stand on their own cell, so no font can push a column out of true.
 *
 * The colours are not decoration: they are the four things Minos reports.
 * `decided`, `auto`, `subagent` and the undone kinds each keep one colour
 * everywhere they appear, so the classification is legible from across the
 * room before a word of it is read.
 *
 * Usage: bun run scripts/terminal-svg.ts "<command>" <out.svg> < output.txt
 */
import { cells } from '../hooks/kit/cells'
import { runsFor, type Role } from '../src/colour'
import { placed } from '../hooks/kit/svg'

const GROUND = '#08090b'
const RULE = '#333b43'
const BODY = '#c3ccd6'
const DIM = '#8b96a6'
const BONE = '#edf3f6'
const DECIDED = '#3bff9e'
const AUTO = '#e5c07b'
const SUBAGENT = '#b8a8ff'
const UNDONE = '#ff6b80'

const FONT_SIZE = 14
const LINE_HEIGHT = 21
const CHAR_WIDTH = FONT_SIZE * 0.6
const PAD = 26
const FONT = 'ui-monospace, SFMono-Regular, &#34;SF Mono&#34;, Menlo, Consolas, &#34;DejaVu Sans Mono&#34;, monospace'

const escapeXml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * The palette. The rules that decide which role a run has live in
 * `src/colour.ts`, next to the ones the terminal paints with, so a card and a
 * session on screen cannot disagree about what a colour means.
 */
const FILL: Record<Role, string> = {
  body: BODY,
  dim: DIM,
  bone: BONE,
  decided: DECIDED,
  auto: AUTO,
  subagent: SUBAGENT,
  undone: UNDONE,
}

const command = process.argv[2] ?? 'minos report'
const out = process.argv[3]
if (out === undefined) throw new Error('usage: terminal-svg.ts "<command>" <out.svg> < output.txt')

const body = (await Bun.stdin.text()).replace(/\n+$/, '').split('\n').map((l) => l.trimEnd())
const lines = [`$ ${command}`, '', ...body]
const columns = Math.max(...lines.map((l) => l.length))
const width = Math.ceil(columns * CHAR_WIDTH + PAD * 2)
const height = lines.length * LINE_HEIGHT + PAD * 2 + 6

const texts = lines.map((line, i) => {
  const y = PAD + LINE_HEIGHT * (i + 1) - 5
  const parts = i === 0
    ? [{ text: '$ ', fill: DIM }, { text: line.slice(2), fill: BONE }]
    : runsFor(line).map((r) => ({ text: r.text, fill: FILL[r.role] }))
  let at = 0
  const spans = parts.filter((r) => r.text !== '').map((r) => {
    const span = `<tspan x="${placed(r.text, PAD + at * CHAR_WIDTH, CHAR_WIDTH)}" fill="${r.fill}">${escapeXml(r.text)}</tspan>`
    at += cells(r.text)
    return span
  }).join('')
  return `  <text y="${y}" xml:space="preserve">${spans}</text>`
})

// The rule sits under the command line, separating what was typed from what
// came back. It is the card's only chrome: no title bar, no window buttons.
const ruleY = PAD + LINE_HEIGHT + 5

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}" font-size="${FONT_SIZE}">
  <rect width="${width}" height="${height}" rx="8" fill="${GROUND}"/>
  <line x1="${PAD}" y1="${ruleY}" x2="${width - PAD}" y2="${ruleY}" stroke="${RULE}" stroke-width="1"/>
${texts.join('\n')}
</svg>
`

await Bun.write(out, svg)
console.log(`${out}  ${width}x${height}  ${lines.length} lines`)

export {}
