/**
 * Purist's suits and honors (docs/plan-qol.md, Q10): white porcelain drawn in hairlines, with one
 * mint touch in each. Hairline-ring Dots with a mint seed, a double ring round a mint sprig for the
 * 1 Dot, washed-stalk Bams, a swan gliding on hairline water for the 1 Bam, Craks in a red
 * cartouche, hairline letters in a roundel for the winds, a red meiping vase and a green ginger jar
 * for the dragons, and a hairline double frame for Soap. The mint-sprig joker, the lily of the
 * valley and the mint-leaf back are Purist's own from before.
 */
import { clip, disc, edgeOf, ellipse, lay, leaf, mix, newLayer, paint, ring, shade, stampIn, tint } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const RINGS: Record<number, readonly string[]> = {
  4: ['.cc.', 'c..c', 'c..c', '.cc.'],
  5: ['.ccc.', 'c...c', 'c.m.c', 'c...c', '.ccc.'],
  7: ['..ccc..', '.c...c.', 'c....mc', 'c...m.c', 'c..m..c', '.c...c.', '..ccc..'],
}

/** A Dot: a hairline ring with a mint seed in it. The 1 Dot is a double ring round a mint sprig. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, RINGS[box.w], { c, m: set.accentA })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  ring(img, cx, cy, 5.7, 6.5, c)
  ring(img, cx, cy, 3.9, 4.6, tint(set, c, 0.35))
  // the sprig: a stem and two leaves
  const sprig = newLayer()
  leaf(sprig, cx - 0.5, cy + 2.5, 4, 1.4, -115, set.accentA)
  leaf(sprig, cx - 0.5, cy + 1, 3.6, 1.3, -40, set.accentB)
  lay(img, sprig)
  setPixel(img, Math.floor(cx), Math.floor(cy) + 2, set.accentB)
}

/**
 * A Bam: a stalk painted the porcelain way, a pale wash in a hairline of its color, its node a
 * hairline across; the short ones a slim lozenge with the node across its middle.
 */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', 'cwc', 'ccc', 'cwc', '.c.'] : ['.cc.', 'cwwc', 'cwwc', 'cccc', 'cwwc', 'cwwc', 'cwwc', '.cc.']
  stampIn(img, box, rows, { c, w: tint(set, c, 0.55) })
}

/** True inside the swan's silhouette: a body, a tail point, an S-shaped neck and a head. */
function inSwan(px: number, py: number): boolean {
  // body: a long low ellipse with its tail swept up at the right
  const bx = (px - 12.5) / 6.4
  const by = (py - 19) / 3.2
  if (bx * bx + by * by <= 1 && py >= 16.2) return true
  if (px > 14 && px < 19.5 && py > 14.5 && py < 19 && py > 14.5 + (19.5 - px) * 0.25 + (px - 14) * 0.15) return true
  // neck: an S from the chest up to the head, which sits clear of the corner index
  for (let t = 0; t <= 1; t += 0.02) {
    const nx = 8.2 + 2.2 * Math.sin(t * Math.PI * 1.15) - 1.2 * t
    const ny = 17.5 - 6.5 * t
    if (Math.hypot(px - nx, py - ny) < 1.05) return true
  }
  // head
  return Math.hypot(px - 7.6, py - 10.6) < 1.6
}

/** The 1 Bam: a swan on hairline water, drawn in green hairline with an orange bill. */
function oneBam(img: PixelImage, set: TileSet): void {
  const body = newLayer()
  paint(body, (px, py) => (inSwan(px, py) ? mix(set.face, set.green, 0.08) : undefined))
  clip(body, { x0: 2, y0: 7, x1: 21, y1: 25 })
  lay(img, body)
  lay(img, edgeOf(body, set.green))
  // a wing line on the body
  for (const [x, y] of [
    [11, 18],
    [12, 18],
    [13, 17],
    [14, 17],
    [15, 17],
    [16, 18],
  ])
    setPixel(img, x, y, tint(set, set.green, 0.35))
  // the bill and eye
  const bill = 0xf08a3a
  setPixel(img, 5, 11, bill)
  setPixel(img, 4, 11, bill)
  setPixel(img, 4, 12, shade(set, bill, 0.3))
  setPixel(img, 7, 10, set.ink)
  // hairline water
  for (let x = 3; x <= 20; x++) {
    if (Math.sin(x * 1.2) > -0.3) setPixel(img, x, 23, mix(set.blue, set.face, 0.25))
    if (x > 6 && x < 17 && Math.sin(x * 1.2 + 2) > 0.2) setPixel(img, x, 25, mix(set.blue, set.face, 0.5))
  }
}

/** Chinese numerals 一 to 九 in hairline, 11 wide and 5 tall, drawn a column in from Classic's. */
const NUMERALS_THIN: Record<number, readonly string[]> = {
  1: ['...........', '...........', '.#########.', '...........', '...........'],
  2: ['...........', '...#####...', '...........', '.#########.', '...........'],
  3: ['..#######..', '...........', '...#####...', '...........', '.#########.'],
  4: ['.#########.', '.#..#.#..#.', '.#..#.#..#.', '.#.#...#.#.', '.#########.'],
  5: ['.#########.', '....#......', '..######...', '....#..#...', '.#########.'],
  6: ['.....#.....', '.#########.', '...#...#...', '..#.....#..', '.#.......#.'],
  7: ['...#.......', '.#########.', '...#.......', '...#.....#.', '....#####..'],
  8: ['....#.#....', '....#..#...', '...#...#...', '..#.....#..', '.#.......#.'],
  9: ['....#......', '.######....', '....#.#....', '...#..#..#.', '.##...####.'],
}

