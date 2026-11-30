/**
 * Leo's suits and honors (docs/plan-qol.md, Q10): a miniature Doberman who is sure he's a lion, so
 * everything wears a mane. Little maned-face Dots and a great maned lion for the 1 Dot, tufted
 * lion-tail Bams, a king's crown for the 1 Bam, Craks with a mane's rust fringe under the numeral,
 * winds ringed by a shaggy mane, a circus pedestal and a savanna acacia for the dragons, and the
 * striped hoop a lion leaps through for Soap.
 */
import { ellipse, inStar, mix, paint, shade, stampIn, tint } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, outlined } from './castKit'

const MANES: Record<number, readonly string[]> = {
  4: ['.cc.', 'cllc', 'cllc', '.cc.'],
  5: ['.c.c.', 'ccccc', 'cklkc', 'clllc', '.ccc.'],
  7: ['c..c..c', '.ccccc.', '.clllc.', 'ccklkcc', '.clnlc.', '.ccccc.', 'c..c..c'],
}

const MUZZLE = 0xf6e2c4

/** A Dot: a little lion face in a spiky mane. The 1 Dot is a great maned lion. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, MANES[box.w], { c, l: MUZZLE, k: set.ink, n: set.accentA })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  const b = set.blue
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    const a = Math.atan2(dy, dx)
    if (d > 5.5 + Math.abs(Math.cos(a * 7)) * 1.0) return undefined
    if (d > 3.7) return Math.cos(a * 7) > 0 ? b : shade(set, b, 0.3)
    return MUZZLE
  })
  setPixel(img, box.x + 5, box.y + 6, set.ink)
  setPixel(img, box.x + 8, box.y + 6, set.ink)
  fillRect(img, box.x + 6, box.y + 7, 2, 1, set.accentA)
  setPixel(img, box.x + 6, box.y + 9, set.ink)
  setPixel(img, box.x + 7, box.y + 9, set.ink)
}

/** A Bam: a lion's tail hanging down, its tuft at the tip. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', '..c', '.c.', 'cdd', '.d.'] : ['.c..', '.c..', '..c.', '..c.', '.c..', '.cd.', 'cddd', '.dd.']
  stampIn(img, box, rows, { c, d: shade(set, c, 0.4) })
}

/** The 1 Bam: a king's crown, jewels in the band and pearls on its points. 15 wide, 11 tall. */
const CROWN = [
  '.j.....j.....j.',
  '.y.....y.....y.',
  '.yy...yyy...yy.',
  '.yyy.yyYyy.yyy.',
  '.yyyyyyYyyyyyy.',
  '.yyyyyyyyyyyyy.',
  '.ddddddddddddd.',
  '.dyrydygydybyd.',
  '.ddddddddddddd.',
  '..YYYYYYYYYYY..',
]

function oneBam(img: PixelImage, set: TileSet): void {
  const gold = 0xe8b030
  stamp(img, 4, 11, CROWN, {
    j: 0xffffff,
    y: gold,
    Y: tint(set, gold, 0.5),
    d: shade(set, gold, 0.35),
    r: set.red,
    g: set.green,
    b: set.blue,
  })
}

/** A Crak: its numeral over a rust fringe like a mane's edge, its 萬 below. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  for (let x = 3; x <= 19; x++) {
    setPixel(img, x, 14 + (x % 2), set.accentA)
    if (x % 2) setPixel(img, x, 14, shade(set, set.accentA, 0.3))
  }
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: its letter ringed by a shaggy rust mane. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const m = set.accentA
  // A pixel right of center, so the mane clears the corner index.
  paint(img, (px, py) => {
    const dx = px - 12.5
    const dy = py - 16.3
    const d = Math.hypot(dx, dy)
    const a = Math.atan2(dy, dx)
    const edge = 7.9 + Math.abs(Math.cos(a * 8)) * 1.3
    if (d < 6.6 || d > edge) return undefined
    return Math.cos(a * 8) > 0.3 ? shade(set, m, 0.3) : m
  })
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w]
  stamp(img, centerX(rows) + 1, 11, rows, { '#': set.ink })
}

/** The red dragon: a circus pedestal, gold-trimmed with a star, for the lion to sit on. */
function pedestal(img: PixelImage, set: TileSet): void {
  const r = set.red
  const gold = 0xe8b030
  outlined(img, shade(set, r, 0.55), (l) => {
    fillRect(l, 5, 12, 14, 11, r)
    ellipse(l, 11.5, 12, 7, 2.2, tint(set, r, 0.35))
    ellipse(l, 11.5, 23, 7, 1.6, r)
  })
  fillRect(img, 5, 14, 14, 1, gold)
  fillRect(img, 5, 21, 14, 1, gold)
  paint(img, (px, py) => (inStar(px, py, 11.5, 17.9, 3, 1.3) ? gold : undefined))
}

/** The green dragon: an acacia on the savanna, flat-topped over a forked trunk. */
function acacia(img: PixelImage, set: TileSet): void {
  const bark = 0x7a4a26
  // The canopy and fork sit two pixels lower than they did (the trunk two shorter), clear of the corner index.
  for (const [x0, y0, x1, y1] of [
    [11, 24, 11, 20],
    [11, 20, 7, 15],
    [11, 20, 16, 15],
    [12, 24, 12, 21],
  ])
    for (let t = 0; t <= 1; t += 0.1) setPixel(img, Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), bark)
  outlined(img, shade(set, set.green, 0.5), (l) => {
    ellipse(l, 11.5, 13.5, 9, 2.6, set.green)
    ellipse(l, 8, 11.8, 4, 1.8, set.green)
    ellipse(l, 15, 12, 4.2, 1.8, set.green)
  })
  paint(img, (px, py) => (py > 11 && py < 12.5 && Math.abs(px - 11.5) < 6 ? tint(set, set.green, 0.35) : undefined))
  fillRect(img, 4, 25, 16, 1, mix(set.accentA, set.face, 0.4))
}

/** Soap: the circus hoop, striped blue and pale. */
function hoop(img: PixelImage, set: TileSet): void {
  paint(img, (px, py) => {
    const dx = px - 11.5
    const dy = py - 16.3
    const d = (dx / 7.5) ** 2 + (dy / 8.8) ** 2
    const e = (dx / 5.3) ** 2 + (dy / 6.6) ** 2
    if (d > 1 || e < 1) return undefined
    return Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 8)) % 2 ? set.blue : tint(set, set.blue, 0.45)
  })
}

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') pedestal(img, set)
  else if (d === 'DG') acacia(img, set)
  else hoop(img, set)
}

export const LEO_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
