/**
 * Small helpers shared by the character sets' suits (styles/*.ts for the fourteen signature sets):
 * outlined stamps, hand-drawn wobble and grown bitmaps. Pure, like the rest of the tile art.
 */
import { lay, newLayer, outline } from '../draw'
import { setPixel, stamp, type PixelImage, type Rgb } from '../pixels'

/** Draws onto a fresh layer, rings it in `edge` (8-connected with `diag`) and lays it down. */
export function outlined(img: PixelImage, edge: Rgb, draw: (layer: PixelImage) => void, diag = false): void {
  const l = newLayer()
  draw(l)
  outline(l, edge, diag)
  lay(img, l)
}

/** Stamps a bitmap with a 1px ring round its whole shape. */
export function stampOutlined(
  img: PixelImage,
  x: number,
  y: number,
  rows: readonly string[],
  palette: Record<string, Rgb>,
  edge: Rgb,
  diag = false,
): void {
  outlined(img, edge, (l) => stamp(l, x, y, rows, palette), diag)
}

/** Shifts row i of a bitmap right by `shift(i)` pixels (negative is left), padding to keep it rectangular. */
export function shiftRows(rows: readonly string[], shift: (i: number) => number): string[] {
  const shifts = rows.map((_, i) => shift(i))
  const lo = Math.min(0, ...shifts)
  const hi = Math.max(0, ...shifts)
  return rows.map((row, i) => '.'.repeat(shifts[i] - lo) + row + '.'.repeat(hi - shifts[i]))
}

/** A bitmap grown by one pixel all round: every pixel next to one of `chars` (4-connected) becomes `fill`. */
export function grow(rows: readonly string[], chars = '#', fill = '#'): string[] {
  const w = rows[0].length + 2
  const on = (x: number, y: number) => y >= 0 && y < rows.length && x >= 0 && x < rows[y].length && chars.includes(rows[y][x])
  return Array.from({ length: rows.length + 2 }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      const [sx, sy] = [x - 1, y - 1]
      if (on(sx, sy)) return rows[sy][sx]
      return on(sx - 1, sy) || on(sx + 1, sy) || on(sx, sy - 1) || on(sx, sy + 1) ? fill : '.'
    }).join(''),
  )
}

/** The left column that centers a bitmap on the face's middle column (x 11). */
export const centerX = (rows: readonly string[]) => 11 - Math.floor(rows[0].length / 2)

/** Stamps a bitmap whose colors depend on where each pixel lands: `color(ch, x, y)` gives it, or undefined to skip. */
export function stampBy(
  img: PixelImage,
  x: number,
  y: number,
  rows: readonly string[],
  color: (ch: string, x: number, y: number) => Rgb | undefined,
): void {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] === '.') continue
      const c = color(row[dx], x + dx, y + dy)
      if (c !== undefined) setPixel(img, x + dx, y + dy, c)
    }
  })
}
