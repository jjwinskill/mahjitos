/**
 * Captain Shell's suits and honors (docs/plan-qol.md, Q10): the building site on hard-hat yellow, in
 * hard hats, hazard stripes, bolts and tortoise-shell hexagons. Hex-nut Dots and a tortoise shell of
 * hexagonal scutes for the 1 Dot, traffic-cone Bams, a construction crane lifting a girder for the
 * 1 Bam (a crane, as the 1 Bam's bird should be), Craks with a stenciled 萬 under a striped sign, winds
 * on orange work-zone diamonds, a stop sign and a green hard hat for the dragons, and a frame of
 * hazard stripes for Soap.
 */
import { paint, shade, stampIn, tint } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, outlined } from './castKit'

const NUTS: Record<number, readonly string[]> = {
  4: ['.hh.', 'h..s', 'h..s', '.ss.'],
  5: ['.hhh.', 'hcccs', 'hc.cs', 'hcccs', '.sss.'],
  7: ['.hhhhh.', 'hcccccs', 'hcc.ccs', 'hc...cs', 'hcc.ccs', 'hcccccs', '.sssss.'],
}

/** A Dot: a hex nut, lit on its upper facets. The 1 Dot is a tortoise shell, a hexagon at its heart. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, NUTS[box.w], { c, h: tint(set, c, 0.4), s: shade(set, c, 0.35) })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  const b = set.blue
  const seam = shade(set, b, 0.55)
  const hexR = (dx: number, dy: number) => Math.max(...[0, 1, 2].map((k) => Math.abs(dx * Math.cos((k * Math.PI) / 3) + dy * Math.sin((k * Math.PI) / 3))))
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (d > 6.5) return undefined
    const h = hexR(dx, dy)
    if (h < 2.3) return tint(set, b, 0.55)
    if (h < 3.1) return seam
    if (Math.abs(d - 5.3) < 0.45) return seam
    if (d > 5.3) return b
    const a = Math.atan2(dy, dx) + Math.PI / 6
    const off = Math.abs(((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6)
    return off * d < 0.55 ? seam : tint(set, b, 0.3)
  })
  setPixel(img, box.x + 5, box.y + 5, tint(set, b, 0.7))
}

/** A Bam: a traffic cone with its reflective bands, on a black rubber base. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.c.', '.c.', 'cwc', 'ccc', 'kkk'] : ['.cc.', '.cc.', '.ww.', '.cc.', 'cccc', 'wwww', 'cccc', 'kkkk']
  stampIn(img, box, rows, { c, w: 0xffffff, k: set.ink })
}

/** The 1 Bam: a construction crane, lattice tower and jib, lifting a red girder. 18 wide, 18 tall. */
const CRANE = [
  '.....k............',
  '....kok...........',
  'kkkkkokkkkkkkkkkkk',
  'gg.okxokxokxokxoko',
  'ggkkkokkkkkkkkkkkk',
  '....oxo........k..',
  '....xox........k..',
  '....oxo........k..',
  '....xox........k..',
  '....oxo........k..',
  '....xox.......kkk.',
  '....oxo.......k.k.',
  '....xox.....rrrrrr',
  '....oxo.....RRRRRR',
  '....xox.....rrrrrr',
  '....oxo...........',
  '...kkkkk..........',
  '..kkkkkkk.........',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 3, 8, CRANE, { k: set.ink, o: set.accentA, x: shade(set, set.accentA, 0.4), g: 0x8a8a90, r: set.red, R: shade(set, set.red, 0.35) })
}

/** Cuts stencil bridges into a bitmap: a gap in each upright stroke where a crossbar meets it. */
function stencil(rows: readonly string[]): string[] {
  const on = (x: number, y: number) => rows[y]?.[x] === '#'
  return rows.map((row, y) =>
    [...row].map((ch, x) => (ch === '#' && on(x, y - 1) && on(x, y + 1) && (on(x - 1, y) || on(x + 1, y)) && y % 3 === 1 ? '.' : ch)).join(''),
  )
}
/**
 * The stenciled 萬 without its top row of ticks (WAN_SHORT): its bridges where they were, and its
 * bar whole, as the ticks its two bridges met are gone.
 */
const WAN_STENCIL = [CLASSIC_SHAPES.WAN_SHORT[0], ...stencil(CLASSIC_SHAPES.WAN).slice(2)]

