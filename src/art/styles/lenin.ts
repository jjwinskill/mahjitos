/**
 * Comrade Lenin's suits and honors (docs/plan-qol.md, Q9 and Q10): the brown-bronze statue, dressed
 * for the holidays. Rain-streaked patina faces, beveled star Dots and an eight-rayed order for the
 * 1 Dot, fluted-column Bams, a pigeon on a plinth for the 1 Bam, Craks lettered on a granite block,
 * winds on bronze pennants flown from polished poles, a red star and a lit fir for the dragons, an
 * empty plinth for Soap, the bust itself (bald, goateed, in bronze) draped in string lights for the
 * joker, a string-lights flower, and a granite plinth under a red star on a bronze back. No hammer
 * and sickle.
 */
import { BCX, disc, hash, inStar, jokerWord, lay, line, mix, newLayer, noise, outline, paint, poly, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, PipBox, SuitArt, TileSet, Wind } from '../tileSets'

/**
 * The statue's brown bronze, in his portrait's own tones (src/art/portraits.ts): the cast, its
 * shade and darkest shadow, its light, and the brightest light on his head.
 */
const BRONZE = 0x957264
const BRONZE_D = 0x654943
const BRONZE_K = 0x2c1f1f
const BRONZE_L = 0xc79f8a
const BRONZE_LL = 0xe0bba4
/** Granite, for the plinths. */
const GRANITE = 0x9a958f
/** Holiday bulbs. */
const BULBS = [0xff4a4a, 0xffd23c, 0x4aa8ff, 0x46d06a, 0xff8ad8] as const

const STARS: Record<number, readonly string[]> = {
  4: ['.hc.', 'hhcc', '.hc.', 'h..c'],
  5: ['..h..', '.hhc.', 'hhhcc', '.hcc.', '.h.c.'],
  7: ['...h...', '..hhc..', 'hhhhccc', '.hhhcc.', '..hcc..', '.hh.cc.', '.h...c.'],
}

/** A Dot: a five-point star cast in relief, its left facets catching the light. */
const dot: DrawPip = (img, box, c, set) => stampIn(img, box, STARS[box.w], { c, h: tint(set, c, 0.35) })

/** The 1 Dot: an order, eight silvery-blue rays round a round blue enamel center with a star raised on it. */
function oneDot(img: PixelImage, box: PipBox, set: TileSet): void {
  const b = set.blue
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  paint(img, (px, py) => {
    if (!inStar(px, py, cx, cy, 6.6, 3.4, 8)) return undefined
    const a = Math.atan2(py - cy, px - cx) + Math.PI / 2
    const facet = Math.floor((((a / (Math.PI / 8)) % 16) + 16) % 16)
    return facet % 2 === 0 ? tint(set, b, 0.35) : b
  })
  disc(img, cx, cy, 3.9, shade(set, b, 0.25))
  disc(img, cx, cy, 3.2, b)
  paint(img, (px, py) => (inStar(px, py, cx, cy + 0.2, 2.9, 1.2) ? tint(set, b, 0.75) : undefined))
}

/** A Bam: a fluted column, capital and base wider than the shaft, lit from the left. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['kkk', '.h.', '.h.', '.c.', 'kkk'] : ['kkkk', '.kk.', '.hc.', '.hc.', '.hc.', '.hc.', '.kk.', 'kkkk']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.4), k: shade(set, c, 0.25) })
}

/** The 1 Bam: a city pigeon, iridescent neck and all, perched on a granite plinth. 16 wide. */
const PIGEON = [
  '..pp............',
  '.pppp...........',
  'bpepp...........',
  '.pppn...........',
  '..nnmn..........',
  '..nmnnpp........',
  '..ppppppppp.....',
  '.ppppPPPpppppp..',
  '.pppPPPPPppPPPPp',
  '..ppppPPPPPPPP..',
  '....pppppppp....',
  '......f..f......',
  '.ssssssssssssss.',
  '.SSSSSSSSSSSSSS.',
  '..gggggggggggg..',
  '..gggggggggggg..',
  '.ssssssssssssss.',
]

