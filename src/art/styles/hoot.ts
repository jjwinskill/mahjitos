/**
 * Professor Hoot's suits and honors (docs/plan-qol.md, Q10): the library, all books, quills and owl
 * feathers. Wax-seal Dots and a brass-ringed globe for the 1 Dot, book-spine Bams with gilt bands, an
 * owl-feather quill in its inkwell for the 1 Bam, Craks with their numeral on an open book, winds as
 * illuminated capitals in gold on blue, a red leather volume and a green banker's lamp for the
 * dragons, and an empty chalkboard for Soap.
 */
import { disc, line, mix, paint, poly, shade, stampIn, tint } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, outlined } from './castKit'

const GILT = 0xd2a440

const SEALS: Record<number, readonly string[]> = {
  4: ['.ccc', 'cssc', 'cssc', 'cc..'],
  5: ['.cccc', 'csssc', 'cshsc', 'csssc', 'ccc..'],
  7: ['..cccc.', '.cssscc', 'cscccsc', 'cschcsc', 'cscccs.', 'ccsssc.', '.ccc...'],
}

/** A Dot: a blob of sealing wax, pressed with a ring. The 1 Dot is a globe in a brass meridian. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, SEALS[box.w], { c, s: shade(set, c, 0.35), h: tint(set, c, 0.5) })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  const land = [
    '...gg....',
    '..gggg...',
    '..ggg..g.',
    '...g..gg.',
    '.....ggg.',
    '..g...g..',
    '.ggg.....',
    '..gg.....',
    '...g.....',
  ]
  paint(img, (px, py) => {
    const d = Math.hypot(px - cx, py - cy)
    if (d > 6.5) return undefined
    if (d > 5.6) return Math.atan2(py - cy, px - cx) > 2.4 ? undefined : GILT
    if (d > 5) return undefined
    return set.blue
  })
  stamp(img, box.x + 2, box.y + 2, land, { g: set.green })
  setPixel(img, box.x + 4, box.y + 3, tint(set, set.blue, 0.6))
}

/** A Bam: a book standing on the shelf, gilt bands near its head and foot, a label between. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['hcs', 'ggg', 'hcs', 'ggg', 'hcs'] : ['hccs', 'gggg', 'hccs', 'hlls', 'hccs', 'hccs', 'gggg', 'hccs']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.3), s: shade(set, c, 0.3), g: GILT, l: set.accentB })
}

/** The 1 Bam: an owl-feather quill standing in its inkwell. */
function oneBam(img: PixelImage, set: TileSet): void {
  const brown = set.accentA
  for (let t = 0; t <= 1; t += 0.04) {
    const x = 17.5 - 7 * t
    const y = 7.5 + 12 * t
    if (t > 0.7) continue
    for (let s = -2.6; s <= 2.6; s += 0.5) {
      const w = 2.6 * Math.sin(Math.PI * Math.min(1, (t + 0.08) / 0.78)) ** 0.6
      if (Math.abs(s) > w) continue
      const fx = Math.round(x + s * 0.86)
      const fy = Math.round(y + s * 0.5)
      setPixel(img, fx, fy, Math.floor(t * 12) % 3 === 0 ? shade(set, brown, 0.45) : s < 0 ? tint(set, brown, 0.35) : brown)
    }
  }
  line(img, 17, 8, 10, 20, mix(set.ink, brown, 0.3))
  const glass = mix(set.ink, set.blue, 0.4)
  outlined(img, set.ink, (l) => {
    fillRect(l, 6, 21, 9, 4, glass)
    fillRect(l, 8, 19, 5, 2, glass)
  })
  fillRect(img, 7, 22, 1, 2, tint(set, set.blue, 0.45))
  fillRect(img, 9, 22, 4, 2, set.accentB)
}

