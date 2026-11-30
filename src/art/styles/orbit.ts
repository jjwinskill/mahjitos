/**
 * Orbit's suits and honors (docs/plan-qol.md, Q10): 1962 space-age, in orange and cream with
 * atomic teal. Starburst Dots and a Sputnik-style burst for the 1 Dot, rocket Bams and a launch for
 * the 1 Bam, Craks on a boomerang, winds riding an orbit, an atom and a flying saucer for the
 * dragons, a porthole Soap, a robot joker, an atomic flower and a starburst back. Its lines glow
 * softly (glyphFx 'glow' plus the pulse layer, TileSet.glow).
 */
import { BCX, BCY, disc, ellipse, inPoly, jokerWord, line, mix, newLayer, outline, lay, paint, poly, ring, shade, stampIn, tint, twinkle, WHITE } from '../draw'
import { setPixel, stamp, type PixelImage } from '../pixels'
import { CLASSIC_SHAPES } from '../suits'
import type { DrawPip, SuitArt, TileSet, Wind } from '../tileSets'

const BURSTS: Record<number, readonly string[]> = {
  4: ['c..c', '.hc.', '.cc.', 'c..c'],
  5: ['c.c.c', '.ccc.', 'cchcc', '.ccc.', 'c.c.c'],
  7: ['...c...', '.c.c.c.', '..ccc..', 'ccchccc', '..ccc..', '.c.c.c.', '...c...'],
}

/** A Dot: an atomic starburst. The 1 Dot is a Sputnik burst: a blue ball, eight rays with orange tips. */
const dot: DrawPip = (img, box, c, set) => {
  if (box.w === 13) {
    const cx = box.x + 6
    const cy = box.y + 6
    for (const [dx, dy, r] of [
      [0, -1, 6],
      [1, 0, 6],
      [0, 1, 6],
      [-1, 0, 6],
      [1, -1, 4],
      [1, 1, 4],
      [-1, 1, 4],
      [-1, -1, 4],
    ]) {
      line(img, cx, cy, cx + dx * r, cy + dy * r, set.red)
      setPixel(img, cx + dx * r, cy + dy * r, set.accentA)
    }
    disc(img, cx + 0.5, cy + 0.5, 2.6, set.blue)
    setPixel(img, cx - 1, cy - 1, tint(set, set.blue, 0.6))
    return
  }
  stampIn(img, box, BURSTS[box.w], { c, h: tint(set, c, 0.6) })
}

/** A Bam: a little rocket, nose up, with a porthole, fins and a flame. */
const bam: DrawPip = (img, box, c, set) => {
  const rows = box.h < 7 ? ['.h.', '.c.', '.c.', 'sCs', 's.s'] : ['.nn.', '.hc.', '.wc.', '.hc.', '.hc.', 'shcs', 'shcs', 's..s']
  stampIn(img, box, rows, { c, C: shade(set, c, 0.2), h: tint(set, c, 0.45), w: set.accentB, s: shade(set, c, 0.45), n: mix(c, 0xffffff, 0.55) })
}

/** The 1 Bam: a rocket blasting off, a starburst beside it. 13 wide, 19 tall. */
const LAUNCH = [
  '......h......',
  '.....hhc.....',
  '.....hcc.....',
  '....hhccc....',
  '....hwwcc....',
  '....hwwcc....',
  '....hhccc....',
  '....hcccc....',
  '...shcccCs...',
  '..sshccCCss..',
  '.ss.hcccC.ss.',
  '.s..hcccC..s.',
  '.....yyy.....',
  '....yoooy....',
  '....yooo y...',
  '.....yoy.....',
  '......y......',
  '..pp..y..pp..',
  '.pppp...pppp.',
]

function oneBam(img: PixelImage, set: TileSet): void {
  stamp(img, 5, 7, LAUNCH, {
    h: tint(set, set.green, 0.45),
    c: set.green,
    C: shade(set, set.green, 0.25),
    s: set.red,
    w: set.accentB,
    y: 0xffd23a,
    o: set.accentA,
    p: mix(set.faceShade, set.ink, 0.15),
  })
  twinkle(img, 18, 10, set.accentA, tint(set, set.accentA, 0.6))
  twinkle(img, 4, 14, set.accentA, tint(set, set.accentA, 0.6))
}

