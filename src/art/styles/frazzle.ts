/**
 * Dr. Frazzle Heron's suits, honors, joker, flower, back and face (docs/plan-qol.md, Q9 and Q10):
 * his radio studio, all mahogany and wine. Ivory damask faces, pointer-knob Dots off the mixing desk
 * and a tuning dial for the 1 Dot, wine-bottle Bams, a great blue heron in the reeds for the 1 Bam,
 * Craks under a lit ON AIR sign, refined Didone letters over a claret rule for the winds, a glass of
 * red and the analyst's couch for the dragons, a cathedral radio for Soap, a heron in headphones
 * for the joker, an orchid, and a studio microphone on a mahogany back.
 */
import { BCX, disc, ellipse, hash, jokerWord, lay, line, mix, newLayer, outline, paint, ring, shade, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const KNOBS: Record<number, readonly string[]> = {
  4: ['cc..', 'cpcc', '.ccs', '.css'],
  5: ['cc...', 'cpcc.', '.cpcc', '.cccs', '..ss.'],
  7: ['cc.....', 'cpcc...', '.cpccc.', '.ccpccc', '.cccccs', '..cccs.', '...ss..'],
}

/**
 * A Dot: a pointer knob off the mixing desk, a teardrop seen from above with its white pointer
 * line running out to the tip. The 1 Dot is the tuning dial, ticks round its rim and the needle set.
 */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return void stamp(img, box.x, box.y, KNOBS[box.w], { c, p: mix(c, WHITE, 0.7), s: shade(set, c, 0.35) })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  ring(img, cx, cy, 5.4, 6.5, c)
  disc(img, cx, cy, 3.4, tint(set, c, 0.75))
  // ticks round the dial, every 30 degrees
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6
    setPixel(img, Math.floor(cx + Math.cos(a) * 4.4), Math.floor(cy + Math.sin(a) * 4.4), k % 3 === 0 ? c : tint(set, c, 0.35))
  }
  line(img, Math.floor(cx), Math.floor(cy), Math.floor(cx - 2.6), Math.floor(cy - 2.6), set.red)
  disc(img, cx, cy, 1.1, shade(set, c, 0.3))
}

/** A Bam: a wine bottle, a slim neck over a shouldered body with a pale label. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.k.', '.c.', 'hcc', 'lll', 'hcc'] : ['.k.', '.c.', '.c.', 'hcc', 'hcc', 'lll', 'hcc', 'hcs']
  stamp(img, box.x + (box.w > 3 ? 1 : 0), box.y, rows, {
    c,
    h: tint(set, c, 0.35),
    s: shade(set, c, 0.3),
    l: mix(set.face, set.accentA, 0.25),
    k: set.accentA,
  })
}

/** The 1 Bam: a great blue heron standing in the reeds, dagger bill out, its plume trailing. 16 wide, 18 tall. */
const HERON = [
  '.......kk.......',
  '......kggkkk....',
  'yyyyyygegg..k...',
  '.......ggg......',
  '........gg......',
  '.......gg.......',
  '......gg........',
  '......gg........',
  '.......gbbb.....',
  '.......bbbbbb...',
  '......bbbbbbbbb.',
  '.......bbbBBBBBB',
  '........bbbBBB.B',
  '..r.......l.....',
  '.rr.......l...r.',
  '.r..r.....l..rr.',
  '.r.rr....ll..r.r',
  'wwwwwwwwwwwwwwww',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 8, HERON, {
    k: set.ink,
    g: 0xdfe5ea,
    e: set.ink,
    y: 0xd8a040,
    b: mix(set.blue, 0x9aa8b8, 0.5),
    B: mix(set.blue, set.ink, 0.25),
    l: mix(0x9aa8b8, set.ink, 0.3),
    r: set.green,
    w: tint(set, set.blue, 0.55),
  })
}