/** A Crak: its numeral on the pages of an open book, its 萬 below. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const page = 0xfffaf0
  outlined(img, set.accentA, (l) => {
    poly(l, [
      [5, 10.2],
      [11.5, 11],
      [18, 10.2],
      [18, 14.6],
      [11.5, 14.9],
      [5, 14.6],
    ], page)
  })
  setPixel(img, 11, 14, set.accentA)
  setPixel(img, 12, 14, set.accentA)
  stamp(img, 6, 10, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  // The 萬's bar is the book's bottom edge: the book clears the corner index and the 萬 keeps its place.
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: an illuminated capital, its letter in gold on a blue ground in a gilt frame. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  fillRect(img, 3, 9, 17, 17, set.blue)
  fillRect(img, 4, 10, 15, 1, GILT)
  fillRect(img, 4, 24, 15, 1, GILT)
  fillRect(img, 4, 10, 1, 15, GILT)
  fillRect(img, 18, 10, 1, 15, GILT)
  for (const [x, y] of [
    [3, 9],
    [19, 9],
    [3, 25],
    [19, 25],
  ])
    setPixel(img, x, y, set.red)
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w]
  stamp(img, centerX(rows), 12, rows, { '#': mix(GILT, 0xffffff, 0.25) })
}

/** The red dragon: a leather-bound volume, gilt title band and corners, its pages showing. */
function tome(img: PixelImage, set: TileSet): void {
  const r = set.red
  const page = 0xf8f0dc
  // One row shorter than it was, so its top clears the corner index.
  fillRect(img, 6, 11, 12, 15, page)
  for (let y = 12; y <= 23; y += 2) setPixel(img, 18, y, shade(set, page, 0.25))
  outlined(img, set.ink, (l) => fillRect(l, 5, 10, 12, 15, r))
  fillRect(img, 5, 10, 2, 15, shade(set, r, 0.3))
  fillRect(img, 8, 13, 7, 2, GILT)
  fillRect(img, 9, 20, 5, 1, GILT)
  for (const [x, y] of [
    [15, 10],
    [16, 10],
    [16, 11],
    [15, 24],
    [16, 24],
    [16, 23],
  ])
    setPixel(img, x, y, GILT)
}

/** The green dragon: a banker's lamp, its green glass shade over a brass stand and pull chain. */
function lamp(img: PixelImage, set: TileSet): void {
  const g = set.green
  outlined(img, shade(set, g, 0.5), (l) =>
    paint(l, (px, py) => {
      if (py < 10 || py > 15.5) return undefined
      const half = py < 12 ? 5 + (py - 10) * 1.6 : 8.2
      return Math.abs(px - 11.5) <= half ? (py < 11.5 ? tint(set, g, 0.4) : g) : undefined
    }),
  )
  fillRect(img, 5, 16, 14, 1, mix(0xfff2b0, set.face, 0.3))
  fillRect(img, 11, 16, 2, 7, GILT)
  outlined(img, shade(set, GILT, 0.45), (l) => fillRect(l, 6, 23, 12, 2, GILT))
  for (let y = 16; y <= 19; y++) setPixel(img, 16, y, shade(set, GILT, 0.3))
  disc(img, 16.5, 20.5, 0.8, GILT)
}

/** Soap: an empty chalkboard on its easel, a blue frame with chalk waiting on the tray. */
function chalkboard(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const legs = shade(set, b, 0.35)
  line(img, 7, 21, 5, 25, legs)
  line(img, 16, 21, 18, 25, legs)
  // The board's top sits a row lower than it did (the board a row shorter), clear of the corner index.
  line(img, 11, 8, 11, 9, legs)
  line(img, 12, 8, 12, 9, legs)
  fillRect(img, 4, 9, 16, 2, b)
  fillRect(img, 4, 19, 16, 2, b)
  fillRect(img, 4, 9, 2, 12, b)
  fillRect(img, 18, 9, 2, 12, b)
  fillRect(img, 3, 21, 18, 1, legs)
  fillRect(img, 14, 20, 3, 1, 0xffffff)
}

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') tome(img, set)
  else if (d === 'DG') lamp(img, set)
  else chalkboard(img, set)
}

export const HOOT_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