/** A boomerang, the 1962 coffee-table shape, as a polygon in edge coordinates. */
const BOOMERANG: readonly (readonly [number, number])[] = [
  // the left tip sits a row lower than the right, clear of the corner index
  [5.5, 9.5],
  [12, 10],
  [19.5, 8.5],
  [18.5, 15],
  [12, 13.8],
  [6.5, 15],
]

/** A Crak: its numeral on a teal boomerang badge, its 萬 below, a starburst at the badge's tip. */
function crak(img: PixelImage, n: number, set: TileSet): void {
  const badge = newLayer()
  poly(badge, BOOMERANG, mix(set.accentB, set.face, 0.55))
  outline(badge, set.green)
  lay(img, badge)
  stamp(img, 6, 9, CLASSIC_SHAPES.NUMERALS[n], { '#': set.ink })
  stamp(img, 4, 15, CLASSIC_SHAPES.WAN_SHORT, { '#': set.red })
  twinkle(img, 20, 7, set.accentA, tint(set, set.accentA, 0.6))
}

/** A wind: its bold letter on a pale orange starburst, like a 1962 motel sign. */
function wind(img: PixelImage, w: Wind, set: TileSet): void {
  paint(img, (px, py) => (inBurst(px, py, 11.5, 16.5, 9.6, 5.2, 8) ? mix(set.accentA, set.face, 0.62) : undefined))
  const rows = CLASSIC_SHAPES.WIND_LETTERS[w]
  stamp(img, 11 - Math.floor(rows[0].length / 2), 11, rows, { '#': set.ink })
}

/** True inside an n-point burst: long rays of radius `outer`, valleys at `inner`. */
function inBurst(px: number, py: number, cx: number, cy: number, outer: number, inner: number, n: number): boolean {
  const pts: [number, number][] = []
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n
    const r = i % 2 === 0 ? outer : inner
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  return inPoly(px, py, pts)
}

/** The red dragon: an atom, three orbits round a red nucleus, electrons in teal. */
function atom(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 17.5
  const orbits = newLayer()
  for (const deg of [0, 60, 120]) {
    const a = (deg * Math.PI) / 180
    paint(orbits, (px, py) => {
      const dx = px - cx
      const dy = py - cy
      const u = dx * Math.cos(a) + dy * Math.sin(a)
      const v = -dx * Math.sin(a) + dy * Math.cos(a)
      const d = (u / 9.2) ** 2 + (v / 3.2) ** 2
      return d <= 1 && d >= 0.7 ? set.red : undefined
    })
  }
  lay(img, orbits)
  disc(img, cx, cy, 2.7, set.red)
  setPixel(img, 10, 16, tint(set, set.red, 0.6))
  for (const [x, y] of [
    [20, 17],
    [7, 10],
    [6, 24],
  ])
    disc(img, x + 0.5, y + 0.5, 1.1, set.green)
}

/** The green dragon: a flying saucer with a glass dome, its lights on. */
function saucer(img: PixelImage, set: TileSet): void {
  const s = newLayer()
  ellipse(s, 11.5, 12.5, 4.2, 3.6, mix(set.accentB, WHITE, 0.45))
  ellipse(s, 11.5, 16.5, 9.6, 3.3, set.green)
  ellipse(s, 11.5, 15.6, 8.4, 1.4, tint(set, set.green, 0.45))
  outline(s, shade(set, set.green, 0.5))
  lay(img, s)
  for (const x of [5, 8, 11, 14, 17]) setPixel(img, x, 18, set.accentA)
  setPixel(img, 10, 11, WHITE)
  // its beam, in dashes
  for (const [x0, x1, y] of [
    [9, 13, 21],
    [8, 14, 23],
    [7, 15, 25],
  ])
    for (let x = x0; x <= x1; x += 2) setPixel(img, x + (y === 23 ? 1 : 0), y, mix(set.accentB, set.face, 0.35))
}

