/**
 * Vizige's suits, honors, joker, flower, back and face (docs/plan-qol.md, Q9 and Q10): wheat-paste
 * posters. Gray-blue photocopy paper with torn edges and strips of tape, and everything on it
 * stenciled in spray paint that drips: Dots and Bams with a run of paint below, a stencil "?" cut
 * out of the 1 Dot, a crow on a sprayed perch for the 1 Bam, Craks on a taped-up flyer, stencil
 * winds, a spray can and a dripping "?" for the dragons, a blank poster for Soap, a paste-up head
 * with a "?" for a face on the joker, a wheat stalk taped down for the flower, and a "?" poster
 * pasted over old scraps on a slate wall for the back.
 */
import { disc, hash, jokerWord, lay, mix, newLayer, paint, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

/** Fresh flyer paper, a touch whiter than the face. */
const FLYER = 0xf8fafc

/** A run of paint straight down from (x, y). */
function drip(img: PixelImage, x: number, y: number, len: number, c: Rgb): void {
  for (let k = 0; k < len; k++) setPixel(img, x, y + k, c)
}

/** The shadow along a sheet's torn edge. */
const tornEdge = (set: TileSet) => mix(set.faceShade, set.outline, 0.25)

const SPRAYS: Record<number, readonly string[]> = {
  4: ['.cc.', 'cccc', 'cccc', '..c.'],
  5: ['.ccc.', 'ccccc', 'ccccc', '.ccc.', '...c.'],
  7: ['o.ccc..', '.ccccc.', 'ccccccc', 'ccccccc', '.ccccc.', '..cccc.', '....c..'],
}

/** A Dot: a sprayed stencil disc with a run of paint below. The 1 Dot cuts a "?" out of a big one. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, SPRAYS[box.w], { c, o: tint(set, c, 0.55) })
  const l = newLayer()
  disc(l, box.x + 6.5, box.y + 5.5, 5.6, c)
  // the stencil cut: a "?" left as bare paper
  const cut = ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..']
  cut.forEach((row, dy) => [...row].forEach((ch, dx) => ch === '#' && setPixel(l, box.x + 4 + dx, box.y + 2 + dy, 0, 0)))
  lay(img, l)
  drip(img, box.x + 3, box.y + 10, 2, c)
  drip(img, box.x + 7, box.y + 11, 2, c)
  drip(img, box.x + 9, box.y + 10, 1, c)
  // overspray
  setPixel(img, box.x, box.y + 1, tint(set, c, 0.55))
  setPixel(img, box.x + 12, box.y + 3, tint(set, c, 0.55))
  setPixel(img, box.x + 11, box.y, tint(set, c, 0.55))
}

/** A Bam: a sprayed stencil bar, broken by the stencil's bridge at its node, with a drip. */
const bam: DrawPip = (img, box, c) => {
  const rows = box.h < 7 ? ['cc.', 'cc.', '...', 'cc.', '.c.'] : ['ccc.', 'ccc.', 'ccc.', '....', 'ccc.', 'ccc.', 'ccc.', '.c..']
  stampIn(img, box, rows, { c })
}

/** The 1 Bam: a crow on a sprayed green perch, the paint running off it. 16 wide, 17 tall. */
const CROW = [
  '......kkk.......',
  '.....kkkkk......',
  '....kekkkkk.....',
  '..bbkkkkkkk.....',
  '.bbbkkkkkkkk....',
  '....kkkkkkkkk...',
  '....kkhhkkkkkk..',
  '.....khhhkkkkkk.',
  '.....kkhhhhkkkkk',
  '......kkhhhkkkkk',
  '.......kkkkk.kkk',
  '........kkk...kk',
  '........l.l.....',
  '..pppppppppppp..',
  '.ppPPPPPPPPPPpp.',
  '....d.....d.....',
  '....d...........',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 8, CROW, {
    k: mix(set.ink, set.blue, 0.15),
    h: mix(set.green, set.ink, 0.35),
    e: set.face,
    b: set.ink,
    l: set.ink,
    p: set.green,
    P: shade(set, set.green, 0.3),
    d: set.green,
  })
}

/** A 13 x 10 萬 cut as a stencil: each long stroke broken by a bridge. */
const WAN_STENCIL = [
  '...#.....#...',
  '######.######',
  '...#.....#...',
  '.#####.#####.',
  '.#....#....#.',
  '.#####.#####.',
  '######.######',
  '#...#...#...#',
  '#..###.###..#',
  '#..........##',
]

