/**
 * Mahjitos's suits and honors (docs/plan-qol.md, Q10): the house cocktail. Lime-wheel Dots and a
 * big lime wheel for the 1 Dot, mint-stalk Bams, a Cuban parrot for the 1 Bam, Craks and winds in
 * leaning cocktail-menu lettering with a coral rule and leader dots, a cocktail umbrella and a palm
 * for the dragons, an ice-cube Soap and a mojito-glass joker with a face of its own (Ten Mojitos
 * has the plain glass). The hibiscus and the awning back carry over from the old Havana Patio set.
 */
import { italic, jokerWord, lay, leaf, limeWheel, line, mix, newLayer, outline, paint, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const PITH = 0xfbf6dc

const WHEELS: Record<number, readonly string[]> = {
  4: ['.cc.', 'cffc', 'cffc', '.cc.'],
  5: ['.ccc.', 'cfpfc', 'cpppc', 'cfpfc', '.ccc.'],
  7: ['..ccc..', '.cfpfc.', 'cffpffc', 'cpppppc', 'cffpffc', '.cfpfc.', '..ccc..'],
}

/** A Dot: a citrus wheel, rind in the suit color, pale pith and juicy segments. The 1 Dot is a big lime. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, WHEELS[box.w], { c, f: mix(c, set.face, 0.55), p: PITH })
  limeWheel(img, box.x + 6.5, box.y + 6.5, 6.5, shade(set, set.green, 0.15), set.accentB)
  setPixel(img, box.x + 3, box.y + 3, WHITE)
  setPixel(img, box.x + 9, box.y + 2, WHITE)
}

/** A Bam: a mint leaf on its stalk, pointed, with a pale vein down the middle. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.h.', 'hvc', 'hvc', '.v.', '.s.'] : ['.hc.', 'hvcc', 'hvcc', 'hvcc', 'hvcc', '.vc.', '.s..', '.s..']
  stampIn(img, box, rows, { c, h: tint(set, c, 0.3), v: tint(set, c, 0.6), s: shade(set, c, 0.3) })
}

/** The 1 Bam: a Cuban parrot, green with a white brow and a rosy throat, on a mint sprig. 15 wide, 18 tall. */
const PARROT = [
  '.....kggk......',
  '....kwwggk.....',
  '...kwkwgggk....',
  '..yykwggggk....',
  '..yyrrgggggk...',
  '...krrrggggk...',
  '....krrgggGGk..',
  '....kgggggGGk..',
  '....kgggGGGbk..',
  '.....kggGGbbk..',
  '.....kgggGbbk..',
  '......kggGbk...',
  '......kkgGbk...',
  '.......ykbkk...',
  '..lll..y.kbk...',
  '.lLLLssssssss..',
  '..lll.lll.lkbk.',
  '.....lLLLl..kk.',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 7, PARROT, {
    k: shade(set, set.green, 0.55),
    g: set.green,
    G: shade(set, set.green, 0.2),
    w: WHITE,
    r: set.accentA,
    y: 0xf2b23a,
    b: set.blue,
    s: 0x8a5a2b,
    l: tint(set, set.green, 0.3),
    L: set.green,
  })
}

/** A Crak: menu lettering, a leaning numeral and 萬 under a coral rule, with leader dots between. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  // the rule, with a little diamond in its middle, set right with the lean and clear of the corner index
  fillRect(img, 8, 8, 11, 1, set.accentA)
  setPixel(img, 13, 7, set.accentA)
  setPixel(img, 12, 8, tint(set, set.accentA, 0.3))
  setPixel(img, 14, 8, tint(set, set.accentA, 0.3))
  stamp(img, 5, 9, italic(CLASSIC_SHAPES.NUMERALS[n], 2), { '#': set.ink })
  for (let x = 5; x <= 17; x += 2) setPixel(img, x, 14, tint(set, set.accentA, 0.2))
  // 萬 without its top row of ticks, like Classic's WAN_SHORT, leaning as the whole one does
  stamp(img, 3, 15, italic(CLASSIC_SHAPES.WAN, 2).slice(1), { '#': set.red })
}

/** A wind: its bold letter leaning like menu script, with a coral swash under it. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = italic(CLASSIC_SHAPES.WIND_LETTERS[w], 2)
  const x = 11 - Math.floor(rows[0].length / 2)
  stamp(img, x, 9, rows, { '#': set.ink })
  // the swash: a thin coral stroke thickening in the middle
  line(img, 4, 23, 19, 21, set.accentA)
  line(img, 7, 23, 16, 22, set.accentA)
}

/** The red dragon: a cocktail umbrella, open and tilted, its paper canopy in red and pink panels, on a bamboo stick. */
function umbrella(img: PixelImage, set: TileSet): void {
  const apex: [number, number] = [13.5, 7.5]
  const left: [number, number] = [2.5, 16.5]
  const right: [number, number] = [21.5, 11.5]
  line(img, 13, 9, 9, 25, 0xc89a5a)
  setPixel(img, 9, 25, 0x8a5a2b)
  const canopy = newLayer()
  const a0 = Math.atan2(left[1] - apex[1], left[0] - apex[0])
  const a1 = Math.atan2(right[1] - apex[1], right[0] - apex[0])
  paint(canopy, (px, py) => {
    // inside the triangle apex-left-right, bowed out a little along the rim
    const ex = right[0] - left[0]
    const ey = right[1] - left[1]
    const side = ((px - left[0]) * ey - (py - left[1]) * ex) / Math.hypot(ex, ey)
    const a = Math.atan2(py - apex[1], px - apex[0])
    if (a > a0 || a < a1) return undefined
    const along = (a - a1) / (a0 - a1)
    if (side < -1.2 * Math.sin(Math.PI * ((along * 5) % 1))) return undefined
    return Math.floor(along * 5) % 2 ? tint(set, set.red, 0.45) : set.red
  })
  outline(canopy, shade(set, set.red, 0.5))
  lay(img, canopy)
  setPixel(img, 13, 6, shade(set, set.red, 0.4))
}

