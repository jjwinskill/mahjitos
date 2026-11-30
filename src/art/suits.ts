/**
 * Suits and honors: the standard pip layouts every set keeps, the traditional drawings Classic uses
 * (and every set falls back to), and the dispatcher that draws a kind through a set's own hooks
 * (SuitArt in tileSets.ts; docs/plan-qol.md, Q10).
 *
 * The layouts belong to the game, not the set: a set's pip hook only ever draws inside the box it
 * is handed, so every set counts the same way at a glance. Every layout keeps out of the corner
 * index's clear corner (INDEX_CLEAR in tileArt.ts: x 1-7, y 1-8). Pure, like the rest of the tile art.
 */
import { numberOf, suitOf, type Kind } from '../engine/tiles'
import { fillRect, stamp, type PixelImage, type Rgb } from './pixels'
import { mix, shade, tint } from './draw'
import type { Dragon, DrawPip, PipBox, SuitArt, TileSet, Wind } from './tileSets'

// ---------------------------------------------------------------------------------------------
// The standard layouts

/** Which suit color a pip takes: blue, green or red. */
export type PipColor = 'b' | 'g' | 'r'
/** A pip in a layout: its box on the face and its color. */
export interface Pip extends PipBox {
  readonly color: PipColor
}

const pip = (x: number, y: number, w: number, h: number, color: PipColor): Pip => ({ x, y, w, h, color })
const dot = (x: number, y: number, size: number, color: PipColor) => pip(x, y, size, size, color)
/** A Bam stick's box: 4 wide when long, 3 wide when short (the three-row layouts). */
const stick = (x: number, y: number, h: number, red = false) => pip(x, y, h < 7 ? 3 : 4, h, red ? 'r' : 'g')

/** Every Dot's box and color, by count. The 1 Dot is one big pip. */
export const DOT_PIPS: Record<number, readonly Pip[]> = {
  1: [dot(5, 10, 13, 'b')],
  2: [dot(8, 8, 7, 'g'), dot(8, 18, 7, 'b')],
  3: [dot(3, 9, 5, 'b'), dot(9, 15, 5, 'r'), dot(15, 21, 5, 'g')],
  4: [dot(3, 9, 7, 'b'), dot(13, 9, 7, 'g'), dot(3, 18, 7, 'g'), dot(13, 18, 7, 'b')],
  5: [dot(3, 9, 5, 'b'), dot(15, 9, 5, 'g'), dot(9, 15, 5, 'r'), dot(3, 21, 5, 'g'), dot(15, 21, 5, 'b')],
  6: [dot(5, 9, 5, 'g'), dot(13, 9, 5, 'g'), dot(5, 15, 5, 'r'), dot(13, 15, 5, 'r'), dot(5, 21, 5, 'r'), dot(13, 21, 5, 'r')],
  7: [
    dot(4, 9, 4, 'g'),
    dot(10, 10, 4, 'g'),
    dot(16, 11, 4, 'g'),
    dot(6, 17, 4, 'r'),
    dot(14, 17, 4, 'r'),
    dot(6, 22, 4, 'r'),
    dot(14, 22, 4, 'r'),
  ],
  // Two columns of four need every row from 7 down, so they sit right of the index's clear corner.
  8: [8, 13].flatMap((x) => [7, 12, 17, 22].map((y) => dot(x, y, 4, 'b'))),
  9: [9, 15, 21].flatMap((y, row) => [3, 9, 15].map((x) => dot(x, y, 5, (['b', 'r', 'g'] as const)[row]))),
}

/** Every Bam's box and color, by count (2 to 9; the 1 Bam is a picture). */
export const BAM_PIPS: Record<number, readonly Pip[]> = {
  2: [stick(10, 8, 8), stick(10, 18, 8)],
  3: [stick(10, 8, 8), stick(6, 18, 8), stick(14, 18, 8)],
  4: [7, 13].flatMap((x) => [9, 18].map((y) => stick(x, y, 8))),
  5: [...[4, 16].flatMap((x) => [9, 18].map((y) => stick(x, y, 8))), stick(10, 13, 8, true)],
  6: [4, 10, 16].flatMap((x) => [9, 18].map((y) => stick(x, y, 8))),
  7: [stick(10, 8, 5, true), ...[4, 10, 16].flatMap((x) => [14, 20].map((y) => stick(x, y, 5)))],
  8: [2, 7, 12, 17].flatMap((x) => [9, 18].map((y) => stick(x, y, 8))),
  9: [4, 10, 16].flatMap((x) => [9, 15, 21].map((y) => stick(x, y, 5, x === 10))),
}

