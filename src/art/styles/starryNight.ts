/**
 * Starry Night's suits and honors (docs/plan-qol.md, Q10): the night sky, with a nod to the
 * painting's swirls. Crescent-moon Dots and a ringed planet for the 1 Dot, falling-star Bams, a
 * little bird asleep on a crescent moon for the 1 Bam, Craks under a swirl of sky, winds riding a
 * swirl of wind, a swirling red sun and a flame-shaped cypress for the dragons, and a telescope for
 * Soap. The sleepy-moon joker, the moonflower and the starry back are its own from before.
 */
import { disc, ellipse, lay, line, mix, newLayer, outline, paint, ring, shade, stampIn, tint, twinkle, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const CRESCENTS: Record<number, readonly string[]> = {
  4: ['.c..', 'cc..', 'cc.c', '.cc.'],
  5: ['.c...', 'cc...', 'cc...', 'ccs.c', '.ccc.'],
}

/** A Dot: a crescent moon. The 1 Dot is a ringed planet with a star beside it. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w < 7) return stampIn(img, box, CRESCENTS[box.w], { c, s: shade(set, c, 0.3) })
  const r = box.w / 2
  const cx = box.x + r
  const cy = box.y + r
  if (box.w === 7) {
    paint(img, (px, py) => {
      const inOuter = Math.hypot(px - cx, py - cy) <= r
      const inCut = Math.hypot(px - cx - 1.7, py - cy + 1.5) <= r - 0.5
      return inOuter && !inCut ? c : undefined
    })
    return
  }
  // the ring: its far half behind the planet, its near half across it
  const ringC = tint(set, c, 0.45)
  const tilt = (-18 * Math.PI) / 180
  const onRing = (px: number, py: number, near: boolean) => {
    const u = (px - cx) * Math.cos(tilt) + (py - cy) * Math.sin(tilt)
    const v = -(px - cx) * Math.sin(tilt) + (py - cy) * Math.cos(tilt)
    return (u / 6.5) ** 2 + (v / 2.4) ** 2 <= 1 && (u / 5.2) ** 2 + (v / 1.2) ** 2 > 1 && v > 0 === near
  }
  paint(img, (px, py) => (onRing(px, py, false) ? ringC : undefined))
  disc(img, cx, cy, 4.3, c)
  paint(img, (px, py) => (Math.hypot(px - cx, py - cy) <= 4.3 && py - cy > 1.5 ? shade(set, c, 0.25) : undefined))
  paint(img, (px, py) => (onRing(px, py, true) ? ringC : undefined))
  setPixel(img, Math.floor(cx) - 2, Math.floor(cy) - 2, tint(set, c, 0.5))
}

/** A Bam: a falling star, its head below and its tail streaming up behind; the short ones shorter. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['..t', '.tt', '.cc', 'cwc', '.c.'] : ['...t', '..tt', '..tc', '.tcc', '.tc.', 'ccc.', 'cwc.', '.c..']
  stampIn(img, box, rows, { c, t: tint(set, c, 0.5), w: WHITE })
}

/** The 1 Bam: a little bird asleep on a gold crescent moon, a star or two about. */
function oneBam(img: PixelImage, set: TileSet): void {
  const moon = newLayer()
  paint(moon, (px, py) => {
    const inOuter = Math.hypot(px - 10.5, py - 17) <= 8
    const inCut = Math.hypot(px - 14.5, py - 14.5) <= 7
    return inOuter && !inCut ? set.accentA : undefined
  })
  outline(moon, shade(set, set.accentA, 0.45))
  lay(img, moon)
  // the bird on the moon's upper horn, eyes shut
  const bird = newLayer()
  ellipse(bird, 15.5, 9.5, 2.8, 2, set.green)
  disc(bird, 13, 8.5, 1.5, set.green)
  paint(bird, (px, py) => (px > 17.5 && px < 20.5 && py > 9 && py < 11 ? shade(set, set.green, 0.2) : undefined))
  outline(bird, shade(set, set.green, 0.5))
  lay(img, bird)
  setPixel(img, 12, 8, shade(set, set.green, 0.6))
  setPixel(img, 11, 9, 0xf2a33a)
  fillRect(img, 15, 9, 2, 1, tint(set, set.green, 0.4))
  twinkle(img, 19, 16, set.accentA, WHITE)
  twinkle(img, 5, 23, set.accentB, WHITE)
}

/**
 * A Crak: its numeral, then a swirl of sky with a star in it, then the 萬. The numeral sits clear of
 * the corner index, so the swirl rides two rows rather than three and the 萬 drops its top ticks
 * and the foot of its legs.
 */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  const swirl = mix(set.accentB, set.blue, 0.25)
  for (let x = 3; x <= 20; x++) {
    const y = 14 + (Math.sin((x - 3) * 0.7) > 0 ? 1 : 0)
    setPixel(img, x, y, swirl)
  }
  ring(img, 18, 12.5, 1, 1.8, swirl)
  setPixel(img, 18, 12, set.accentA)
  stamp(img, 4, 16, CLASSIC_SHAPES.WAN.slice(1, 11), { '#': set.red })
  twinkle(img, 4, 12, set.accentA, WHITE)
}

