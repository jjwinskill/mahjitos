/**
 * The Bigfoot's suits, honors, joker, flower, back and face (docs/plan-qol.md, Q9 and Q10): a
 * bright, flat mural painted on a brick wall, the way the portrait is drawn, with no outlines and
 * shadows in plum instead of gray. Bullseye Dots and a big sunburst target for the 1 Dot,
 * paintbrush Bams dipped in their suit's color, a raven on a pine bough for the 1 Bam, Craks under
 * a teal banner with a plum drop shadow on the 萬, mural letters for the winds, a striped sunset
 * and three pines for the dragons, a camera viewfinder for Soap (he's hard to catch on film), the
 * sasquatch striding out for the joker, fireweed, and a big footprint between two pines on a plum
 * back.
 */
import { BCX, disc, ellipse, hash, inPoly, jokerWord, lay, mix, newLayer, paint, poly } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

/** The mural's shadow color: plum, as in the portrait. Shadows lean toward it rather than toward black. */
const PLUM = 0x6c2f52
/** A warm cream the mural's light leans toward. */
const CREAM = 0xfff8e6

const shadowOf = (c: Rgb) => mix(c, PLUM, 0.45)
const lightOf = (c: Rgb) => mix(c, CREAM, 0.5)

const BULLSEYES: Record<number, readonly string[]> = {
  4: ['.cc.', 'cllc', 'cllc', '.cc.'],
  5: ['.ccc.', 'clllc', 'clclc', 'clllc', '.ccc.'],
  7: ['..ccc..', '.clllc.', 'clcccls', 'clcccls', 'clcccls', '.sllls.', '..sss..'],
}

/** A Dot: a flat mural bullseye, a ring and a heart of the suit's color around a pale band, its shadow side plum. */
const dot: DrawPip = (img, box, c) => {
  if (box.w === 13) {
    // the 1 Dot: a sunburst, twelve flat rays round a target of blue and cream with an orange heart
    const cx = box.x + 6.5
    const cy = box.y + 6.5
    paint(img, (px, py) => {
      const dx = px - cx
      const dy = py - cy
      const d = Math.hypot(dx, dy)
      const shadowSide = dx + dy > 2.5
      if (d > 4.6) {
        const a = Math.atan2(dy, dx) / ((2 * Math.PI) / 12)
        const off = Math.abs(a - Math.round(a))
        return d <= 6.6 && off < 0.22 * (1 - (d - 4.6) / 2.2) + 0.06 ? (shadowSide ? shadowOf(c) : c) : undefined
      }
      if (d > 3.6) return shadowSide ? shadowOf(c) : c
      if (d > 2.5) return lightOf(c)
      if (d > 1.5) return shadowSide ? shadowOf(c) : c
      return 0xf4a03a
    })
    return
  }
  const rows = BULLSEYES[box.w]
  const x = box.x + Math.floor((box.w - rows[0].length) / 2)
  stamp(img, x, box.y + Math.floor((box.h - rows.length) / 2), rows, { c, l: lightOf(c), s: shadowOf(c) })
}

