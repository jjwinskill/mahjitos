/**
 * Cloudy's suits and honors (docs/plan-qol.md, Q10): the sky over a fluffy white Samoyed. Cloud-puff
 * Dots and a scalloped patch of sky with a cloud in it for the 1 Dot, lightning-bolt Bams, a
 * bluebird sitting on a cloud for the 1 Bam, Craks with their numeral on a little cloud, winds in
 * puffy outlined letters, a hot-air balloon and a kite for the dragons, and a cloud-shaped frame
 * for Soap.
 */
import { mix, paint, shade, stampIn, tint, WHITE } from '../draw'
import { setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, grow, outlined } from './castKit'

const CLOUDS: Record<number, readonly string[]> = {
  4: ['.hh.', 'hcch', 'ssss'],
  5: ['.hh..', 'hcchh', 'ccccc', '.sss.'],
  7: ['..hhh..', '.hccchh', 'hcccccc', 'ccccccc', '.sssss.'],
}

/** True inside a puffy cloud: three round tops on a flat base, scaled by `s` about (cx, cy). */
function inCloud(px: number, py: number, cx: number, cy: number, s: number): boolean {
  const near = (x: number, y: number, r: number) => (px - cx - x * s) ** 2 + (py - cy - y * s) ** 2 <= (r * s) ** 2
  if (near(-4.4, 0.6, 2.9) || near(0, -1.4, 4) || near(4.4, 0.6, 2.9)) return true
  return Math.abs(px - cx) <= 7 * s && py >= cy && py <= cy + 3.4 * s
}

/** A Dot: a cloud puff, lit along its top. The 1 Dot is one big blue cloud with a bright edge. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, CLOUDS[box.w], { c, h: tint(set, c, 0.5), s: shade(set, c, 0.25) })
  const cx = box.x + 6.5
  const cy = box.y + 6.6
  paint(img, (px, py) => {
    if (!inCloud(px, py, cx, cy, 0.9) || px < box.x || px > box.x + 13 || py < box.y || py > box.y + 13) return undefined
    if (!inCloud(px, py + 1.2, cx, cy, 0.9)) return tint(set, set.blue, 0.55)
    return py > cy + 2.2 ? shade(set, set.blue, 0.25) : set.blue
  })
  setPixel(img, box.x + 5, box.y + 3, WHITE)
  setPixel(img, box.x + 4, box.y + 4, WHITE)
}

/** A Bam: a lightning bolt, zigzagging down. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.hc', 'hc.', 'ccc', '.c.', 'c..'] : ['..hc', '.hc.', 'hcc.', 'cccc', '.cc.', '.c..', 'c...', 'c...']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.5) })
}

/** The 1 Bam: a bluebird sitting on a cloud. 15 wide, 16 tall. */
const BLUEBIRD = [
  '......bbb......',
  '.....bbbbb.....',
  '....bkbbbbb....',
  '...ybbbbbbb....',
  '.....oobbbbB...',
  '....ooooobbBBB.',
  '....oooooobbBBB',
  '.....oooobbbbB.',
  '......ooobbb...',
  '.......k..k....',
  '.....cc..ccc...',
  '...ccwwccwwwc..',
  '..cwwwwwwwwwwc.',
  '.cwwwwwwwwwwwwc',
  '.cwwwwwwwwwwwwc',
  '..cccccccccccc.',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 8, BLUEBIRD, {
    b: set.blue,
    B: shade(set, set.blue, 0.3),
    k: set.ink,
    y: 0xf2b23a,
    o: 0xf2925e,
    w: WHITE,
    c: set.accentA,
  })
}

/** A Crak: its numeral on a little sky-blue cloud, its 萬 below. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const pale = mix(set.accentA, set.face, 0.3)
  paint(img, (px, py) => (inCloud(px, py, 11.5, 11.4, 0.95) ? (inCloud(px, py + 1, 11.5, 11.4, 0.95) ? pale : tint(set, pale, 0.5)) : undefined))
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: its letter puffed up like a cloud, sky-pale inside an ink outline. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = grow(CLASSIC_SHAPES.WIND_LETTERS[w], '#', 'o')
  stamp(img, centerX(rows), 10, rows, { o: set.ink, '#': mix(set.accentA, WHITE, 0.45) })
}

/** The red dragon: a hot-air balloon in red and pink panels, ropes down to a wicker basket. */
function balloon(img: PixelImage, set: TileSet): void {
  // A pixel right and a pixel down from the middle: its dome is too round to clear the corner index any other way.
  const cx = 12.5
  const cy = 14.5
  const half = (py: number) => (py <= cy ? 7.2 * Math.sqrt(Math.max(0, 1 - ((py - cy) / 6.6) ** 2)) : 7.2 * (1 - (py - cy) / 9) ** 0.9)
  outlined(img, shade(set, set.red, 0.5), (l) =>
    paint(l, (px, py) => {
      if (py < 7.9 || py > 21) return undefined
      const h = half(py)
      const u = (px - cx) / h
      if (Math.abs(u) > 1) return undefined
      return Math.floor(((u + 1) / 2) * 5) % 2 ? tint(set, set.red, 0.5) : set.red
    }),
  )
  const rope = shade(set, 0x9a6a3a, 0.2)
  setPixel(img, 10, 22, rope)
  setPixel(img, 15, 22, rope)
  for (let x = 10; x <= 15; x++) for (let y = 23; y <= 25; y++) setPixel(img, x, y, (x + y) % 2 ? 0xa8743e : 0x8a5a2b)
}

/** The green dragon: a diamond kite, cross spars and all, its tail of bows trailing down. */
function kite(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 12.5
  outlined(img, shade(set, set.green, 0.5), (l) =>
    paint(l, (px, py) => {
      const dx = px - cx
      const dy = py - cy
      if (Math.abs(dx) / 6.5 + Math.abs(dy < 0 ? dy / 5.5 : dy / 8) > 1) return undefined
      if (Math.abs(dx) < 0.5 || Math.abs(dy) < 0.5) return tint(set, set.green, 0.6)
      return dx * dy > 0 ? set.green : tint(set, set.green, 0.3)
    }),
  )
  const tail = set.accentB
  for (const [x, y] of [
    [12, 21],
    [13, 22],
    [13, 23],
    [14, 24],
    [15, 25],
  ])
    setPixel(img, x, y, set.ink)
  for (const [x, y] of [
    [12, 22],
    [14, 22],
    [13, 25],
    [15, 23],
    [14, 25],
    [16, 24],
  ])
    setPixel(img, x, y, tail)
}

/** True inside Soap's cloud: four round tops on a rounded base, grown by `g` pixels. */
function inBigCloud(px: number, py: number, g: number): boolean {
  for (const [x, y, r] of [
    [6.8, 15.5, 3.4],
    [10.6, 12.2, 4.1],
    [15.2, 13.2, 3.7],
    [18, 16.8, 2.6],
  ])
    if (Math.hypot(px - x, py - y) <= r + g) return true
  return px >= 4.5 - g && px <= 19.5 + g && py >= 15.5 && py <= 21 + g
}

/** Soap: a cloud-shaped frame in blue, four puffs along its top. */
function cloudFrame(img: PixelImage, set: TileSet): void {
  paint(img, (px, py) => (inBigCloud(px, py - 1, 1) && !inBigCloud(px, py - 1, -1) ? set.blue : undefined))
}

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') balloon(img, set)
  else if (d === 'DG') kite(img, set)
  else cloudFrame(img, set)
}

export const CLOUDY_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
