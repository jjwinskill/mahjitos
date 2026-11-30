/**
 * Solid Gold's suits and honors (docs/plan-qol.md, Q10): the crown jewels, on polished gold. Cut-gem
 * Dots (sapphire, emerald and ruby) and a big brilliant for the 1 Dot, medal-ribbon Bams, a
 * peacock with its tail fanned for the 1 Bam, Craks on a red enamel shield, crowned winds, a
 * two-handled trophy and a laurel wreath for the dragons, and an ornate frame for Soap. Everything
 * is embossed (glyphFx). The sparkle joker, the chrysanthemum and the sparkle back are its own from
 * before.
 */
import { disc, ellipse, lay, leaf, mix, newLayer, outline, paint, ring, shade, stampIn, tint, twinkle, WHITE } from '../draw'
import { fillRect, setPixel, stamp, type PixelImage, type Rgb } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const GEMS: Record<number, readonly string[]> = {
  4: ['.hc.', 'hwcs', '.cs.', '..s.'],
  5: ['.hcc.', 'hwccs', 'hhcss', '.hcs.', '..s..'],
  7: ['..hcc..', '.hwccs.', 'hhhccss', '.hhcss.', '..hcs..', '..hcs..', '...s...'],
}

/** Gem colors: lit facets toward white, shadowed ones toward the outline, a white sparkle. */
const gemPalette = (c: Rgb, set: TileSet) => ({ c, h: mix(c, WHITE, 0.4), s: shade(set, c, 0.35), w: WHITE })

/** A Dot: a cut gem seen from the side, its crown lit from the left. The 1 Dot is a big brilliant. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, GEMS[box.w], gemPalette(c, set))
  const p = gemPalette(c, set)
  const cx = box.x + 6.5
  // half-widths row by row: a crown of three rows, the girdle, then the pavilion to its point
  const half = [3.5, 5, 6.5, 6.5, 5.6, 4.8, 4, 3.2, 2.5, 1.8, 1.2, 0.6]
  half.forEach((hw, r) => {
    const y = box.y + r
    for (let x = box.x; x < box.x + 13; x++) {
      const dx = x + 0.5 - cx
      if (Math.abs(dx) > hw) continue
      let col = p.c
      if (r < 3) col = dx < -1.5 ? p.h : dx > 1.5 ? p.s : tint(set, c, 0.15)
      else if (r === 3) col = shade(set, c, 0.15)
      else col = Math.abs(Math.abs(dx) - (hw * 0.45)) < 0.5 ? p.h : dx > 0 ? p.s : p.c
      setPixel(img, x, y, col)
    }
  })
  twinkle(img, box.x + 3, box.y + 1, mix(c, WHITE, 0.6))
}

/** A Bam: a winner's medal ribbon, lit down its left edge, with the medal hanging at its foot. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['hcs', 'hcs', 'hcs', 'mwm', '.n.'] : ['hccs', 'hccs', 'hccs', 'hccs', 'hccs', '.cs.', 'mwmm', '.nn.']
  stampIn(img, box, rows, { c, h: mix(c, WHITE, 0.35), s: shade(set, c, 0.3), m: set.accentA, w: WHITE, n: set.accentB })
}

/** The 1 Bam: a peacock, its tail fanned behind it with an eye in every feather. */
function oneBam(img: PixelImage, set: TileSet): void {
  const g = set.green
  const fan = newLayer()
  paint(fan, (px, py) => {
    const d = Math.hypot(px - 13.5, py - 22)
    return d <= 9.5 && py <= 23 && px > 4 ? g : undefined
  })
  outline(fan, shade(set, g, 0.5))
  lay(img, fan)
  // feather spines and eyes along the fan's rim
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * (1.05 + (k * 0.9) / 6)
    const ex = 13.5 + Math.cos(a) * 7.4
    const ey = 22 + Math.sin(a) * 7.4
    disc(img, ex, ey, 1.3, set.accentB)
    setPixel(img, Math.floor(ex), Math.floor(ey), set.blue)
  }
  // the bird: a blue body and neck, a small head with a crest
  const bird = newLayer()
  ellipse(bird, 10.5, 20, 2.6, 3.6, set.blue, -12)
  paint(bird, (px, py) => (py > 11 && py < 18 && Math.abs(px - (9.5 + (py - 11) * 0.12)) < 1.1 ? set.blue : undefined))
  disc(bird, 9.3, 11.2, 1.6, set.blue)
  outline(bird, shade(set, set.blue, 0.5))
  lay(img, bird)
  setPixel(img, 8, 11, WHITE)
  setPixel(img, 7, 12, set.ink)
  setPixel(img, 6, 12, set.accentB)
  for (const x of [8, 10, 11]) setPixel(img, x, 8 + (x === 10 ? 0 : 1), set.accentB)
  setPixel(img, 9, 9, shade(set, set.blue, 0.3))
  setPixel(img, 10, 9, shade(set, set.blue, 0.3))
}

