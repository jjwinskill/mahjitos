/**
 * Web's suits and honors (docs/plan-qol.md, Q10): flannel and checkers, the way a man in his eighties
 * spends a Tuesday. Checker-piece Dots seen from the side and a kinged pair for the 1 Dot, flannel
 * plaid Bams, a carved duck decoy for the 1 Bam, Craks with their 萬 stitched on like an elbow patch,
 * winds over a strip of checkerboard, his red flannel shirt and a green checkerboard for the
 * dragons, and his big glasses, in blue, for Soap (they are frames, after all).
 */
import { mix, shade, stampIn, tint } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, stampBy } from './castKit'

const CHECKERS: Record<number, readonly string[]> = {
  4: ['.ll.', 'llll', 'cdcd'],
  5: ['.lll.', 'llcll', 'cdcdc', '.ddd.'],
  7: ['.lllll.', 'llcccll', 'clllllc', 'cdcdcdc', 'cdcdcdc', '.ddddd.'],
}

/** The 1 Dot: two checkers stacked and kinged with a gold crown. 13 wide, 11 tall. */
const KING = [
  '...lllllll...',
  '.lllglglglll.',
  'llllgggggllll',
  '.lllllllllll.',
  'ccccccccccccc',
  'cdcdcdcdcdcdc',
  'ccccccccccccc',
  'kkkkkkkkkkkkk',
  'cdcdcdcdcdcdc',
  'cdcdcdcdcdcdc',
  '.ccccccccccc.',
]

/** A Dot: a checker seen a little from above, its top grooved and its edge ridged. */
const dot: DrawPip = (img, box, c, set) => {
  const palette = { c, l: tint(set, c, 0.45), d: shade(set, c, 0.3), k: shade(set, c, 0.55), g: set.motifAlt ?? set.accentB }
  stampIn(img, box, box.w === 13 ? KING : CHECKERS[box.w], palette)
}

/** A Bam: a strip of flannel plaid, a pale stripe down it and dark ones across. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['clc', 'dxd', 'clc', 'dxd', 'clc'] : ['cclc', 'cclc', 'ddxd', 'cclc', 'cclc', 'ddxd', 'cclc', 'cclc']
  stampIn(img, box, rows, { c, l: tint(set, c, 0.45), d: shade(set, c, 0.4), x: tint(set, c, 0.15) })
}

/** The 1 Bam: a carved mallard decoy bobbing on the pond. 16 wide, 13 tall. */
const DECOY = [
  '.....ggg........',
  '....gggkg.......',
  '..yygggggg......',
  '.yy..gggg.......',
  '......ww........',
  '.....bbbbbbbbb..',
  '....bbbbbbbbbbbk',
  '...bbBBBBBBbbbkk',
  '...bbbbbbbbbbbb.',
  '....bbbbbbbbbb..',
  '.....bbbbbbbb...',
  'eeee.eeeeee.eeee',
  '.eeee.eeee.eeee.',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 10, DECOY, {
    g: set.green,
    k: set.ink,
    y: 0xe8b040,
    w: 0xffffff,
    b: 0x8a5a3a,
    B: 0x5e3a22,
    e: set.accentB,
  })
}

/** A Crak: its numeral over a 萬 stitched on like an elbow patch, a dashed seam all round. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  // The 萬's feet sit in the bottom seam, leaving room for the numeral to clear the corner index.
  const thread = mix(set.ink, set.face, 0.3)
  for (let x = 2; x <= 20; x += 2) {
    setPixel(img, x, 14, thread)
    setPixel(img, x, 25, thread)
  }
  for (let y = 16; y <= 24; y += 2) {
    setPixel(img, 2, y, thread)
    setPixel(img, 20, y, thread)
  }
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: its letter over a strip of red-and-black checkerboard. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w]
  stamp(img, centerX(rows), 9, rows, { '#': set.ink })
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) fillRect(img, 3 + i * 2, 21 + j * 2, 2, 2, (i + j) % 2 ? set.ink : set.red)
}

/** The red dragon: his flannel shirt, collar, buttons and plaid. 17 wide, 14 tall. */
const SHIRT = [
  '.....rrrrrrr.....',
  '...rrrwkkkwrrr...',
  '.rrrrrrwkwrrrrrr.',
  'rrrrrrrrbrrrrrrrr',
  'rrrrrrrrrrrrrrrrr',
  'rr.rrrrrbrrrrr.rr',
  'rr.rrrrrrrrrrr.rr',
  'rr.rrrrrbrrrrr.rr',
  'rr.rrrrrrrrrrr.rr',
  'rr.rrrrrbrrrrr.rr',
  '...rrrrrrrrrrr...',
  '...rrrrrbrrrrr...',
  '...rrrrrrrrrrr...',
  '...rrrrrrrrrrr...',
]

function shirt(img: PixelImage, set: TileSet): void {
  const dark = shade(set, set.red, 0.45)
  stampBy(img, 3, 10, SHIRT, (ch, x, y) => {
    if (ch === 'w') return 0xfbf3e2
    if (ch === 'k') return set.ink
    if (ch === 'b') return 0xfbf3e2
    const across = y % 4 === 1
    const down = x % 4 === 2
    return across && down ? shade(set, set.red, 0.65) : across || down ? dark : set.red
  })
}

/** The green dragon: a checkerboard in green, seven squares a side inside its border. */
function board(img: PixelImage, set: TileSet): void {
  const g = set.green
  fillRect(img, 4, 9, 16, 1, g)
  fillRect(img, 4, 24, 16, 1, g)
  fillRect(img, 4, 9, 1, 16, g)
  fillRect(img, 19, 9, 1, 16, g)
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2 === 0) fillRect(img, 5 + i * 2, 10 + j * 2, 2, 2, g)
}

/** Soap: Web's big glasses, blue frames with a glint on each lens. 19 wide, 8 tall. */
const GLASSES = [
  '.BBBBBBB...BBBBBBB.',
  'BB.....BB.BB.....BB',
  'B..w....BBB..w....B',
  'B.w.....B.B.w.....B',
  'B.......B.B.......B',
  'B.......B.B.......B',
  'BB.....BB.BB.....BB',
  '.BBBBBBB...BBBBBBB.',
]

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') shirt(img, set)
  else if (d === 'DG') board(img, set)
  else stamp(img, 2, 12, GLASSES, { B: set.blue, w: tint(set, set.accentB, 0.2) })
}

export const WEB_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
