/**
 * Biscuit's suits and honors (docs/plan-qol.md, Q10): a golden retriever puppy's favorite things,
 * kibble, bones and chew toys. Tennis-ball Dots and a bowl heaped with kibble for the 1 Dot, bone
 * Bams, a rubber chicken for the 1 Bam, Craks with their numeral on a bone-shaped name tag, winds on
 * a frisbee, a red fire hydrant and a green doghouse for the dragons, and an empty dog bed for Soap.
 */
import { hash, paint, shade, stampIn, tint } from '../draw'
import { stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, outlined, stampOutlined } from './castKit'

const BALLS: Record<number, readonly string[]> = {
  4: ['.cc.', 'wccc', 'cccw', '.cc.'],
  5: ['.ccc.', 'cwccc', 'cwccw', 'ccccw', '.ccc.'],
  7: ['..ccc..', '.cwccc.', 'cwccccc', 'cwccccw', 'ccccccw', '.cccwc.', '..ccc..'],
}

/** A Dot: a tennis ball, its seam curling round. The 1 Dot is his bowl, seen from above, heaped with kibble. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, BALLS[box.w], { c, w: tint(set, c, 0.5) })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  const b = set.blue
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (d > 6.5) return undefined
    if (d > 5.1) return dx + dy < -5 ? tint(set, b, 0.45) : b
    if (d > 4.2) return shade(set, b, 0.35)
    const h = hash(Math.floor(px / 2), Math.floor(py / 2), 7)
    return h < 0.33 ? 0x9a5a2a : h < 0.66 ? 0xc0803c : 0x6e3c1a
  })
}

/** A Bam: a bone standing on end, knobs top and bottom. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['c.c', 'ccc', '.c.', 'ccc', 'c.c'] : ['h..c', 'hccc', '.hc.', '.hc.', '.hc.', '.hc.', 'hccs', 'h..s']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.45), s: shade(set, c, 0.3) })
}

/** The 1 Bam: a rubber chicken, long neck and all. 15 wide, 16 tall. */
const CHICKEN = [
  '...rr..........',
  '..rrr..........',
  '..yyyy.........',
  '.yykyy.........',
  'ooyyyy.........',
  '.o.yy..........',
  '...yy..........',
  '...yy..........',
  '...yyy.........',
  '...yyyyyyyy....',
  '..yyyyyyyyyyy..',
  '..yyyyyYYYyyyyy',
  '...yyyyyyyyyyy.',
  '....yyyyyyyy...',
  '.....o....o....',
  '....oo...oo....',
]

function oneBam(img: PixelImage, set: TileSet): void {
  const yellow = 0xf6cc3c
  stampOutlined(img, 5, 9, CHICKEN, { r: set.red, y: yellow, Y: shade(set, yellow, 0.2), k: set.ink, o: 0xf08a28 }, shade(set, yellow, 0.5))
}

/** A Crak: its numeral stamped on a brass bone-shaped name tag, its 萬 below. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const brass = 0xe2b04e
  outlined(img, shade(set, brass, 0.45), (l) =>
    paint(l, (px, py) => {
      for (const [x, y] of [
        [4.6, 11.4],
        [4.6, 13.6],
        [18.4, 11.4],
        [18.4, 13.6],
      ])
        if (Math.hypot(px - x, py - y) <= 1.5) return brass
      return px >= 5 && px <= 18 && py >= 10 && py <= 15 ? brass : undefined
    }),
  )
  stamp(img, 6, 10, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  // The 萬's bar is the tag's bottom edge: the tag clears the corner index and the 萬 keeps its place.
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: its letter on a blue frisbee, its rim catching the light. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const f = set.accentB
  paint(img, (px, py) => {
    const d = ((px - 11.5) / 9.6) ** 2 + ((py - 16.5) / 7.8) ** 2
    if (d > 1) return undefined
    if (d > 0.72) return py < 15 ? tint(set, f, 0.4) : shade(set, f, 0.25)
    return f
  })
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w]
  stamp(img, centerX(rows), 11, rows, { '#': set.ink })
}

/** The red dragon: a fire hydrant, cap, side nozzles and all. 13 wide, 14 tall. */
const HYDRANT = [
  '.....rrr.....',
  '....rRrrr....',
  '...rRrrrrr...',
  '..ddddddddd..',
  '...rRrrrrr...',
  'ddrrRrrmrrrdd',
  'dddrRrmmmrddd',
  'ddrrRrrmrrrdd',
  '...rRrrrrr...',
  '...rRrrrrr...',
  '...rRrrrrr...',
  '...rRrrrrr...',
  '..ddddddddd..',
  '.ddddddddddd.',
]

/** The green dragon: his doghouse, a bone over the arched door. 17 wide, 16 tall. */
const DOGHOUSE = [
  '........d........',
  '.......dLd.......',
  '......dLLLd......',
  '.....dLLLLLd.....',
  '....dLLLLLLLd....',
  '...dLLLLLLLLLd...',
  '..dLLLLLLLLLLLd..',
  '.ddddddddddddddd.',
  '..gggggaaaggggg..',
  '..ggggggggggggg..',
  '..GGGGGkkkGGGGG..',
  '..ggggkkkkkgggg..',
  '..GGGGkkkkkGGGG..',
  '..ggggkkkkkgggg..',
  '..GGGGkkkkkGGGG..',
  '..ddddddddddddd..',
]

/** Soap: his dog bed from above, a plump blue rim round an empty cushion. */
function dogBed(img: PixelImage, set: TileSet): void {
  const inRound = (px: number, py: number, x0: number, y0: number, x1: number, y1: number, r: number) => {
    const dx = Math.max(x0 + r - px, 0, px - (x1 - r))
    const dy = Math.max(y0 + r - py, 0, py - (y1 - r))
    return dx * dx + dy * dy <= r * r
  }
  paint(img, (px, py) => {
    if (!inRound(px, py, 3, 10, 21, 24, 4.5)) return undefined
    if (inRound(px, py, 6, 13, 18, 21, 2.2)) return undefined
    return inRound(px, py, 3, 10, 21, 13.2, 3) ? tint(set, set.blue, 0.35) : set.blue
  })
}

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR')
    stamp(img, 5, 9, HYDRANT, { r: set.red, R: tint(set, set.red, 0.45), d: shade(set, set.red, 0.35), m: set.accentA })
  else if (d === 'DG')
    stamp(img, 3, 9, DOGHOUSE, {
      d: shade(set, set.green, 0.45),
      L: tint(set, set.green, 0.2),
      g: set.green,
      G: shade(set, set.green, 0.15),
      k: set.ink,
      a: set.accentA,
    })
  else dogBed(img, set)
}

export const BISCUIT_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
