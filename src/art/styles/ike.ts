/**
 * Ike Isotope's suits and honors (docs/plan-qol.md, Q9 and Q10): the lab of an excitable TV
 * scientist in a bow tie. Graph-paper faces, round-bottom flask Dots and a big flask bubbling for the 1 Dot,
 * test-tube Bams with a bubble rising, a drinking-bird toy for the 1 Bam, Craks in a periodic-table
 * cell, winds built as ball-and-stick molecules, a bubbling Erlenmeyer flask and a double helix for
 * the dragons, a microscope slide for Soap, a beaker joker in his bow tie, a flower in a test tube,
 * and a white atom on a cobalt blueprint back.
 */
import { BCX, BCY, disc, ellipse, jokerWord, lay, leaf, line, mix, newLayer, outline, paint, poly, ring, shade, stampIn, tint, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, PipBox, SuitArt, TileSet, Wind } from '../tileSets'

/** Graph paper's faint cyan rule. */
const RULE = 0x5aa8c8

const FLASKS: Record<number, readonly string[]> = {
  4: ['.kk.', 'cwcc', 'cccc', '.cc.'],
  5: ['.kkk.', '.cgc.', 'cwccc', 'ccccs', '.ccs.'],
  7: ['..kkk..', '...g...', '.ccgcc.', 'cwhcccc', 'chccccs', 'ccccccs', '.cccss.'],
}

/** A Dot: a round-bottom flask, rim and neck in glass, the bulb full of the suit's color with a glint. */
const dot: DrawPip = (img, box, c, set) =>
  stampIn(img, box, FLASKS[box.w], { c, k: shade(set, c, 0.3), g: mix(c, set.face, 0.55), w: WHITE, h: tint(set, c, 0.4), s: shade(set, c, 0.25) })

/** The 1 Dot: a big round-bottom flask, blue to the neck, bubbles rising inside and a glint on the glass. */
function oneDot(img: PixelImage, box: PipBox, set: TileSet): void {
  const b = set.blue
  const cx = box.x + 6.5
  const cy = box.y + 8
  const glass = mix(b, set.face, 0.55)
  fillRect(img, cx - 3.5, box.y, 7, 1, shade(set, b, 0.3))
  fillRect(img, cx - 1.5, box.y + 1, 3, 3, glass)
  disc(img, cx, cy, 5, b)
  disc(img, cx, cy - 0.6, 4.1, b)
  paint(img, (px, py) => (Math.hypot(px - cx, py - cy) <= 5 && py < cy - 2.2 ? glass : undefined))
  fillRect(img, cx - 1.5, cy - 4, 3, 2, glass)
  for (const [dx, dy, r] of [
    [-1.6, 0.6, 1],
    [1.4, 2, 0.7],
    [0.2, -1, 0.6],
  ])
    disc(img, cx + dx, cy + dy, r, tint(set, b, 0.55))
  paint(img, (px, py) => {
    const d = Math.hypot(px - cx, py - cy)
    return d > 3.6 && d < 4.4 && px > cx + 1 && py > cy + 1 ? shade(set, b, 0.3) : undefined
  })
  setPixel(img, Math.floor(cx) - 3, Math.floor(cy) - 1, WHITE)
  setPixel(img, Math.floor(cx) - 3, Math.floor(cy), WHITE)
}

/** A Bam: a test tube with a lip, glass above the liquid, a bubble rising through it. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['kkk', '.g.', '.c.', '.c.', '.s.'] : ['kkkk', '.gg.', '.gg.', '.hc.', '.hw.', '.hc.', '.hc.', '.ss.']
  stampIn(img, box, rows, { c, k: mix(c, set.face, 0.3), g: mix(c, set.face, 0.55), h: tint(set, c, 0.4), w: WHITE, s: shade(set, c, 0.3) })
}

/** The 1 Bam: a drinking-bird toy in a top hat, on its stand, about to dip into a glass of water. 17 wide. */
const DRINKING_BIRD = [
  '....kkk..........',
  '....kkk..........',
  '...kkkkk.........',
  '...ggggg.........',
  '..gGwgggoo.......',
  '...ggggg.........',
  '.....t...........',
  '.....t...........',
  '.....t...........',
  '.sssssssss.......',
  '.s...t...s.......',
  '.s..ggg..s.......',
  '.s.gGggg.s..b...b',
  '.s.ggggg.s..bcccb',
  '.s..ggg..s..bcccb',
  '.s.......s..bbbbb',
  'sss.....sss......',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 3, 9, DRINKING_BIRD, {
    k: set.ink,
    g: set.green,
    G: tint(set, set.green, 0.5),
    w: WHITE,
    o: set.accentA,
    t: mix(set.accentB, set.face, 0.35),
    s: mix(set.ink, set.blue, 0.35),
    b: mix(set.accentB, set.ink, 0.45),
    c: set.accentB,
  })
}