/** A Bam: a paintbrush, its bristles loaded with the suit's color over a metal ferrule and a handle in its shadow. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', 'ccl', 'mmm', '.h.', '.h.'] : ['.c.', 'ccl', 'ccl', 'ccl', 'mmm', '.h.', '.h.', '.h.']
  stamp(img, box.x + (box.w > 3 ? 1 : 0), box.y, rows, {
    c,
    l: lightOf(c),
    m: mix(set.faceShade, PLUM, 0.35),
    h: shadowOf(c),
  })
}

/** The 1 Bam: a raven on a pine bough, flat black-plum with a teal sheen on its wing. 16 wide, 16 tall. */
const RAVEN = [
  '.....kkkk.......',
  '....kkkkkk......',
  '...kykkkkkk.....',
  'bbbkkkkkkkk.....',
  '.bbkkkkkkkkk....',
  '....kkkttkkkk...',
  '....kkttttkkkk..',
  '....kktttttkkkk.',
  '.....kkttttKKKKk',
  '......kkkkKKKKKk',
  '.......kkkKK.KKK',
  '........bb....KK',
  'gGg.gGg.gGbgGg.g',
  'wwwwwwwwwwwwwwww',
  '.gGg.gGg.gGg.gGg',
  '..g...g...g...g.',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 8, RAVEN, {
    k: mix(set.ink, set.blue, 0.2),
    K: mix(PLUM, set.ink, 0.35),
    t: mix(set.accentB, set.blue, 0.35),
    y: set.accentA,
    b: mix(set.ink, PLUM, 0.3),
    g: set.green,
    G: lightOf(set.green),
    w: mix(0x8e3b52, set.ink, 0.15),
  })
}

/** The mural's 萬, 13 x 10, blocky enough to paint with a wide brush. */
const WAN_MURAL = [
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

/** A Crak: its numeral on a teal banner with swallowtail ends, its 萬 below with a plum drop shadow. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const band = set.accentB
  const fold = shadowOf(band)
  // the banner's tails, folded behind it, then the banner, low enough to clear the corner index;
  // the 萬 drops its top ticks to make room
  poly(img, [
    [2, 11],
    [6, 11],
    [6, 16],
    [2, 16],
    [3.6, 13.5],
  ], fold)
  poly(img, [
    [22, 11],
    [17, 11],
    [17, 16],
    [22, 16],
    [20.4, 13.5],
  ], fold)
  fillRect(img, 4, 9, 15, 7, band)
  fillRect(img, 4, 9, 15, 1, lightOf(band))
  stamp(img, 6, 10, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 6, 18, WAN_MURAL.slice(1), { '#': shadowOf(set.red) })
  stamp(img, 5, 17, WAN_MURAL.slice(1), { '#': set.red })
}

/** Round-shouldered mural letters, 9 x 11. */
const MURAL: Record<Wind, readonly string[]> = {
  N: ['##.....##', '###....##', '####...##', '##.##..##', '##..##.##', '##...####', '##....###', '##.....##', '##.....##', '##.....##', '##.....##'],
  E: ['.########', '#########', '###......', '##.......', '#######..', '#######..', '##.......', '###......', '#########', '.########', '.........'],
  W: ['##.....##', '##.....##', '##.....##', '##..#..##', '##.###.##', '#########', '####.####', '###...###', '.#.....#.', '.........', '.........'],
  S: ['..######.', '.########', '###......', '###......', '.#######.', '..#######', '......###', '......###', '########.', '.######..', '.........'],
}

/** A wind: a mural letter in plum-black with a teal shadow thrown down and to the right. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = MURAL[w]
  stamp(img, 8, 11, rows, { '#': set.accentB })
  stamp(img, 6, 9, rows, { '#': set.ink })
}

/** The red dragon: a striped sunset, a red sun sinking behind plum mountains. */
function sunset(img: PixelImage, set: TileSet): void {
  const r = set.red
  paint(img, (px, py) => {
    const d = Math.hypot(px - 11.5, py - 16)
    if (d > 8.2 || py > 20) return undefined
    // stripes across the lower half, thinning toward the horizon
    const y = Math.floor(py)
    if (y >= 16 && (y === 17 || y === 19)) return undefined
    return py < 11 ? mix(r, set.accentA, 0.55) : py < 14 ? mix(r, set.accentA, 0.25) : r
  })
  poly(img, [
    [2, 25.5],
    [2, 21],
    [7, 16],
    [10, 19],
    [14, 14.5],
    [21.5, 22],
    [21.5, 25.5],
  ], PLUM)
  poly(img, [
    [14, 14.5],
    [16, 16.5],
    [15, 18],
    [13.5, 17],
    [12, 17],
  ], lightOf(PLUM))
}

/** The green dragon: three flat mural pines, lit teal on one side and shadowed plum on the other. */
function pines(img: PixelImage, set: TileSet): void {
  const tree = (cx: number, top: number, h: number, w: number) => {
    const tiers = 3
    for (let k = 0; k < tiers; k++) {
      const t0 = top + (k * h) / (tiers + 0.6)
      const t1 = t0 + h / tiers + 1
      const half = w * (0.5 + 0.25 * k)
      poly(img, [
        [cx, t0],
        [cx + half, t1],
        [cx, t1],
      ], shadowOf(set.green))
      poly(img, [
        [cx, t0],
        [cx, t1],
        [cx - half, t1],
      ], set.green)
      poly(img, [
        [cx, t0 + 1],
        [cx - 1.2, t0 + 3],
        [cx - half * 0.55, t1 - 0.5],
        [cx - half * 0.35, t1 - 0.5],
      ], mix(set.green, set.accentB, 0.55))
    }
    fillRect(img, Math.floor(cx) - 1, top + h + 1, 2, 2, mix(0x8e3b52, set.ink, 0.15))
  }
  tree(6, 12, 9, 4)
  tree(17.5, 12, 9, 4)
  tree(12, 7, 14, 5.4)
}

/** Soap: a camera's viewfinder, four blue corner brackets round an empty frame and a crosshair. */
function viewfinder(img: PixelImage, set: TileSet): void {
  const b = set.blue
  for (const [x, y, dx, dy] of [
    [4, 9, 1, 1],
    [19, 9, -1, 1],
    [4, 25, 1, -1],
    [19, 25, -1, -1],
  ]) {
    for (let k = 0; k < 5; k++) {
      setPixel(img, x + dx * k, y, b)
      setPixel(img, x + dx * k, y + dy, b)
      setPixel(img, x, y + dy * k, b)
      setPixel(img, x + dx, y + dy * k, b)
    }
  }
  fillRect(img, 11, 14, 2, 7, b)
  fillRect(img, 8, 16, 8, 2, b)
  fillRect(img, 11, 16, 2, 2, lightOf(b))
}

export const BIGFOOT_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? sunset(img, set) : d === 'DG' ? pines(img, set) : viewfinder(img, set)),
}

