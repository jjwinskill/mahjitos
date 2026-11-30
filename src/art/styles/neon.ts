/**
 * Neon's suits and honors (docs/plan-qol.md, Q10): everything drawn as thin glowing tubes on a dark
 * face, in pink, cyan and violet. Tube rings for Dots and a three-ring target for the 1 Dot, tube
 * bamboo for Bams, a flamingo sign for the 1 Bam, Craks in a framed tube sign, tube letters for the
 * winds, tube-outline dragons and a double-tube Soap. The set's glyphFx 'glow' adds the halo.
 */
import { bitmapEdge, disc, mix, ring, stampIn } from '../draw'
import { stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet } from '../tileSets'

const RINGS: Record<number, readonly string[]> = {
  4: ['.cc.', 'cddc', 'cddc', '.cc.'],
  5: ['.ccc.', 'c...c', 'c...c', 'c...c', '.ccc.'],
  7: ['..ccc..', '.c...c.', 'c.....c', 'c.....c', 'c.....c', '.c...c.', '..ccc..'],
}

/** A Dot: one tube ring. The 1 Dot is a target: cyan, pink and a green spark in the middle. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w === 13) {
    const cx = box.x + 6.5
    const cy = box.y + 6.5
    ring(img, cx, cy, 5.6, 6.5, set.blue)
    ring(img, cx, cy, 2.9, 3.8, set.red)
    disc(img, cx, cy, 1, set.green)
    return
  }
  stampIn(img, box, RINGS[box.w], { c, d: mix(c, set.face, 0.6) })
}

/** A Bam: a straight glass tube, white-hot down its middle, broken at its node like bamboo (short ones stay whole). */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', '.h.', '.h.', '.h.', '.c.'] : ['.cc.', '.hc.', '.hc.', '....', '.hc.', '.hc.', '.hc.', '.cc.']
  stampIn(img, box, rows, { c, h: mix(c, set.hi ?? 0xffffff, 0.45) })
}

/** The 1 Bam: a flamingo sign, one tube, standing on one leg. 15 wide, 18 tall. */
const FLAMINGO = [
  '.....ppp.......',
  '....p...p......',
  '....p.k..pyy...',
  '.....p....p.y..',
  '......p.......',
  '.....p.........',
  '....p..........',
  '....p..........',
  '.....p.........',
  '......pppppp...',
  '.....p......pp.',
  '....p.........p',
  '....p........p.',
  '.....pp....pp..',
  '.......pppp....',
  '.........g.....',
  '........g......',
  '.........g.....',
]

/** Neon's compact 萬, 13 wide and 10 tall, so a tube frame fits round the sign. */
const WAN_SIGN = [
  '...#.....#...',
  '#############',
  '...#.....#...',
  '.###########.',
  '.#....#....#.',
  '.###########.',
  '#############',
  '#...#...#...#',
  '#..#######..#',
  '#..........##',
]

/** A Crak: a neon sign, its numeral over a pink 萬 inside a violet tube frame. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  // The frame's tubes stop short of its top-left corner, leaving the corner index clear.
  const frame = [
    '.....' + 'v'.repeat(11) + '.',
    '.'.repeat(16) + 'v',
    ...Array.from({ length: 16 }, () => 'v' + '.'.repeat(15) + 'v'),
    '.' + 'v'.repeat(15) + '.',
  ]
  stamp(img, 3, 7, frame, { v: set.accentA })
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.blue })
  stamp(img, 5, 15, WAN_SIGN, { '#': set.red })
}

/** Tube letters, one pixel wide and 11 tall. */
const TUBE_LETTERS: Record<string, readonly string[]> = {
  N: ['#.......#', '##......#', '#.#.....#', '#.#.....#', '#..#....#', '#...#...#', '#....#..#', '#.....#.#', '#.....#.#', '#......##', '#.......#'],
  E: ['#######', '#......', '#......', '#......', '#......', '######.', '#......', '#......', '#......', '#......', '#######'],
  W: ['#.......#', '#.......#', '#.......#', '#.......#', '#...#...#', '#...#...#', '#..#.#..#', '#..#.#..#', '#.#...#.#', '##.....##', '#.......#'],
  S: ['.######.', '#......#', '#.......', '#.......', '.#......', '..####..', '......#.', '.......#', '.......#', '#......#', '.######.'],
}

/** The dragon's body as one tube along its outline, its spikes as sparks, its pearl a yellow ring. */
const DRAGON_TUBE = bitmapEdge(CLASSIC_SHAPES.DRAGON, 'clek')
const DRAGON_PEARL = bitmapEdge(CLASSIC_SHAPES.DRAGON, 'ph')

export const NEON_SUITS: SuitArt = {
  dot,
  bam,
  oneBam: (img, set) => stamp(img, 4, 7, FLAMINGO, { p: set.red, k: set.ink, y: set.accentB, g: set.green }),
  crak,
  wind: (img, wind, set) => {
    const rows = TUBE_LETTERS[wind]
    stamp(img, 11 - Math.floor(rows[0].length / 2), 11, rows, { '#': mix(set.accentA, set.ink, 0.35) })
  },
  dragon: (img, d, set) => {
    if (d === 'DW') {
      stamp(img, 5, 9, ['.' + 'b'.repeat(11) + '.', ...Array.from({ length: 15 }, () => 'b' + '.'.repeat(11) + 'b'), '.' + 'b'.repeat(11) + '.'], { b: set.blue })
      stamp(img, 8, 12, ['.' + 'b'.repeat(5) + '.', ...Array.from({ length: 9 }, () => 'b' + '.'.repeat(5) + 'b'), '.' + 'b'.repeat(5) + '.'], { b: set.blue })
      return
    }
    const c = d === 'DR' ? set.red : set.green
    stamp(img, 2, 8, DRAGON_TUBE, { '#': c })
    stamp(img, 2, 8, DRAGON_PEARL, { '#': set.accentB })
    // the spikes, as single sparks
    stamp(img, 2, 8, CLASSIC_SHAPES.DRAGON.map((r) => r.replace(/[^d]/g, '.')), { d: c })
  },
}