/** The ON AIR sign's 萬, 13 x 9, lit in cream on claret. */
const WAN_LIT = [
  '...#.....#...',
  '#############',
  '...#.....#...',
  '.###########.',
  '.#....#....#.',
  '.###########.',
  '#...#...#...#',
  '#..#######..#',
  '#..........##',
]

/**
 * A Crak: a lit ON AIR sign, a claret pill with its 萬 glowing cream, and its numeral below. The
 * sign hangs two rows low and the numeral one, to clear the corner index.
 */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 21, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  const r = set.red
  paint(img, (px, py) => {
    // a stadium from x 3 to 20, y 9 to 20: straight sides, round ends
    const cy = 14.5
    const rr = 5.5
    const dx = px < 8.5 ? 8.5 - px : px > 14.5 ? px - 14.5 : 0
    const d = Math.hypot(dx, py - cy)
    if (d > rr + 0.4) return undefined
    return d > rr - 0.6 ? shade(set, r, 0.3) : py < 11 ? tint(set, r, 0.2) : r
  })
  stamp(img, 5, 10, WAN_LIT, { '#': mix(set.face, 0xffe6b0, 0.4) })
}

/** Didone capitals, about 10 x 11: hairline strokes against heavy ones, with bracketed serifs. */
const DIDONE: Record<Wind, readonly string[]> = {
  N: ['###....###', '.##.....#.', '.###....#.', '.#.##...#.', '.#..##..#.', '.#...##.#.', '.#....###.', '.#.....##.', '.#......#.', '.#......#.', '###.....#.'],
  E: ['#########', '.##.....#', '.##......', '.##......', '.##...#..', '.######..', '.##...#..', '.##......', '.##......', '.##.....#', '#########'],
  W: ['###.....###', '.##......#.', '.##......#.', '.##..#...#.', '.##..#...#.', '.##.###..#.', '.##.#.#..#.', '.####.##.#.', '.###...###.', '.##.....##.', '.#.......#.'],
  S: ['..#####.', '.##...##', '##.....#', '###.....', '.#####..', '...#####', '......##', '#......#', '##....##', '.######.', '........'],
}

/** A wind: its Didone capital in ink, over a claret rule with a lozenge at its middle. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const rows = DIDONE[w]
  stamp(img, 11 - Math.floor(rows[0].length / 2), 9, rows, { '#': set.ink })
  fillRect(img, 5, 23, 14, 1, set.red)
  stamp(img, 10, 22, ['.#.', '###', '.#.'], { '#': set.red })
  setPixel(img, 11, 23, mix(set.face, set.red, 0.3))
}

/**
 * The red dragon: a glass of red, the bowl half full, on a slim stem and foot. It stands two rows
 * low, its rim a row lower and its stem a row shorter, to clear the corner index.
 */
function wineGlass(img: PixelImage, set: TileSet): void {
  const glass = mix(set.face, set.blue, 0.35)
  const bowl = newLayer()
  paint(bowl, (px, py) => {
    const dx = (px - 11.5) / 6.2
    const dy = (py - 13) / 7.6
    if (py < 10 || py > 20 || dx * dx + dy * dy > 1) return undefined
    return py > 13.2 ? set.red : mix(set.face, WHITE, 0.5)
  })
  outline(bowl, glass)
  lay(img, bowl)
  fillRect(img, 6, 14, 11, 1, tint(set, set.red, 0.3))
  setPixel(img, 8, 11, WHITE)
  setPixel(img, 8, 12, WHITE)
  fillRect(img, 11, 21, 1, 3, glass)
  fillRect(img, 12, 21, 1, 3, mix(glass, WHITE, 0.4))
  fillRect(img, 7, 24, 10, 1, glass)
  fillRect(img, 8, 25, 8, 1, shade(set, glass, 0.2))
}

/** The analyst's couch in green velvet, buttoned, its head end rolled, on mahogany legs. 19 x 12. */
const COUCH = [
  '.gg................',
  'gGGg...............',
  'gGlGg..............',
  'gGGGg..............',
  'gGlGGgggggggggggg..',
  'gGGGGGGGlGGGGlGGGg.',
  'gGGGGGGGGGGGGGGGGGg',
  'gggggggggggggggggggg',
  'dddddddddddddddddddd',
  '.mm..............mm.',
  '.m................m.',
]

