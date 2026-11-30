/**
 * Ten Mojitos's suits and honors (docs/plan-qol.md, Q10): the soda side of the drink, on green
 * bottle glass. Soda-bubble Dots with a glint and a big bubble with two small ones for the 1 Dot,
 * bendy-straw Bams, a hummingbird at a lime blossom for the 1 Bam, Craks numbered on an oval
 * soda-bottle label with bubbles rising past the 萬, winds on crimped bottle caps, a pair of cherries and a lime wedge for the dragons, and an
 * empty highball glass for Soap. The tenth-mojito joker, the lime blossom and the mint-glass back
 * are its own from before.
 */
import { blossom, disc, edgeOf, lay, leaf, mix, newLayer, outline, paint, ring, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const BUBBLES: Record<number, readonly string[]> = {
  4: ['.cc.', 'cwtc', 'cttc', '.cc.'],
  5: ['.ccc.', 'cwwtc', 'cwttc', 'ctttc', '.ccc.'],
  7: ['..ccc..', '.cwwtc.', 'cwttttc', 'cwttttc', 'cttttsc', '.cttsc.', '..ccc..'],
}

/**
 * A Dot: a soda bubble, a rim of the suit color round a pale tint of it, a glint at the top left.
 * The 1 Dot is a big bubble with two small ones.
 */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, BUBBLES[box.w], { c, w: WHITE, t: tint(set, c, 0.62), s: tint(set, c, 0.4) })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  ring(img, cx, cy, 5.6, 6.5, c)
  paint(img, (px, py) => {
    const d = Math.hypot(px - cx, py - cy)
    const a = Math.atan2(py - cy, px - cx)
    return d >= 3.6 && d <= 4.6 && a > -2.9 && a < -1.5 ? WHITE : undefined
  })
  ring(img, cx + 2, cy + 2, 1.2, 2, tint(set, c, 0.25))
  ring(img, cx - 0.5, cy + 3.5, 0, 0.8, tint(set, c, 0.25))
}

/** A Bam: a bendy straw, its ribbed bend tipping right at the top; the short ones a slim straw. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.hc', 'hc.', 'ss.', 'hc.', 'hc.'] : ['..hc', '.hc.', '.ss.', '.hc.', '.ss.', '.hc.', '.hc.', '.hc.']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.4), s: shade(set, c, 0.35) })
}

/** The 1 Bam: a hummingbird hovering at a lime blossom, its wings a blur above it. */
function oneBam(img: PixelImage, set: TileSet): void {
  const g = set.green
  // the blossom and a lime leaf
  const leafL = newLayer()
  leaf(leafL, 6, 21, 6, 2, 100, set.accentB, tint(set, set.accentB, 0.4))
  outline(leafL, shade(set, set.accentB, 0.45))
  lay(img, leafL)
  blossom(img, 5.5, 15.5, WHITE, 0xf6d94a, shade(set, set.accentA, 0.35))
  // wings: two pale blades, raised
  const wings = newLayer()
  leaf(wings, 15, 13, 7.5, 1.8, -62, tint(set, g, 0.7))
  leaf(wings, 15, 13, 6.5, 1.6, -95, tint(set, g, 0.55))
  outline(wings, tint(set, g, 0.2))
  lay(img, wings)
  // body, head and tail
  const bird = newLayer()
  paint(bird, (px, py) => {
    const bx = (px - 15.5) / 3.6
    const by = (py - 15.5) / 2.2
    const u = bx * 0.85 + by * 0.5
    const v = -bx * 0.5 + by * 0.85
    return u * u + v * v <= 1 ? g : undefined
  })
  disc(bird, 12.5, 13.5, 1.9, g)
  paint(bird, (px, py) => (px > 17.5 && px < 21 && py > 17 && py < 22 && Math.abs(py - 17 - (px - 17.5) * 1.3) < 1.2 ? shade(set, g, 0.2) : undefined))
  outline(bird, shade(set, g, 0.5))
  lay(img, bird)
  // the ruby throat, eye and bill
  setPixel(img, 12, 15, set.red)
  setPixel(img, 13, 15, set.red)
  setPixel(img, 13, 16, shade(set, set.red, 0.2))
  setPixel(img, 12, 13, set.ink)
  for (let x = 8; x <= 10; x++) setPixel(img, x, 14, set.ink)
}

/** Ten Mojitos's 萬, 13 wide and 10 tall, printed on the label. */
const WAN_LABEL = [
  '...#.....#...',
  '#############',
  '...#.....#...',
  '.###########.',
  '.#....#....#.',
  '.###########.',
  '......#......',
  '#############',
  '#..#.....#..#',
  '#..#######.##',
]

