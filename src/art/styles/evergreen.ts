/**
 * Evergreen's suits and honors (docs/plan-qol.md, Q10): the Pacific Northwest outdoors. River-stone
 * Dots and a quartz-banded stone for the 1 Dot, fir-tree Bams, a Steller's jay on a bough for the
 * 1 Bam, Craks routed into a trail sign, trail-arrow winds pointing their way, a campfire and a
 * sword fern for the dragons, a log-framed Soap, a Sasquatch footprint joker, a trillium and three
 * firs on a sage-moss back. No Northwest Coast formline art anywhere.
 */
import { BCX, BCY, clip, disc, jokerWord, lay, leaf, line, mix, newLayer, outline, paint, poly, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const STONE_GRAY = 0x8c8a82

const STONES: Record<number, readonly string[]> = {
  4: ['....', '.hc.', 'hccs', 'csss'],
  5: ['.....', '.hcc.', 'hcccc', 'ccccs', '.sss.'],
  7: ['.......', '..hcc..', '.hcccc.', 'hcccccc', 'ccccccs', '.ccsss.', '.......'],
}

/** A Dot: a smooth river stone, wider than tall, lit from the top left; the 1 Dot is a big one with a quartz band. */
const dot: DrawPip = (img, box, c, set) => {
  const base = mix(c, STONE_GRAY, 0.25)
  const palette = { c: base, h: tint(set, base, 0.4), s: shade(set, base, 0.35) }
  if (box.w !== 13) return stampIn(img, box, STONES[box.w], palette)
  const cx = box.x + 6.5
  const cy = box.y + 7
  paint(img, (px, py) => {
    const dx = (px - cx) / 6.5
    const dy = (py - cy) / 4.8
    const d = dx * dx + dy * dy
    if (d > 1) return undefined
    if (Math.abs(py - cy + (px - cx) * 0.35) < 0.75 && d < 0.95) return 0xf6f2e6
    if (dy > 0.45 && d > 0.45) return palette.s
    if (dx < -0.1 && dy < -0.15 && d > 0.25) return palette.h
    return base
  })
  setPixel(img, Math.floor(cx - 3), Math.floor(cy - 2), mix(base, WHITE, 0.7))
}

/** A Bam: a fir tree in three tiers on a short trunk; the short ones in two. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', 'hcs', '.c.', 'hcs', '.t.'] : ['.hc.', '.hc.', 'hccs', '.hc.', 'hccs', '.hc.', 'hccs', '.tt.']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.35), s: shade(set, c, 0.35), t: set.accentA })
}

/** The 1 Bam: a Steller's jay, crest up, on a fir bough. 16 wide, 17 tall. */
const JAY = [
  '...kk...........',
  '..kkk...........',
  '..kkkk..........',
  '.kkkkkk.........',
  '.kkwkkkk........',
  'yykkkkkkk.......',
  '..kkbbbbbb......',
  '...kbbBBbbb.....',
  '...kbBBbBbbb....',
  '....bbBBbBbbb...',
  '.....bbbbBbbbb..',
  '......bbbbbbBBbb',
  '.......tt..BBbbB',
  'gg.g.g.tt.g.g.BB',
  'GGGGGGGGGGGGGGG.',
  '.g.g.gg.g.g.gg..',
  '..g..g...g..g...',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 9, JAY, {
    k: mix(set.ink, set.blue, 0.25),
    w: set.accentB,
    y: set.ink,
    b: set.blue,
    B: shade(set, set.blue, 0.35),
    t: set.ink,
    g: set.green,
    G: set.accentA,
  })
}

/** A Crak: its numeral routed into a cedar trail sign, the 萬 painted below. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const wood = set.accentA
  // The sign's lit top edge is its first row, so it clears the corner index above it.
  fillRect(img, 4, 9, 15, 6, shade(set, wood, 0.35))
  fillRect(img, 5, 9, 13, 5, wood)
  fillRect(img, 5, 9, 13, 1, tint(set, wood, 0.25))
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': mix(set.face, wood, 0.15) })
  setPixel(img, 5, 11, shade(set, wood, 0.5))
  setPixel(img, 17, 11, shade(set, wood, 0.5))
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** Bold 5 x 7 letters, routed into the trail arrows. */
const ROUTED: Record<Wind, readonly string[]> = {
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
}

