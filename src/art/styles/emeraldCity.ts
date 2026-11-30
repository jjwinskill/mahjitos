/**
 * Emerald City's suits and honors (docs/plan-qol.md, Q10): Seattle in rain-gray and emerald.
 * Raindrop Dots and a big drop for the 1 Dot, skyline-tower Bams with lit windows, a gull on a
 * piling for the 1 Bam, Craks lettered like a market sign, green street-sign winds, the monorail and
 * a ferry for the dragons, a rain-streaked window for Soap, a flying-fish joker (the market's fish
 * toss), a dahlia (the city's flower) and an umbrella in the rain on the back. No tower silhouettes
 * of any landmark.
 */
import { BCX, BCY, disc, ellipse, jokerWord, lay, leaf, line, mix, newLayer, outline, paint, poly, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const DROPS: Record<number, readonly string[]> = {
  4: ['..c.', '.cc.', 'chcc', '.cs.'],
  5: ['..c..', '.ccc.', 'chccc', 'ccccs', '.ccs.'],
  7: ['...c...', '..ccc..', '.chccc.', 'chccccc', 'ccccccs', '.cccss.', '..sss..'],
}

/** A Dot: a raindrop, pointed at the top and lit on its left; the 1 Dot is one big drop with a splash. */
const dot: DrawPip = (img, box, c, set) => {
  const palette = { c, h: tint(set, c, 0.5), s: shade(set, c, 0.3) }
  if (box.w !== 13) return stampIn(img, box, DROPS[box.w], palette)
  const d = newLayer()
  const cx = box.x + 6.5
  const cy = box.y + 8
  paint(d, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    if (dx * dx + dy * dy <= 4.6 * 4.6) return dx < -1 && dy < 0 ? palette.h : dy > 2.5 ? palette.s : c
    // the point: a triangle from the circle up to the tip
    const top = box.y
    if (py >= top && py < cy) {
      const half = (4.4 * (py - top)) / (cy - top)
      if (Math.abs(dx) <= half) return dx < -0.6 ? palette.h : c
    }
    return undefined
  })
  lay(img, d)
  setPixel(img, Math.floor(cx) - 2, Math.floor(cy) - 1, WHITE)
  setPixel(img, Math.floor(cx) - 2, Math.floor(cy), mix(WHITE, c, 0.4))
}

/** A Bam: a skyline tower with a column of lit windows; the short ones are low-rises. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', 'hcs', 'hws', 'hcs', 'hws'] : ['.hc.', 'hccs', 'hwcs', 'hccs', 'hwcs', 'hccs', 'hwcs', 'hccs']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.35), s: shade(set, c, 0.35), w: set.accentB })
}

/** The 1 Bam: a gull on a dock piling, looking out over green water. 15 wide, 18 tall. */
const GULL = [
  '.....ww........',
  '....wwww.......',
  '...wwkwwy......',
  '...wwwwwyy.....',
  '....wwww.......',
  '....wwwwgg.....',
  '...wwwwggggg...',
  '...wwwwwgggggg.',
  '....wwwwwgggkkk',
  '.....wwwwwwkk..',
  '......y...y....',
  '....pppppppp...',
  '....pPPPPPPp...',
  '....pPPPPPPp...',
  'eeeeepPPPPPeeee',
  '.e.e.pPPPPPe.e.',
  'eeeeepPPPPPpeee',
  '.....pPPPPPp...',
]

function oneBam(img: PixelImage, set: TileSet): void {
  edgedWhite(img, 4, 8, GULL, 'w', shade(set, set.accentA, 0.35))
  stamp(img, 4, 8, GULL, {
    w: 0xfbfdfd,
    k: set.ink,
    y: set.accentB,
    g: set.accentA,
    p: shade(set, 0x8a6a4a, 0.3),
    P: 0x8a6a4a,
    e: set.green,
  })
}

/**
 * Lays a soft gray edge round a bitmap's white parts, so they hold their shape on the pale face;
 * the bitmap itself is stamped over it afterwards.
 */
