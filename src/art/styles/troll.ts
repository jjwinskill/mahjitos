/**
 * The Troll's suits, honors, joker, flower, back and face (docs/plan-qol.md, Q9 and Q10): the troll
 * under the bridge. Granite faces flecked and cracked, with moss creeping up from the bottom.
 * Cobblestone Dots with a tuft of moss and a mossy boulder for the 1 Dot, lattice-girder Bams, a
 * billy goat trip-trapping over a plank bridge for the 1 Bam, Craks carved in a mossy stone, winds
 * carved in boulders, a toadstool and a cushion of moss for the dragons, a girder arch for Soap,
 * the troll squeezed in under the bridge for the joker (the Fremont Troll's hubcap eye and stringy
 * hair, a tiny tile in his fist), an edelweiss, and a riveted bridge girder streaked with grime on
 * the back.
 */
import { BCX, disc, ellipse, hash, inPoly, jokerWord, lay, mix, newLayer, noise, outline, paint, shade, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, PipBox, SuitArt, TileSet, Wind } from '../tileSets'

/** A stone color: the suit's color worn toward granite gray. */
const stoneOf = (set: TileSet, c: Rgb) => mix(c, set.accentB, 0.18)

/**
 * A Dot: a cobblestone, squarish with chipped corners, lit from the top left, a crack across its
 * lower right and a tuft of moss on its top. The 1 Dot is a big mossy boulder.
 */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w === 13) return boulder(img, box, c, set)
  const base = stoneOf(set, c)
  const hi = tint(set, base, 0.4)
  const lo = shade(set, base, 0.35)
  const moss = set.accentA
  const n = box.w
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      // chip the top right and bottom left corners, round the other two
      const corner = (x === n - 1 && y === 0) || (x === 0 && y === n - 1) || (n > 4 && ((x === 0 && y === 0) || (x === n - 1 && y === n - 1)))
      if (corner) continue
      let col = base
      if (x === 0 || y === 0) col = hi
      if (x === n - 1 || y === n - 1) col = lo
      setPixel(img, box.x + x, box.y + y, col)
    }
  // the crack, and the moss
  if (n >= 5) {
    setPixel(img, box.x + n - 2, box.y + n - 3, lo)
    setPixel(img, box.x + n - 3, box.y + n - 2, lo)
  }
  setPixel(img, box.x + 1, box.y, moss)
  if (n >= 5) setPixel(img, box.x + 2, box.y, moss)
  if (n === 7) {
    setPixel(img, box.x + 3, box.y, moss)
    setPixel(img, box.x + 1, box.y + 1, moss)
    setPixel(img, box.x + 2, box.y + 1, tint(set, moss, 0.3))
  }
}

/**
 * The 1 Dot: a holed stone (the folk tales' troll stone, for seeing what hides), blue-gray, worn
 * through off center, with a cap of moss.
 */
function boulder(img: PixelImage, box: PipBox, c: Rgb, set: TileSet): void {
  const base = mix(c, set.accentB, 0.3)
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  const hx = cx + 0.6
  const hy = cy + 0.8
  paint(img, (px, py) => {
    const d = Math.hypot(px - cx, py - cy)
    const h = Math.hypot(px - hx, py - hy)
    if (d > 6.4 || h < 2.7) return undefined
    const mossLine = box.y + 2.4 + (Math.floor(px) % 3 === 1 ? 1 : 0)
    if (py < mossLine) return py < box.y + 1.4 ? tint(set, set.accentA, 0.3) : set.accentA
    // the hole's worn rim: shadowed above, lit below
    if (h < 3.7) return py < hy ? shade(set, base, 0.4) : tint(set, base, 0.3)
    if (px - cx + py - cy > 5.5) return shade(set, base, 0.3)
    if (px - cx + py - cy < -4.5) return tint(set, base, 0.35)
    return base
  })
}

/**
 * A Bam: a cairn, stones stacked one on another, each set a little off the one below, a tuft of
 * moss on top. The short ones stack three stones.
 */
const bam: DrawPip = (img, box, c, set) => {
  const rows =
    box.h < 7 ? ['.hm', '.cs', 'hcc', 'ccs', 'css'] : ['.mh.', '.cs.', 'hcc.', 'ccs.', '.hcc', '.css', 'hccc', 'csss']
  const base = stoneOf(set, c)
  stamp(img, box.x + Math.floor((box.w - rows[0].length) / 2), box.y, rows, {
    c: base,
    h: tint(set, base, 0.35),
    s: shade(set, base, 0.35),
    m: set.accentA,
  })
}

