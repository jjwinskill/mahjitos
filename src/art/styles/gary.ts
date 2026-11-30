/**
 * Gary's suits and honors (docs/plan-qol.md, Q10): perfectly normal and deliberately plain, in beige.
 * Flat discs for Dots and a sensible coaster for the 1 Dot, flat bars for Bams, a perfectly normal
 * pigeon for the 1 Bam, Craks filled in like a form, winds on beige keyboard keys, a red stapler and
 * a sensible office plant for the dragons, and a blank HELLO name tag for Soap.
 */
import { disc, mix, ring, shade, stampIn, tint } from '../draw'
import { fillRect, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, outlined } from './castKit'

const DISCS: Record<number, readonly string[]> = {
  4: ['.cc.', 'cccc', 'cccc', '.cc.'],
  5: ['.ccc.', 'ccccc', 'ccccc', 'ccccc', '.ccc.'],
  7: ['..ccc..', '.ccccc.', 'ccccccc', 'ccccccc', 'ccccccc', '.ccccc.', '..ccc..'],
}

/** A Dot: a flat disc, nothing more. The 1 Dot is a plain coaster with one ring pressed in. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, DISCS[box.w], { c })
  disc(img, box.x + 6.5, box.y + 6.5, 6.5, set.blue)
  ring(img, box.x + 6.5, box.y + 6.5, 4.3, 5, tint(set, set.blue, 0.35))
}

/** A Bam: a flat bar with rounded ends. */
const bam: DrawPip = (img, box, c) => {
  const rows = box.h < 7 ? ['.c.', 'ccc', 'ccc', 'ccc', '.c.'] : ['.cc.', 'cccc', 'cccc', 'cccc', 'cccc', 'cccc', 'cccc', '.cc.']
  stampIn(img, box, rows, { c })
}

/** The 1 Bam: a perfectly normal pigeon. 15 wide, 13 tall. */
const PIGEON = [
  '....ggg........',
  '...gggkg.......',
  '..ygggggg......',
  '....iiigg......',
  '....iiiigg.....',
  '....gggggggg...',
  '...ggggggggggg.',
  '...gggGGGGGgggg',
  '....ggGGGGgggggg',
  '.....ggggggggg..',
  '.......p..p.....',
  '......pp.pp.....',
  'lllllllllllllll.',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 10, PIGEON, {
    g: 0x9a9aa6,
    G: 0x6c6c7a,
    k: set.ink,
    y: 0x4a4038,
    i: 0x5e8a7c,
    p: 0xc87a78,
    l: set.accentB,
  })
}

/** A Crak: its numeral in a plain box like a field on a form, its 萬 underneath. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const rule = set.accentB
  // The box's bottom edge is the 萬's top bar, so the box clears the corner index.
  fillRect(img, 4, 9, 15, 1, rule)
  fillRect(img, 4, 9, 1, 6, rule)
  fillRect(img, 18, 9, 1, 6, rule)
  stamp(img, 6, 10, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: its letter on a beige keyboard key. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const side = mix(set.accentA, set.face, 0.35)
  outlined(img, set.accentB, (l) => {
    fillRect(l, 4, 10, 15, 15, side)
    fillRect(l, 3, 11, 17, 13, side)
  })
  fillRect(img, 5, 11, 13, 10, mix(set.face, 0xffffff, 0.4))
  fillRect(img, 6, 10, 11, 1, mix(set.face, 0xffffff, 0.4))
  fillRect(img, 4, 23, 15, 1, shade(set, side, 0.2))
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w].filter((_, i) => i !== 3 && i !== 7)
  stamp(img, centerX(rows), 11, rows, { '#': set.ink })
}

/** The red dragon: a red stapler, its arm hinged at the back over the base. 17 wide, 10 tall. */
const STAPLER = [
  '....rrrrrrrrrrrr.',
  '..rrRRRRRRRRRRRrr',
  '.rrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrr',
  '.dddddddddddkkkkk',
  '...........kkkkk.',
  '.mmmmm.....kkkkk.',
  'rrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrr',
  '.ddddddddddddddd.',
]

/** The green dragon: a sensible office plant in a beige pot. 13 wide, 16 tall. */
const PLANT = [
  '.....gg......',
  '....gGGg..gg.',
  '.gg.gGGg.gGGg',
  'gGGggGGg.gGGg',
  'gGGGgggg.gGg.',
  '.gGGg.g.ggg..',
  '..ggg.g.g....',
  '...g..g.g....',
  '....g.gg.....',
  '.....gg......',
  '..ppppppppp..',
  '..PPPPPPPPP..',
  '...ppppppp...',
  '...ppppppp...',
  '....ppppp....',
  '....ppppp....',
]

/** Soap: a blank name tag, HELLO across its blue band. 19 wide, 14 tall. */
const NAME_TAG = [
  '.bbbbbbbbbbbbbbbbb.',
  'bbbbbbbbbbbbbbbbbbb',
  'bwbwbwwwbwbbwbbwwwb',
  'bwbwbwbbbwbbwbbwbwb',
  'bwwwbwwbbwbbwbbwbwb',
  'bwbwbwbbbwbbwbbwbwb',
  'bwbwbwwwbwwbwwbwwwb',
  'bbbbbbbbbbbbbbbbbbb',
  'bwwwwwwwwwwwwwwwwwb',
  'bwwwwwwwwwwwwwwwwwb',
  'bwwwwwwwwwwwwwwwwwb',
  'bwwwwwwwwwwwwwwwwwb',
  'bwwwwwwwwwwwwwwwwwb',
  '.bbbbbbbbbbbbbbbbb.',
]

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR')
    stamp(img, 3, 12, STAPLER, { r: set.red, R: tint(set, set.red, 0.4), d: shade(set, set.red, 0.4), m: 0xb8b8bc, k: set.ink })
  else if (d === 'DG')
    stamp(img, 5, 8, PLANT, { g: set.green, G: tint(set, set.green, 0.35), p: set.accentA, P: shade(set, set.accentA, 0.3) })
  else stamp(img, 2, 10, NAME_TAG, { b: set.blue, w: 0xffffff })
}

export const GARY_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