function edgedWhite(img: PixelImage, x: number, y: number, rows: readonly string[], white: string, edge: number): void {
  const l = newLayer()
  stamp(l, x, y, rows.map((r) => r.replace(new RegExp(`[^${white}]`, 'g'), '.')), { [white]: 0xffffff })
  outline(l, edge)
  lay(img, l)
}

/** A Crak: its numeral in ink, its 萬 in red sign letters on a slate board with a row of bulbs. */
/**
 * A Crak: a slate market sign under the corner index with the numeral chalked on it and a row of
 * bulbs along its top, over the 萬 lettered in red on the face below.
 */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const board = mix(set.ink, set.accentA, 0.25)
  fillRect(img, 4, 9, 15, 1, board)
  fillRect(img, 3, 10, 17, 5, board)
  for (let x = 4; x <= 18; x += 2) setPixel(img, x, 9, set.accentB)
  stamp(img, 6, 10, CLASSIC_SHAPES.NUMERALS[n], { '#': mix(set.face, WHITE, 0.5) })
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: a green street sign with its letter in white, on a gray post. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const plate = newLayer()
  fillRect(plate, 4, 9, 15, 13, set.green)
  fillRect(plate, 3, 10, 17, 11, set.green)
  lay(img, plate)
  // a thin white border inset on the plate, as street signs have
  fillRect(img, 5, 10, 13, 1, tint(set, set.green, 0.55))
  fillRect(img, 5, 20, 13, 1, tint(set, set.green, 0.55))
  fillRect(img, 4, 11, 1, 9, tint(set, set.green, 0.55))
  fillRect(img, 18, 11, 1, 9, tint(set, set.green, 0.55))
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w].filter((_, i) => i !== 3 && i !== 7)
  stamp(img, 11 - Math.floor(rows[0].length / 2), 11, rows, { '#': 0xffffff })
  fillRect(img, 11, 22, 2, 4, set.accentA)
}

/** The red dragon: the monorail, a long red train on its beam, windows lit. */
const MONORAIL = [
  '..rrrrrrrrrrrrrrr..',
  '.rRRRRRRRRRRRRRRRr.',
  'rRwwRwwRwwRwwRwwwRr',
  'rRwwRwwRwwRwwRwwwwr',
  'rRRRRRRRRRRRRRRRRRr',
  'rhhhhhhhhhhhhhhhhhr',
  '.rrrrrrrrrrrrrrrrr.',
  '.......bbbbb.......',
  'gggggggggggggggggggg',
  '.......gGGGg.......',
  '.......gGGGg.......',
  '.......gGGGg.......',
]

/** The green dragon: a ferry in its green and white, smokestack and all, on the Sound. */
const FERRY = [
  '........kk.........',
  '........gg.........',
  '.....wwwggwww......',
  '...wwwwwwwwwwwww...',
  '...wkwkwkwkwkwkw...',
  '.wwwwwwwwwwwwwwwww.',
  'gGGGGGGGGGGGGGGGGGg',
  '.gGGGGGGGGGGGGGGGg.',
  '..ggggggggggggggg..',
  'bb.bbbb.bbbb.bbbb.b',
  '.bbb..bbb..bbb..bb.',
]

function monorail(img: PixelImage, set: TileSet): void {
  stamp(img, 2, 11, MONORAIL, {
    r: shade(set, set.red, 0.3),
    R: set.red,
    w: mix(set.accentB, WHITE, 0.4),
    h: tint(set, set.red, 0.35),
    b: set.ink,
    g: set.accentA,
    G: tint(set, set.accentA, 0.3),
  })
}

function ferry(img: PixelImage, set: TileSet): void {
  edgedWhite(img, 2, 11, FERRY, 'w', shade(set, set.accentA, 0.3))
  stamp(img, 2, 11, FERRY, {
    k: set.ink,
    g: shade(set, set.green, 0.25),
    G: set.green,
    w: 0xffffff,
    b: set.blue,
  })
}