/** A Crak: its numeral on a white sign with hazard-striped ends, its 萬 stenciled in red below. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  fillRect(img, 3, 9, 17, 7, set.ink)
  fillRect(img, 4, 10, 15, 5, 0xffffff)
  for (let y = 10; y <= 14; y++)
    for (const x of [4, 5, 17, 18]) setPixel(img, x, y, (x + y) % 4 < 2 ? set.ink : set.accentA)
  stamp(img, 6, 10, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  // The 萬's bar is the sign's bottom edge: the sign clears the corner index and the 萬 keeps its place.
  stamp(img, 4, 15, WAN_STENCIL, { '#': set.red })
}

/** Bold 7 x 9 letters that fit inside the work-zone diamond. */
const SIGN_LETTERS: Record<Wind, readonly string[]> = {
  N: ['##...##', '###..##', '###..##', '##.#.##', '##.#.##', '##.#.##', '##..###', '##..###', '##...##'],
  E: ['#######', '##.....', '##.....', '######.', '######.', '##.....', '##.....', '##.....', '#######'],
  W: ['##...##', '##...##', '##...##', '##.#.##', '##.#.##', '#######', '###.###', '##...##', '#.....#'],
  S: ['.######', '##.....', '##.....', '.#####.', '..#####', '.....##', '.....##', '.....##', '######.'],
}

/** A wind: its letter on an orange work-zone diamond with a black border. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  paint(img, (px, py) => {
    const d = Math.abs(px - 11.5) + Math.abs(py - 16)
    return d > 9.6 ? undefined : d > 8.3 ? set.ink : set.accentA
  })
  const rows = SIGN_LETTERS[w]
  stamp(img, centerX(rows), 12, rows, { '#': set.ink })
}

/** STOP in a 3 x 5 font, for the stop sign. */
const STOP = ['.##.###..#..##.', '#....#..#.#.#.#', '.#...#..#.#.##.', '..#..#..#.#.#..', '##...#...#..#..']

/** The red dragon: a stop sign, white border and all. */
function stopSign(img: PixelImage, set: TileSet): void {
  const oct = (px: number, py: number, r: number) => {
    const dx = Math.abs(px - 11.5)
    const dy = Math.abs(py - 17)
    return dx <= r && dy <= r && dx + dy <= r * 1.42
  }
  paint(img, (px, py) => (oct(px, py, 8.8) ? (oct(px, py, 8) ? (oct(px, py, 7.1) ? set.red : 0xffffff) : set.ink) : undefined))
  stamp(img, 4, 15, STOP, { '#': 0xffffff })
}

/** The green dragon: a hard hat, side on, its ridge along the crown and a brim out front. */
function hardHat(img: PixelImage, set: TileSet): void {
  const g = set.green
  outlined(img, set.ink, (l) => {
    paint(l, (px, py) => (py <= 19 && ((px - 12) / 7.4) ** 2 + ((py - 19) / 8) ** 2 <= 1 ? g : undefined))
    paint(l, (px, py) => (py > 18.5 && py < 21 && px > 2.5 && px < 20.5 ? shade(set, g, 0.25) : undefined))
  })
  paint(img, (px, py) => (Math.abs(px - 12) < 1 && py > 11.2 && py < 19 ? tint(set, g, 0.35) : undefined))
  paint(img, (px, py) => (Math.abs(Math.hypot(px - 12, py - 19) - 5.6) < 0.5 && py < 16 && px < 10 ? tint(set, g, 0.5) : undefined))
  fillRect(img, 14, 14, 3, 1, 0xffffff)
  fillRect(img, 15, 13, 1, 3, 0xffffff)
}

/** Soap: a square frame of blue hazard stripes, edged in blue. */
function hazardFrame(img: PixelImage, set: TileSet): void {
  const b = set.blue
  for (let y = 9; y <= 25; y++)
    for (let x = 4; x <= 19; x++) {
      const inner = x >= 8 && x <= 15 && y >= 13 && y <= 21
      if (inner) continue
      const edge = x === 4 || x === 19 || y === 9 || y === 25 || (x === 7 && y >= 12 && y <= 22) || (x === 16 && y >= 12 && y <= 22) || (y === 12 && x >= 7 && x <= 16) || (y === 22 && x >= 7 && x <= 16)
      if (edge || (x - y + 41) % 4 < 2) setPixel(img, x, y, b)
    }
}

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') stopSign(img, set)
  else if (d === 'DG') hardHat(img, set)
  else hazardFrame(img, set)
}

export const SHELL_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
