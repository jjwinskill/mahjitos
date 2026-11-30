/**
 * Captain Kapow's suits and honors (docs/plan-qol.md, Q9 and Q10): a comic book for a masked
 * rock-and-roll superhero. Halftone newsprint faces, comic-shaded Dots (solid on the shadow side,
 * halftone on the lit side) and a ball zooming in for the 1 Dot, lightning-bolt Bams, a masked bird in a red cape for the 1 Bam, Craks
 * in a yellow POW burst, winds in speech balloons, a flying fist and a guitar amp for the dragons,
 * a blank panel with its caption box for Soap, an electric guitar joker, a pop-art poppy, and a
 * yellow bolt on a halftone purple back. His own emblem, and no bat anywhere.
 */
import { BCX, BCY, disc, inPoly, italic, jokerWord, lay, line, mix, newLayer, outline, paint, poly, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, PipBox, SuitArt, TileSet, Wind } from '../tileSets'

/** The Ben-Day dots' magenta. */
const DOTS = 0xe8508a

const BALLS: Record<number, readonly string[]> = {
  4: ['.cc.', 'c.ck', 'cckk', '.kk.'],
  5: ['.ccc.', 'c.c.c', '.c.ck', 'c.ckk', '.ckk.'],
}

/**
 * A Dot: a comic-shaded ball. The shadow side, bottom right, is solid and inked; the lit side is
 * halftone, the suit's color in a checkerboard; the big ones get a white glint.
 */
const dot: DrawPip = (img, box, c, set) => {
  const ink = shade(set, c, 0.25)
  if (BALLS[box.w]) return stampIn(img, box, BALLS[box.w], { c, k: ink })
  comicBall(img, box.x + box.w / 2, box.y + box.h / 2, box.w / 2, c, ink)
}

function comicBall(img: PixelImage, cx: number, cy: number, r: number, c: Rgb, ink: Rgb): void {
  paint(img, (px, py, x, y) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (d > r + 0.05) return undefined
    if (d > r - 0.95) return dx + dy > 0 ? ink : c
    if (dx + dy > -0.2 * r) return c
    return (x + y) % 2 === 0 ? c : undefined
  })
  setPixel(img, Math.floor(cx - r * 0.45), Math.floor(cy - r * 0.45), WHITE)
}

/** The 1 Dot: one big comic ball zooming in from the left, speed lines trailing. */
function oneDot(img: PixelImage, box: PipBox, set: TileSet): void {
  const b = set.blue
  comicBall(img, box.x + 7.6, box.y + 6.5, 5.3, b, shade(set, b, 0.25))
  for (const [x0, x1, y] of [
    [0, 1, 3],
    [0, 1, 6],
    [0, 1, 9],
  ])
    line(img, box.x + x0, box.y + y, box.x + x1, box.y + y, b)
}

/** A Bam: a lightning bolt, zigzagging down, its left edges lit. */
const bam: DrawPip = (img, box, c, set) => {
  const rows =
    box.h < 7
      ? ['.hc', '.c.', 'hcc', '.c.', 'c..']
      : ['..hc', '.hc.', 'hc..', 'hccc', '..hc', '.hc.', '.c..', 'c...']
  const ox = box.x + Math.floor((box.w - rows[0].length) / 2)
  stamp(img, ox, box.y, rows, { c, h: tint(set, c, 0.45) })
}

/** The 1 Bam: a little bird in a domino mask and a red cape, flying hard to the right. 17 wide. */
const HERO_BIRD = [
  '...........kkk...',
  '..........kgggk..',
  '.........kmmmmgk.',
  '.rrr.....kmwmmgoo',
  'rRRRrr...kggggggk',
  '.rRRRRrrkgggggggk',
  '..rRRRRRkgGGGgggk',
  '...rrRRkggGGGGgk.',
  '.....rrkgGGGGgk..',
  '.......kggggkk...',
  '........kkkk.....',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 3, 10, HERO_BIRD, {
    k: set.ink,
    g: set.green,
    G: tint(set, set.green, 0.45),
    m: set.ink,
    w: WHITE,
    o: set.accentA,
    r: set.accentB,
    R: shade(set, set.accentB, 0.25),
    y: set.accentA,
    '-': mix(set.ink, set.face, 0.45),
  })
}

/**
 * A POW burst: jagged points round the lettering, in edge coordinates. The point that would reach
 * up and left into the corner index is left out (held to the inner radius).
 */
function inBurst(px: number, py: number, cx: number, cy: number, outer: number, inner: number): boolean {
  const pts: [number, number][] = []
  const n = 11
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n + 0.12
    const r = i % 2 === 0 && i !== 20 ? outer * (i % 4 === 0 ? 1 : 0.88) : inner
    pts.push([cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r])
  }
  return inPoly(px, py, pts)
}