function oneBam(img: PixelImage, set: TileSet): void {
  const pigeon = 0x8a93a6
  stamp(img, 4, 9, PIGEON, {
    p: pigeon,
    P: mix(pigeon, set.ink, 0.35),
    n: set.green,
    m: mix(set.blue, set.red, 0.45),
    e: set.accentA,
    b: set.ink,
    f: set.red,
    s: mix(GRANITE, set.face, 0.2),
    S: GRANITE,
    g: mix(GRANITE, set.ink, 0.25),
  })
}

/** Lenin's compact 萬, 13 wide and 10 tall, as if cut into the block. */
const WAN_BLOCK = [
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

/** A Crak: a granite block seen from above and to the left, its numeral cut in the front and the 萬 painted in red. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const stone = mix(set.face, GRANITE, 0.45)
  const top = mix(stone, WHITE, 0.4)
  const side = mix(stone, set.ink, 0.22)
  // the front: granite speckle inside a cut edge (a row shorter, and the top two rows deep, so the
  // block clears the corner index; the 萬 drops its top ticks)
  fillRect(img, 3, 11, 15, 1, stone)
  fillRect(img, 3, 25, 15, 1, side)
  fillRect(img, 3, 11, 1, 15, stone)
  fillRect(img, 17, 11, 1, 15, side)
  for (let y = 12; y <= 24; y++) for (let x = 4; x <= 16; x++) if (hash(x, y, n + 3) < 0.3) setPixel(img, x, y, hash(x, y, 9) < 0.5 ? stone : side)
  for (let k = 0; k < 2; k++) {
    fillRect(img, 4 + k, 10 - k, 15, 1, top)
    fillRect(img, 18 + k, 10 - k, 1, 15, side)
  }
  stamp(img, 5, 11, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 4, 17, WAN_BLOCK.slice(1), { '#': set.red })
}

/** Bold letters, 6 wide and 8 tall, for the pennants. */
const PENNANT_LETTERS: Record<Wind, readonly string[]> = {
  N: ['##..##', '###.##', '###.##', '######', '##.###', '##.###', '##..##', '##..##'],
  E: ['######', '##....', '##....', '#####.', '##....', '##....', '##....', '######'],
  W: ['##..##', '##..##', '##..##', '######', '######', '###.##', '##..##', '#....#'],
  S: ['.#####', '##....', '##....', '.####.', '....##', '....##', '....##', '#####.'],
}

/**
 * A wind: a bronze pennant flying from a pole, its letter on the wide end. The pole's top and the
 * pennant's hoist start below the corner index, so the pennant is a little narrower than the face.
 */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const bronze = set.accentA
  fillRect(img, 5, 11, 2, 13, shade(set, bronze, 0.3))
  fillRect(img, 5, 11, 1, 13, bronze)
  disc(img, 6, 10.5, 1.3, set.accentB)
  fillRect(img, 3, 24, 6, 2, mix(GRANITE, set.ink, 0.2))
  const p = newLayer()
  paint(p, (px, py) => {
    if (px < 7 || px > 21) return undefined
    const t = (px - 7) / 14
    const mid = 16.34 + Math.sin(t * Math.PI * 1.2) * 1.2
    const half = 6.7 * (1 - t) + 0.5
    return Math.abs(py - mid) <= half ? BRONZE_L : undefined
  })
  paint(p, (_px, _py, x, y) => (p.data[(y * p.w + x) * 4 + 3] && hash(x, y, 5) < 0.18 ? BRONZE_LL : undefined))
  outline(p, BRONZE_D)
  lay(img, p)
  stamp(img, 8, 13, PENNANT_LETTERS[w], { '#': set.ink })
}

