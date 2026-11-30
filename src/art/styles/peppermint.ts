/**
 * Peppermint's suits and honors (docs/plan-qol.md, Q10): a winter candy dish on frosty white.
 * Peppermint-swirl Dots and a big starlight mint for the 1 Dot, candy-cane Bams, a cardinal on a
 * holly sprig for the 1 Bam, Craks on a gift tag, snow-capped winds, a glass ornament and holly for
 * the dragons, and a snowflake for Soap. The snowman joker, the poinsettia and the peppermint back
 * are its own from before.
 */
import { disc, edgeOf, lay, leaf, line, mix, newLayer, outline, paint, ring, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const SWIRLS: Record<number, readonly string[]> = {
  4: ['.cc.', 'c.cc', 'cc.c', '.cc.'],
  5: ['.ccc.', 'c..cc', 'cc.cc', 'cc..c', '.ccc.'],
}

/** True on a peppermint's colored stripes: `arms` stripes swirling out from the middle. */
function onStripe(dx: number, dy: number, arms: number): boolean {
  const d = Math.hypot(dx, dy)
  const a = Math.atan2(dy, dx) + d * 0.55
  return Math.floor(((a / (2 * Math.PI)) * arms * 2 + 64) % 2) === 0
}

/**
 * A Dot: a peppermint, its swirl of stripes in the suit color with the frost showing between. The
 * 1 Dot is a big starlight mint with a white heart.
 */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w < 7) return stampIn(img, box, SWIRLS[box.w], { c })
  const r = box.w / 2
  const cx = box.x + r
  const cy = box.y + r
  const big = box.w === 13
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (d > r - 0.1) return undefined
    if (d > r - 1.1) return c
    if (big && d < 1.6) return undefined
    return onStripe(dx, dy, big ? 8 : 2) ? c : undefined
  })
  if (box.w === 13) ring(img, cx, cy, 1.6, 2.4, tint(set, c, 0.4))
}

/** A Bam: a candy cane, hook at the top, striped in the suit color and white; short ones hook too. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.cw', 'c.c', 'w.w', '..c', '..w'] : ['.cwc', 'w.cw', 'c.wc', '..cw', '..wc', '..cw', '..wc', '..cw']
  stampIn(img, box, rows, { c, w: tint(set, c, 0.72) })
}

/** The 1 Bam: a cardinal, crest up, on a holly sprig with two berries. */
const CARDINAL = [
  '.........r......',
  '........rr......',
  '.......rrr......',
  '......rrrrr.....',
  '.....okkrrrr....',
  '....ookkrrrrr...',
  '.....rrrrrrrrr..',
  '......rrrrRRRrr.',
  '......rrrrRRRRrr',
  '.......rrrrRRRrr',
  '........rrrrrrrR',
  '.........ttrr.RR',
]

function oneBam(img: PixelImage, set: TileSet): void {
  const holly = newLayer()
  leaf(holly, 11, 22, 8, 2.4, 195, set.green, tint(set, set.green, 0.35))
  leaf(holly, 11, 22, 8, 2.4, -10, set.green, tint(set, set.green, 0.35))
  outline(holly, shade(set, set.green, 0.5))
  lay(img, holly)
  disc(img, 11, 23, 1.3, set.red)
  disc(img, 13.5, 23.5, 1.3, set.red)
  setPixel(img, 10, 22, WHITE)
  const bird = newLayer()
  stamp(bird, 3, 9, CARDINAL, { r: set.red, R: shade(set, set.red, 0.3), k: set.ink, o: 0xf2a33a, t: set.ink })
  outline(bird, shade(set, set.red, 0.5))
  lay(img, bird)
  setPixel(img, 9, 13, WHITE)
}

/** Peppermint's 萬, 13 wide and 10 tall, for the gift tag. */
const WAN_TAG = [
  '...#.....#...',
  '#############',
  '...#.....#...',
  '..#########..',
  '..#...#...#..',
  '..#########..',
  '#############',
  '.#...#.#...#.',
  '.#..#####..#.',
  '.#.......###.',
]

/**
 * A Crak: its numeral above a gift tag, the 萬 in red on the tag, tied on with red string. The
 * numeral centers over the tag's top edge, clear of the corner index.
 */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 8, 7, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  const tag = newLayer()
  paint(tag, (px, py) => {
    if (py < 13 || py > 25 || px > 21) return undefined
    const point = 3 + Math.abs(py - 19) * 0.55
    return px >= point ? set.red : undefined
  })
  lay(img, edgeOf(tag, set.red))
  ring(img, 6.5, 19.5, 0.5, 1.3, set.red)
  stamp(img, 8, 15, WAN_TAG, { '#': set.red })
}

/** Rounded snowy letters, 9 wide and 10 tall. */
const SNOW_LETTERS: Record<Wind, readonly string[]> = {
  N: ['##.....##', '###....##', '####...##', '##.##..##', '##..##.##', '##...####', '##....###', '##.....##', '##.....##', '##.....##'],
  E: ['.########', '##.......', '##.......', '##.......', '#######..', '##.......', '##.......', '##.......', '##.......', '.########'],
  W: ['##.....##', '##.....##', '##.....##', '##..#..##', '##.###.##', '##.###.##', '#########', '###...###', '##.....##', '#.......#'],
  S: ['.#######.', '##.....##', '##.......', '.##......', '..#####..', '......##.', '.......##', '.......##', '##.....##', '.#######.'],
}