/** A wind: a cedar trail arrow pointing the wind's way (north up, east right), its letter routed in. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const wood = set.accentA
  const sign = newLayer()
  // an arrow pointing up, turned to face its wind: shaft 7 wide, head 15 wide
  const up: [number, number][] = [
    [11.5, 7.5],
    [19, 15],
    [15, 15],
    [15, 25],
    [8, 25],
    [8, 15],
    [4, 15],
  ]
  const turn = (p: [number, number]): [number, number] => {
    const dx = p[0] - 11.5
    const dy = p[1] - 16.5
    if (w === 'N') return p
    if (w === 'S') return [11.5 - dx, 16.5 - dy]
    if (w === 'E') return [11.5 - dy, 16.5 + dx]
    return [11.5 + dy, 16.5 - dx]
  }
  // South's shaft stops a row short at the top, clear of the corner index.
  poly(sign, up.map(turn).map(([x, y]): [number, number] => [x, w === 'S' ? Math.max(y, 9) : y]), wood)
  outline(sign, shade(set, wood, 0.45))
  lay(img, sign)
  const letter = ROUTED[w]
  const [lx, ly] = w === 'N' ? [9, 16] : w === 'S' ? [9, 10] : w === 'E' ? [6, 13] : [13, 13]
  stamp(img, lx, ly, letter, { '#': mix(set.face, wood, 0.12) })
}

/** The red dragon: a campfire, red flames with an orange heart over two crossed logs. */
function campfire(img: PixelImage, set: TileSet): void {
  const f = newLayer()
  poly(f, [
    [11.5, 7],
    [15, 13],
    [17, 10],
    [18.5, 17],
    [17, 22],
    [6, 22],
    [4.5, 17],
    [6.5, 11],
    [8, 14],
  ], set.red)
  poly(f, [
    [11.5, 12],
    [14.5, 17],
    [14, 21.5],
    [9, 21.5],
    [8.5, 17],
  ], set.accentA === 0 ? set.red : 0xff9a2e)
  poly(f, [
    [11.5, 16],
    [13, 19.5],
    [12.5, 21.5],
    [10.5, 21.5],
    [10, 19.5],
  ], 0xffd84a)
  outline(f, shade(set, set.red, 0.45))
  lay(img, f)
  const log = (x0: number, y0: number, x1: number, y1: number) => {
    const l = newLayer()
    for (let k = 0; k < 3; k++) line(l, x0, y0 + k, x1, y1 + k, k === 0 ? tint(set, set.accentA, 0.3) : set.accentA)
    outline(l, shade(set, set.accentA, 0.5))
    lay(img, l)
  }
  log(4, 21, 18, 23)
  log(4, 23, 18, 21)
}

/** The green dragon: a sword fern, three fronds arching from one crown, leaflets tapering to the tips. */
function fern(img: PixelImage, set: TileSet): void {
  const l = newLayer()
  const stalk = shade(set, set.green, 0.3)
  const frond = (pt: (t: number) => [number, number], size: number) => {
    const steps = 22
    let prev = pt(0)
    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      const [x, y] = pt(t)
      line(l, Math.round(prev[0]), Math.round(prev[1]), Math.round(x), Math.round(y), stalk)
      if (i % 2 === 0 && t > 0.12) {
        const [nx, ny] = pt(Math.min(1, t + 0.02))
        const tx = nx - x
        const ty = ny - y
        const len = Math.hypot(tx, ty) || 1
        const ux = tx / len
        const uy = ty / len
        const leafLen = size * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.85))
        for (const side of [1, -1]) {
          const ex = x + (-uy * side * 1 + ux * 0.45) * leafLen
          const ey = y + (ux * side * 1 + uy * 0.45) * leafLen
          line(l, Math.round(x), Math.round(y), Math.round(ex), Math.round(ey), side > 0 ? set.green : tint(set, set.green, 0.25))
        }
      }
      prev = [x, y]
    }
  }
  frond((t) => [11.5 + 1.2 * t * t, 24 - 16.5 * t], 3.4)
  frond((t) => [11 - 8.5 * t, 24 - 13 * t + 6 * t * t], 3)
  frond((t) => [12 + 8.5 * t, 24 - 13 * t + 6 * t * t], 3)
  clip(l, { x0: 2, y0: 7, x1: 21, y1: 25 })
  lay(img, l)
}