/** A Crak: a flyer taped up by its top edge, its numeral stenciled in black and its 萬 sprayed red, dripping. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const edge = tornEdge(set)
  // the flyer, its bottom edge torn
  for (let x = 3; x <= 19; x++) {
    const tear = Math.floor(hash(x, n, 61) * 2.6)
    fillRect(img, x, 9, 1, 16 - tear, FLYER)
    setPixel(img, x, 25 - tear, edge)
  }
  fillRect(img, 20, 10, 1, 14, edge)
  // tape across the top
  fillRect(img, 8, 7, 7, 3, mix(set.accentA, FLYER, 0.25))
  fillRect(img, 8, 7, 1, 3, mix(set.accentA, set.outline, 0.2))
  fillRect(img, 14, 7, 1, 3, mix(set.accentA, set.outline, 0.2))
  // the 萬 without its top ticks, so the numeral sits a row lower, clear of the corner index
  stamp(img, 6, 11, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 5, 17, WAN_STENCIL.slice(1), { '#': set.red })
  drip(img, 6, 19, 2, set.red)
  drip(img, 9, 25, 1, set.red)
}

/** Stencil block letters, 9 x 11, each stroke broken where a stencil needs its bridge. */
const STENCIL: Record<Wind, readonly string[]> = {
  N: ['##.....##', '###....##', '####...##', '##.#...##', '##..#..##', '##...#.##', '##....###', '##.....##', '##.....##', '##.....##', '##.....##'],
  E: ['#######', '#######', '##.....', '##.....', '##.###.', '##.###.', '##.....', '##.....', '##.....', '#######', '#######'],
  W: ['##.....##', '##.....##', '##.....##', '##.....##', '##..#..##', '##.###.##', '##.#.#.##', '###...###', '##.....##', '#.......#', '.........'],
  S: ['.#######.', '#########', '##.......', '##.......', '.######..', '..#######', '.......##', '.......##', '#########', '.#######.', '.........'],
}

/** Where paint runs off each stencil letter: [x, y, length]. */
const WIND_DRIPS: Record<Wind, readonly (readonly [number, number, number])[]> = {
  N: [
    [8, 20, 3],
    [15, 20, 2],
  ],
  E: [
    [7, 20, 2],
    [12, 20, 3],
  ],
  W: [
    [8, 19, 2],
    [14, 19, 3],
  ],
  S: [
    [8, 19, 2],
    [15, 19, 3],
  ],
}

/** A wind: its stencil letter sprayed in black, paint running from the bottom strokes. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const c = mix(set.ink, set.blue, 0.1)
  stamp(img, 11 - Math.floor(STENCIL[w][0].length / 2), 9, STENCIL[w], { '#': c })
  for (const [x, y] of [
    [5, 9],
    [17, 10],
    [6, 17],
    [16, 19],
  ])
    setPixel(img, x, y, mix(c, set.face, 0.7))
  for (const [x, y, len] of WIND_DRIPS[w]) drip(img, x, y, len, c)
}

/** The red dragon: a can of spray paint with a "?" on its label, red mist off the nozzle. */
function sprayCan(img: PixelImage, set: TileSet): void {
  const r = set.red
  const lo = shade(set, r, 0.35)
  const metal = mix(0xb8c2ce, set.ink, 0.2)
  fillRect(img, 9, 13, 8, 12, r)
  fillRect(img, 9, 13, 1, 12, tint(set, r, 0.4))
  fillRect(img, 16, 13, 1, 12, lo)
  fillRect(img, 10, 12, 6, 1, r)
  fillRect(img, 11, 11, 4, 1, metal)
  fillRect(img, 12, 10, 2, 1, shade(set, metal, 0.2))
  fillRect(img, 9, 17, 8, 4, FLYER)
  fillRect(img, 16, 17, 1, 4, tornEdge(set))
  stamp(img, 11, 17, ['.##.', '...#', '..#.', '....'], { '#': r })
  setPixel(img, 13, 20, r)
  fillRect(img, 9, 24, 8, 1, lo)
  // the mist, thinning out to the upper left (and round the corner index, never into it)
  for (const [x, y, t] of [
    [10, 9, 0.2],
    [9, 9, 0.3],
    [8, 8, 0.35],
    [9, 7, 0.45],
    [7, 9, 0.45],
    [8, 6, 0.55],
    [7, 10, 0.55],
    [5, 9, 0.65],
    [4, 10, 0.7],
    [8, 11, 0.6],
    [3, 9, 0.75],
  ] as const)
    setPixel(img, x, y, tint(set, r, t))
}

