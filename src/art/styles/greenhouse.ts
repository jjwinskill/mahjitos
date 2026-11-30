/**
 * Greenhouse's suits and honors (docs/plan-qol.md, Q10): the potting shed. Ribbed little squash for
 * the Dots and a big blue Hubbard squash with a curl of vine for the 1 Dot, seedlings in pots for
 * the Bams, a robin on a flowerpot for the 1 Bam, Craks on a seed packet, winds sprouting leaves, a
 * ripe tomato and a split monstera leaf for the dragons, and a glass cloche over a sprout for Soap.
 * The cactus joker, the succulent and the terracotta back are its own from before.
 */
import { disc, edgeOf, ellipse, lay, leaf, line, mix, newLayer, outline, paint, ring, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const SQUASH: Record<number, readonly string[]> = {
  4: ['..t.', 'hcsc', 'hcsc', '.cs.'],
  5: ['..t..', '.cscc', 'hcscs', 'hcscs', '.csc.'],
  7: ['...tl..', '.ccscc.', 'hccsccs', 'hcsccsc', 'hcsccsc', 'hccsccs', '.ccscc.'],
}

/** A stem's brown. */
const STEM: Rgb = 0x7a5a2e

/** A Dot: a little ribbed squash with its stem. The 1 Dot is a big blue Hubbard squash on a vine. */
const dot: DrawPip = (img, box, c, set) => {
  const palette = { c, h: tint(set, c, 0.4), s: shade(set, c, 0.35), t: STEM, l: set.accentA }
  if (box.w !== 13) return stampIn(img, box, SQUASH[box.w], palette)
  const cx = box.x + 6.5
  const cy = box.y + 8
  const body = newLayer()
  paint(body, (px, py) => {
    const dx = (px - cx) / 6.5
    const dy = (py - cy) / 4.8
    if (dx * dx + dy * dy > 1) return undefined
    const rib = Math.abs(Math.sin((px - cx) * 0.75))
    if (rib < 0.2 && Math.abs(dy) < 0.75) return undefined
    return rib < 0.38 ? palette.s : dx < -0.55 ? palette.h : c
  })
  lay(img, body)
  // stem, a leaf and a curl of vine
  fillRect(img, Math.floor(cx), box.y + 1, 2, 3, STEM)
  const lf = newLayer()
  leaf(lf, cx + 1.5, box.y + 2.5, 4.5, 1.6, -15, set.accentA, tint(set, set.accentA, 0.35))
  lay(img, lf)
  ring(img, cx - 3, box.y + 2, 0.8, 1.6, set.accentA)
}

/** A Bam: a seedling in a pot, two seed leaves on a stem; the short ones a sprout in a pot. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['h.l', '.c.', '.c.', 'ppp', '.p.'] : ['hh.l', '.hll', '..c.', '..c.', '.cc.', 'pppp', '.pp.', '.pp.']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.35), l: c, p: shade(set, c, 0.3) })
}

/** The 1 Bam: a robin on the rim of a flowerpot, a seedling up beside it. */
const ROBIN = [
  '...bbbb.....',
  '..bkbbbb....',
  '.ybbbbbbb...',
  '...ooobbbbb.',
  '..oooobbbbbb',
  '..ooooobbbbb',
  '...oooobbbb.',
  '....ooobbb..',
  '.....l..l...',
]

function oneBam(img: PixelImage, set: TileSet): void {
  const pot = 0xc8653e
  const potL = newLayer()
  // the pot is a row shorter than it was, so the robin perches a row lower, clear of the corner index
  paint(potL, (px, py) => {
    if (py >= 19 && py < 21 && px >= 4 && px <= 19) return tint(set, pot, 0.2)
    if (py >= 21 && py <= 25 && Math.abs(px - 11.5) <= 6.5 - (py - 21) * 0.44) return pot
    return undefined
  })
  outline(potL, shade(set, pot, 0.45))
  lay(img, potL)
  // a seedling at the pot's far side
  line(img, 16, 18, 16, 13, set.green)
  const lf = newLayer()
  leaf(lf, 16, 13, 3.5, 1.4, -150, set.green)
  leaf(lf, 16, 13, 3.5, 1.4, -30, tint(set, set.green, 0.25))
  lay(img, lf)
  const bird = newLayer()
  stamp(bird, 3, 10, ROBIN, { b: 0x6e5a48, k: set.ink, y: 0xf2b33a, o: 0xe8743a, l: set.ink })
  outline(bird, 0x3a2a1e)
  lay(img, bird)
  setPixel(img, 5, 11, WHITE)
}

/** Greenhouse's 萬, 13 wide and 10 tall, printed on the packet. */
const WAN_PACKET = [
  '...#.....#...',
  '#############',
  '...#.....#...',
  '..#########..',
  '..#...#...#..',
  '..#########..',
  '.....###.....',
  '.###########.',
  '.#..#...#..#.',
  '.#.#######.#.',
]

/**
 * A Crak: its numeral above a seed packet with a crimped top, the 萬 printed in red on it. The
 * numeral sits clear of the corner index, so the packet sits a row lower, its sprout band along the
 * foot of the face.
 */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  const packet = newLayer()
  paint(packet, (px, py, x) => {
    if (px < 4 || px > 20 || py > 27) return undefined
    const top = 14 + (x % 2)
    return py >= top ? set.accentA : undefined
  })
  lay(img, edgeOf(packet, shade(set, set.accentA, 0.4)))
  // the packet's picture band along the foot: a row of sprouts
  fillRect(img, 5, 25, 15, 1, mix(set.face, set.accentA, 0.45))
  for (let x = 6; x <= 18; x += 3) {
    setPixel(img, x, 24, set.accentA)
    setPixel(img, x, 25, STEM)
  }
  stamp(img, 5, 15, WAN_PACKET, { '#': set.red })
}