/** The sasquatch striding to the right, mid-step, one arm swinging forward. 14 wide, 15 tall. */
const SASQUATCH = [
  '......fff.....',
  '.....fffff....',
  '.....fLLfK....',
  '.....fLeLK....',
  '.....ffLfK....',
  '...ffffffffK..',
  '..fffffffffKK.',
  '.ff.ffffffKKKK',
  '.f..ffffffK.KK',
  'ff..ffffffK..K',
  '....fffffKK...',
  '....ff...KK...',
  '...ff.....KK..',
  '..ff.......KK.',
  '.fff.......KKK',
]

/** The joker: the sasquatch himself, striding out between two pines, in flat mural browns. */
export function bigfootJoker(img: PixelImage, set: TileSet): void {
  // (the pines' tips start at row 9, below the corner index)
  for (const x of [3, 19]) {
    poly(img, [
      [x + 0.5, 8.5],
      [x + 3, 17],
      [x - 2, 17],
    ], x < 10 ? set.green : shadowOf(set.green))
    fillRect(img, x, 17, 1, 2, mix(0x8e3b52, set.ink, 0.15))
  }
  stamp(img, 5, 4, SASQUATCH, { f: 0xa95a34, K: mix(0xa95a34, PLUM, 0.6), L: 0xf4bf8a, e: set.ink })
  jokerWord(img, set.ink)
}

