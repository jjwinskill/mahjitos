/**
 * Jimothy's suits and honors (docs/plan-qol.md, Q10): the alley behind the market, as the raccoon
 * sees it. Bottle-cap Dots with crimped edges and a big starred cap for the 1 Dot, bendy-straw Bams,
 * a crow with a stolen fry on a trash-can lid for the 1 Bam, Craks written on a strip of masking
 * tape, winds on trash-can lids, and Seattle's own bins for the dragons: an apple core (his dinner),
 * a green compost cart and a blue milk crate for Soap.
 */
import { inStar, mix, paint, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, stampOutlined } from './castKit'

const CAPS: Record<number, readonly string[]> = {
  4: ['.dc.', 'dhlc', 'clld', '.cd.'],
  5: ['.dcd.', 'dhllc', 'clllc', 'dlllc', '.cdc.'],
  7: ['..d.d..', '.dcccd.', 'dchllcd', '.clllc.', 'dclllcd', '.dcccd.', '..d.d..'],
}

/** A Dot: a bottle cap from above, its crimped teeth round a pale top. The 1 Dot is a big cap with a star. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, CAPS[box.w], { c, d: shade(set, c, 0.35), h: tint(set, c, 0.6), l: tint(set, c, 0.3) })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  const b = set.blue
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (d > 6.6) return undefined
    if (d > 5.3) return Math.cos(Math.atan2(dy, dx) * 11) > -0.2 ? shade(set, b, 0.3) : undefined
    if (d > 4.3) return b
    return dx + dy < -3 ? tint(set, b, 0.75) : tint(set, b, 0.55)
  })
  paint(img, (px, py) => (inStar(px, py, cx, cy + 0.4, 3.4, 1.4) ? set.red : undefined))
  setPixel(img, box.x + 3, box.y + 3, WHITE)
}

/** A Bam: a striped bendy straw, its short end tipped over to the right. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.hc', 'hc.', 'ss.', 'hc.', 'hc.'] : ['..hc', '.hc.', '.ss.', '.hc.', '.ss.', '.hc.', '.hc.', '.hc.']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.55), s: shade(set, c, 0.35) })
}

/** The 1 Bam: a crow on a trash-can lid, a stolen fry in its beak. 16 wide, 17 tall. */
const CROW = [
  '.......kkk......',
  '......kkkkk.....',
  '.....kwkkkk.....',
  '..yyBBkkkkk.....',
  '......kkkkkk....',
  '......kkKkkkk...',
  '.....kkKKKkkkk..',
  '.....kkKKKKkkkk.',
  '......kkKKKkkkkk',
  '.......kkkkkk..k',
  '........kkk.....',
  '........B.B.....',
  '.......BB.BB....',
  '...aaaaaaaaaa...',
  '.aAAAAAAhAAAAAa.',
  'aAAAAAAAAAAAAAAa',
  '.aaaaaaaaaaaaaa.',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 8, CROW, {
    k: mix(set.ink, set.blue, 0.12),
    K: mix(set.ink, set.blue, 0.45),
    w: 0xd5dde1,
    y: set.accentB,
    B: 0x4a4f58,
    a: shade(set, set.accentA, 0.3),
    A: set.accentA,
    h: tint(set, set.accentA, 0.6),
  })
}

/** A Crak: its numeral in marker on a strip of masking tape, torn at both ends, and its 萬 below. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const tape = 0xe8d9a6
  // One row shorter than it was (no strip above the numeral), so it clears the corner index.
  for (let y = 9; y <= 14; y++) {
    const x0 = 4 + ((y + 1) % 2)
    const x1 = 18 - (y % 2)
    fillRect(img, x0, y, x1 - x0 + 1, 1, y === 14 ? shade(set, tape, 0.15) : tape)
  }
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: its letter on a galvanized trash-can lid, ringed by its groove. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const cx = 11.5
  // Low enough to clear the corner index: its bottom nub drops behind the face's lower edge.
  const cy = 17.5
  const body = mix(set.accentA, set.face, 0.5)
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (d > 9) return undefined
    if (d > 8) return shade(set, set.accentA, 0.25)
    if (d > 6.4 && d < 7.2) return set.accentA
    return d > 3 && d < 6.4 && dx + dy < -4 ? mix(body, WHITE, 0.45) : body
  })
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w]
  stamp(img, centerX(rows), 12, rows, { '#': set.ink })
}

/** The red dragon: an apple core, bitten down to the seeds, stem and leaf still on. 12 wide, 16 tall. */
const APPLE = [
  '......t.....',
  '......tgg...',
  '...rrrtrrr..',
  '..rRRrrrrrr.',
  '..rRrrrrrrr.',
  '...rrrrrrr..',
  '....fffff...',
  '.....fff....',
  '.....fsf....',
  '.....fff....',
  '....fffff...',
  '...rrrrrrr..',
  '..rrrrrrrrr.',
  '..rrrrrrrrd.',
  '...rrrrrdd..',
  '.....t.t....',
]

/** The green dragon: a green compost cart, lid shut, a leaf on its side and its wheels behind. 15 wide, 17 tall. */
const CART = [
  '..ddddddddddd..',
  '.dLLLLLLLLLLLd.',
  '.ddddddddddddd.',
  '..ggggggggggdhh',
  '..ggggggwgggd.h',
  '..gggggwwgggd.h',
  '..ggggwwwgggd..',
  '...gggwwwggd...',
  '...ggwwwgggd...',
  '...gggwwgggd...',
  '...ggggggggggd.',
  '...gggggggggd..',
  '....ggggggggd..',
  '....ggggggggd..',
  '....ddddddddd..',
  '...kk.....kk...',
  '...kk.....kk...',
]

/** Soap: a blue milk crate seen from the front, a handle slot in its top rail, open in the middle. 15 wide, 16 tall. */
const CRATE = [
  '.bbbbbbbbbbbbb.',
  'bBBBBBBBBBBBBBb',
  'bBBB.......BBBb',
  'bBBB.......BBBb',
  'bBBBBBBBBBBBBBb',
  'bBB.........BBb',
  'bBB.........BBb',
  'bBB.........BBb',
  'bBB.........BBb',
  'bBB.........BBb',
  'bBB.........BBb',
  'bBB.........BBb',
  'bBB.........BBb',
  'bBBBBBBBBBBBBBb',
  'bBBBBBBBBBBBBBb',
  '.bbbbbbbbbbbbb.',
]

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR')
    return stampOutlined(img, 6, 8, APPLE, {
      r: set.red,
      R: tint(set, set.red, 0.5),
      d: shade(set, set.red, 0.25),
      f: 0xf7ebc8,
      s: 0x4a2a14,
      t: 0x6a4422,
      g: set.green,
    }, shade(set, set.red, 0.55))
  if (d === 'DG')
    return stamp(img, 4, 9, CART, {
      d: shade(set, set.green, 0.35),
      L: tint(set, set.green, 0.25),
      g: set.green,
      w: 0xe2f2e6,
      h: shade(set, set.accentA, 0.2),
      k: set.ink,
    })
  stamp(img, 4, 9, CRATE, { b: shade(set, set.blue, 0.3), B: set.blue })
}

export const JIMOTHY_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