/** Leafy letters, 7 wide and 9 tall, with the points where leaves sprout marked 'v'. */
const LETTERS: Record<Wind, readonly string[]> = {
  N: ['v.....v', '##...##', '###..##', '##.#.##', '##.#.##', '##..###', '##...##', '##...##', '##...##'],
  E: ['......v', '#######', '##.....', '##.....', '#####..', '##.....', '##.....', '##.....', '#######'],
  W: ['v.....v', '##...##', '##...##', '##...##', '##.#.##', '##.#.##', '#######', '###.###', '##...##'],
  S: ['......v', '.######', '##.....', '##.....', '.#####.', '.....##', '.....##', '.....##', '######.'],
}

/** A wind: its bold letter in ink, two seed leaves sprouting from its top. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = LETTERS[w]
  const x0 = 8
  const y0 = 13
  stamp(img, x0, y0, rows, { '#': set.ink })
  rows[0].split('').forEach((ch, dx) => {
    if (ch !== 'v') return
    const x = x0 + dx + 0.5
    const y = y0 + 0.5
    line(img, x0 + dx, y0, x0 + dx, y0 - 2, set.green)
    const l = newLayer()
    leaf(l, x, y - 2, 4, 1.5, -150, set.accentA)
    leaf(l, x, y - 2, 4, 1.5, -30, set.green)
    lay(img, l)
  })
  // soil under the letter
  for (let x = 6; x <= 17; x++) if ((x * 5) % 3 !== 0) setPixel(img, x, 23, mix(set.face, STEM, 0.55))
}

/** The red dragon: a ripe tomato with its green calyx and stem, a shine on its shoulder. */
function tomato(img: PixelImage, set: TileSet): void {
  const r = set.red
  const fruit = newLayer()
  ellipse(fruit, 11.5, 17.5, 8, 6.8, r)
  outline(fruit, shade(set, r, 0.5))
  lay(img, fruit)
  // lobes
  line(img, 8, 12, 7, 17, shade(set, r, 0.2))
  line(img, 15, 12, 16, 17, shade(set, r, 0.2))
  disc(img, 7.5, 14.5, 1.3, mix(r, WHITE, 0.55))
  // calyx: a green star of sepals and the stem
  const calyx = newLayer()
  for (const deg of [-170, -125, -55, -10, 90]) leaf(calyx, 11.5, 11.5, 4.2, 1.3, deg, set.green)
  lay(img, calyx)
  fillRect(img, 11, 8, 2, 3, set.green)
}

/** The green dragon: a monstera leaf, split and holed, on a stem. */
function monstera(img: PixelImage, set: TileSet): void {
  const g = set.green
  const l = newLayer()
  // a row lower than it was (and a hair wider, so it stays unlike the jade dragons), clear of the corner index
  paint(l, (px, py) => {
    const dx = (px - 11.5) / 9.2
    const dy = (py - 16) / 7.6
    if (dx * dx + dy * dy > 1) return undefined
    // splits running in from the edge, and a few holes
    const a = Math.atan2(py - 16, px - 11.5)
    const d = Math.hypot(dx, dy)
    if (d > 0.55 && Math.abs(Math.sin(a * 4.5)) < 0.16) return undefined
    if (d > 0.3 && d < 0.5 && Math.abs(Math.sin(a * 3 + 0.5)) < 0.22) return undefined
    return Math.abs(px - 11.5) < 0.6 ? tint(set, g, 0.35) : g
  })
  outline(l, shade(set, g, 0.5))
  lay(img, l)
  line(img, 11, 23, 12, 26, shade(set, g, 0.3))
}

/** Soap: a glass cloche in blue, its knob on top, a sprout under it on a dish. */
function cloche(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const glass = newLayer()
  paint(glass, (px, py) => {
    if (py < 9 || py > 23) return undefined
    const hw = py < 15 ? 6.5 * Math.sqrt(Math.max(0, 1 - ((15 - py) / 6.2) ** 2)) : 6.5
    return Math.abs(px - 11.5) <= hw ? tint(set, b, 0.88) : undefined
  })
  lay(img, glass)
  lay(img, edgeOf(glass, b))
  disc(img, 11.5, 8.5, 1.2, b)
  fillRect(img, 4, 24, 16, 1, b)
  fillRect(img, 5, 25, 14, 1, shade(set, b, 0.3))
  fillRect(img, 8, 12, 1, 4, WHITE)
  line(img, 12, 23, 12, 20, set.green)
  setPixel(img, 11, 19, set.green)
  setPixel(img, 13, 19, set.accentA)
}

export const GREENHOUSE_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? tomato(img, set) : d === 'DG' ? monstera(img, set) : cloche(img, set)),
}