/** A Crak: its numeral and 萬 in a POW burst, a solid yellow rim round a halftone middle, heavily outlined. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const b = newLayer()
  paint(b, (px, py) => (inBurst(px, py, 11.5, 16.3, 11.5, 7.6) ? set.accentA : undefined))
  outline(b, set.ink)
  // Ben-Day dots behind the 萬: the burst's yellow lets the paper through between them
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (y >= 14 && inBurst(x + 0.5, y + 0.5, 11.5, 16.3, 9.4, 5.8) && (x % 2 === 1 || y % 2 === 1)) b.data[(y * b.w + x) * 4 + 3] = 0
  lay(img, b)
  // the shared Crak layout: the numeral a row low, over the 萬 without its top ticks
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** Hand-lettered comic capitals, two pixels thick and nine tall, before they lean. */
const COMIC_LETTERS: Record<Wind, readonly string[]> = {
  N: ['##...##', '###..##', '###..##', '####.##', '##.####', '##..###', '##..###', '##...##', '##...##'],
  E: ['######', '######', '##....', '##....', '#####.', '##....', '##....', '######', '######'],
  W: ['##...##', '##...##', '##...##', '##.#.##', '##.#.##', '#######', '###.###', '##...##', '#.....#'],
  S: ['.#####', '######', '##....', '#####.', '.#####', '....##', '....##', '######', '#####.'],
}

/** A wind: its letter, leaning, in a white speech balloon with a tail. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const b = newLayer()
  // the balloon a row lower and a row shallower than it was, to clear the corner index
  paint(b, (px, py) => {
    const inOval = ((px - 11.5) / 9.3) ** 2 + ((py - 15.5) / 6.5) ** 2 <= 1
    const inTail = inPoly(px, py, [
      [7, 19],
      [11, 20],
      [4.5, 25],
    ])
    return inOval || inTail ? WHITE : undefined
  })
  outline(b, set.ink)
  lay(img, b)
  const rows = italic(COMIC_LETTERS[w], 2)
  stamp(img, 12 - Math.ceil(rows[0].length / 2), 11, rows, { '#': set.ink })
}

/** The red dragon: a flying fist in a red glove, punching right, motion lines trailing. */
const FIST = [
  '.....kkkkkkkk...',
  '....krrrkrrrrk..',
  '....krhrkrrrrrk.',
  '.kkkkrrrkrrrrrk.',
  '.kyykrrrrkrrrrk.',
  '.kyykrrrrkrrrrk.',
  '.kyykkkkkkkrrrk.',
  '.kkkkrrrrrrrrk..',
  '.....kkkkkkkk...',
]

function fist(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 12, FIST, { k: set.ink, r: set.red, h: tint(set, set.red, 0.5), y: set.accentA })
  const speed = mix(set.ink, set.face, 0.35)
  for (const [x0, x1, y] of [
    [1, 3, 13],
    [1, 2, 16],
    [1, 3, 19],
  ])
    line(img, x0, y, x1, y, speed)
  // the impact: a little yellow star where the punch lands
  for (const [dx, dy] of [
    [0, -2],
    [-1, -1],
    [1, -1],
    [-2, 0],
    [2, 0],
    [0, 0],
    [-1, 1],
    [1, 1],
    [0, 2],
  ])
    setPixel(img, 19 + dx, 10 + dy, dx === 0 && dy === 0 ? WHITE : set.accentA)
  // a kapow line under it
  line(img, 7, 23, 16, 23, set.red)
  line(img, 9, 25, 14, 25, set.red)
}

/** The green dragon: a guitar amp, green tolex, a handle, knobs along the top and the speaker grille. */
function amp(img: PixelImage, set: TileSet): void {
  const g = set.green
  const dark = shade(set, g, 0.55)
  // the handle a row lower than it was, so its outline clears the corner index
  fillRect(img, 9, 8, 6, 1, set.ink)
  fillRect(img, 8, 9, 1, 1, set.ink)
  fillRect(img, 15, 9, 1, 1, set.ink)
  fillRect(img, 4, 10, 16, 15, g)
  fillRect(img, 4, 10, 16, 1, tint(set, g, 0.4))
  fillRect(img, 5, 11, 14, 2, dark)
  for (const x of [6, 9, 12, 15]) setPixel(img, x, 11, set.accentA)
  setPixel(img, 17, 12, set.red)
  // the grille, with the speaker cone showing through
  fillRect(img, 6, 14, 12, 9, mix(dark, set.ink, 0.3))
  paint(img, (px, py) => {
    const d = Math.hypot(px - 12, py - 18.5)
    if (px < 6 || px > 18 || py < 14 || py > 23) return undefined
    return d > 3.2 && d < 4.2 ? tint(set, g, 0.25) : d < 1.3 ? tint(set, g, 0.25) : undefined
  })
  outline(img, set.ink)
}

/** Soap: a blank comic panel, a heavy blue border with a caption box in the corner. */
function panel(img: PixelImage, set: TileSet): void {
  const b = set.blue
  // its top border at row 9, two rows lower than it was, to clear the corner index
  fillRect(img, 4, 9, 16, 2, b)
  fillRect(img, 4, 24, 16, 2, b)
  fillRect(img, 4, 9, 2, 17, b)
  fillRect(img, 18, 9, 2, 17, b)
  // the caption box, top left inside
  fillRect(img, 6, 11, 8, 4, mix(set.accentA, set.face, 0.55))
  fillRect(img, 6, 15, 8, 1, b)
  fillRect(img, 13, 11, 1, 4, b)
  // a gutter line, as if a second panel ran on
  fillRect(img, 8, 21, 8, 1, tint(set, b, 0.55))
}

