/**
 * A path cut to a width without losing its file name. Pure.
 */
import { cells, fit } from './kit/cells'

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

/** The trailing characters of `text` that fit in `room` cells. */
function tail(text: string, room: number): string {
  let out = ''
  for (const { segment } of [...graphemes.segment(text)].reverse()) {
    if (cells(segment + out) > room) break
    out = segment + out
  }
  return out
}

/**
 * A path fitted to `width` cells as its directory and its file name, so the
 * two can be drawn in two tones. The directory is cut from the front first
 * (`…/hooks/`), never the file name; a file name wider than the whole width
 * is cut at its end.
 */
export function fitPath(path: string, width: number): { dir: string; name: string } {
  const slash = path.lastIndexOf('/')
  const dir = slash < 0 ? '' : path.slice(0, slash + 1)
  const name = slash < 0 ? path : path.slice(slash + 1)
  if (cells(path) <= width) return { dir, name }
  const nameCells = cells(name)
  // The folders are dropped: an ellipsis says so when the cell is there for it.
  if (nameCells === width - 1) return { dir: '…', name }
  if (nameCells >= width) return { dir: '', name: fit(name, width) }
  return { dir: `…${tail(dir, width - nameCells - 1)}`, name }
}