/** Soap: a window frame in blue with rain running down the glass. */
function rainyWindow(img: PixelImage, set: TileSet): void {
  const b = set.blue
  fillRect(img, 5, 9, 13, 2, b)
  fillRect(img, 5, 24, 13, 2, b)
  fillRect(img, 5, 9, 2, 17, b)
  fillRect(img, 16, 9, 2, 17, b)
  fillRect(img, 7, 16, 9, 1, b)
  fillRect(img, 11, 11, 1, 13, b)
  const streak = mix(set.accentA, set.face, 0.35)
  for (const [x, y, n] of [
    [8, 12, 3],
    [14, 11, 2],
    [9, 18, 4],
    [13, 19, 3],
  ])
    for (let k = 0; k < n; k++) setPixel(img, x, y + k, streak)
}

export const EMERALD_CITY_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? monorail(img, set) : d === 'DG' ? ferry(img, set) : rainyWindow(img, set)),
}

/** A flying fish: a salmon mid-toss, arcing up and to the right, with swoosh lines behind. */
export function flyingFishJoker(img: PixelImage, set: TileSet): void {
  const f = newLayer()
  ellipse(f, 12.5, 13.5, 6.8, 3.2, set.accentA, -20)
  ellipse(f, 12.5, 14.2, 5.8, 1.6, mix(set.red, set.accentA, 0.35), -20)
  poly(f, [
    [5.5, 17.5],
    [2.5, 14],
    [2, 20.5],
  ], set.accentA)
  poly(f, [
    [10, 10.5],
    [13, 7.5],
    [14.5, 10],
  ], shade(set, set.accentA, 0.2))
  outline(f, shade(set, set.accentA, 0.55))
  lay(img, f)
  setPixel(img, 17, 10, set.ink)
  setPixel(img, 19, 11, set.ink)
  for (const [x0, y0, x1, y1] of [
    [3, 9, 6, 10],
    [2, 11, 4, 11],
  ])
    line(img, x0, y0, x1, y1, mix(set.blue, set.face, 0.3))
  jokerWord(img, set.ink)
}

/** A dahlia: rings of pointed pink petals around a gold heart, on a leafy stem. */
export function dahliaFlower(img: PixelImage, set: TileSet): void {
  const pink = 0xd9447a
  line(img, 11, 18, 11, 25, set.green)
  leaf(img, 11.5, 23.5, 6, 2.2, 200, set.green, tint(set, set.green, 0.3))
  leaf(img, 11.5, 22, 6, 2.2, -20, set.green, tint(set, set.green, 0.3))
  const head = newLayer()
  for (let k = 0; k < 12; k++) leaf(head, 11.5, 14.5, 6.8, 1.6, k * 30, shade(set, pink, 0.1))
  for (let k = 0; k < 8; k++) leaf(head, 11.5, 14.5, 4.6, 1.5, k * 45 + 22, tint(set, pink, 0.3))
  outline(head, shade(set, pink, 0.5))
  lay(img, head)
  disc(img, 11.5, 14.5, 1.6, 0xf2c23a)
}

/** The back: an emerald umbrella open in the rain, centered, drops falling all around it. */
export function rainBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  const drop = set.motif ?? set.backHighlight
  for (const [x, y] of [
    [3, 4],
    [8, 3],
    [15, 5],
    [19, 3],
    [2, 13],
    [20, 12],
    [3, 21],
    [19, 22],
    [7, 24],
    [16, 25],
    [12, 3],
  ]) {
    setPixel(img, x, y, mix(drop, set.back, 0.35))
    setPixel(img, x, y + 1, mix(drop, set.back, 0.1))
  }
  const canopy = newLayer()
  paint(canopy, (px, py) => {
    const dx = px - BCX
    const dy = py - (BCY - 0.5)
    if (dy > 0 || dx * dx / 64 + dy * dy / 36 > 1) return undefined
    // scalloped edge along the bottom
    if (dy > -1 && Math.abs(((dx + 8) % 4) - 2) > 1.2 && Math.abs(dx) < 7.5) return undefined
    const emerald = set.motifAlt ?? set.green
    return Math.floor((dx + 8) / 4) % 2 ? tint(set, emerald, 0.3) : emerald
  })
  lay(art, canopy)
  // the handle and its hook, the tip above
  fillRect(art, 11, 14, 1, 8, drop)
  setPixel(art, 10, 22, drop)
  setPixel(art, 9, 21, drop)
  setPixel(art, 11, 6, drop)
}
