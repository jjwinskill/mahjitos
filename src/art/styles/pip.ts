/**
 * Little Pip's suits and honors (docs/plan-qol.md, Q10): everything drawn in crayon by a six-year-old
 * on ruled paper (the set's glyphFx 'crayon' leaves the waxy gaps). Colored-in circles for Dots and a
 * big spiral for the 1 Dot, crayons for Bams, her pink bird on scribbled grass for the 1 Bam, Craks
 * in wobbly handwriting, rainbow wind letters, her red dragon breathing fire and an apple tree for
 * the dragons, and a wobbly crayon frame for Soap.
 */
import { hash, paint, shade, stampIn, tint } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, shiftRows, stampBy } from './castKit'

const CIRCLES: Record<number, readonly string[]> = {
  4: ['.cc.', 'clcc', 'cclc', '.cc.'],
  5: ['.ccc.', 'cl.lc', 'c.l.c', 'cl.lc', '.ccc.'],
  7: ['..ccc..', '.cl.lcc', 'c.l.l.c', 'cl.l.lc', 'c.l.l.c', '.cl.lc.', '..ccc..'],
}

/** A Dot: a circle drawn round and colored in with a scribble. The 1 Dot is a big crayon spiral. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, CIRCLES[box.w], { c, l: tint(set, c, 0.35) })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  const gap = 2.25
  const b = gap / (2 * Math.PI)
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const r = Math.hypot(dx, dy)
    if (r > 6.5) return undefined
    const t = Math.atan2(dy, dx) + Math.PI
    const k = Math.round((r / b - t) / (2 * Math.PI))
    return Math.abs(r - b * (t + 2 * Math.PI * k)) < 0.62 ? set.blue : undefined
  })
}

/** A Bam: a crayon, pointed tip up, its paper wrapper banded. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', 'hcc', 'ddd', 'hcc', 'hcc'] : ['..c.', '.cc.', 'hccc', 'dddd', 'hccc', 'hccc', 'dddd', 'hccc']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.4), d: shade(set, c, 0.4) })
}

/** The 1 Bam: Pip's pink bird, big round eye, stick legs, on scribbled grass. 15 wide, 15 tall. */
const KID_BIRD = [
  '.....kkkkk.....',
  '....kbbbbbk....',
  '...kbwwbbbbk...',
  '...kbwkbbbbbk..',
  '.yykbbbbbbbbk..',
  'yyykbbbbbbbbbk.',
  '...kbbbbbbbbbkk',
  '...kbbbbbbbbbkb',
  '....kbbbbbbbk.k',
  '.....kkkkkkk...',
  '......k...k....',
  '......k...k....',
  '.....kk..kk....',
  'g.g.gg.g.g.gg.g',
  'ggggggggggggggg',
]

function oneBam(img: PixelImage, set: TileSet): void {
  const pink = set.accentB
  stampBy(img, 4, 9, KID_BIRD, (ch, x, y) => {
    if (ch === 'b') return (x + y) % 3 === 0 ? tint(set, pink, 0.45) : pink
    return { k: set.ink, w: 0xffffff, y: 0xff8a1e, g: set.green }[ch]
  })
}

/** Wobbles a bitmap like a hand that can't quite hold a line: rows drift a pixel left and right. */
const wobble = (rows: readonly string[], seed: number) => shiftRows(rows, (i) => Math.round(Math.sin(i * 1.3 + seed * 2.1) * 0.95))

/** A Crak: its numeral and 萬 copied out in a six-year-old's wobbly hand. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const num = wobble(CLASSIC_SHAPES.NUMERALS[n], n)
  stamp(img, 11 - Math.floor(num[0].length / 2), 9, num, { '#': set.ink })
  // Wobbled whole, then the top row of ticks dropped (as WAN_SHORT does), so each row keeps its wobble.
  const wan = wobble(CLASSIC_SHAPES.WAN, n + 3).slice(1)
  stamp(img, 11 - Math.floor(wan[0].length / 2), 15, wan, { '#': set.red })
}

/** A wind: its letter in wobbly rainbow crayon, a band of color every two rows. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = shiftRows(CLASSIC_SHAPES.WIND_LETTERS[w], (i) => (i > 3 && i < 8 ? 1 : 0))
  const bands = [set.red, set.red, 0xf2761e, 0xf2761e, set.green, set.green, set.green, set.blue, set.blue, 0x7a3ab8, 0x7a3ab8]
  stampBy(img, centerX(rows), 11, rows, (_, _x, y) => bands[y - 11])
}

/** The red dragon: Pip's dragon, a smiling blob with spikes, little legs and a puff of fire. 19 wide, 14 tall. */
const KID_DRAGON = [
  '.........k.k.k.....',
  '........kkkkkkk....',
  '.......krrrrrrrk...',
  '......krwkrrrrrrk..',
  '......krkkrrrrrrk..',
  '.ff..krrrrrrrrrrrk.',
  'fyyf.krrrrrrrrrrrk.',
  'yyyykkkkrrrrrrrrrrk',
  'fyyf..krrrrrrrrrrrk',
  '.ff...krrrrrrrrrrk.',
  '.......krrrrrrrrkk.',
  '........kkkkkkkk...',
  '........kk...kk....',
  '.......kkk..kkk....',
]

/** The green dragon: Pip's apple tree, a scribbled green lollipop on a brown trunk. */
function appleTree(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 14
  paint(img, (px, py) => {
    const d = Math.hypot(px - cx, py - cy)
    if (d > 6.6) return undefined
    if (d > 5.7) return set.ink
    // Scribbled as when the tree stood a pixel higher, so the same leaves come out.
    return hash(Math.floor(px), Math.floor(py) - 1, 4) < 0.3 ? tint(set, set.green, 0.4) : set.green
  })
  fillRect(img, 10, 20, 3, 5, 0x8a5a2b)
  fillRect(img, 9, 20, 1, 5, set.ink)
  fillRect(img, 13, 20, 1, 5, set.ink)
  for (const [x, y] of [
    [8, 11],
    [14, 12],
    [11, 16],
  ]) {
    fillRect(img, x, y, 2, 2, set.red)
    setPixel(img, x, y, tint(set, set.red, 0.5))
  }
  for (let x = 4; x <= 19; x++) setPixel(img, x, 25 - (x % 3 === 0 ? 1 : 0), set.green)
}

/** Soap: a frame drawn in blue crayon, lines wobbling and crossing at the corners. */
function crayonFrame(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const wob = (k: number) => (k % 7 < 3 ? 0 : 1)
  for (let x = 3; x <= 20; x++) {
    fillRect(img, x, 10 + wob(x), 1, 2, b)
    fillRect(img, x, 23 - wob(x + 3), 1, 2, b)
  }
  for (let y = 8; y <= 24; y++) {
    fillRect(img, 5 - wob(y), y + 1, 2, 1, b)
    fillRect(img, 17 + wob(y + 2), y + 1, 2, 1, b)
  }
}

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR')
    stamp(img, 2, 9, KID_DRAGON, { k: set.ink, r: set.red, w: 0xffffff, f: 0xf2761e, y: set.accentA })
  else if (d === 'DG') appleTree(img, set)
  else crayonFrame(img, set)
}

export const PIP_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