export const KAPOW_SUITS: SuitArt = {
  dot,
  oneDot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? fist(img, set) : d === 'DG' ? amp(img, set) : panel(img, set)),
}

/**
 * The joker: an electric guitar on the slant, a red double-cutaway body with a yellow bolt on it,
 * the neck reaching up to the right.
 */
export function kapowJoker(img: PixelImage, set: TileSet): void {
  const ox = 6
  const oy = 16
  const k = Math.SQRT1_2
  // guitar coordinates: u runs along the neck toward the headstock, v across it
  const uv = (px: number, py: number): [number, number] => {
    const dx = px - ox
    const dy = py - oy
    return [dx * k - dy * k, dx * k + dy * k]
  }
  const body = newLayer()
  paint(body, (px, py) => {
    const [u, v] = uv(px, py)
    const lower = ((u - 2.4) / 3.6) ** 2 + (v / 4.4) ** 2 <= 1
    const upper = ((u - 6.4) / 2.6) ** 2 + (v / 3.4) ** 2 <= 1
    const notch = Math.hypot(u - 9.2, v) < 1.8
    return (lower || upper) && !notch ? set.accentB : undefined
  })
  outline(body, set.ink)
  lay(img, body)
  const neck = newLayer()
  paint(neck, (px, py) => {
    const [u, v] = uv(px, py)
    if (u > 6 && u < 16.2 && Math.abs(v) < 0.9) return mix(set.accentA, 0x8a5a32, 0.6)
    if (u >= 16.2 && u < 18.6 && Math.abs(v) < 1.5) return set.ink
    return undefined
  })
  lay(img, neck)
  // pickups, and the bolt on the body
  paint(img, (px, py) => {
    const [u, v] = uv(px, py)
    if (Math.abs(v) < 2 && (Math.abs(u - 4.2) < 0.5 || Math.abs(u - 6.2) < 0.5)) return set.ink
    if (Math.abs(v) < 1.6 && Math.abs(u - 1.6) < 0.45) return WHITE
    return undefined
  })
  stamp(img, 6, 12, ['..y', '.y.', 'yyy', '.y.', 'y..'], { y: set.accentA })
  jokerWord(img, set.ink)
}

/**
 * A pop-art poppy: four red petals in a heavy outline, halftone shading, a black heart and a bud.
 * It stands three rows lower than it did, its petals a little closer in, to clear the corner index.
 */
export function kapowFlower(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 14.5
  line(img, 11, 18, 11, 25, set.green)
  line(img, 12, 23, 16, 20, set.green)
  disc(img, 16.5, 19.5, 1.3, set.green)
  const petals = newLayer()
  for (const [dx, dy] of [
    [-3, -2.2],
    [3, -2.2],
    [-2.8, 2.4],
    [2.8, 2.4],
  ])
    disc(petals, cx + dx * 0.8, cy + dy * 0.8, 3.6, set.red)
  // halftone shading on the petals' lower right
  paint(petals, (px, py, x, y) => {
    if (!petals.data[(y * petals.w + x) * 4 + 3]) return undefined
    return px - cx + (py - cy) > 2.5 && (x + y) % 2 === 0 ? shade(set, set.red, 0.3) : undefined
  })
  outline(petals, set.ink)
  lay(img, petals)
  disc(img, cx, cy, 2, set.ink)
  for (const [x, y] of [
    [10, 14],
    [12, 13],
    [12, 15],
  ])
    setPixel(img, x, y, set.accentA)
}

/** The back: a yellow lightning bolt with a red edge, on purple halftone. */
export function kapowBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  const dots = mix(set.back, set.backHighlight, 0.5)
  for (let y = 2; y <= 26; y++) for (let x = 1; x <= 21; x++) if (y % 2 === 0 && (x + (y % 4 === 0 ? 0 : 1)) % 2 === 0) setPixel(img, x, y, dots)
  const bolt = newLayer()
  poly(bolt, [
    [10, 5],
    [17, 5],
    [13, 12.5],
    [17, 12.5],
    [7, 25],
    [10, 16],
    [6, 16],
  ], set.motif ?? set.accentA)
  outline(bolt, set.motifAlt ?? set.red)
  lay(art, bolt)
  setPixel(art, Math.floor(BCX), Math.floor(BCY) - 8, WHITE)
}

/**
 * Newsprint with Ben-Day dots: faint magenta dots on a staggered grid, a little denser toward the
 * bottom right, as a comic's color fills print.
 */
export function kapowTexture(set: TileSet, x: number, y: number, _seed: number): Rgb | undefined {
  if (y % 3 !== 0) return undefined
  const offset = (y / 3) % 2 === 0 ? 0 : 2
  if ((x + offset) % 4 !== 0) return undefined
  return mix(set.face, DOTS, x + y > 26 ? 0.24 : 0.15)
}
