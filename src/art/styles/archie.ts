/**
 * Archie's suits and honors (docs/plan-qol.md, Q10): a blue merle corgi's day of paw prints and
 * herding. Paw-print Dots and one big paw for the 1 Dot, shepherd's-crook Bams, the sheep he herds
 * for the 1 Bam, Craks with their numeral between two teal paw prints, winds on the pad of a big
 * paw, a red barn and a green tractor for the dragons, and a fenced pen for Soap.
 */
import { ellipse, mix, pawPrint, shade, stampIn, tint } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, outlined, stampOutlined } from './castKit'

const PAWS: Record<number, readonly string[]> = {
  4: ['c..c', '.cc.', 'cccc', '.cc.'],
  5: ['.c.c.', 'c...c', '.ccc.', 'chccc', '.ccc.'],
  7: ['..c.c..', 'c.c.c.c', 'c.....c', '..ccc..', '.chccc.', '.ccccc.', '..c.c..'],
}

/** A Dot: a paw print, four toes over a pad. The 1 Dot is one big paw. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, PAWS[box.w], { c, h: tint(set, c, 0.4) })
  pawPrint(img, box.x + 6.5, box.y + 7.2, set.blue, 0.95)
  setPixel(img, box.x + 5, box.y + 8, tint(set, set.blue, 0.45))
  setPixel(img, box.x + 6, box.y + 8, tint(set, set.blue, 0.45))
}

/** A Bam: a shepherd's crook, its hook curling over the top. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.cc', 'c.c', '..c', '..c', '..c'] : ['.hc.', 'h.hc', 'h.hc', '..hc', '..hc', '..hc', '..hc', '..hc']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.4) })
}

/** The 1 Bam: one of his sheep, woolly and patient, on a strip of grass. 15 wide, 13 tall. */
const SHEEP = [
  '.....w.w.w.....',
  '...wwwwwwwww...',
  '..wwwwwwwwwwww.',
  'kkwwwwwwwwwwwww',
  'kkkwwwwwwwwwwww',
  'kwkkwwwwwwwwwww',
  'kkkkwwwwwwwwww.',
  '.kk.wwwwwwwwww.',
  '.....wwwwwwww..',
  '.....k.k..k.k..',
  '.....k.k..k.k..',
  '.....k.k..k.k..',
  'ggggggggggggggg',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stampOutlined(img, 4, 10, SHEEP, { w: 0xffffff, k: set.ink, g: set.green }, mix(set.back, set.face, 0.2))
}

/** A Crak: its numeral between two teal paw prints, its 萬 below. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  for (const x of [2, 18]) stamp(img, x, 9, ['c.c', '...', '.c.', 'ccc'], { c: set.accentA })
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: its letter in white on the pad of a big dark paw. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const pad = set.motif ?? set.ink
  // A pixel right of center, its outer toes a pixel lower, so the paw clears the corner index.
  outlined(img, mix(pad, set.face, 0.5), (l) => {
    for (const [x, y] of [
      [6.4, 11.6],
      [10.6, 8.6],
      [14.4, 8.6],
      [18.6, 11.6],
    ])
      ellipse(l, x, y, 1.8, 2.1, pad)
    ellipse(l, 12.5, 18.6, 7.6, 6.4, pad)
  })
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w].filter((_, i) => i !== 3 && i !== 7)
  stamp(img, centerX(rows) + 1, 14, rows, { '#': 0xffffff })
}

/** The red dragon: a red barn, white trim, hayloft and an X-braced door. 17 wide, 16 tall. */
const BARN = [
  '......kkkkk......',
  '....kkrrrrrkk....',
  '..kkrrrwwwrrrkk..',
  '.krrrrrwkwrrrrrk.',
  'krrrrrrwwwrrrrrrk',
  '.rrrrrrrrrrrrrrr.',
  '.rrrrrrrrrrrrrrr.',
  '.rrrwwwwwwwwwrrr.',
  '.rrrwwrrrrrwwrrr.',
  '.rrrwrwrrrwrwrrr.',
  '.rrrwrrwrwrrwrrr.',
  '.rrrwrrrwrrrwrrr.',
  '.rrrwrrwrwrrwrrr.',
  '.rrrwrwrrrwrwrrr.',
  '.rrrwwwwwwwwwrrr.',
  'ggggggggggggggggg',
]

/** The green dragon: a little green tractor, big wheel at the back. */
function tractor(img: PixelImage, set: TileSet): void {
  const g = set.green
  outlined(img, shade(set, g, 0.5), (l) => {
    fillRect(l, 11, 10, 6, 7, g)
    fillRect(l, 4, 15, 13, 5, g)
    fillRect(l, 6, 12, 1, 3, set.ink)
  })
  fillRect(img, 12, 11, 4, 3, mix(set.accentB, set.face, 0.2))
  fillRect(img, 5, 16, 6, 1, tint(set, g, 0.4))
  for (const [cx, cy, r] of [
    [15.5, 20.5, 4.5],
    [6, 22, 2.6],
  ]) {
    ellipse(img, cx, cy, r, r, set.ink)
    ellipse(img, cx, cy, r * 0.45, r * 0.45, set.accentB)
  }
}

/** Soap: a fenced pen in blue, posts at the corners and halfway, two rails between. 19 wide, 17 tall. */
const PEN = [
  'PPP.....PPP.....PPP',
  'PPPbbbbbPPPbbbbbPPP',
  'PPP.....PPP.....PPP',
  '.b...............b.',
  '.b...............b.',
  '.b...............b.',
  '.b...............b.',
  'PPP.............PPP',
  'PPP.............PPP',
  'PPP.............PPP',
  '.b...............b.',
  '.b...............b.',
  '.b...............b.',
  '.b...............b.',
  'PPP.....PPP.....PPP',
  'PPPbbbbbPPPbbbbbPPP',
  'PPP.....PPP.....PPP',
]

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') stamp(img, 3, 9, BARN, { k: shade(set, set.red, 0.5), r: set.red, w: 0xffffff, g: set.green })
  else if (d === 'DG') tractor(img, set)
  else stamp(img, 2, 9, PEN, { P: shade(set, set.blue, 0.3), b: set.blue })
}

export const ARCHIE_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