/** The flower: fireweed, a tall spike of four-petaled magenta flowers opening from the bottom up. */
export function bigfootFlower(img: PixelImage, set: TileSet): void {
  const petal = 0xe0408a
  const stem = mix(set.green, 0x8e3b52, 0.25)
  fillRect(img, 11, 6, 1, 20, stem)
  for (const [x, y, deg] of [
    [11, 21, 210],
    [12, 18, -30],
  ]) {
    const l = newLayer()
    ellipse(l, x + Math.cos((deg * Math.PI) / 180) * 3, y + Math.sin((deg * Math.PI) / 180) * 1.5, 3.4, 1.1, set.green, deg)
    lay(img, l)
  }
  // buds at the tip, flowers below, bigger as they go down
  for (const [y, s] of [
    [6, 0],
    [8, 0],
    [10, 1],
    [13, 1],
    [16, 2],
  ]) {
    if (s === 0) {
      setPixel(img, 10, y, shadowOf(petal))
      setPixel(img, 12, y + 1, shadowOf(petal))
      continue
    }
    for (const side of [-1, 1]) {
      const cx = 11.5 + side * (2 + s)
      disc(img, cx - 1, y + 0.5, 0.9 + s * 0.35, petal)
      disc(img, cx + 1, y + 0.5, 0.9 + s * 0.35, petal)
      disc(img, cx, y + 1.5, 0.9 + s * 0.35, shadowOf(petal))
      setPixel(img, Math.floor(cx), y, CREAM)
    }
  }
}

/**
 * The back: a big bare footprint in peach, dead center (y 7-21), between two teal pines that mark
 * the back's full width.
 */
export function bigfootBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  // brushy mural streaks on the back itself
  for (let y = 2; y <= 26; y++)
    for (let x = 1; x <= 21; x++) if ((x + y * 3) % 11 === 0 && hash(x, y, 3) < 0.6) setPixel(img, x, y, mix(set.back, set.backHighlight, 0.3))
  const pine = set.motifAlt ?? set.accentB
  for (const s of [-1, 1]) {
    const cx = BCX + s * 8.5
    paint(art, (px, py) => {
      if (py < 10 || py > 20) return undefined
      const half = 0.6 + ((py - 10) % 4) * 0.45 + Math.floor((py - 10) / 4) * 0.35
      return Math.abs(px - cx) <= half + 0.01 ? (s < 0 ? pine : shadowOf(pine)) : undefined
    })
    fillRect(art, Math.floor(cx), 21, 1, 1, mix(0x8e3b52, set.ink, 0.15))
  }
  const foot = set.motif ?? 0xffc58a
  const heelAndBall = (px: number, py: number) =>
    ((px - BCX - 0.3) / 4.2) ** 2 + ((py - 13.5) / 2.8) ** 2 <= 1 ||
    ((px - BCX + 0.5) / 2.8) ** 2 + ((py - 19.2) / 2.6) ** 2 <= 1 ||
    inPoly(px, py, [
      [BCX - 3.6, 14],
      [BCX + 3.9, 14],
      [BCX + 2.1, 18.5],
      [BCX - 3.2, 18.5],
    ])
  paint(art, (px, py) => (heelAndBall(px, py) ? (px > BCX + 1.2 && py > 12 ? shadowOf(foot) : foot) : undefined))
  for (const [dx, dy, r] of [
    [-2.6, 8.8, 1.75],
    [0.6, 8.3, 1.3],
    [2.9, 9, 1.1],
    [4.5, 10.3, 0.95],
    [5.4, 11.9, 0.8],
  ])
    disc(art, BCX + dx, dy, r, foot)
}

/** The face material: the mural's brick wall showing faintly through the paint, mortar lines and all. */
export function bigfootTexture(set: TileSet, x: number, y: number, seed: number): Rgb | undefined {
  const { face, faceShade } = set
  if (y % 4 === 3) return mix(face, faceShade, 0.5)
  const course = Math.floor(y / 4)
  if ((x + (course % 2) * 4) % 8 === 0) return mix(face, faceShade, 0.5)
  if (hash(x, y, seed + 7) < 0.03) return mix(face, CREAM, 0.7)
  return undefined
}