/** The pips a suit tile is drawn with, or [] for the 1 Bam, Craks and honors. */
export function pipsOf(kind: Kind): readonly Pip[] {
  const n = numberOf(kind)
  if (suitOf(kind) === 'dot') return DOT_PIPS[n!]
  if (suitOf(kind) === 'bam' && n! > 1) return BAM_PIPS[n!]
  return []
}

export const pipColor = (set: TileSet, c: PipColor): Rgb => (c === 'b' ? set.blue : c === 'g' ? set.green : set.red)

// ---------------------------------------------------------------------------------------------
// Classic: the traditional drawings

/** One Dot: a big 2px ring around a green disc with a red heart. 13x13. */
const DOT_BIG = [
  '....bbbbb....',
  '..bhbbbbbbb..',
  '.bhb.....bbb.',
  '.bb..ggg..bb.',
  'bb..ggggg..bb',
  'bb.ggRrrgg.bb',
  'bb.ggrrrgg.bb',
  'bb.ggrrrgg.bb',
  'bb..ggggg..bb',
  '.bb..ggg..bb.',
  '.bbb.....bbb.',
  '..bbbbbbbbb..',
  '....bbbbb....',
]
const DOT_SPRITES: Record<number, readonly string[]> = {
  4: ['.cc.', 'chcc', 'cccs', '.ss.'],
  5: ['.ccc.', 'chccc', 'ccccc', 'ccccs', '.sss.'],
  7: ['..ccc..', '.chhcc.', 'chccccc', 'ccccccc', 'cccccss', '.ccccs.', '..sss..'],
}

/** Classic's Dot: a shaded disc, or the big ringed 1 Dot at 13 square. */
const classicDot: DrawPip = (img, box, c, set) => {
  if (box.w === 13) {
    stamp(img, box.x, box.y, DOT_BIG, {
      b: set.blue,
      g: set.green,
      r: set.red,
      h: tint(set, set.blue, 0.6),
      R: tint(set, set.red, 0.5),
    })
    return
  }
  stamp(img, box.x, box.y, DOT_SPRITES[box.w], { c, h: tint(set, c, 0.65), s: shade(set, c, 0.25) })
}

/**
 * One bamboo stick with a node across the middle; x is its left column. Long sticks are a 2px body
 * (light left, base right) in a darker outline, 4 wide. Short ones, in the three-row layouts, are
 * 3 wide (light, base, dark) with no outline, so they stay slim and never read as dots.
 */
const classicBam: DrawPip = (img, box, color, set) => {
  const { x, y, h } = box
  const edgeC = shade(set, color, 0.45)
  const node = y + Math.floor((h - 1) / 2)
  if (h < 7) {
    fillRect(img, x, y, 1, h, tint(set, color, 0.4))
    fillRect(img, x + 1, y, 1, h, color)
    fillRect(img, x + 2, y, 1, h, edgeC)
    fillRect(img, x, node, 3, 1, edgeC)
    return
  }
  fillRect(img, x, y + 1, 4, h - 2, edgeC)
  fillRect(img, x + 1, y, 2, h, edgeC)
  fillRect(img, x + 1, y + 1, 1, h - 2, tint(set, color, 0.4))
  fillRect(img, x + 2, y + 1, 1, h - 2, color)
  fillRect(img, x, node, 4, 1, edgeC)
}