/** The 1 Bam: a billy goat trip-trapping over a plank bridge. Body, horns and beard; outlined. */
const GOAT = [
  '...........hh..',
  '..........h..h.',
  '..........h....',
  '.........wwww..',
  '.........wwwww.',
  '.........wwwwww',
  '..w......wwww..',
  '..wwwwwwwwwww..',
  '..wwwwwwwwwwb..',
  '..wwwwwwwwwwb..',
  '...wwwwwwwww...',
  '...w.w...w.w...',
  '...w.w...w.w...',
]

function oneBam(img: PixelImage, set: TileSet): void {
  const fur = mix(set.face, set.accentB, 0.25)
  const edgeC = mix(set.ink, set.accentB, 0.3)
  const g = newLayer()
  stamp(g, 4, 7, GOAT, { w: fur, h: mix(set.accentB, set.ink, 0.35), b: tint(set, set.accentB, 0.2) })
  outline(g, edgeC)
  lay(img, g)
  setPixel(img, 15, 11, set.ink)
  // the bridge: green mossy planks with their seams, two posts under
  const plank = set.green
  fillRect(img, 2, 21, 20, 2, plank)
  fillRect(img, 2, 21, 20, 1, tint(set, plank, 0.3))
  for (let x = 4; x < 22; x += 4) setPixel(img, x, 22, shade(set, plank, 0.4))
  fillRect(img, 4, 23, 2, 3, shade(set, plank, 0.25))
  fillRect(img, 17, 23, 2, 3, shade(set, plank, 0.25))
}

/** A stone's 13 x 10 萬, its strokes square-cut like a chisel's. */
const WAN_CHISEL = [
  '...#.....#...',
  '#############',
  '...#.....#...',
  '.###########.',
  '.#....#....#.',
  '.###########.',
  '..#########..',
  '.#...#.#...#.',
  '.#..#####..#.',
  '.#........##.',
]

/** A rough stone: true inside its outline, an irregular rounded box from (x0, y0) to (x1, y1). */
function inStone(px: number, py: number, x0: number, y0: number, x1: number, y1: number, seed: number): boolean {
  const pts: [number, number][] = []
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2
    const r = 0.86 + 0.14 * hash(k, seed, 7)
    const ex = Math.cos(a)
    const ey = Math.sin(a)
    // a squarish superellipse, so the stone stays a block
    const s = 1 / Math.max(Math.abs(ex), Math.abs(ey)) ** 0.55
    pts.push([cx + ((x1 - x0) / 2) * ex * s * r * 0.9, cy + ((y1 - y0) / 2) * ey * s * r * 0.9])
  }
  return inPoly(px, py, pts)
}

/** Lays a stone block, shaded on its lower right and with moss on its top. */
function stoneBlock(img: PixelImage, set: TileSet, x0: number, y0: number, x1: number, y1: number, seed: number, moss = 0.75): void {
  const fill = mix(set.face, set.accentB, 0.3)
  const l = newLayer()
  paint(l, (px, py) => {
    if (!inStone(px, py, x0, y0, x1, y1, seed)) return undefined
    if (!inStone(px - 1.2, py - 1.2, x0, y0, x1, y1, seed)) return mix(set.face, set.accentB, 0.55)
    return hash(Math.floor(px), Math.floor(py), seed) < 0.08 ? mix(fill, set.accentB, 0.4) : fill
  })
  outline(l, mix(set.accentB, set.ink, 0.45))
  // moss over the top edge
  for (let y = 0; y < l.h; y++)
    for (let x = 0; x < l.w; x++) {
      const top = l.data[(y * l.w + x) * 4 + 3] && !l.data[((y - 1) * l.w + x) * 4 + 3]
      if (top && hash(x, seed, 19) < moss) {
        setPixel(l, x, y, set.accentA)
        if (hash(x, seed, 23) < 0.4) setPixel(l, x, y + 1, set.accentA)
        if (hash(x, seed, 29) < 0.25) setPixel(l, x, y + 2, tint(set, set.accentA, 0.25))
      }
    }
  lay(img, l)
}