/** Ike's compact 萬, 13 wide and 10 tall, to fit inside the cell. */
const WAN_CELL = [
  '...#.....#...',
  '#############',
  '...#.....#...',
  '..#########..',
  '..#...#...#..',
  '..#########..',
  '.###########.',
  '.#...#.#...#.',
  '.#..#####..#.',
  '.#.........#.',
]

/** A Crak: a periodic-table cell, its numeral up top like an atomic number, 萬 the element, shells down the side. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  // the cell's top edge sits at row 9, clear of the corner index; its tinted band runs under the
  // number's top row, and the 萬 drops its top ticks
  const edge = shade(set, set.red, 0.35)
  fillRect(img, 3, 9, 18, 1, edge)
  fillRect(img, 3, 25, 18, 1, edge)
  fillRect(img, 3, 9, 1, 17, edge)
  fillRect(img, 20, 9, 1, 17, edge)
  fillRect(img, 4, 10, 16, 1, mix(set.face, set.red, 0.25))
  stamp(img, 5, 10, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  // electron shells, as dots down the right of the number
  for (let k = 0; k < Math.min(n, 3); k++) setPixel(img, 18, 10 + k * 2, set.ink)
  stamp(img, 5, 16, WAN_CELL.slice(1), { '#': set.red })
}

/** A wind: its letter built as a ball-and-stick molecule, atoms at the corners joined by bonds. */
const MOLECULES: Record<Wind, { atoms: readonly (readonly [number, number])[]; bonds: readonly (readonly [number, number])[] }> = {
  N: {
    atoms: [
      [6, 23],
      [6, 11],
      [17, 23],
      [17, 11],
    ],
    bonds: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  },
  E: {
    atoms: [
      [17, 11],
      [7, 11],
      [7, 17],
      [15, 17],
      [7, 24],
      [17, 24],
    ],
    bonds: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
    ],
  },
  W: {
    atoms: [
      [4, 11],
      [8, 24],
      [12, 15],
      [16, 24],
      [20, 11],
    ],
    bonds: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  S: {
    atoms: [
      [17, 11],
      [10, 9],
      [6, 14],
      [17, 19],
      [14, 24],
      [6, 22],
    ],
    bonds: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
    ],
  },
}

const ATOM = ['.cc.', 'cwcc', 'cccs', '.ss.']

function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const { atoms, bonds } = MOLECULES[w]
  const stick = mix(set.ink, set.face, 0.4)
  for (const [a, b] of bonds) {
    const [x0, y0] = atoms[a]
    const [x1, y1] = atoms[b]
    line(img, x0, y0, x1, y1, stick)
    line(img, x0 - 1, y0, x1 - 1, y1, stick)
  }
  for (const [x, y] of atoms) stamp(img, x - 2, y - 2, ATOM, { c: set.ink, w: tint(set, set.ink, 0.7), s: shade(set, set.ink, 0.5) })
}