function couch(img: PixelImage, set: TileSet): void {
  stamp(img, 2, 11, COUCH.map((r) => r.slice(0, 20)), {
    g: shade(set, set.green, 0.25),
    G: set.green,
    l: tint(set, set.green, 0.5),
    d: shade(set, set.green, 0.5),
    m: set.accentA,
  })
  // the pillow at its head
  const p = newLayer()
  ellipse(p, 6.5, 14.5, 2.4, 1.4, mix(set.face, set.accentB, 0.4), -20)
  outline(p, shade(set, set.accentB, 0.4))
  lay(img, p)
}

/** Soap: a cathedral radio in blue, its arched cabinet round a grille, a dial and two knobs. */
function cathedralRadio(img: PixelImage, set: TileSet): void {
  const b = set.blue
  const l = newLayer()
  paint(l, (px, py) => {
    const top = 14
    if (py > 25.99 || px < 4 || px > 20) return undefined
    const inside = (m: number) => {
      if (px < 4 + m || px > 20 - m || py > 26 - m) return false
      if (py >= top) return true
      return Math.hypot((px - 12) / (8 - m), (py - top) / (6 - m)) <= 1
    }
    return inside(0) && !inside(2) ? b : undefined
  })
  lay(img, l)
  // the grille's ribs, the dial window and two knobs
  for (const x of [9, 12, 15]) fillRect(img, x, 11, 1, 7, tint(set, b, 0.35))
  fillRect(img, 8, 19, 9, 2, b)
  fillRect(img, 9, 19, 7, 1, tint(set, b, 0.6))
  setPixel(img, 8, 23, b)
  setPixel(img, 16, 23, b)
}

export const FRAZZLE_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? wineGlass(img, set) : d === 'DG' ? couch(img, set) : cathedralRadio(img, set)),
}

/** A heron's head and neck in profile, studio headphones over its crown. 18 wide, 15 tall. */
const HERON_HEAD = [
  '.........kkkkkk...',
  '........k......k..',
  '.......k...ggg..k.',
  '.......k.ggggggPPP',
  '........gggggPPqPP',
  'yyyyyyyyggeggPPqPP',
  '........gggggPPPPP',
  '.........ggggPPPP.',
  '..........ggg.....',
  '...........gg.....',
  '...........gg.....',
  '..........gg......',
  '.........ggb......',
  '........gbbbb.....',
  '.......bbbbbbbb...',
]

/** The joker: a heron in studio headphones, the doctor on the air. */
export function frazzleJoker(img: PixelImage, set: TileSet): void {
  stamp(img, 3, 4, HERON_HEAD, {
    k: set.ink,
    P: mix(set.ink, set.accentA, 0.3),
    q: set.accentA,
    g: 0xdfe5ea,
    e: set.ink,
    y: 0xd8a040,
    b: mix(set.blue, 0x9aa8b8, 0.5),
  })
  // the crest trailing back from under the headphones
  line(img, 11, 11, 7, 13, set.ink)
  jokerWord(img, set.ink)
}