/** A Crak: its numeral above, its 萬 carved in red into a mossy stone. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  // the numeral a row lower and the stone two lower and a row shorter, both clear of the corner
  // index; the 萬 drops its top ticks to fit
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stoneBlock(img, set, 3, 15, 20, 26.4, 5, 0.3)
  stamp(img, 6, 17, WAN_CHISEL.slice(1), { '#': set.red })
}

/** Blocky 7 x 9 letters, chiseled into the boulders. */
const CARVED: Record<Wind, readonly string[]> = {
  N: ['##...##', '###..##', '###..##', '##.#.##', '##.#.##', '##..###', '##..###', '##...##', '##...##'],
  E: ['#######', '##.....', '##.....', '######.', '######.', '##.....', '##.....', '#######', '#######'],
  W: ['##...##', '##...##', '##...##', '##.#.##', '##.#.##', '#######', '###.###', '##...##', '#.....#'],
  S: ['.######', '##.....', '##.....', '.#####.', '..#####', '.....##', '.....##', '######.', '#####..'],
}

/** A wind: a mossy boulder with its letter chiseled in. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  stoneBlock(img, set, 3, 9, 20, 24, 11 + 'NEWS'.indexOf(w))
  stamp(img, 8, 13, CARVED[w], { '#': set.ink })
  CARVED[w].forEach((row, dy) =>
    [...row].forEach((ch, dx) => {
      if (ch === '#' && CARVED[w][dy + 1]?.[dx] !== '#') setPixel(img, 8 + dx, 14 + dy, mix(set.face, WHITE, 0.45))
    }),
  )
}

/**
 * The red dragon: a toadstool, a spotted red cap on a pale stem, moss round its foot. The cap sits
 * a row low and a pixel narrow each side, to clear the corner index.
 */
function toadstool(img: PixelImage, set: TileSet): void {
  const r = set.red
  const cap = newLayer()
  paint(cap, (px, py) => {
    const dx = (px - 11.5) / 8
    const dy = (py - 16) / 7.5
    if (py > 16.5 || dx * dx + dy * dy > 1) return undefined
    return dx < -0.4 && dy < -0.3 ? tint(set, r, 0.3) : py > 15 ? shade(set, r, 0.25) : r
  })
  outline(cap, shade(set, r, 0.5))
  lay(img, cap)
  for (const [x, y, s] of [
    [8, 11, 1],
    [13, 10, 1.4],
    [17, 13, 1],
    [6, 14, 0.8],
    [11, 14, 0.9],
  ])
    disc(img, x + 0.5, y + 0.5, s, WHITE)
  // gills and stem
  fillRect(img, 4, 17, 16, 1, mix(set.face, r, 0.25))
  const stem = mix(set.face, set.accentB, 0.15)
  const s = newLayer()
  fillRect(s, 9, 18, 6, 5, stem)
  fillRect(s, 8, 21, 8, 2, stem)
  outline(s, mix(set.accentB, set.ink, 0.4))
  lay(img, s)
  fillRect(img, 14, 18, 1, 5, mix(stem, set.accentB, 0.35))
  for (let x = 4; x <= 19; x++) if (hash(x, 1, 31) < 0.7) setPixel(img, x, 24 - (hash(x, 2, 37) < 0.4 ? 1 : 0), set.accentA)
  fillRect(img, 6, 24, 12, 1, set.accentA)
}

/** The green dragon: a cushion of moss, a mound of tufts with spore stalks standing up out of it. */
function mossCushion(img: PixelImage, set: TileSet): void {
  const g = set.green
  const l = newLayer()
  paint(l, (px, py) => {
    const dx = (px - 11.5) / 9.5
    const dy = (py - 24) / 9
    if (py > 24.5 || dx * dx + dy * dy > 1) return undefined
    const n = noise(px / 1.6, py / 1.6, 5)
    return n > 0.62 ? tint(set, g, 0.35) : n < 0.3 ? shade(set, g, 0.3) : g
  })
  outline(l, shade(set, g, 0.5))
  lay(img, l)
  // spore stalks with their capsules
  for (const [x, top] of [
    [6, 11],
    [9, 8],
    [12, 9],
    [15, 7],
    [18, 12],
  ]) {
    for (let y = top + 2; y < 17; y++) setPixel(img, x, y, mix(set.accentA, set.red, 0.3))
    fillRect(img, x, top, 1, 2, shade(set, set.accentA, 0.35))
    setPixel(img, x + 1, top, shade(set, set.accentA, 0.35))
  }
}