/** The red dragon: an Erlenmeyer flask of red liquid, bubbling over the neck. */
function flask(img: PixelImage, set: TileSet): void {
  const glassEdge = mix(set.ink, set.accentB, 0.3)
  const f = newLayer()
  poly(f, [
    [9.5, 10],
    [14.5, 10],
    [14.5, 14],
    [19.5, 24],
    [19, 25],
    [5, 25],
    [4.5, 24],
    [9.5, 14],
  ], mix(set.accentB, set.face, 0.6))
  outline(f, glassEdge)
  lay(img, f)
  fillRect(img, 8, 9, 8, 1, glassEdge)
  poly(img, [
    [7.6, 18],
    [16.4, 18],
    [19, 23.5],
    [5, 23.5],
  ], set.red)
  fillRect(img, 8, 18, 8, 1, tint(set, set.red, 0.4))
  for (const [x, y] of [
    [10, 21],
    [14, 20],
    [12, 22],
  ])
    setPixel(img, x, y, tint(set, set.red, 0.6))
  // bubbles rising out of the neck
  ring(img, 12, 6.5, 1.2, 2, set.red)
  ring(img, 15.5, 4, 0.6, 1.4, tint(set, set.red, 0.3))
  disc(img, 10, 3.5, 0.9, set.red)
  setPixel(img, 12, 12, WHITE)
  setPixel(img, 12, 15, set.red)
  setPixel(img, 11, 16, set.red)
}

/** The green dragon: a double helix, two strands twisting with base pairs across. */
function helix(img: PixelImage, set: TileSet): void {
  const front = set.green
  const back = tint(set, set.green, 0.5)
  const rung = [set.accentA, mix(set.accentB, set.ink, 0.25)]
  // the twist starts narrow enough at the top that the left strand clears the corner index
  for (let y = 7; y <= 25; y++) {
    const t = ((y - 7) / 18) * Math.PI * 2 + 0.17
    const a = 11.5 + 6 * Math.sin(t)
    const b = 11.5 - 6 * Math.sin(t)
    if (y % 3 === 0) {
      const [l, r] = a < b ? [a, b] : [b, a]
      for (let x = Math.round(l) + 1; x < Math.round(r) - 1; x++) setPixel(img, x, y, rung[(x < 11.5 ? 0 : 1) ^ (Math.floor(y / 3) % 2)])
    }
    const draw = (x: number, c: Rgb) => {
      setPixel(img, Math.round(x) - 1, y, c)
      setPixel(img, Math.round(x), y, c)
    }
    if (Math.cos(t) > 0) {
      draw(b, back)
      draw(a, front)
    } else {
      draw(a, back)
      draw(b, front)
    }
  }
}

/** Soap: a microscope slide in blue, its frosted label up top and a cover slip over a cell. */
function slide(img: PixelImage, set: TileSet): void {
  const b = set.blue
  // two rows shorter at the top than it was, to clear the corner index
  fillRect(img, 6, 9, 12, 2, b)
  fillRect(img, 6, 24, 12, 2, b)
  fillRect(img, 6, 9, 2, 17, b)
  fillRect(img, 16, 9, 2, 17, b)
  // the frosted label: fine hatching
  for (let x = 9; x <= 14; x++) for (let y = 12; y <= 14; y++) if ((x + y) % 2 === 0) setPixel(img, x, y, tint(set, b, 0.35))
  // the cover slip and the cell under it
  fillRect(img, 9, 16, 6, 1, b)
  fillRect(img, 9, 22, 6, 1, b)
  fillRect(img, 9, 16, 1, 7, b)
  fillRect(img, 14, 16, 1, 7, b)
  ellipse(img, 12, 19.5, 1.6, 1.3, tint(set, b, 0.5))
  setPixel(img, 12, 19, b)
}

export const IKE_SUITS: SuitArt = {
  dot,
  oneDot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? flask(img, set) : d === 'DG' ? helix(img, set) : slide(img, set)),
}

/**
 * A beaker with a spout and graduation marks, bubbling over, wearing Ike's orange bow tie. 13 wide
 * and 10 tall: short enough to stand below the corner index, over the word.
 */
const BEAKER = [
  '.kkkkkkkkkkk.',
  'kk.........k.',
  '.k.......m.k.',
  '.kllllllllllk',
  '.kcccccccc.mk',
  '.kcbbcbbcc.k.',
  '.kccbbbcccmk.',
  '.kcbbcbbcc.k.',
  '.kcccccccc.k.',
  '..kkkkkkkkk..',
]