/** One Bam: a chubby little bird on a bamboo perch. */
const BIRD = [
  '......r.r.......',
  '.......rr.......',
  '.....dddddd.....',
  '....dggggggd..dd',
  '...dggggggggddgd',
  '..dggggggggggdgd',
  '..dgwkgggggggdd.',
  'rrdgkkggggggggd.',
  '.rdpggddddgggd..',
  '..dlggsssssdgd..',
  '..dlllgssssdd...',
  '...dllllgggd....',
  '....ddddddd.....',
  '.....r...r......',
  '..dddddddddddd..',
  '..dlllldllllld..',
  '..dddddddddddd..',
]


function classicOneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 8, BIRD, {
    g: set.green,
    l: tint(set, set.green, 0.5),
    s: shade(set, set.green, 0.25),
    d: shade(set, set.green, 0.45),
    r: set.red,
    p: tint(set, set.red, 0.5),
    k: set.ink,
    w: set.hi ?? set.face,
  })
}

/** Chinese numerals 一 to 九, 11 wide and 5 tall. */
const NUMERALS: Record<number, readonly string[]> = {
  1: ['...........', '...........', '###########', '...........', '...........'],
  2: ['...........', '..#######..', '...........', '###########', '...........'],
  3: ['.#########.', '...........', '...#####...', '...........', '###########'],
  4: ['###########', '#...#.#...#', '#...#.#...#', '#..#...##.#', '###########'],
  5: ['###########', '....#......', '..#######..', '....#...#..', '###########'],
  6: ['.....#.....', '###########', '...#...#...', '..#.....#..', '.#.......#.'],
  7: ['...#.......', '###########', '...#.......', '...#......#', '....######.'],
  8: ['....#.#....', '....#..#...', '...#...#...', '..#.....#..', '##.......##'],
  9: ['....#......', '#######....', '....#.#....', '...#..#...#', '###...#####'],
}

/** 萬 (wan, "ten thousand"), 15 wide and 12 tall. */
const WAN = [
  '....#.....#....',
  '###############',
  '....#.....#....',
  '..###########..',
  '..#....#....#..',
  '..###########..',
  '..#....#....#..',
  '.#############.',
  '.#....#......#.',
  '.#...#...#...#.',
  '.#..#######..#.',
  '.#..........##.',
]

/**
 * 萬 without its top row of ticks, 11 tall: the grass radical keeps its bar and the ticks under
 * it. Room for a numeral above it that clears the corner index: numeral at y 9, this at y 15.
 */
const WAN_SHORT = WAN.slice(1)

function classicCrak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 9, NUMERALS[n], { '#': set.ink })
  stamp(img, 4, 15, WAN_SHORT, { '#': set.red })
}

/** Bold wind letters, 11 tall, drawn in ink over a soft drop shadow. */
const WIND_LETTERS: Record<string, readonly string[]> = {
  N: [
    '###....##',
    '####...##',
    '####...##',
    '##.##..##',
    '##.##..##',
    '##..##.##',
    '##..##.##',
    '##...####',
    '##...####',
    '##....###',
    '##....###',
  ],
  E: [
    '#######',
    '#######',
    '##.....',
    '##.....',
    '######.',
    '######.',
    '##.....',
    '##.....',
    '##.....',
    '#######',
    '#######',
  ],
  W: [
    '##.....##',
    '##.....##',
    '##.....##',
    '##.....##',
    '##..#..##',
    '##.###.##',
    '##.###.##',
    '#########',
    '####.####',
    '###...###',
    '##.....##',
  ],
  S: [
    '.#######.',
    '#########',
    '##.....##',
    '##.......',
    '########.',
    '.########',
    '.......##',
    '.......##',
    '##.....##',
    '#########',
    '.#######.',
  ],
}

function classicWind(img: PixelImage, wind: Wind, set: TileSet): void {
  const rows = WIND_LETTERS[wind]
  const x = 11 - Math.floor(rows[0].length / 2)
  stamp(img, x + 1, 12, rows, { '#': set.faceShade })
  stamp(img, x, 11, rows, { '#': set.ink })
}

// ---------------------------------------------------------------------------------------------
// Dragons

/**
 * A dragon coiled in a C around a pearl: head top right with horns and open jaws, tail tip bottom
 * right, spikes along its back. 19 wide and 18 tall.
 */