/** Solid Gold's 萬, 13 wide and 11 tall, cut into the shield. */
const WAN_SHIELD = [
  '..#.......#..',
  '#############',
  '..#.......#..',
  '..#########..',
  '..#...#...#..',
  '..#########..',
  '......#......',
  '.###########.',
  '.#...#.#...#.',
  '.#..#####..#.',
  '.#........##.',
]

/**
 * A Crak: its numeral above a red enamel shield, the 萬 picked out in pale gold. The numeral sits
 * clear of the corner index, so the shield is two rows shorter and its 萬 drops the top ticks.
 */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  const shield = newLayer()
  paint(shield, (px, py) => {
    if (py < 15 || py > 26) return undefined
    const hw = py < 20 ? 8.5 : 8.5 * Math.sqrt(Math.max(0, 1 - ((py - 20) / 6.2) ** 2))
    return Math.abs(px - 11.5) <= hw ? set.red : undefined
  })
  outline(shield, shade(set, set.red, 0.5))
  lay(img, shield)
  stamp(img, 5, 15, WAN_SHIELD.slice(1), { '#': set.accentA })
}

/** A small crown, 11 wide and 5 tall: three points with jewels, a band. */
const CROWN = ['#....#....#', '##..###..##', '###########', '#r#b#g#b#r#', '###########']

/** A wind: its bold letter under a little crown set with the suit colors' jewels. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  const metal = mix(set.ink, set.accentB, 0.35)
  stamp(img, 6, 9, CROWN, { '#': metal, r: set.red, g: set.green, b: set.blue })
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w]
  stamp(img, 11 - Math.floor(rows[0].length / 2), 15, rows, { '#': set.ink })
}

/**
 * The red dragon: a tall two-handled trophy on a long stem and a stepped plinth, a highlight down
 * the bowl. The bowl's rim is rounded at its corners so it clears the corner index.
 */
function trophy(img: PixelImage, set: TileSet): void {
  const r = set.red
  const cup = newLayer()
  paint(cup, (px, py) => {
    const dx = Math.abs(px - 11.5)
    // bowl: straight-sided, rounding at the bottom
    if (py >= 9 && py <= 17) return dx <= (py < 10 ? 3.5 : py < 14 ? 4.5 : 4.5 * Math.sqrt(Math.max(0, 1 - ((py - 14) / 3.6) ** 2))) ? r : undefined
    if (py > 17 && py <= 20) return dx <= 1 ? r : undefined
    if (py > 20 && py <= 22) return dx <= 2.5 ? r : undefined
    if (py > 22 && py <= 25) return dx <= 4.5 ? r : undefined
    return undefined
  })
  // small handles, high on the bowl
  ring(cup, 6, 12, 1, 2, r)
  ring(cup, 17, 12, 1, 2, r)
  outline(cup, shade(set, r, 0.5))
  lay(img, cup)
  fillRect(img, 9, 10, 1, 5, mix(r, WHITE, 0.45))
  fillRect(img, 8, 9, 7, 1, shade(set, r, 0.25))
  fillRect(img, 9, 23, 6, 1, set.accentA)
}

/**
 * The green dragon: a laurel wreath, two branches of leaves tied with a red ribbon. The wreath is a
 * little shorter than round and its top leaves curl in, so it clears the corner index.
 */
function laurel(img: PixelImage, set: TileSet): void {
  const g = set.green
  const leaves = newLayer()
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 2 + side * (0.35 + k * 0.42)
      const x = 11.5 + Math.cos(a) * 7.4
      const y = 17.5 + Math.sin(a) * 6.8
      const deg = (a * 180) / Math.PI + side * (k === 5 ? 90 : 70)
      leaf(leaves, x, y, 4.2, 1.5, deg, g, tint(set, g, 0.35))
    }
  }
  outline(leaves, shade(set, g, 0.5))
  lay(img, leaves)
  // the ribbon at the foot
  stamp(img, 9, 22, ['.rrrr.', 'rrrrrr', 'r.rr.r', '..rr..'], { r: set.red })
}

/** Soap: an ornate frame in blue, with curls at the corners and a beaded edge inside. */
function frame(img: PixelImage, set: TileSet): void {
  const b = set.blue
  fillRect(img, 6, 9, 11, 2, b)
  fillRect(img, 6, 24, 11, 2, b)
  fillRect(img, 4, 11, 2, 13, b)
  fillRect(img, 17, 11, 2, 13, b)
  for (const [x, y] of [
    [4, 9],
    [17, 9],
    [4, 24],
    [17, 24],
  ])
    disc(img, x + 1, y + 1, 1.5, b)
  for (let y = 13; y <= 22; y += 2) {
    setPixel(img, 7, y, tint(set, b, 0.35))
    setPixel(img, 15, y, tint(set, b, 0.35))
  }
  for (let x = 9; x <= 13; x += 2) {
    setPixel(img, x, 12, tint(set, b, 0.35))
    setPixel(img, x, 22, tint(set, b, 0.35))
  }
}

export const GOLD_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? trophy(img, set) : d === 'DG' ? laurel(img, set) : frame(img, set)),
}