/** A big stenciled "?", 11 wide and 16 tall. */
const QUESTION = [
  '..#######..',
  '.#########.',
  '####...####',
  '###.....###',
  '........###',
  '.......####',
  '.....#####.',
  '....#####..',
  '....###....',
  '....###....',
  '....#.#....',
  '...........',
  '....###....',
  '....###....',
  '.....#.....',
  '.....#.....',
]

/** The green dragon: the big "?", sprayed green and dripping. */
function bigQuestion(img: PixelImage, set: TileSet): void {
  stamp(img, 6, 8, QUESTION, { '#': set.green })
  drip(img, 7, 12, 3, set.green)
  drip(img, 16, 14, 2, set.green)
  setPixel(img, 4, 9, tint(set, set.green, 0.6))
  setPixel(img, 18, 11, tint(set, set.green, 0.6))
}

/** Soap: a blank poster, a blue frame taped at two corners, its bottom right corner torn away. */
function blankPoster(img: PixelImage, set: TileSet): void {
  const b = set.blue
  fillRect(img, 4, 9, 15, 2, b)
  fillRect(img, 4, 9, 2, 17, b)
  fillRect(img, 4, 24, 11, 2, b)
  fillRect(img, 17, 9, 2, 11, b)
  // the torn corner: a ragged diagonal from the bottom edge up to the right one
  for (const [x, y] of [
    [15, 24],
    [15, 23],
    [16, 22],
    [16, 21],
    [17, 20],
    [18, 20],
  ])
    setPixel(img, x, y, b)
  // the top left strip slides a pixel down its own length, so it clears the corner index
  const tape = mix(set.accentA, set.face, 0.2)
  for (let k = 0; k < 4; k++) {
    fillRect(img, 2 + k, 12 - k, 1, 2, tape)
    fillRect(img, 16 + k, 8 + k, 1, 2, tape)
  }
}

export const VIZIGE_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? sprayCan(img, set) : d === 'DG' ? bigQuestion(img, set) : blankPoster(img, set)),
}

/** A bald head and shoulders, the paste-up's print. 14 wide, 12 tall. */
const HEAD = [
  '....pppppp....',
  '...pppppppp...',
  '...ppppppppp..',
  '..pppppppppp..',
  '..pppppppppp..',
  '..pppppppppp..',
  '...pppppppp...',
  '....pppppp....',
  '.....pppp.....',
  '..pppppppppp..',
  '.pppppppppppp.',
  'pppppppppppppp',
]

/**
 * The joker: a paste-up of a bald head and shoulders, printed in gray-blue, a "?" for a face. Its
 * top left corner is torn away round the corner index, and the tape holds the top edge beside it.
 */
export function vizigeJoker(img: PixelImage, set: TileSet): void {
  const edge = tornEdge(set)
  for (let x = 4; x <= 18; x++) {
    const tear = Math.floor(hash(x, 3, 71) * 2.4)
    const top = x <= 7 ? 9 : 3
    fillRect(img, x, top, 1, 19 - top - tear, FLYER)
    setPixel(img, x, 19 - tear, edge)
  }
  fillRect(img, 19, 4, 1, 14, edge)
  stamp(img, 5, 6, HEAD, { p: mix(set.ink, set.blue, 0.45) })
  stamp(img, 10, 7, ['.##.', '#..#', '...#', '..#.', '....', '..#.'], { '#': FLYER })
  const tape = mix(set.accentA, FLYER, 0.15)
  fillRect(img, 8, 3, 4, 2, tape)
  fillRect(img, 16, 3, 4, 2, tape)
  jokerWord(img, set.ink)
}