/** The green dragon: a palm, its fronds drooping over a curved trunk with two coconuts. */
function palm(img: PixelImage, set: TileSet): void {
  const trunk = 0x9a6a3a
  for (let y = 14; y <= 25; y++) {
    const x = Math.round(13 + ((y - 14) / 12) ** 2 * -3)
    setPixel(img, x, y, trunk)
    setPixel(img, x + 1, y, y % 2 ? shade(set, trunk, 0.3) : trunk)
  }
  const fronds = newLayer()
  for (const [deg, len] of [
    [200, 8.5],
    [225, 7],
    [260, 6],
    [295, 7],
    [325, 8.5],
    [350, 7.5],
    [165, 7],
  ])
    leaf(fronds, 13.5, 13, len, 2.1, deg + 0, set.green, tint(set, set.green, 0.35))
  // the top-left fronds' corner rounded off by a pixel, so their outline clears the corner index
  setPixel(fronds, 8, 8, 0, 0)
  setPixel(fronds, 7, 9, 0, 0)
  outline(fronds, shade(set, set.green, 0.5))
  lay(img, fronds)
  setPixel(img, 12, 14, 0x6a4a2a)
  setPixel(img, 14, 14, 0x6a4a2a)
}

/** Soap: an ice cube, a blue frame with a shine across its top corner and a bevel. */
function iceCube(img: PixelImage, set: TileSet): void {
  const b = set.blue
  fillRect(img, 5, 10, 14, 2, b)
  fillRect(img, 5, 24, 14, 2, b)
  fillRect(img, 5, 10, 2, 16, b)
  fillRect(img, 17, 10, 2, 16, b)
  // the top face, seen a little from above
  line(img, 7, 9, 9, 7, tint(set, b, 0.3))
  line(img, 9, 7, 20, 7, tint(set, b, 0.3))
  line(img, 20, 7, 18, 9, tint(set, b, 0.3))
  line(img, 20, 7, 20, 22, tint(set, b, 0.3))
  // the shine
  setPixel(img, 8, 13, mix(b, WHITE, 0.55))
  setPixel(img, 8, 14, mix(b, WHITE, 0.55))
  setPixel(img, 9, 13, mix(b, WHITE, 0.55))
}

export const MAHJITOS_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? umbrella(img, set) : d === 'DG' ? palm(img, set) : iceCube(img, set)),
}

/** The house mojito, smiling: a tall glass of lime-green with ice, a mint crown and a striped straw. 11 wide, 14 tall. */
const GLASS = [
  '........ss.',
  '..mm...sS..',
  '.mMMm.Ss.mm',
  '..mMMmsmMMm',
  'g.mmMsmmm.g',
  'giilsllliig',
  'glllsllllig',
  'glkllllklig',
  'gllllllllig',
  'gllkllkllig',
  'glllkkkllig',
  'gilllllllig',
  'giilllllllg',
  '.ggggggggg.',
]

export function mojitoGlassJoker(img: PixelImage, set: TileSet): void {
  stamp(img, 7, 5, GLASS, {
    s: set.accentA,
    S: WHITE,
    m: shade(set, set.green, 0.2),
    M: tint(set, set.green, 0.3),
    g: mix(set.blue, set.ink, 0.35),
    l: mix(set.accentB, set.face, 0.3),
    i: WHITE,
    k: set.ink,
  })
  jokerWord(img, set.ink)
}