/** The red dragon: a big red star, its ten facets beveled light and dark, edged in gold. */
function redStar(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 16.6
  const s = newLayer()
  paint(s, (px, py) => {
    if (!inStar(px, py, cx, cy, 9.2, 3.7)) return undefined
    const a = Math.atan2(py - cy, px - cx) + Math.PI / 2
    const facet = Math.floor((((a / (Math.PI / 5)) % 10) + 10) % 10)
    return facet % 2 === 0 ? tint(set, set.red, 0.25) : shade(set, set.red, 0.15)
  })
  outline(s, mix(set.accentB, set.accentA, 0.5))
  lay(img, s)
}

/** The green dragon: a fir in three tiers, strung with holiday lights, a gold star on top. */
function litTree(img: PixelImage, set: TileSet): void {
  const g = set.green
  const t = newLayer()
  for (const [top, bottom, half] of [
    [9, 14, 4],
    [12, 18, 6],
    [15, 22, 8.5],
  ]) poly(t, [
      [11.5, top],
      [11.5 + half, bottom + 1],
      [11.5 - half, bottom + 1],
    ], g)
  paint(t, (px, _py, x, y) => (t.data[(y * t.w + x) * 4 + 3] && px < 11.5 && hash(x, y, 2) < 0.35 ? tint(set, g, 0.25) : undefined))
  outline(t, shade(set, g, 0.45))
  lay(img, t)
  fillRect(img, 10, 23, 3, 2, set.accentA)
  // the string of lights, swagged across each tier
  let i = 0
  for (const [x0, x1, y] of [
    [9, 14, 13],
    [7, 16, 17],
    [5, 18, 21],
  ])
    for (let x = x0; x <= x1; x += 2) setPixel(img, x, y + (x % 4 === 1 ? 0 : -1), BULBS[i++ % BULBS.length])
  // the star on top
  for (const [dx, dy] of [
    [0, -1],
    [-1, 0],
    [0, 0],
    [1, 0],
    [0, 1],
  ])
    setPixel(img, 11 + dx, 7 + dy, set.accentB)
}

/** Soap: an empty plinth in blue line, the statue gone: a capstone, the block with its plaque, two steps. */
function emptyPlinth(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const box = (x: number, y: number, w: number, h: number) => {
    fillRect(img, x, y, w, 1, b)
    fillRect(img, x, y + h - 1, w, 1, b)
    fillRect(img, x, y, 1, h, b)
    fillRect(img, x + w - 1, y, 1, h, b)
  }
  box(5, 9, 14, 3)
  box(7, 11, 10, 11)
  box(5, 21, 14, 3)
  box(3, 23, 18, 3)
  fillRect(img, 9, 14, 6, 3, tint(set, b, 0.55))
  fillRect(img, 6, 10, 12, 1, tint(set, b, 0.4))
}

export const LENIN_SUITS: SuitArt = {
  dot,
  oneDot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? redStar(img, set) : d === 'DG' ? litTree(img, set) : emptyPlinth(img, set)),
}

/**
 * The bust: bald dome, brows, mustache and goatee, suit and tie, all in brown bronze. 15 wide. The
 * dome's left side is a pixel in at its upper rows, to clear the corner index.
 */
const BUST = [
  '.....LLLLL.....',
  '....LLLvvvv....',
  '....Lvvvvvvv...',
  '....Lvvvvvvvv..',
  '..dvvvvvvvvvvd.',
  '..dvkkvvvvkkvd.',
  '...vwDvvvvwDv..',
  '...vvvvddvvvv..',
  '...vvvvvvvvvv..',
  '...vkkkvvkkkv..',
  '....vvkkkkvv...',
  '.....vvkkvv....',
  '......vkkv.....',
  '..ddddvDDvdddd.',
  '.dddddDtDDddddd',
  'ddddddDtDdddddd',
]

export function leninJoker(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 5, BUST, {
    L: BRONZE_LL,
    v: BRONZE,
    d: BRONZE_D,
    D: BRONZE_K,
    k: BRONZE_K,
    w: mix(BRONZE_LL, WHITE, 0.4),
    t: set.red,
  })
  // a string of lights draped across his chest
  const pts: [number, number][] = []
  for (let x = 4; x <= 18; x++) pts.push([x, Math.round(17 + 1.6 * Math.sin(((x - 4) / 14) * Math.PI))])
  pts.forEach(([x, y], k) => {
    setPixel(img, x, y, set.ink)
    if (k % 3 === 1) setPixel(img, x, y + 1, BULBS[Math.floor(k / 3) % BULBS.length])
  })
  jokerWord(img, set.ink, 21)
}