/** A wind: its letter in ink, snow heaped on every top edge and an icicle or two below. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = SNOW_LETTERS[w]
  const x0 = 7
  const y0 = 13
  stamp(img, x0, y0, rows, { '#': set.ink })
  const snow = WHITE
  const edgeC = mix(set.face, set.blue, 0.4)
  const cap = newLayer()
  rows.forEach((row, dy) =>
    [...row].forEach((ch, dx) => {
      const above = dy === 0 ? '.' : rows[dy - 1][dx]
      if (ch === '#' && above !== '#') {
        setPixel(cap, x0 + dx, y0 + dy - 1, snow)
        setPixel(cap, x0 + dx, y0 + dy - 2, snow)
      }
    }),
  )
  lay(img, edgeOf(cap, edgeC))
  rows.forEach((row, dy) => [...row].forEach((ch, dx) => ch === '#' && (dy === 0 || rows[dy - 1][dx] !== '#') && setPixel(img, x0 + dx, y0 + dy - 1, snow)))
  // icicles under the last row
  const last = rows[rows.length - 1]
  ;[...last].forEach((ch, dx) => {
    if (ch === '#' && dx % 3 === 1) {
      setPixel(img, x0 + dx, y0 + rows.length, mix(set.face, set.blue, 0.35))
      setPixel(img, x0 + dx, y0 + rows.length + 1, mix(set.face, set.blue, 0.2))
    }
  })
}

/** The ornament's half-width at row y: a round shoulder tapering to a long point. */
function dropWidth(py: number): number {
  if (py < 11 || py > 25) return -1
  if (py < 17) return 5.6 * Math.sqrt(Math.max(0, 1 - ((17 - py) / 6) ** 2))
  return 5.6 * (1 - (py - 17) / 8.4) ** 1.3
}

/** The red dragon: a glass drop ornament, a silver cap and hook, a white shine and a frosted band. */
function ornament(img: PixelImage, set: TileSet): void {
  const r = set.red
  const drop = newLayer()
  paint(drop, (px, py) => (Math.abs(px - 11.5) <= dropWidth(py) ? r : undefined))
  outline(drop, shade(set, r, 0.5))
  lay(img, drop)
  paint(img, (px, py) => (Math.abs(px - 11.5) < dropWidth(py) - 0.5 && Math.abs(py - 17 + Math.sin(px * 0.9) * 0.8) < 0.9 ? tint(set, r, 0.7) : undefined))
  disc(img, 9, 14, 1.2, mix(r, WHITE, 0.6))
  setPixel(img, 8, 13, WHITE)
  const silver = 0xb8c0cc
  fillRect(img, 9, 9, 6, 2, silver)
  fillRect(img, 9, 10, 6, 1, shade(set, silver, 0.3))
  ring(img, 11.5, 8, 0.6, 1.4, shade(set, silver, 0.2))
}

/** The green dragon: three holly leaves, spiky edged, and a cluster of red berries. */
function holly(img: PixelImage, set: TileSet): void {
  const g = set.green
  const leaves = newLayer()
  for (const [deg, len] of [
    [-150, 9],
    [-30, 9],
    [90, 8],
  ])
    leaf(leaves, 11.5, 16, len, 3.2, deg, g, tint(set, g, 0.35))
  // nick the edges into points
  const rim = edgeOf(leaves, 0)
  for (let y = 0; y < leaves.h; y++)
    for (let x = 0; x < leaves.w; x++)
      if (rim.data[(y * rim.w + x) * 4 + 3] && Math.hypot(x - 11, y - 15.5) > 3 && (x * 7 + (y - 1) * 3) % 4 === 0) leaves.data[(y * leaves.w + x) * 4 + 3] = 0
  outline(leaves, shade(set, g, 0.5))
  lay(img, leaves)
  for (const [x, y] of [
    [10.5, 15],
    [13, 15.5],
    [11.5, 17.5],
  ])
    disc(img, x, y, 1.4, set.red)
  setPixel(img, 10, 14, WHITE)
}

/** Soap: a six-armed snowflake in blue, each arm branched. */
function snowflake(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const cx = 11
  const cy = 16
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3 - Math.PI / 2
    const ex = Math.round(cx + Math.cos(a) * 8)
    const ey = Math.round(cy + Math.sin(a) * 8)
    line(img, cx, cy, ex, ey, b)
    for (const t of [4, 6]) {
      const bx = cx + Math.cos(a) * t
      const by = cy + Math.sin(a) * t
      for (const s of [-1, 1]) {
        const ba = a + (s * Math.PI) / 3
        line(img, Math.round(bx), Math.round(by), Math.round(bx + Math.cos(ba) * (t === 4 ? 2.6 : 1.8)), Math.round(by + Math.sin(ba) * (t === 4 ? 2.6 : 1.8)), b)
      }
    }
  }
  ring(img, cx + 0.5, cy + 0.5, 1, 2, tint(set, b, 0.4))
  setPixel(img, cx, cy, b)
}

export const PEPPERMINT_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? ornament(img, set) : d === 'DG' ? holly(img, set) : snowflake(img, set)),
}

