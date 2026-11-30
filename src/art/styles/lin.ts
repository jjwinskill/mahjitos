/**
 * Grandmaster Lin's suits and honors (docs/plan-qol.md, Q10): carved jade and Chinese brushwork
 * (the set's glyphFx 'carved' cuts every stroke into the jade). Cash-coin Dots and a great coin with
 * four gold marks for the 1 Dot, brush-painted bamboo Bams with a leaf at the node, a red-crowned
 * crane before a pale red sun for the 1 Bam, Craks with a brushed numeral over a red seal carved
 * with 萬, the winds written as 東 南 西 北, the dragons as 中 and 發 in red and green brush, and a
 * blue hanging scroll for Soap. Her tiles carry no English, as she speaks none.
 */
import { disc, mix, paint, shade, stampIn, tint } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, stampOutlined } from './castKit'

const COINS: Record<number, readonly string[]> = {
  4: ['.cc.', 'c..c', 'c..c', '.cc.'],
  5: ['.ddd.', 'dcccd', 'dc.cd', 'dcccd', '.ddd.'],
  7: ['..ddd..', '.dcccd.', 'dclllcd', 'dcl.lcd', 'dclllcd', '.dcccd.', '..ddd..'],
}

/** A Dot: a cash coin with its square hole. The 1 Dot is a great coin with four gold marks round the hole. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, COINS[box.w], { c, d: shade(set, c, 0.3), l: tint(set, c, 0.45) })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  const b = set.blue
  paint(img, (px, py) => {
    const dx = Math.abs(px - cx)
    const dy = Math.abs(py - cy)
    const d = Math.hypot(dx, dy)
    if (d > 6.5) return undefined
    if (dx < 1.5 && dy < 1.5) return undefined
    if (dx < 2.5 && dy < 2.5) return tint(set, b, 0.45)
    return d > 5.5 ? shade(set, b, 0.3) : b
  })
  const gold = set.accentB
  for (const [x, y, w, h] of [
    [5, 1, 3, 2],
    [5, 10, 3, 2],
    [1, 5, 2, 3],
    [10, 5, 2, 3],
  ])
    fillRect(img, box.x + x, box.y + y, w, h, gold)
}

/** A Bam: a stalk of bamboo in brushwork, dark node strokes, a leaf flicking from the upper node. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['dd.', 'hcl', 'ddl', 'hc.', 'dd.'] : ['.dd.', '.hc.', '.hcl', '.ddl', '.hc.', '.hc.', '.hc.', '.dd.']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.4), d: shade(set, c, 0.45), l: tint(set, c, 0.2) })
}

/**
 * The 1 Bam: a red-crowned crane standing before a pale red sun. 15 wide, 16 tall: its neck and legs
 * are a row shorter than they were, to bring its head down clear of the corner index.
 */
const CRANE = [
  '...rr..........',
  '..kwwk.........',
  'yykwwk.........',
  '...kk..........',
  '....kk.........',
  '....kk.........',
  '....wwww.......',
  '...wwwwwwww....',
  '...wwwwwwwwwkk.',
  '....wwwwwwwkkkk',
  '.....wwwwwkkk..',
  '......wwww.....',
  '.......g.g.....',
  '.......g..g....',
  '.......g..g....',
  '......gg.gg....',
]

function oneBam(img: PixelImage, set: TileSet): void {
  disc(img, 16.5, 13.5, 4.6, mix(set.accentA, set.face, 0.62))
  stampOutlined(img, 5, 9, CRANE, { r: set.red, k: set.ink, w: 0xffffff, y: 0x8a8a5a, g: shade(set, set.ink, 0.1) }, mix(set.green, set.face, 0.35))
}

