/**
 * Rhonda Rush's suits and honors (docs/plan-qol.md, Q10): roller derby, wheels and stars. Skate-wheel
 * Dots and a big wheel with a star hub for the 1 Dot, striped knee-sock Bams, a hummingbird at full
 * speed for the 1 Bam, Craks lettered like a jersey with a hot-pink drop shadow, winds on the
 * jammer's star, her red helmet with its star and a green referee's whistle for the dragons, and the
 * banked track's oval for Soap.
 */
import { ellipse, inStar, mix, paint, shade, stampIn, tint } from '../draw'
import { setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'
import { centerX, outlined } from './castKit'

const HUB = 0xdcdfe8

const WHEELS: Record<number, readonly string[]> = {
  4: ['.cc.', 'chhc', 'chhc', '.cc.'],
  5: ['.lcc.', 'lhhhc', 'chkhc', 'chhhc', '.ccc.'],
  7: ['..lcc..', '.lcccc.', 'lchhhcc', 'cchkhcc', 'cchhhcc', '.ccccc.', '..ccc..'],
}

/** A Dot: a skate wheel, urethane round a pale hub and its bearing. The 1 Dot is a big wheel with a star on its hub. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w !== 13) return stampIn(img, box, WHEELS[box.w], { c, l: tint(set, c, 0.45), h: HUB, k: set.ink })
  const cx = box.x + 6.5
  const cy = box.y + 6.5
  const b = set.blue
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (d > 6.5) return undefined
    if (d > 4.3) return d > 5 && d < 5.9 && dx + dy < -4 ? tint(set, b, 0.5) : b
    return HUB
  })
  paint(img, (px, py) => (inStar(px, py, cx, cy + 0.3, 3.6, 1.5) ? set.accentA : undefined))
  setPixel(img, box.x + 6, box.y + 6, set.ink)
}

/** A Bam: a striped knee sock, cuff up and toe to the right. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['cc.', 'll.', 'cc.', 'ccc', '.cc'] : ['ccc.', 'lll.', 'ccc.', 'lll.', 'ccc.', 'lll.', 'cccc', '.ccc']
  stampIn(img, box, rows, { c, l: tint(set, c, 0.62) })
}

/** The 1 Bam: a hummingbird at full speed, wings a blur, speed lines behind. 16 wide, 13 tall. */
const HUMMER = [
  '........ww......',
  '.......wwww.....',
  '......wwwww.....',
  '......wwww......',
  '.....gggw.......',
  'kkkkgkggg.......',
  '....gppggg......',
  '.....pgggggg.ss.',
  '......gggggggg..',
  '.......ggggg.ggs',
  '..........gg..gg',
  '...........g....',
  '................',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 3, 9, HUMMER, {
    w: mix(set.accentB, set.face, 0.45),
    g: set.green,
    p: set.accentA,
    k: set.ink,
    s: shade(set, set.green, 0.3),
  })
  const line = set.accentB
  for (const [x, y, n] of [
    [17, 14, 3],
    [18, 16, 3],
    [17, 18, 3],
  ])
    for (let k = 0; k < n; k++) setPixel(img, x + k, y, line)
}

/** A Crak: jersey lettering, its numeral between two stars and its 萬 with a hot-pink drop shadow. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  for (const x of [3, 19]) stamp(img, x - 1, 10, ['.s.', 'sss', 's.s'], { s: set.accentA })
  stamp(img, 4, 16, CLASSIC_SHAPES.WAN_SHORT, { '#': tint(set, set.accentA, 0.25) })
  stamp(img, 3, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
}

/** A wind: its letter on the jammer's hot-pink star. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  outlined(img, shade(set, set.accentA, 0.45), (l) =>
    paint(l, (px, py) => (inStar(px, py, 11.5, 16.9, 9.4, 4.6) ? set.accentA : undefined)),
  )
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w]
  stamp(img, centerX(rows), 11, rows, { '#': set.ink })
}

/** The red dragon: her derby helmet, a white star on the front, chin strap down. */
function helmet(img: PixelImage, set: TileSet): void {
  outlined(img, shade(set, set.red, 0.5), (l) => {
    paint(l, (px, py) => (py <= 19.5 && ((px - 11.5) / 8.2) ** 2 + ((py - 19.5) / 10.5) ** 2 <= 1 ? set.red : undefined))
    paint(l, (px, py) => (py > 18.5 && py <= 20.5 && Math.abs(px - 11.5) <= 8.6 ? shade(set, set.red, 0.3) : undefined))
  })
  paint(img, (px, py) => (inStar(px, py, 11.5, 14.2, 4.2, 1.8) ? 0xffffff : undefined))
  paint(img, (px, py) => (px > 9.2 && px < 10.8 && py > 10 && py < 12 ? tint(set, set.red, 0.5) : undefined))
  for (const [x, y] of [
    [5, 22],
    [6, 23],
    [7, 24],
    [8, 24],
    [15, 24],
    [16, 24],
    [17, 23],
    [18, 22],
  ])
    setPixel(img, x, y, set.ink)
  for (let x = 9; x <= 14; x++) setPixel(img, x, 25, set.ink)
}

/** The green dragon: a referee's whistle on its lanyard. */
function whistle(img: PixelImage, set: TileSet): void {
  const g = set.green
  for (const [x, y] of [
    [16, 8],
    [17, 9],
    [18, 10],
    [18, 11],
    [17, 12],
    [12, 8],
    [13, 7],
    [14, 7],
    [15, 7],
    [11, 9],
    [10, 10],
    [10, 11],
  ])
    setPixel(img, x, y, set.accentB)
  outlined(img, shade(set, g, 0.5), (l) => {
    ellipse(l, 13.5, 17.5, 5.5, 4, g)
    paint(l, (px, py) => (px > 3 && px < 10 && py > 13.5 && py < 17.5 ? g : undefined))
  })
  paint(img, (px, py) => (px > 4 && px < 9 && py > 14.5 && py < 15.5 ? tint(set, g, 0.45) : undefined))
  ellipse(img, 13.5, 16, 3.5, 1.2, tint(set, g, 0.35))
  setPixel(img, 10, 14, set.ink)
  setPixel(img, 11, 14, set.ink)
  ellipse(img, 13.5, 18.5, 1.6, 1.6, shade(set, g, 0.4))
  paint(img, (px, py) => (Math.abs(Math.hypot(px - 11, py - 11) - 1.6) < 0.6 ? set.ink : undefined))
}

/** Soap: the banked track's oval in blue, the inside lane dashed. */
function track(img: PixelImage, set: TileSet): void {
  paint(img, (px, py) => {
    const d = ((px - 11.5) / 9) ** 2 + ((py - 16.5) / 7.6) ** 2
    if (d <= 1 && d >= 0.62) return set.blue
    const e = ((px - 11.5) / 5.2) ** 2 + ((py - 16.5) / 3.7) ** 2
    return e <= 1 && e >= 0.6 && Math.floor(px + py) % 3 !== 0 ? tint(set, set.blue, 0.4) : undefined
  })
}

function dragon(img: PixelImage, d: 'DR' | 'DG' | 'DW', set: TileSet): void {
  if (d === 'DR') helmet(img, set)
  else if (d === 'DG') whistle(img, set)
  else track(img, set)
}

export const RHONDA_SUITS: SuitArt = { dot, bam, oneBam, crak, wind, dragon }