/** Purist's 萬 in hairline, 13 wide and 9 tall, for the cartouche. */
const WAN_FINE = [
  '...#.....#...',
  '#############',
  '...#.....#...',
  '..#########..',
  '..#...#...#..',
  '..#########..',
  '.#....#....#.',
  '.#..#####..#.',
  '.#........##.',
]

/** A Crak: its numeral in ink over a hairline 萬 in a red cartouche with cut corners. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  // the numeral a column right of center, clear of the corner index
  stamp(img, 7, 7, NUMERALS_THIN[n], { '#': set.ink })
  const r = set.red
  fillRect(img, 4, 13, 15, 1, r)
  fillRect(img, 4, 25, 15, 1, r)
  fillRect(img, 3, 14, 1, 11, r)
  fillRect(img, 19, 14, 1, 11, r)
  stamp(img, 5, 15, WAN_FINE, { '#': r })
}

/** Hairline capitals, 7 wide and 9 tall. */
const LETTERS: Record<Wind, readonly string[]> = {
  N: ['#.....#', '##....#', '#.#...#', '#.#...#', '#..#..#', '#...#.#', '#...#.#', '#....##', '#.....#'],
  E: ['#######', '#......', '#......', '#......', '#####..', '#......', '#......', '#......', '#######'],
  W: ['#.....#', '#.....#', '#.....#', '#..#..#', '#..#..#', '#.#.#.#', '#.#.#.#', '##...##', '#.....#'],
  S: ['.#####.', '#.....#', '#......', '#......', '.#####.', '......#', '......#', '#.....#', '.#####.'],
}

/** A wind: its hairline letter in a hairline roundel, a mint leaf set into the roundel's foot. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rim = mix(set.ink, set.face, 0.35)
  paint(img, (px, py) => {
    const d = Math.hypot(px - 11.5, py - 16)
    return d >= 7.4 && d <= 8.3 && !(py > 22.5 && Math.abs(px - 11.5) < 2.5) ? rim : undefined
  })
  const l = newLayer()
  leaf(l, 9, 24.5, 5, 1.4, -8, set.accentA, set.accentB)
  lay(img, l)
  stamp(img, 8, 12, LETTERS[w], { '#': set.ink })
}

/** A vessel's half-width at row y, from [y, half-width] stops (straight between them), or -1 off it. */
function profile(stops: readonly (readonly [number, number])[], y: number): number {
  if (y < stops[0][0] || y > stops[stops.length - 1][0]) return -1
  for (let i = 1; i < stops.length; i++) {
    const [y0, w0] = stops[i - 1]
    const [y1, w1] = stops[i]
    if (y <= y1) return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0 || 1)
  }
  return -1
}

/** A porcelain vessel: a pale wash inside a hairline of its color, with a painted band. */
function vessel(img: PixelImage, set: TileSet, c: Rgb, stops: readonly (readonly [number, number])[], band: (x: number, y: number) => boolean): void {
  const shape = newLayer()
  paint(shape, (px, py) => (Math.abs(px - 11.5) <= profile(stops, py) ? tint(set, c, 0.82) : undefined))
  lay(img, shape)
  lay(img, edgeOf(shape, c))
  paint(img, (px, py, x, y) => (Math.abs(px - 11.5) < profile(stops, py) - 1 && band(x, y) ? tint(set, c, 0.2) : undefined))
}

/** The red dragon: a meiping vase, small mouth and broad shoulders, a band of waves round them. */
function vase(img: PixelImage, set: TileSet): void {
  const stops = [
    [7, 2],
    [8.9, 2],
    [9, 1.6],
    [10.5, 1.6],
    [12, 6],
    [14, 7.6],
    [17, 7],
    [22, 4.2],
    [24.9, 4],
  ] as const
  vessel(img, set, set.red, stops, (x, y) => y === 14 + (x % 4 < 2 ? 0 : 1) || y === 21)
}

/** The green dragon: a round ginger jar with a domed lid and a knob, a lattice band on its belly. */
function gingerJar(img: PixelImage, set: TileSet): void {
  const stops = [
    [7, 1],
    [7.9, 1],
    [8, 3],
    [9.5, 5],
    [10.9, 5.5],
    [11, 4.5],
    [12, 6.5],
    [15, 8.5],
    [19, 8.3],
    [23, 5.5],
    [24.9, 4.5],
  ] as const
  vessel(img, set, set.green, stops, (x, y) => (y >= 16 && y <= 19 && (x + y) % 3 === 0) || y === 15 || y === 20)
}

/** Soap: a hairline double frame in blue, a mint seed at its heart. */
function soap(img: PixelImage, set: TileSet): void {
  const b = set.blue
  // the outer frame starts clear of the corner index, a pixel off the inner one all round
  fillRect(img, 6, 9, 11, 1, b)
  fillRect(img, 6, 25, 11, 1, b)
  fillRect(img, 5, 10, 1, 15, b)
  fillRect(img, 17, 10, 1, 15, b)
  const inner = tint(set, b, 0.3)
  fillRect(img, 8, 11, 7, 1, inner)
  fillRect(img, 8, 23, 7, 1, inner)
  fillRect(img, 7, 12, 1, 11, inner)
  fillRect(img, 15, 12, 1, 11, inner)
  ellipse(img, 11.5, 17.5, 0.8, 1.8, set.accentA)
  disc(img, 11.5, 18.5, 0.6, set.accentB)
}

export const PURIST_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? vase(img, set) : d === 'DG' ? gingerJar(img, set) : soap(img, set)),
}