/** Soap: a cabin window, a blue frame of two logs a side with their ends crossing at the corners. */
function cabinWindow(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const d = shade(set, set.blue, 0.3)
  fillRect(img, 4, 10, 15, 2, b)
  fillRect(img, 4, 24, 15, 2, b)
  fillRect(img, 5, 9, 2, 17, b)
  fillRect(img, 16, 9, 2, 17, b)
  fillRect(img, 4, 11, 15, 1, d)
  fillRect(img, 4, 25, 15, 1, d)
  fillRect(img, 6, 9, 1, 17, d)
  fillRect(img, 17, 9, 1, 17, d)
  // a thin inner frame
  fillRect(img, 9, 14, 5, 1, b)
  fillRect(img, 9, 21, 5, 1, b)
  fillRect(img, 9, 14, 1, 8, b)
  fillRect(img, 13, 14, 1, 8, b)
}

export const EVERGREEN_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? campfire(img, set) : d === 'DG' ? fern(img, set) : cabinWindow(img, set)),
}

/** A Sasquatch footprint, big toes and all. 13 wide, 13 tall. */
const FOOT = [
  '.....kk.kk...',
  '..kk.kk.kk.kk',
  '..kk..k..k.kk',
  'kk...........',
  'kk..kkkkkkk..',
  '...kkkkkkkkk.',
  '..kkkkkkkkkkk',
  '...kkkkkkkkk.',
  '....kkkkkkk..',
  '....kkkkkkk..',
  '....kkkkkkkk.',
  '.....kkkkkk..',
  '......kkkk...',
]

export function footprintJoker(img: PixelImage, set: TileSet): void {
  const k = mix(set.accentA, set.ink, 0.45)
  stamp(img, 6, 6, FOOT, { k })
  // two little firs beside it
  for (const x of [3, 19]) stamp(img, x - 1, 13, ['.c.', 'ccc', '.c.', 'ccc', '.t.'], { c: set.green, t: set.accentA })
  jokerWord(img, set.ink)
}

/** A trillium: three broad white petals over three green leaves, a gold heart. */
export function trilliumFlower(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 15.5
  const leaves = newLayer()
  for (const deg of [30, 150, 270]) leaf(leaves, cx, cy, 9.5, 3.6, deg, set.green, tint(set, set.green, 0.3))
  outline(leaves, shade(set, set.green, 0.5))
  lay(img, leaves)
  const petals = newLayer()
  for (const deg of [-90, 30, 150]) leaf(petals, cx, cy, 7.5, 3, deg, set.accentB, mix(set.accentB, 0xe89ab8, 0.4))
  outline(petals, mix(set.accentB, set.ink, 0.45))
  lay(img, petals)
  disc(img, cx, cy, 1.3, 0xf2c23a)
  line(img, 11, 22, 11, 25, shade(set, set.green, 0.2))
}

/** The back: three firs on sage moss, the middle one tallest, a pale peak behind. */
export function firsBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  const fir = set.motif ?? set.green
  const snow = set.motifAlt ?? set.face
  poly(art, [
    [BCX, BCY - 8.5],
    [BCX + 8.5, BCY + 1],
    [BCX - 8.5, BCY + 1],
  ], mix(snow, set.back, 0.35))
  poly(art, [
    [BCX, BCY - 8.5],
    [BCX + 3, BCY - 5],
    [BCX + 1, BCY - 5.5],
    [BCX - 1, BCY - 4.5],
    [BCX - 3, BCY - 5],
  ], snow)
  const tree = (cx: number, top: number, h: number) => {
    for (let y = 0; y < h; y++) {
      const tier = y % 3
      const half = Math.min(1 + Math.floor(y / 3) + tier * 0.6, 4)
      paint(art, (px, py) => (Math.floor(py) === top + y && Math.abs(px - cx) <= half ? fir : undefined))
    }
    paint(art, (px, py) => (Math.abs(px - cx) < 1 && py > top + h && py < top + h + 2 ? shade(set, set.accentA, 0.2) : undefined))
  }
  tree(BCX - 5, Math.floor(BCY) - 2, 9)
  tree(BCX + 5, Math.floor(BCY) - 2, 9)
  tree(BCX, Math.floor(BCY) - 6, 13)
}