/** Soap: a riveted porthole, a rounded frame in blue with a thin ring inside. */
function porthole(img: PixelImage, set: TileSet): void {
  const inStadium = (px: number, py: number, hw: number, hh: number, r: number) => {
    const dx = Math.max(Math.abs(px - 11.5) - (hw - r), 0)
    const dy = Math.max(Math.abs(py - 17.5) - (hh - r), 0)
    return dx * dx + dy * dy <= r * r
  }
  paint(img, (px, py) => (inStadium(px, py, 7, 8.5, 4) && !inStadium(px, py, 5, 6.5, 2.6) ? set.blue : undefined))
  paint(img, (px, py) => (inStadium(px, py, 3.9, 5.4, 1.8) && !inStadium(px, py, 2.9, 4.4, 1.2) ? set.blue : undefined))
  for (const [x, y] of [
    [5, 10],
    [17, 10],
    [5, 24],
    [17, 24],
  ])
    setPixel(img, x, y, tint(set, set.blue, 0.6))
}

export const ORBIT_SUITS: SuitArt = {
  dot,
  bam,
  oneBam,
  crak,
  wind,
  dragon: (img, d, set) => (d === 'DR' ? atom(img, set) : d === 'DG' ? saucer(img, set) : porthole(img, set)),
}

/** A friendly 1962 robot: a boxy head, round eyes, a grille mouth and a starburst on its antenna. */
const ROBOT = [
  '.......y.......',
  '......yoy......',
  '.......y.......',
  '.......a.......',
  '..kkkkkkkkkkk..',
  '.kgggggggggggk.',
  'okgweeggggweekgo',
  'okgeeeggggeeekgo',
  '.kgggggggggggk.',
  '.kggmmmmmmmggk.',
  '.kgggggggggggk.',
  '..kkkkkkkkkkk..',
]

export function robotJoker(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 6, ROBOT, {
    y: 0xffd23a,
    o: set.accentA,
    a: set.ink,
    k: set.ink,
    g: set.accentB,
    w: WHITE,
    e: set.red,
    m: set.ink,
  })
  jokerWord(img, set.ink)
}

/** An atomic flower: thin rays with ball tips, orange and teal, over a stem and two boomerang leaves. */
export function starburstFlower(img: PixelImage, set: TileSet): void {
  const cx = 12
  const cy = 13
  line(img, 12, 16, 12, 25, set.green)
  poly(img, [
    [12, 22],
    [6, 19],
    [5, 20.5],
    [12, 24],
  ], set.green)
  poly(img, [
    [13, 20],
    [19, 17.5],
    [20, 19],
    [13, 22],
  ], tint(set, set.green, 0.25))
  const rays: [number, number, number][] = [
    [0, -1, 6],
    [1, -1, 4],
    [1, 0, 6],
    [1, 1, 4],
    [0, 1, 3],
    [-1, 1, 4],
    [-1, 0, 6],
    [-1, -1, 4],
  ]
  rays.forEach(([dx, dy, r], i) => {
    line(img, cx, cy, cx + dx * r, cy + dy * r, shade(set, set.accentA, 0.2))
    disc(img, cx + dx * r + 0.5, cy + dy * r + 0.5, 1.1, i % 2 ? set.green : set.accentA)
  })
  disc(img, cx + 0.5, cy + 0.5, 1.6, set.red)
}

/** The back: a cream starburst inside a teal orbit ring, on burnt orange. */
export function atomicBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  const burst = set.motif ?? set.face
  const orbit = set.motifAlt ?? set.accentB
  ring(art, BCX, BCY, 7.2, 8.2, orbit)
  paint(art, (px, py) => (inStarburst(px, py) ? burst : undefined))
  disc(art, BCX, BCY, 1.6, orbit)
}

/** A twelve-point starburst about the back's middle, long and short rays alternating. */
function inStarburst(px: number, py: number): boolean {
  const pts: [number, number][] = []
  for (let i = 0; i < 24; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 12
    const r = i % 4 === 0 ? 6.4 : i % 2 === 0 ? 4.6 : 1.7
    pts.push([BCX + Math.cos(a) * r, BCY + Math.sin(a) * r])
  }
  return inPoly(px, py, pts)
}