/** Soap: a girder arch in blue, a frame on two piers with the bracing in its spandrels. */
function girderArch(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const l = newLayer()
  fillRect(l, 3, 9, 18, 2, b)
  fillRect(l, 3, 9, 2, 17, b)
  fillRect(l, 19, 9, 2, 17, b)
  fillRect(l, 3, 24, 18, 2, b)
  // the arch, springing from the piers
  paint(l, (px, py) => {
    const dx = (px - 12) / 7.2
    const dy = (py - 22) / 9.5
    const d = dx * dx + dy * dy
    return py < 22 && d <= 1 && d >= 0.72 ? b : undefined
  })
  // bracing between the arch and the top chord
  for (const x of [7, 12, 16]) for (let y = 11; y <= 13 + (x === 12 ? -1 : 1); y++) setPixel(l, x, y, b)
  lay(img, l)
  for (const [x, y] of [
    [4, 10],
    [19, 10],
    [4, 24],
    [19, 24],
  ])
    setPixel(img, x, y, tint(set, b, 0.55))
}

export const TROLL_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? toadstool(img, set) : d === 'DG' ? mossCushion(img, set) : girderArch(img, set)),
}

/**
 * The troll's face, in tribute to the Fremont Troll's: gray concrete under long stringy hair, a chrome
 * hubcap for one eye, the other small and beady under a lock of hair, a big bulbous nose and a
 * grumpy mouth. 16 wide; the hair slopes away at the top left to clear the corner index.
 */
const TROLL_FACE = [
  '....kkkkkkkk....',
  '....kHGLHGLHkk..',
  '....kLHGLHGLHGk.',
  '...kkHkkHkkLHGHk',
  '..khhhhhhhhLHGLk',
  '.kHSkkkSSSSGLHGk',
  'kGLkCCcksspHLGHk',
  'kHGkCucksnnsSHLk',
  'kLHkccckhnnNSGHk',
  'kGLskkksnnNNSLGk',
  'kHGssssssNNsSHLk',
  'kLHsskkkkkksSGHk',
  'kGLsksssssskSLGk',
  'kHGkSSSSSSSSkHLk',
  'kLHGkkkkkkkkHGLk',
]

/** A tiny Mah Jongg tile in his fist, a red mark on it for the Red Dragon. */
const TINY_TILE = ['kkkkk', 'kfffk', 'kfrfk', 'kfffk', 'kjjjk', 'kkkkk']

/**
 * The joker: the troll squeezed in under the bridge, the Fremont Troll's hubcap eye and stringy
 * hair, clutching a tiny tile where the sculpture clutches a car.
 */
export function trollJoker(img: PixelImage, set: TileSet): void {
  const stone = mix(set.face, set.accentB, 0.35)
  const edge = mix(set.accentB, set.ink, 0.55)
  stamp(img, 4, 6, TROLL_FACE, {
    k: edge,
    s: stone,
    S: shade(set, stone, 0.3),
    h: tint(set, stone, 0.5),
    H: mix(stone, set.ink, 0.45),
    L: mix(stone, set.ink, 0.25),
    G: mix(stone, set.ink, 0.62),
    C: WHITE,
    c: 0xd2d9e0,
    u: 0x5f6874,
    p: set.ink,
    n: shade(set, stone, 0.15),
    N: shade(set, stone, 0.45),
  })
  // the tiny tile, his knobbly fingers curled round it
  stamp(img, 16, 14, TINY_TILE, { k: edge, f: 0xfff6e3, r: set.red, j: 0x4cc6b2 })
  stamp(img, 19, 15, ['kk', 'sk', 'kk', 'sk', 'kk'], { k: edge, s: stone })
  // the bridge overhead, slanting down to the left: a steel girder with stiffeners
  const steel = mix(set.motif ?? 0x8393a0, set.ink, 0.35)
  for (let x = 8; x <= 21; x++) {
    const top = x < 13 ? 2 : 1
    fillRect(img, x, top, 1, 2, steel)
    setPixel(img, x, top, tint(set, steel, 0.35))
    if (x % 4 === 1) setPixel(img, x, top + 1, tint(set, steel, 0.25))
    setPixel(img, x, top + 2, edge)
  }
  jokerWord(img, set.ink, 21)
}