/** The flower: a stalk of wheat for the paste (flour and water), taped down across its stem. */
export function vizigeFlower(img: PixelImage, set: TileSet): void {
  const gold = set.accentB
  const goldD = shade(set, gold, 0.3)
  const stem = mix(gold, set.green, 0.45)
  for (let y = 15; y <= 25; y++) setPixel(img, 11 + (y > 21 ? 1 : 0), y, stem)
  // two blades off the stem
  const blade = newLayer()
  paint(blade, (px, py) => {
    const t = py - 18
    if (t < 0 || t > 6) return undefined
    const l = Math.abs(px - (10.5 - t * 0.9)) < 0.8 && px < 11
    const r = Math.abs(px - (13 + (t - 2) * 0.8)) < 0.8 && t > 1 && px > 12
    return l || r ? mix(set.green, gold, 0.25) : undefined
  })
  lay(img, blade)
  // the ear: kernels in pairs up the stem, awns fanning out at the top
  for (let k = 0; k < 4; k++) {
    const y = 8 + k * 2
    stamp(img, 8, y, ['ggg..', '.gG..'], { g: gold, G: goldD })
    stamp(img, 12, y, ['..ggg', '..Gg.'], { g: gold, G: goldD })
    setPixel(img, 11, y + 1, goldD)
  }
  stamp(img, 10, 6, ['.g.', 'ggg', 'gGg'], { g: gold, G: goldD })
  // (the awns rise steeply and the lowest pair reach out level, to keep clear of the corner index)
  for (const [x0, y0, x1, y1] of [
    [9, 7, 8, 1],
    [10, 6, 10, 1],
    [12, 6, 12, 1],
    [13, 7, 14, 1],
    [8, 10, 5, 9],
    [14, 10, 17, 9],
  ])
    for (let s = 0; s <= 4; s++) setPixel(img, Math.round(x0 + ((x1 - x0) * s) / 4), Math.round(y0 + ((y1 - y0) * s) / 4), mix(gold, set.face, 0.35))
  // tape across the stem
  const tape = mix(set.accentA, set.face, 0.1)
  fillRect(img, 7, 20, 9, 3, tape)
  fillRect(img, 7, 20, 9, 1, mix(tape, WHITE, 0.4))
}

/**
 * The back: a slate wall with the scraps of old posters, and over them a fresh one pasted dead
 * center (x 4-18, y 5-23), a big "?" printed on it and tape at its top corners.
 */
export function vizigeBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  for (let y = 2; y <= 26; y++)
    for (let x = 1; x <= 21; x++) {
      const scrap = (x + y * 2) % 23 < 4 && hash(Math.floor(x / 3), Math.floor(y / 4), 5) > 0.45
      if (scrap) setPixel(img, x, y, mix(set.back, set.backHighlight, 0.35))
      else if (hash(x, y, 9) < 0.06) setPixel(img, x, y, mix(set.back, set.backShade, 0.6))
    }
  const paper = set.motif ?? set.face
  // ragged on its edges, but keeping its corners so it stays centered
  for (let y = 5; y <= 23; y++)
    for (let x = 4; x <= 18; x++) {
      const side = x === 4 || x === 18
      const end = y === 5 || y === 23
      if ((side || end) && !(side && end) && hash(x, y, 13) < 0.3) continue
      setPixel(art, x, y, paper)
    }
  stamp(art, 6, 7, QUESTION.slice(0, 15), { '#': set.motifAlt ?? set.ink })
  const tape = mix(set.accentA, paper, 0.2)
  fillRect(art, 4, 5, 4, 2, tape)
  fillRect(art, 15, 5, 4, 2, tape)
}

/** The face material: photocopy paper with fibers, a torn edge all round, and tape across two corners. */
export function vizigeTexture(set: TileSet, x: number, y: number, seed: number): Rgb | undefined {
  const { face, faceShade } = set
  const d = x - y
  if ((d >= 13 && d <= 15 && x >= 14) || (d >= -19 && d <= -17 && x <= 6)) {
    const rim = d === 13 || d === 15 || d === -19 || d === -17
    return mix(face, set.accentA, rim ? 0.42 : 0.55)
  }
  // the torn edge: runs of a darker paper where the sheet lifts and tears
  const tear = (along: number, side: number) => Math.floor(hash(Math.floor(along / 2), side, seed % 7) * 2.4)
  if (x - 1 < tear(y, 1) || 21 - x < tear(y, 2) || y - 1 < tear(x, 3) || 25 - y < tear(x, 4)) return mix(face, faceShade, 0.85)
  const h = hash(x, y, seed + 3)
  if (h < 0.03) return mix(face, WHITE, 0.6)
  if (h > 0.985) return mix(face, set.ink, 0.12)
  return undefined
}