export function ikeJoker(img: PixelImage, set: TileSet): void {
  stamp(img, 5, 9, BEAKER, {
    k: mix(set.accentB, set.ink, 0.45),
    l: tint(set, set.green, 0.4),
    c: set.green,
    b: set.accentA,
    m: set.ink,
  })
  // the bow tie's knot
  setPixel(img, 9, 15, shade(set, set.accentA, 0.3))
  // bubbles over the rim
  ring(img, 9.5, 6.5, 0.6, 1.4, tint(set, set.green, 0.2))
  disc(img, 13.5, 7.5, 0.9, set.green)
  setPixel(img, 16, 5, set.green)
  jokerWord(img, set.ink)
}

/** A flower in a test tube of water, clipped in a little rack. */
export function ikeFlower(img: PixelImage, set: TileSet): void {
  const glass = mix(set.accentB, set.ink, 0.4)
  line(img, 11, 11, 11, 22, set.green)
  const l = newLayer()
  leaf(l, 11.5, 16.5, 5.5, 1.8, -35, set.green, tint(set, set.green, 0.35))
  outline(l, shade(set, set.green, 0.45))
  lay(img, l)
  // the tube
  fillRect(img, 9, 13, 1, 11, glass)
  fillRect(img, 13, 13, 1, 11, glass)
  fillRect(img, 8, 13, 6, 1, glass)
  fillRect(img, 10, 24, 3, 1, glass)
  for (let y = 18; y <= 23; y++) {
    setPixel(img, 10, y, set.accentB)
    setPixel(img, 12, y, set.accentB)
  }
  setPixel(img, 12, 20, WHITE)
  // the rack
  fillRect(img, 4, 21, 16, 1, set.ink)
  fillRect(img, 5, 22, 1, 3, set.ink)
  fillRect(img, 18, 22, 1, 3, set.ink)
  // the blossom: six petals round a gold heart, sat down in the tube's mouth, clear of the corner index
  const petals = newLayer()
  for (let k = 0; k < 6; k++) {
    const a = (k * 60 * Math.PI) / 180
    disc(petals, 11.5 + Math.cos(a) * 2.6, 10.5 + Math.sin(a) * 2.6, 1.7, set.accentA)
  }
  outline(petals, shade(set, set.accentA, 0.45))
  lay(img, petals)
  disc(img, 11.5, 10.5, 1.4, 0xffc23a)
}

/** The back: a white atom on a cobalt blueprint, three orbits round a nucleus of protons and neutrons. */
export function ikeBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  const grid = mix(set.back, set.backHighlight, 0.2)
  for (let y = 2; y <= 26; y++) for (let x = 1; x <= 21; x++) if ((x - 1) % 4 === 2 || (y - 2) % 4 === 0) setPixel(img, x, y, grid)
  const white = set.motif ?? WHITE
  for (const deg of [90, 30, 150]) {
    const a = (deg * Math.PI) / 180
    paint(art, (px, py) => {
      const dx = px - BCX
      const dy = py - BCY
      const u = dx * Math.cos(a) + dy * Math.sin(a)
      const v = -dx * Math.sin(a) + dy * Math.cos(a)
      const e = Math.sqrt((u / 9.6) ** 2 + (v / 3.3) ** 2)
      return Math.abs(e - 1) * 3.3 < 0.5 ? white : undefined
    })
  }
  // electrons, one on each orbit, symmetric about the middle
  for (const [x, y] of [
    [BCX, BCY - 9.4],
    [BCX, BCY + 9.4],
    [BCX - 8.1, BCY - 4.7],
    [BCX + 8.1, BCY + 4.7],
  ])
    disc(art, x, y, 1.2, set.accentB)
  // the nucleus
  disc(art, BCX, BCY, 2.9, set.backShade)
  for (const [dx, dy, c] of [
    [-1, -1, set.accentA],
    [1, -1, set.motifAlt ?? 0xffc23a],
    [-1, 1, set.motifAlt ?? 0xffc23a],
    [1, 1, set.accentA],
  ] as const)
    disc(art, BCX + dx, BCY + dy, 1.2, c)
}

/** Graph paper: a faint cyan rule every fourth pixel, darker where the lines cross. */
export function ikeTexture(set: TileSet, x: number, y: number, _seed: number): Rgb | undefined {
  const col = x % 4 === 3
  const row = y % 4 === 1
  if (col && row) return mix(set.face, RULE, 0.24)
  if (col || row) return mix(set.face, RULE, 0.14)
  return undefined
}