/**
 * The flower: an edelweiss off a rock, woolly white bracts round a cluster of yellow-green buds. The
 * star sits low enough to clear the corner index, the leaves a row lower under it.
 */
export function trollFlower(img: PixelImage, set: TileSet): void {
  const wool = 0xf4f5ee
  const cx = 11.5
  const cy = 14.5
  // stem and two gray-green leaves
  const leafC = mix(set.accentA, set.accentB, 0.45)
  for (let y = 18; y <= 24; y++) setPixel(img, 11, y, leafC)
  const leaves = newLayer()
  ellipse(leaves, 8.2, 22, 3, 1.1, leafC, -25)
  ellipse(leaves, 14.8, 21, 3, 1.1, leafC, 25)
  outline(leaves, shade(set, leafC, 0.45))
  lay(img, leaves)
  // the star of bracts
  const star = newLayer()
  for (let k = 0; k < 7; k++) {
    const a = ((k * 360) / 7 - 90) * (Math.PI / 180)
    ellipse(star, cx + Math.cos(a) * 3.8, cy + Math.sin(a) * 3.8, 3, 1.3, wool, (k * 360) / 7 - 90)
  }
  disc(star, cx, cy, 2.6, wool)
  outline(star, mix(set.accentB, set.ink, 0.25))
  lay(img, star)
  for (const [dx, dy] of [
    [0, 0],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
    [0, -2],
  ])
    setPixel(img, Math.floor(cx) + dx, Math.floor(cy) + dy, (dx + dy) % 2 ? 0xc8d24a : 0xa8b83a)
  // a rock at its foot
  const rock = newLayer()
  ellipse(rock, 11.5, 25, 6, 1.8, mix(set.face, set.accentB, 0.45))
  lay(img, rock)
}

/**
 * The back: a riveted bridge girder, a Warren truss between two chords (y 8-20, symmetric about the
 * middle column), on a weathered back with grime run down from its bottom chord.
 */
export function trollBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  const steel = set.motif ?? 0x8393a0
  // weathering on the back itself: concrete-gray flecks, and grime streaks below the girder
  for (let y = 2; y <= 26; y++)
    for (let x = 1; x <= 21; x++) {
      const n = noise(x / 2.5, y / 2.5, 17)
      if (n > 0.7) setPixel(img, x, y, mix(set.back, set.accentB, 0.3))
      if (y >= 21 && y <= 24 && hash(Math.abs(x - 11), 3, 43) < 0.4 && y - 21 < 1 + hash(Math.abs(x - 11), 5, 47) * 3.5)
        setPixel(img, x, y, mix(set.back, set.ink, 0.3))
    }
  paint(art, (px, py) => {
    const ax = Math.abs(px - BCX)
    if (py < 8 || py > 21) return undefined
    if (py < 10 || py > 19) return py < 9 || py > 20 ? tint(set, steel, 0.25) : steel
    // the bracing: a zigzag with nodes every 5 columns out from the middle
    const t = (py - 10) / 9
    const phase = ax % 10
    const target = phase < 5 ? t * 5 : 10 - t * 5
    return Math.abs(phase - target) < 0.95 ? shade(set, steel, 0.15) : undefined
  })
  // rivets along both chords
  for (let k = 0; k <= 4; k++)
    for (const s of [-1, 1]) {
      const x = Math.floor(BCX + s * k * 5)
      if (x < 1 || x > 21) continue
      setPixel(art, x, 9, WHITE)
      setPixel(art, x, 19, WHITE)
    }
}

/** The face material: granite, flecked and finely cracked, with moss creeping in from the bottom. */
export function trollTexture(set: TileSet, x: number, y: number, seed: number): Rgb | undefined {
  const { face, faceShade } = set
  const n = noise(x / 3, y / 3, seed + 11)
  if (y > 16 && n > 0.66 + (25 - y) * 0.012) return mix(face, set.accentA, 0.22)
  if (Math.abs(noise(x / 5, y / 5, seed + 2) - 0.5) < 0.025) return mix(face, set.outline, 0.16)
  const h = hash(x, y, seed + 5)
  if (h < 0.07) return mix(face, faceShade, 0.75)
  if (h > 0.965) return mix(face, WHITE, 0.6)
  return undefined
}