/** A Crak: its numeral brushed in ink over a red seal, 萬 carved out of the seal in the jade. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  // Two rows shorter than it was, its 萬 running into the bottom edge, so the numeral clears the corner index.
  fillRect(img, 3, 14, 17, 12, set.red)
  for (const [x, y] of [
    [3, 14],
    [19, 25],
    [19, 14],
    [3, 25],
  ])
    setPixel(img, x, y, shade(set, set.red, 0.3))
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': mix(set.face, 0xffffff, 0.3) })
}

/** The winds as written on mahjong tiles: 東 南 西 北, in brushwork. */
const WIND_CHARS: Record<Wind, readonly string[]> = {
  E: [
    '.......#.......',
    '.......#.......',
    '###############',
    '.......#.......',
    '..###########..',
    '..#....#....#..',
    '..###########..',
    '..#....#....#..',
    '..###########..',
    '.......#.......',
    '......###......',
    '.....#.#.#.....',
    '...##..#..##...',
    '.##....#....##.',
    '#......#......#',
  ],
  S: [
    '.......#.......',
    '.......#.......',
    '###############',
    '.......#.......',
    '.#############.',
    '.#...#...#...#.',
    '.#....#.#....#.',
    '.#.#########.#.',
    '.#.....#.....#.',
    '.#.#########.#.',
    '.#.....#.....#.',
    '.#.....#.....#.',
    '.#.....#.....#.',
    '.#.....#....##.',
    '.#..........#..',
  ],
  W: [
    '###############',
    '.....#...#.....',
    '.....#...#.....',
    '.#############.',
    '.#...#...#...#.',
    '.#...#...#...#.',
    '.#...#...#...#.',
    '.#..#....#...#.',
    '.#.#.....###.#.',
    '.##..........#.',
    '.#...........#.',
    '.#...........#.',
    '.#############.',
  ],
  N: [
    '....#....#.....',
    '....#....#.....',
    '....#....#...#.',
    '....#....#.##..',
    '....#....##....',
    '#####....#.....',
    '....#....#.....',
    '....#....#.....',
    '....#....#.....',
    '...##....#.....',
    '..#.#....#....#',
    '##..#....#....#',
    '....#.....####.',
  ],
}

/** A wind: its character brushed in ink. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = WIND_CHARS[w]
  stamp(img, centerX(rows), 16 - Math.floor(rows.length / 2), rows, { '#': set.ink })
}

/** 中, the red dragon, in a bold brush. 13 wide, 16 tall. */
const ZHONG = [
  '.....##......',
  '.....##......',
  '#############',
  '#############',
  '##...##....##',
  '##...##....##',
  '##...##....##',
  '#############',
  '#############',
  '.....##......',
  '.....##......',
  '.....##......',
  '.....##......',
  '.....##......',
  '.....##......',
  '.....#.......',
]

/** 發, the green dragon: 癶 over 弓 and 殳. 15 wide, 16 tall. */
const FA = [
  '..#.#....#.....',
  '...#.#..#.#.#..',
  '..#...##...#...',
  '.#....##....#..',
  '#....#..#....##',
  '...............',
  '#####...###....',
  '....#...#.#....',
  '#####..#...##..',
  '#.....#######..',
  '#####..#....#..',
  '....#...#..#...',
  '....#....##....',
  '....#...#..#...',
  '...##..#....#..',
  '......#......#.',
]

/** Soap: a blue hanging scroll, mounted between two rods, left blank. 15 wide, 19 tall. */
const SCROLL = [
  '.......b.......',
  '......b.b......',
  '.....b...b.....',
  'KBBBBBBBBBBBBBK',
  '.bbbbbbbbbbbbb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bb.........bb.',
  '.bbbbbbbbbbbbb.',
  'KBBBBBBBBBBBBBK',
  '...............',
]

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') stamp(img, centerX(ZHONG), 8, ZHONG, { '#': set.red })
  else if (d === 'DG') stamp(img, centerX(FA), 9, FA, { '#': set.green })
  else stamp(img, 4, 7, SCROLL, { b: set.blue, B: shade(set, set.blue, 0.3), K: set.ink })
}

export const LIN_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
