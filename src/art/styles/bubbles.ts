/**
 * Bubbles's suits and honors (docs/plan-qol.md, Q10): life in the bowl, all bubbles, fish and coral.
 * Bubble Dots with a glint and her own fishbowl for the 1 Dot, swaying kelp Bams, a seahorse for the
 * 1 Bam, Craks rippling as if seen through the water with bubbles rising off them, winds inside a
 * big bubble, red branching coral and a green pufferfish for the dragons, and an empty tank for Soap.
 */
import { disc, ellipse, line, mix, paint, ring, shade, stampIn, tint } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, outlined, shiftRows, stampOutlined } from './castKit'

const BUBBLES: Record<number, readonly string[]> = {
  4: ['.cc.', 'cwlc', 'cllc', '.cc.'],
  5: ['.ccc.', 'cwllc', 'clllc', 'clllc', '.ccc.'],
  7: ['..ccc..', '.cwllc.', 'cwllllc', 'clllllc', 'clllllc', '.clllc.', '..ccc..'],
}

/** A Dot: a bubble, its rim in the suit color, a glint on top. The 1 Dot is her fishbowl, with her in it. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, BUBBLES[box.w], { c, l: mix(c, set.face, 0.78), w: 0xffffff })
  const cx = box.x + 6.5
  const cy = box.y + 7
  const water = mix(set.accentB, set.face, 0.45)
  paint(img, (px, py) => {
    const d = Math.hypot(px - cx, py - cy)
    if (d > 6 || py < box.y + 1) return undefined
    if (d > 5.1) return set.blue
    if (py < box.y + 4) return undefined
    return py > box.y + 11 ? 0xc8a878 : water
  })
  fillRect(img, box.x + 3, box.y + 1, 7, 1, set.blue)
  stamp(img, box.x + 4, box.y + 6, ['.ooo.o', 'ooeooo', '.ooo.o'], { o: set.accentA, e: set.ink })
  setPixel(img, box.x + 9, box.y + 5, 0xffffff)
  setPixel(img, box.x + 3, box.y + 9, 0xffffff)
  setPixel(img, box.x + 2, box.y + 8, mix(0xffffff, water, 0.4))
}

/** A Bam: a strand of kelp swaying side to side. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['hc.', '.hc', '.hc', 'hc.', 'hc.'] : ['.hc.', '..hc', '..hc', '.hc.', 'hc..', 'hc..', '.hc.', '..hc']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.45) })
}

/** The 1 Bam: a seahorse, curled tail, fin and snout. 11 wide, 17 tall. */
const SEAHORSE = [
  '....ooo....',
  '...ooooo...',
  'ooooookoo..',
  '..ooooooo..',
  '.....oooo..',
  '.....ooooff',
  '....oooooff',
  '....ooooof.',
  '....oooooo.',
  '.....oooo..',
  '......ooo..',
  '.......oo..',
  '.......oo..',
  '......oo...',
  '.....o..o..',
  '.....o.oo..',
  '......oo...',
]

function oneBam(img: PixelImage, set: TileSet): void {
  const o = set.accentA
  stampOutlined(img, 6, 8, SEAHORSE, { o, k: set.ink, f: tint(set, o, 0.5) }, shade(set, o, 0.45))
  for (const [x, y] of [
    [3, 10],
    [3, 14],
    [5, 17],
  ])
    ring(img, x + 0.5, y + 0.5, 0.6, 1.4, set.accentB)
}

/** Ripples a bitmap as if seen through water: its rows sway a pixel left and right. */
const ripple = (rows: readonly string[], phase: number) => shiftRows(rows, (i) => Math.round(Math.sin(i * 0.9 + phase)))

/** A Crak: its numeral and 萬 rippling under the water, two bubbles rising off them. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const num = ripple(CLASSIC_SHAPES.NUMERALS[n], 0)
  stamp(img, centerX(num), 9, num, { '#': set.ink })
  // Phase 2.9 keeps every row of the 萬 swaying as it did with its top row of ticks.
  const wan = ripple(CLASSIC_SHAPES.WAN_SHORT, 2.9)
  stamp(img, centerX(wan), 15, wan, { '#': set.red })
  ring(img, 19.5, 8.5, 0.6, 1.5, set.accentB)
  ring(img, 20.5, 11.5, 0, 0.8, set.accentB)
}

/** A wind: its letter inside a big bubble, a glint curving round its top. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  // A pixel right of center, so the bubble clears the corner index.
  ring(img, 12.5, 16.5, 8.2, 9.2, set.accentB)
  paint(img, (px, py) => {
    const d = Math.hypot(px - 12.5, py - 16.5)
    const a = Math.atan2(py - 16.5, px - 12.5)
    return d > 6.6 && d < 7.5 && a > -2.7 && a < -1.9 ? 0xffffff : undefined
  })
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w]
  stamp(img, centerX(rows) + 1, 11, rows, { '#': set.ink })
}

/** The red dragon: a branching red coral, round tips on every branch. */
function coral(img: PixelImage, set: TileSet): void {
  const r = set.red
  outlined(img, shade(set, r, 0.45), (l) => {
    const branch = (x0: number, y0: number, x1: number, y1: number) => {
      line(l, x0, y0, x1, y1, r)
      line(l, x0 + 1, y0, x1 + 1, y1, r)
      disc(l, x1 + 1, y1 + 0.5, 1.4, tint(set, r, 0.3))
    }
    branch(11, 24, 11, 15)
    branch(11, 19, 6, 13)
    branch(6, 15, 4, 11)
    branch(11, 18, 16, 12)
    branch(16, 14, 18, 9)
    branch(11, 15, 9, 9)
    branch(11, 15, 13, 8)
    fillRect(l, 8, 24, 8, 1, shade(set, r, 0.2))
  })
}

/** The green dragon: a pufferfish, puffed up and prickly, fins fluttering. */
function puffer(img: PixelImage, set: TileSet): void {
  const g = set.green
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6 + 0.2
    line(img, Math.round(10.5 + Math.cos(a) * 5.5), Math.round(16 + Math.sin(a) * 5.5), Math.round(10.5 + Math.cos(a) * 7.5), Math.round(16 + Math.sin(a) * 7.5), shade(set, g, 0.35))
  }
  outlined(img, shade(set, g, 0.5), (l) => {
    disc(l, 10.5, 16.5, 5.6, g)
    ellipse(l, 10.5, 18.5, 4, 2.6, tint(set, g, 0.55))
    paint(l, (px, py) => (px > 16 && px < 20.5 && Math.abs(py - 16.5) < (px - 15.5) * 0.9 ? tint(set, g, 0.25) : undefined))
  })
  disc(img, 8.5, 14.5, 1.5, 0xffffff)
  setPixel(img, 8, 14, set.ink)
  setPixel(img, 5, 17, shade(set, g, 0.6))
}

/** Soap: an empty fish tank in blue, its rim and a line of water across it. */
function tank(img: PixelImage, set: TileSet): void {
  const b = set.blue
  fillRect(img, 2, 9, 20, 1, b)
  fillRect(img, 3, 10, 2, 14, b)
  fillRect(img, 19, 10, 2, 14, b)
  fillRect(img, 3, 23, 18, 2, b)
  for (let x = 5; x <= 18; x++) setPixel(img, x, 12 + (x % 4 === 0 ? 1 : 0), tint(set, b, 0.5))
}

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') coral(img, set)
  else if (d === 'DG') puffer(img, set)
  else tank(img, set)
}

export const BUBBLES_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