/** Round letters, 7 wide and 9 tall. */
const LETTERS: Record<Wind, readonly string[]> = {
  N: ['##...##', '###..##', '###..##', '##.#.##', '##.#.##', '##..###', '##..###', '##...##', '##...##'],
  E: ['.######', '##.....', '##.....', '##.....', '######.', '##.....', '##.....', '##.....', '.######'],
  W: ['##...##', '##...##', '##...##', '##...##', '##.#.##', '##.#.##', '#######', '.##.##.', '.#...#.'],
  S: ['.#####.', '##...##', '##.....', '.###...', '..####.', '....###', '.....##', '##...##', '.#####.'],
}

/** A wind: its letter riding a swirl of wind that curls up at both ends, a star above. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  stamp(img, 8, 9, LETTERS[w], { '#': set.ink })
  const swirl = mix(set.accentB, set.blue, 0.25)
  for (let x = 4; x <= 19; x++) setPixel(img, x, 21 + Math.round(Math.sin((x - 4) * 0.55) * 1.2), swirl)
  ring(img, 5, 18.5, 1.1, 2, swirl)
  ring(img, 19, 23.5, 1.1, 2, swirl)
  twinkle(img, 18, 9, set.accentA, WHITE)
}

/** The red dragon: a swirling sun, a spiral of red and gold in a ring of short rays. */
function sun(img: PixelImage, set: TileSet): void {
  const r = set.red
  const cx = 11.5
  const cy = 16.5
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (d > 8.8) return undefined
    if (d > 6.6) {
      const a = Math.atan2(dy, dx)
      return Math.cos(a * 8) > 0.35 ? r : undefined
    }
    if (d > 5.8) return undefined
    const a = Math.atan2(dy, dx) + d * 0.75
    return Math.cos(a * 2) > 0 ? r : tint(set, set.accentA, 0.1)
  })
  disc(img, cx, cy, 1.2, set.accentA)
}

/** The green dragon: a cypress, a tall dark flame of a tree, its branches curling upward. */
function cypress(img: PixelImage, set: TileSet): void {
  const g = set.green
  const tree = newLayer()
  paint(tree, (px, py) => {
    if (py < 7 || py > 24) return undefined
    const t = (py - 7) / 17
    const hw = 0.5 + 4.2 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.55) + Math.sin(py * 1.4) * 0.7
    const lean = Math.sin(t * 4) * 1.4
    return Math.abs(px - 11.5 - lean) <= hw ? g : undefined
  })
  outline(tree, shade(set, g, 0.5))
  lay(img, tree)
  // curls of lighter green up the tree
  for (let y = 10; y <= 22; y += 3) {
    const x = 11 + Math.round(Math.sin(y) * 2)
    line(img, x - 1, y + 1, x + 1, y - 1, tint(set, g, 0.35))
  }
  fillRect(img, 11, 24, 2, 2, shade(set, g, 0.4))
}

/** Soap: a telescope in blue on its tripod, pointed up at a star. */
function telescope(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const tube = newLayer()
  paint(tube, (px, py) => {
    // a tube leaning up to the right
    const u = (px - 11.5) * 0.83 - (py - 14.5) * 0.55
    const v = (px - 11.5) * 0.55 + (py - 14.5) * 0.83
    const hw = 1.3 + (u + 7) * 0.09
    return u > -7 && u < 7 && Math.abs(v) <= hw ? b : undefined
  })
  outline(tube, shade(set, b, 0.45))
  lay(img, tube)
  fillRect(img, 9, 16, 1, 3, tint(set, b, 0.5))
  // the tripod
  line(img, 11, 17, 7, 25, b)
  line(img, 11, 17, 15, 25, b)
  line(img, 11, 17, 11, 25, shade(set, b, 0.3))
  twinkle(img, 19, 8, set.accentA, WHITE)
}

export const STARRY_NIGHT_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? sun(img, set) : d === 'DG' ? cypress(img, set) : telescope(img, set)),
}