/** The flower: an orchid, two blooms on an arching stem, a bud at its tip and two broad leaves. */
export function frazzleFlower(img: PixelImage, set: TileSet): void {
  const petal = set.petal ?? 0xf2d8ee
  const edgeC = mix(set.accentB, set.ink, 0.4)
  // the stem arching over, the leaves at its foot
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const x = Math.round(7 + 10 * t)
    const y = Math.round(23 - 15 * Math.sin(t * 1.7))
    setPixel(img, x, y, shade(set, set.green, 0.1))
  }
  const leaves = newLayer()
  ellipse(leaves, 8, 23.5, 5, 1.6, set.green, -12)
  ellipse(leaves, 13.5, 23.2, 4.2, 1.4, tint(set, set.green, 0.2), 15)
  outline(leaves, shade(set, set.green, 0.45))
  lay(img, leaves)
  const bloom = (cx: number, cy: number, s: number) => {
    const l = newLayer()
    for (const deg of [-90, 150, 30]) ellipse(l, cx + Math.cos((deg * Math.PI) / 180) * 2.4 * s, cy + Math.sin((deg * Math.PI) / 180) * 2.4 * s, 2 * s, 1 * s, petal, deg)
    for (const deg of [200, -20]) ellipse(l, cx + Math.cos((deg * Math.PI) / 180) * 2.2 * s, cy + Math.sin((deg * Math.PI) / 180) * 2 * s, 2.3 * s, 1.6 * s, petal, deg)
    outline(l, edgeC)
    lay(img, l)
    disc(img, cx, cy + 1 * s, 1.1 * s, set.petalCenter ?? set.red)
    setPixel(img, Math.floor(cx), Math.floor(cy), 0xf2c23a)
  }
  // the upper bloom sits low and right enough to clear the corner index, the lower one a touch after it
  bloom(9, 13.5, 1.15)
  bloom(15, 16, 1)
  disc(img, 17.5, 9.5, 1, mix(petal, set.accentB, 0.5))
}

/**
 * The back: a chrome studio microphone, centered (x 7-15, y 4-24): a grilled capsule in its yoke,
 * on a stem and base, over mahogany grain.
 */
export function frazzleBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  // the grain, on the back itself
  for (let y = 2; y <= 26; y++)
    for (let x = 1; x <= 21; x++) {
      const g = Math.sin(y * 0.9 + Math.sin(x * 0.35 + y * 0.12) * 2.2)
      if (g > 0.86) setPixel(img, x, y, mix(set.back, set.backHighlight, 0.3))
      else if (g < -0.9 || hash(x, y, 4) < 0.03) setPixel(img, x, y, mix(set.back, set.backShade, 0.6))
    }
  const chrome = set.motif ?? 0xd2d6de
  const dark = shade(set, chrome, 0.45)
  // the capsule: a rounded box with grille lines, lit on the left
  paint(art, (px, py) => {
    const ax = Math.abs(px - BCX)
    if (py < 4 || py > 15) return undefined
    const corner = (py < 6 || py > 13) && ax > 2.5
    if (ax > 3.5 || corner) return undefined
    if (Math.floor(py) % 2 === 1 && ax < 2.5 && py > 5 && py < 14) return dark
    return px < BCX - 1.5 ? WHITE : chrome
  })
  // the yoke round it, the stem and the base
  for (const s of [-1, 1]) fillRect(art, Math.floor(BCX) + s * 4, 9, 1, 6, dark)
  fillRect(art, Math.floor(BCX) - 4, 15, 9, 1, dark)
  fillRect(art, Math.floor(BCX), 16, 1, 7, chrome)
  fillRect(art, Math.floor(BCX) - 3, 23, 7, 1, chrome)
  fillRect(art, Math.floor(BCX) - 4, 24, 9, 1, dark)
  // a wine-red band round the capsule's middle
  fillRect(art, Math.floor(BCX) - 3, 9, 7, 1, set.motifAlt ?? set.accentA)
}

/** A small damask flower, 5 x 5, repeated on a staggered grid. */
const DAMASK = ['..#..', '.#.#.', '#.#.#', '.#.#.', '..#..']

/** The face material: ivory with a faint damask pattern, as on the studio's wallpaper. */
export function frazzleTexture(set: TileSet, x: number, y: number, _seed: number): Rgb | undefined {
  const row = Math.floor((y + 1) / 7)
  const u = (x + (row % 2) * 4 + 8) % 8
  const v = (y + 1) % 7
  if (u < 5 && v < 5 && DAMASK[v][u] === '#') return mix(set.face, set.faceShade, 0.55)
  return undefined
}
