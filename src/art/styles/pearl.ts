/**
 * Pearl 1937's suits and honors (docs/plan-qol.md, Q10): an antique bone-and-bamboo set, engraved and
 * painted in by hand, the way the sets of her girlhood were (the set's glyphFx 'carved' cuts every
 * line in). Ring-and-cross Dots and an engraved medallion for the 1 Dot, bamboo Bams cut in outline,
 * a peacock in full fan for the 1 Bam, Craks under a deco cartouche, winds cut in outline and inlaid
 * with honey, her coral cameo and a jade teacup for the dragons, and a stepped deco frame for Soap.
 */
import { disc, ellipse, line, mix, paint, poly, shade, stampIn, tint } from '../draw'
import { setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, grow, outlined } from './castKit'

const RINGS: Record<number, readonly string[]> = {
  4: ['.cc.', 'cllc', 'cllc', '.cc.'],
  5: ['.ccc.', 'c...c', 'c.c.c', 'c...c', '.ccc.'],
  7: ['..ccc..', '.c...c.', 'c..c..c', 'c.ccc.c', 'c..c..c', '.c...c.', '..ccc..'],
}

/** A Dot: an engraved ring round a little cross. The 1 Dot is a medallion: rings, a bead border and eight spokes. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, RINGS[box.w], { c, l: tint(set, c, 0.5) })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    const a = Math.atan2(dy, dx)
    if (d > 6.5) return undefined
    if (d > 5.6) return set.blue
    if (d > 4.3 && d < 5.1 && Math.cos(a * 8) > 0.55) return set.red
    if (d > 3.1 && d < 3.9) return set.blue
    if (d > 1.4 && d < 3.1 && Math.abs(Math.sin(a * 4)) < 0.2) return set.green
    if (d <= 1.3) return set.red
    return undefined
  })
}

/** A Bam: a bamboo stalk cut in outline, its node across the middle, the bone pale inside. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', 'clc', 'ddd', 'clc', '.c.'] : ['.cc.', 'cllc', 'cllc', 'dddd', 'cllc', 'cllc', 'cllc', '.cc.']
  stampIn(img, box, rows, { c, l: tint(set, c, 0.3), d: shade(set, c, 0.3) })
}

/** The 1 Bam: a peacock with its tail spread in a fan of eyes. */
function oneBam(img: PixelImage, set: TileSet): void {
  const bx = 11.5
  const by = 19.5
  for (let k = 0; k < 9; k++) {
    const a = Math.PI + (k * Math.PI) / 8
    const ex = bx + Math.cos(a) * 8.6
    const ey = by + Math.sin(a) * 8.6
    line(img, Math.floor(bx), Math.floor(by), Math.round(ex), Math.round(ey), set.green)
    disc(img, ex + 0.5, ey + 0.5, 1.5, set.green)
    setPixel(img, Math.round(ex), Math.round(ey), set.blue)
  }
  outlined(img, shade(set, set.blue, 0.4), (l) => {
    ellipse(l, 11.5, 19.8, 2.2, 3.4, set.blue)
    poly(l, [
      [10.5, 18],
      [12.5, 18],
      [12.3, 13.5],
      [10.7, 13.5],
    ], set.blue)
    disc(l, 11.5, 13, 1.5, set.blue)
  })
  setPixel(img, 10, 12, set.accentB)
  for (const x of [10, 11, 12]) setPixel(img, x, 10, set.red)
  setPixel(img, 9, 13, set.accentB)
  line(img, 10, 23, 10, 25, set.ink)
  line(img, 13, 23, 13, 25, set.ink)
}

/** A Crak: its numeral in a stepped deco cartouche, its 萬 below in cinnabar. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const gilt = shade(set, set.accentB, 0.35)
  // The cartouche stands on the 萬's top bar, which serves as its bottom edge, so it clears the corner index.
  for (let x = 6; x <= 16; x++) setPixel(img, x, 9, gilt)
  for (const x of [5, 17]) {
    setPixel(img, x, 10, gilt)
    setPixel(img, x, 14, gilt)
  }
  for (let y = 11; y <= 13; y++) {
    setPixel(img, 4, y, gilt)
    setPixel(img, 18, y, gilt)
  }
  stamp(img, 6, 10, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: its letter cut in outline and inlaid with honey lacquer. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = grow(CLASSIC_SHAPES.WIND_LETTERS[w], '#', 'o')
  stamp(img, centerX(rows), 10, rows, { o: set.ink, '#': set.accentB })
}

/** Pearl's coral cameo: a lady's profile in cream on cinnabar, in a beaded gilt oval. 9 wide, 13 tall. */
const PROFILE = [
  '...ffff..',
  '..ffffff.',
  '..fffffff',
  '.fffffff.',
  'ffffffff.',
  '.fffffff.',
  '.ffffff..',
  'fffffff..',
  '.fffff...',
  '..ffff...',
  '...fff...',
  '...ffff..',
  '..ffffff.',
]

function cameo(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 16.5
  paint(img, (px, py) => {
    const d = ((px - cx) / 6.6) ** 2 + ((py - cy) / 8.6) ** 2
    if (d > 1) return undefined
    if (d > 0.8) return Math.floor(px + py) % 2 ? set.accentB : shade(set, set.accentB, 0.3)
    return set.red
  })
  stamp(img, 7, 10, PROFILE, { f: mix(set.face, 0xffffff, 0.4) })
}

/** Her jade teacup on its saucer, a gilt rim and steam rising. */
function teacup(img: PixelImage, set: TileSet): void {
  const g = set.green
  outlined(img, shade(set, g, 0.45), (l) => {
    poly(l, [
      [5, 14],
      [17, 14],
      [15.5, 20],
      [6.5, 20],
    ], g)
    ellipse(l, 11, 21, 8, 1.6, tint(set, g, 0.25))
  })
  for (let x = 6; x <= 16; x++) setPixel(img, x, 14, set.accentB)
  for (const [x, y] of [
    [18, 15],
    [19, 16],
    [19, 17],
    [18, 18],
  ])
    setPixel(img, x, y, g)
  const steam = mix(set.accentB, set.face, 0.35)
  for (const [x, y] of [
    [9, 12],
    [10, 11],
    [9, 10],
    [10, 9],
    [13, 12],
    [14, 11],
    [13, 10],
    [14, 9],
  ])
    setPixel(img, x, y, steam)
}

/** Soap: a deco frame in indigo, its corners stepped in, a fine line inside it. 16 wide, 17 tall. */
const DECO_FRAME = [
  '...bbbbbbbbbb...',
  '...bbbbbbbbbb...',
  '...bb......bb...',
  'bbbbb......bbbbb',
  'bbbb..f..f..bbbb',
  'bb...ffffff...bb',
  'bb...f....f...bb',
  'bb..ff....ff..bb',
  'bb...f....f...bb',
  'bb..ff....ff..bb',
  'bb...f....f...bb',
  'bb...ffffff...bb',
  'bbbb..f..f..bbbb',
  'bbbbb......bbbbb',
  '...bb......bb...',
  '...bbbbbbbbbb...',
  '...bbbbbbbbbb...',
]

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') cameo(img, set)
  else if (d === 'DG') teacup(img, set)
  else stamp(img, 4, 9, DECO_FRAME, { b: set.blue, f: tint(set, set.blue, 0.2) })
}

export const PEARL_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