/** A Crak: its numeral on an oval soda label with a green rim, its 萬 below with bubbles rising past it. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const label = newLayer()
  paint(label, (px, py) => (((px - 12.5) / 8.6) ** 2 + ((py - 11.5) / 3.4) ** 2 <= 1 ? mix(set.face, WHITE, 0.7) : undefined))
  lay(img, label)
  lay(img, edgeOf(label, set.accentB))
  stamp(img, 7, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 4, 16, WAN_LABEL, { '#': set.red })
  ring(img, 19.5, 18.5, 0.6, 1.4, tint(set, set.blue, 0.3))
  ring(img, 19, 22, 0, 0.8, tint(set, set.blue, 0.3))
  ring(img, 19.5, 25, 0, 0.7, tint(set, set.blue, 0.45))
}

/** Bold letters, 7 wide and 9 tall, for the bottle caps. */
const CAP_LETTERS: Record<Wind, readonly string[]> = {
  N: ['##...##', '###..##', '###..##', '##.#.##', '##.#.##', '##..###', '##..###', '##...##', '##...##'],
  E: ['#######', '#######', '##.....', '##.....', '######.', '##.....', '##.....', '#######', '#######'],
  W: ['##...##', '##...##', '##...##', '##.#.##', '##.#.##', '#######', '###.###', '##...##', '#.....#'],
  S: ['.#####.', '##...##', '##.....', '###....', '.#####.', '....###', '.....##', '##...##', '.#####.'],
}

/** A wind: its letter on a lime bottle cap, crimped all round, seen from above. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const cx = 11.5
  const cy = 16.5
  const cap = set.accentA
  paint(img, (px, py) => {
    const d = Math.hypot(px - cx, py - cy)
    const a = Math.atan2(py - cy, px - cx)
    const teeth = Math.cos(a * 11) > 0.1 ? 8.4 : 6.9
    if (d > teeth) return undefined
    if (d > 6.9) return shade(set, cap, 0.3)
    if (d > 6) return tint(set, cap, 0.35)
    return cap
  })
  stamp(img, 8, 12, CAP_LETTERS[w], { '#': set.ink })
}

/** The red dragon: two cherries on their stems, a leaf at the top, a shine on each. */
function cherries(img: PixelImage, set: TileSet): void {
  const stem = shade(set, set.accentB, 0.3)
  const stems = newLayer()
  for (const [x0, y0] of [
    [7, 18],
    [16, 17],
  ] as const) {
    for (let t = 0; t <= 1; t += 0.05) {
      const x = x0 + (12.5 - x0) * t
      const y = y0 + (9 - y0) * t - Math.sin(t * Math.PI) * 2
      setPixel(stems, Math.round(x), Math.round(y), stem)
    }
  }
  lay(img, stems)
  const lf = newLayer()
  leaf(lf, 12.5, 9, 6, 2, -20, set.accentB, tint(set, set.accentB, 0.4))
  outline(lf, shade(set, set.accentB, 0.45))
  lay(img, lf)
  const fruit = newLayer()
  disc(fruit, 7.5, 20.5, 3.6, set.red)
  disc(fruit, 15.5, 19.5, 3.6, set.red)
  outline(fruit, shade(set, set.red, 0.45))
  lay(img, fruit)
  for (const [x, y] of [
    [6, 19],
    [14, 18],
  ])
    setPixel(img, x, y, WHITE)
  setPixel(img, 9, 22, shade(set, set.red, 0.25))
  setPixel(img, 17, 21, shade(set, set.red, 0.25))
}

/** The green dragon: a lime wedge, rind down, its segments fanning from the cut. */
function limeWedge(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 13.5
  const rind = set.green
  const pith = 0xf4fadf
  const flesh = tint(set, set.accentA, 0.15)
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (dy < 0 || d > 10) return undefined
    if (d > 8.8) return rind
    if (d > 7.9) return pith
    if (dy < 1) return pith
    const a = Math.atan2(dy, dx)
    const seg = Math.PI / 4
    const m = ((a % seg) + seg) % seg
    return Math.min(m, seg - m) * d < 0.55 || d < 1.4 ? pith : flesh
  })
  // a drop of juice and a mint leaf on the cut
  setPixel(img, 18, 25, tint(set, set.accentA, 0.3))
  const lf = newLayer()
  leaf(lf, 7, 12, 5.5, 1.8, -35, set.accentB, tint(set, set.accentB, 0.4))
  outline(lf, shade(set, set.accentB, 0.45))
  lay(img, lf)
}

/** Soap: an empty highball glass in blue, a few bubbles left at the bottom. */
function emptyGlass(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const light = tint(set, b, 0.55)
  // the rim sits clear of the corner index; the sides step in at rows 16 and 24
  for (let y = 9; y <= 24; y++) {
    const inset = Math.floor((y - 8) / 8)
    setPixel(img, 6 + inset, y, b)
    setPixel(img, 17 - inset, y, b)
  }
  fillRect(img, 6, 9, 12, 1, light)
  fillRect(img, 8, 24, 8, 1, b)
  fillRect(img, 8, 25, 8, 1, shade(set, b, 0.3))
  // a glint down the glass and three bubbles
  fillRect(img, 8, 11, 1, 5, light)
  ring(img, 11.5, 21.5, 0.6, 1.3, light)
  setPixel(img, 14, 19, light)
  setPixel(img, 10, 17, light)
}

export const TEN_MOJITOS_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? cherries(img, set) : d === 'DG' ? limeWedge(img, set) : emptyGlass(img, set)),
}