/**
 * A string-lights flower: five bulbs for petals, each a different color on its socket, the wire
 * running down to a plug. The bulbs hang a row lower than the wire's top, to clear the corner index.
 */
export function leninFlower(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 12.5
  const wire = mix(set.ink, BRONZE_D, 0.3)
  line(img, 11, 14, 11, 20, wire)
  line(img, 11, 17, 15, 19, wire)
  line(img, 15, 19, 16, 22, wire)
  for (let k = 0; k < 5; k++) {
    const a = ((k * 72 - 90) * Math.PI) / 180
    const bulb = newLayer()
    paint(bulb, (px, py) => {
      const dx = px - cx
      const dy = py - cy
      const u = dx * Math.cos(a) + dy * Math.sin(a)
      const v = -dx * Math.sin(a) + dy * Math.cos(a)
      if (u > 2 && u < 3.6 && Math.abs(v) < 1.2) return wire
      return ((u - 6) / 2.9) ** 2 + (v / 1.9) ** 2 <= 1 ? BULBS[k] ?? set.accentB : undefined
    })
    lay(img, bulb)
    setPixel(img, Math.floor(cx + Math.cos(a) * 6.4 - Math.sin(a) * 0.8), Math.floor(cy + Math.sin(a) * 6.4 + Math.cos(a) * 0.8), mix(BULBS[k % 4], WHITE, 0.6))
  }
  disc(img, cx, cy, 2.1, wire)
  disc(img, cx, cy, 1.2, set.accentB)
  fillRect(img, 9, 21, 5, 3, set.ink)
  fillRect(img, 10, 24, 1, 2, set.accentA)
  fillRect(img, 12, 24, 1, 2, set.accentA)
}

/** The back: a granite plinth under a red star edged in gold, on bronze streaked by the rain. */
export function leninBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  for (let y = 2; y <= 26; y++)
    for (let x = 1; x <= 21; x++) {
      const streak = hash(x, Math.floor(y / 5), 41)
      if (streak < 0.12) setPixel(img, x, y, mix(set.back, set.backShade, 0.5))
      else if (streak > 0.93) setPixel(img, x, y, mix(set.back, set.backHighlight, 0.35))
    }
  const granite = set.motif ?? GRANITE
  const p = newLayer()
  fillRect(p, 6, 13, 11, 2, mix(granite, WHITE, 0.25))
  fillRect(p, 7, 15, 9, 7, granite)
  fillRect(p, 5, 22, 13, 4, mix(granite, set.backShade, 0.25))
  fillRect(p, 9, 17, 5, 2, set.accentA)
  lay(art, p)
  const s = newLayer()
  paint(s, (px, py) => (inStar(px, py, BCX, 8.6, 4.6, 1.9) ? (set.motifAlt ?? set.red) : undefined))
  outline(s, set.accentB)
  lay(art, s)
}

/**
 * Bronze patina: soft brown mottling, a few darker rain streaks running down from the top, and a
 * rare fleck of polished bronze showing through.
 */
export function leninTexture(set: TileSet, x: number, y: number, seed: number): Rgb | undefined {
  const streakCol = hash(x, 3, seed + 61) < 0.16
  if (streakCol && y < 6 + hash(x, 9, seed) * 18) return mix(set.face, BRONZE, 0.12)
  if (hash(x, y, seed + 7) < 0.012) return mix(set.face, set.accentA, 0.3)
  const n = noise(x / 3, y / 3, seed + 19)
  if (n < 0.24) return mix(set.face, BRONZE_L, 0.16)
  if (n > 0.8) return mix(set.face, WHITE, 0.4)
  return undefined
}