const DRAGON = [
  '............d......',
  '.............d..d..',
  '.....d.d.d...dddd..',
  '......cccccccccccc.',
  '.....cccccccccekccc',
  '....cclll.lcccccccc',
  '..dccll....cc.....d',
  '...ccl.....cclllcc.',
  '.dccl...hpp........',
  '..ccl..phppp.......',
  '.dccl..ppppp....d..',
  '..ccl..ppppp...dd..',
  '..dccl..ppp...cc...',
  '...cccl......lcc...',
  '....cclll.lllcc....',
  '.....ccccccccc.....',
  '......ccccccc......',
  '.......d.d.d.......',
]

function classicDragon(img: PixelImage, dragon: Dragon, set: TileSet): void {
  if (dragon === 'DW') return void stamp(img, 5, 9, SOAP, { b: set.blue })
  const color = dragon === 'DR' ? set.red : set.green
  const pearl = mix(set.accentA, set.accentB, 0.55)
  stamp(img, 2, 8, DRAGON, {
    c: color,
    l: tint(set, color, 0.45),
    d: shade(set, color, 0.4),
    e: set.hi ?? set.face,
    k: set.ink,
    p: pearl,
    h: tint(set, pearl, 0.6),
  })
}

/** Soap: a blue frame like a bar of soap, with a double border. */
const SOAP = [
  '.bbbbbbbbbbb.',
  'bbbbbbbbbbbbb',
  'bb.........bb',
  'bb.bbbbbbb.bb',
  'bb.b.....b.bb',
  'bb.b.....b.bb',
  'bb.b.....b.bb',
  'bb.b.....b.bb',
  'bb.b.....b.bb',
  'bb.b.....b.bb',
  'bb.b.....b.bb',
  'bb.b.....b.bb',
  'bb.b.....b.bb',
  'bb.bbbbbbb.bb',
  'bb.........bb',
  'bbbbbbbbbbbbb',
  '.bbbbbbbbbbb.',
]


/** The traditional drawings: Classic's suits and honors, and every set's fallback. */
export const CLASSIC_SUITS: Required<SuitArt> = {
  dot: classicDot,
  oneDot: (img, box, set) => classicDot(img, box, set.blue, set),
  bam: classicBam,
  oneBam: classicOneBam,
  crak: classicCrak,
  wind: classicWind,
  dragon: classicDragon,
}

// ---------------------------------------------------------------------------------------------
// Drawing a kind through a set's hooks

/**
 * Draws a suit tile, wind or dragon on the glyph layer through the set's own hooks, falling back to
 * Classic's; false for the flower and joker, which have hooks of their own. Pips go into their
 * standard boxes. A set's 1 Dot defaults to its own Dot pip, drawn big in blue.
 */
export function drawSuitGlyph(img: PixelImage, kind: Kind, set: TileSet): boolean {
  const own = set.suits ?? {}
  const art = { ...CLASSIC_SUITS, ...own }
  const suit = suitOf(kind)
  const n = numberOf(kind)
  if (suit === 'dot' && n === 1) {
    const box = DOT_PIPS[1][0]
    if (own.oneDot) own.oneDot(img, box, set)
    else if (own.dot) own.dot(img, box, set.blue, set)
    else CLASSIC_SUITS.oneDot(img, box, set)
  } else if (suit === 'bam' && n === 1) art.oneBam(img, set)
  else if (suit === 'dot') for (const p of DOT_PIPS[n!]) art.dot(img, p, pipColor(set, p.color), set)
  else if (suit === 'bam') for (const p of BAM_PIPS[n!]) art.bam(img, p, pipColor(set, p.color), set)
  else if (suit === 'crak') art.crak(img, n!, set)
  else if (kind === 'N' || kind === 'E' || kind === 'W' || kind === 'S') art.wind(img, kind, set)
  else if (kind === 'DR' || kind === 'DG' || kind === 'DW') art.dragon(img, kind, set)
  else return false
  return true
}

/** Classic's raw shapes, for sets that restyle them (a neon tube along the dragon, say). */
export const CLASSIC_SHAPES = { DOT_BIG, NUMERALS, WAN, WAN_SHORT, WIND_LETTERS, DRAGON, SOAP, BIRD } as const
