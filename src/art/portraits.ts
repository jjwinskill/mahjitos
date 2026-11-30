/**
 * Opponent portraits: a 40x40 bust of each of the 21 characters (docs/cast.md, and the seven
 * newcomers in docs/plan-qol.md, Q9) in eight moods, plus a silhouette for the locked ones. Drawn
 * in code, pure (no DOM, no Node), like the tiles.
 *
 * How a portrait is built:
 * - Each character has a base drawing (body, head, accessories) and a face function that draws the
 *   eyes, brows and mouth for a mood on top of it. Bases are drawn once per pose and cached. A pose
 *   is how a dog's ears sit: up, pinned back when annoyed, drooping when sad.
 * - The face comes in three pieces (Face): the eyes, the mouth, and the rest (brows, tears, hands,
 *   bubbles). A blink changes only the eyes and talking only the mouth, so both line up pixel for
 *   pixel with idle: the game swaps them in for an idle blink and for chatter without a jump.
 * - The base is made of parts. Each part is drawn on its own layer and gets its own 1px outline
 *   before it's laid down, so a head drawn over a body leaves a dark line where they meet.
 * - Shapes use edge coordinates: x = 20 is the image's center line, so a shape centered there comes
 *   out symmetric. Light comes from the top left, like the tiles: parts shade on the bottom right,
 *   and the shine in both eyes sits on the top left (stampTwin, not a mirrored pair).
 */
import type { CharacterId } from '../cast/chatter'
import { createImage, fillRect, setPixel, stamp, type PixelImage, type Rgb } from './pixels'

export type { CharacterId } from '../cast/chatter'
/**
 * The seven characters added in the QoL phase. Their cast entries arrive in a later chunk; until
 * then the portraits accept them alongside the cast, and once they join CharacterId this is a no-op.
 */
export type NewcomerId = 'vizige' | 'troll' | 'bigfoot' | 'frazzle' | 'ike' | 'kapow' | 'lenin'
/** Everyone with a portrait. */
export type PortraitId = CharacterId | NewcomerId
/**
 * idle, happy, sad and think are the reaction faces; blink (idle with the eyes shut) and talk (idle
 * with the mouth open) animate idle; annoyed is for a barking or table-humping dog nearby; shock is
 * for surprises (a cheat swap, a big call, someone's Mah Jongg).
 */
export type Mood = 'idle' | 'happy' | 'sad' | 'think' | 'blink' | 'talk' | 'annoyed' | 'shock'

/**
 * Seasonal dress, for a character who changes with the calendar: the Lenin statue wears string
 * lights in December and rainbow colors in June. Everyone else looks the same all year.
 */
export type Season = 'plain' | 'christmas' | 'pride'
export const SEASONS: readonly Season[] = ['plain', 'christmas', 'pride']

/** The season for a date: December is 'christmas', June is 'pride', the rest 'plain'. */
export function seasonOn(date: Date): Season {
  const month = date.getMonth()
  return month === 11 ? 'christmas' : month === 5 ? 'pride' : 'plain'
}

export const PORTRAIT_SIZE = 40
const S = PORTRAIT_SIZE

// ---------------------------------------------------------------------------------------------
// Shared colors

const INK = 0x2d2433
const SHINE = 0xffffff
const TEAR = 0x6cc6f2
const MOUTH = 0x7a2e3a
const TONGUE = 0xf07c8c
const TEETH = 0xfff8ee
const BLUSH = 0xf4949a

// ---------------------------------------------------------------------------------------------
// Drawing helpers

type Pt = readonly [number, number]

function blank(): PixelImage {
  return createImage(S, S)
}

function alphaAt(img: PixelImage, x: number, y: number): number {
  return x < 0 || y < 0 || x >= img.w || y >= img.h ? 0 : img.data[(y * img.w + x) * 4 + 3]
}

function colorAt(img: PixelImage, x: number, y: number): Rgb {
  const i = (y * img.w + x) * 4
  return (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2]
}

/** A filled ellipse centered at (cx, cy), optionally turned by `deg` degrees (clockwise). */
function ellipse(img: PixelImage, cx: number, cy: number, rx: number, ry: number, c: Rgb, deg = 0): void {
  const a = (deg * Math.PI) / 180
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - cx
      const dy = y + 0.5 - cy
      const u = dx * cos + dy * sin
      const v = -dx * sin + dy * cos
      if ((u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1) setPixel(img, x, y, c)
    }
}

function circle(img: PixelImage, cx: number, cy: number, r: number, c: Rgb): void {
  ellipse(img, cx, cy, r, r, c)
}

/** A filled polygon (pixel centers inside it are filled). */
function poly(img: PixelImage, pts: readonly Pt[], c: Rgb): void {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const px = x + 0.5
      const py = y + 0.5
      let inside = false
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i]
        const [xj, yj] = pts[j]
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
      }
      if (inside) setPixel(img, x, y, c)
    }
}

const rect = fillRect
const px = setPixel

/** Recolors the opaque pixels (only those of color `from`, if given) wherever `fn` returns a color. */
function paint(img: PixelImage, from: Rgb | null, fn: (x: number, y: number) => Rgb | undefined): void {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (!alphaAt(img, x, y) || (from !== null && colorAt(img, x, y) !== from)) continue
      const c = fn(x, y)
      if (c !== undefined) setPixel(img, x, y, c)
    }
}

/** Clears pixels wherever `fn` is true. */
function erase(img: PixelImage, fn: (x: number, y: number) => boolean): void {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) if (fn(x, y)) img.data[(y * S + x) * 4 + 3] = 0
}

/**
 * Shades an edge: pixels of color `from` whose neighbor at (dx, dy) is empty become `to`. Off the
 * canvas counts as filled, so a bust's cut-off bottom isn't shaded.
 */
function rim(img: PixelImage, from: Rgb, to: Rgb, dx: number, dy: number): void {
  const hits: Pt[] = []
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (!alphaAt(img, x, y) || colorAt(img, x, y) !== from) continue
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue
      if (!alphaAt(img, nx, ny)) hits.push([x, y])
    }
  for (const [x, y] of hits) setPixel(img, x, y, to)
}

/** A 1px outline around everything opaque on this layer (4-neighbor, so curves stay thin). */
function outline(img: PixelImage, c = INK): void {
  const hits: Pt[] = []
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (alphaAt(img, x, y)) continue
      if (alphaAt(img, x - 1, y) || alphaAt(img, x + 1, y) || alphaAt(img, x, y - 1) || alphaAt(img, x, y + 1))
        hits.push([x, y])
    }
  for (const [x, y] of hits) setPixel(img, x, y, c)
}

/** Copies the opaque pixels of `src` over `dst`. */
function over(dst: PixelImage, src: PixelImage): void {
  for (let i = 0; i < src.data.length; i += 4) {
    if (!src.data[i + 3]) continue
    dst.data[i] = src.data[i]
    dst.data[i + 1] = src.data[i + 1]
    dst.data[i + 2] = src.data[i + 2]
    dst.data[i + 3] = src.data[i + 3]
  }
}

/** Draws one part on its own layer, outlines it (unless `line` is null), and lays it over `dst`. */
function part(dst: PixelImage, draw: (l: PixelImage) => void, line: Rgb | null = INK): void {
  const l = blank()
  draw(l)
  if (line !== null) outline(l, line)
  over(dst, l)
}

/** Turns points `deg` degrees clockwise (on screen, y down) around (cx, cy). */
function turn(pts: readonly Pt[], cx: number, cy: number, deg: number): Pt[] {
  const a = (deg * Math.PI) / 180
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  return pts.map(([x, y]) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos] as const)
}

/** Points mirrored across the center line. */
const mirrorPts = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [S - x, y] as const)

const mirrorRows = (rows: readonly string[]) => rows.map((r) => [...r].reverse().join(''))
const widthOf = (rows: readonly string[]) => Math.max(...rows.map((r) => r.length))

/** Stamps `rows` at (x, y) and a mirrored copy across the line x = `center` (the image's center line). */
function stampPair(img: PixelImage, x: number, y: number, rows: readonly string[], pal: Record<string, Rgb>, center = S / 2): void {
  stamp(img, x, y, rows, pal)
  stamp(img, 2 * center - x - widthOf(rows), y, mirrorRows(rows), pal)
}

/**
 * Stamps the same `rows` for both eyes, not mirrored, at (x, y) and at the mirrored spot across
 * x = `center`: a shine on the top left stays on the top left, and a sideways glance looks one way.
 * `dx` then shifts both eyes the same way (a glance).
 */
function stampTwin(img: PixelImage, x: number, y: number, rows: readonly string[], pal: Record<string, Rgb>, center = S / 2, dx = 0): void {
  stamp(img, x + dx, y, rows, pal)
  stamp(img, 2 * center - x - widthOf(rows) + dx, y, rows, pal)
}

/** Stamps `rows` centered on the center line (even widths center exactly), shifted by dx. */
function stampMid(img: PixelImage, y: number, rows: readonly string[], pal: Record<string, Rgb>, dx = 0): void {
  stamp(img, 20 - Math.floor(widthOf(rows) / 2) + dx, y, rows, pal)
}

/** A fist seen from the front, knuckles up: s skin, d creases and shade. */
const FIST = ['.ssss.', 'sdsdss', 'ssssss', 'ssssss', '.dddd.']
/** A paw: two toe lines on top. */
const PAW = ['.ssss.', 'ssdsds', 'ssssss', 'ssssss', '.dddd.']

/**
 * A hand (or paw) propped under the chin for the thinking pose: `rows` stamped with its top-left
 * at (x, y), and a forearm slanting down and out to the bottom edge.
 */
function chinHand(img: PixelImage, x: number, y: number, skin: Rgb, skinShade: Rgb, sleeve: Rgb, sleeveShade: Rgb, rows = FIST): void {
  part(img, (l) => {
    poly(l, [[x + 0.5, y + 3], [x + 5.5, y + 3], [x + 3, S + 1], [x - 4, S + 1]], sleeve)
    rim(l, sleeve, sleeveShade, 1, 0)
  })
  part(img, (l) => stamp(l, x, y, rows, { s: skin, d: skinShade }))
}

// ---------------------------------------------------------------------------------------------
// Shared face pieces. Keys: k ink, w shine/white, t tear, m mouth, r tongue, e teeth, b blush.

const FACE_PAL: Record<string, Rgb> = { k: INK, w: SHINE, t: TEAR, m: MOUTH, r: TONGUE, e: TEETH, b: BLUSH }
const withPal = (extra: Record<string, Rgb>) => ({ ...FACE_PAL, ...extra })

/** How the ears sit, for the characters whose base changes with the mood (the dogs). */
type Pose = 'up' | 'back' | 'droop'

/** Which mood each piece of the face shows (see faceOf). */
interface Face {
  eyes: Mood
  mouth: Mood
  /** Brows, tears, blush, a thinking hand, bubbles: everything but the eyes and mouth. */
  rest: Mood
}

/** A blink is idle with the eyes shut; talking is idle with the mouth open; the rest are whole faces. */
function faceOf(mood: Mood): Face {
  if (mood === 'blink') return { eyes: 'blink', mouth: 'idle', rest: 'idle' }
  if (mood === 'talk') return { eyes: 'idle', mouth: 'talk', rest: 'idle' }
  return { eyes: mood, mouth: mood, rest: mood }
}

/** The dogs' ears: pinned back when annoyed, drooping when sad. */
const dogPose = (mood: Mood): Pose => (mood === 'annoyed' ? 'back' : mood === 'sad' ? 'droop' : 'up')

interface Character {
  base(img: PixelImage, pose: Pose, season: Season): void
  face(img: PixelImage, face: Face): void
  /** The base pose for a mood; 'up' when missing. */
  pose?(mood: Mood): Pose
  /** True if the base changes with the season (see Season). */
  seasonal?: boolean
  /**
   * For a portrait drawn in a scene (the Troll under his bridge): true where a pixel is backdrop
   * rather than the character, so the locked silhouette shows the figure against it.
   */
  backdrop?(x: number, y: number): boolean
}

// ---------------------------------------------------------------------------------------------
// Biscuit: a golden retriever puppy, floppy ears, tongue out.

const GOLD = 0xeaa846
const GOLD_D = 0xc8832f
const GOLD_L = 0xf8cf7c
const EAR = 0xc2772c
const EAR_D = 0x9c5a25
const CREAM = 0xfbe4b4
const COLLAR = 0x3f8fd8
const COLLAR_D = 0x2a66a8
const TAG = 0xffd84a

/** Biscuit's ear, left side, per pose: center, radii, tilt. Pinned back, they ride higher and flare. */
const BISCUIT_EAR: Record<Pose, [number, number, number, number, number]> = {
  up: [7, 18, 3.8, 8.5, 16],
  back: [7.5, 15, 3.4, 7, 50],
  droop: [7.5, 19.5, 3.6, 8.5, 4],
}

const biscuit: Character = {
  pose: dogPose,
  base(img, pose) {
    part(img, (l) => {
      ellipse(l, 20, 43, 16, 12, GOLD)
      ellipse(l, 20, 42, 6, 7, CREAM)
      rim(l, GOLD, GOLD_D, 1, 0)
    })
    part(img, (l) => {
      ellipse(l, 20, 29.5, 10, 3, COLLAR)
      rim(l, COLLAR, COLLAR_D, 0, 1)
    })
    part(img, (l) => {
      ellipse(l, 20, 16.5, 11.5, 10.5, GOLD)
      ellipse(l, 20, 21, 12.5, 7.5, GOLD)
      poly(l, [[17, 7], [19, 3.5], [20, 6], [22, 3], [23, 7]], GOLD)
      rim(l, GOLD, GOLD_D, 1, 1)
      rim(l, GOLD, GOLD_L, -1, -1)
      ellipse(l, 20, 23.5, 6.5, 4.5, CREAM)
    })
    part(img, (l) => {
      const [x, y, rx, ry, deg] = BISCUIT_EAR[pose]
      ellipse(l, x, y, rx, ry, EAR, deg)
      ellipse(l, 40 - x, y, rx, ry, EAR, -deg)
      rim(l, EAR, EAR_D, 1, 1)
    })
    part(img, (l) => circle(l, 20, 33.5, 1.6, TAG))
    stampMid(img, 19, ['kkkk', 'kwkk', '.kk.'], FACE_PAL)
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ g: GOLD_D })
    if (eyes === 'idle') stampTwin(img, 13, 14, ['.kk.', 'kwkk', 'kkkk', '.kk.'], pal)
    if (eyes === 'blink') stampPair(img, 13, 15, ['k..k', '.kk.'], pal)
    if (eyes === 'happy') stampPair(img, 13, 15, ['.kk.', 'k..k'], pal)
    if (eyes === 'sad') stampTwin(img, 13, 15, ['.kk.', 'kwkk', '.kk.'], pal)
    if (eyes === 'think') stampTwin(img, 13, 13, ['.kk.', 'kwkk', 'kkkk', '.kk.'], pal)
    // Half-lidded and glancing sideways at the noise.
    if (eyes === 'annoyed') stampTwin(img, 13, 15, ['kkkk', 'kkwk', '.kk.'], pal)
    if (eyes === 'shock') stampTwin(img, 12, 13, ['.kkk.', 'kwwwk', 'kwkwk', 'kwwwk', '.kkk.'], pal)

    if (rest === 'sad') {
      stampPair(img, 13, 13, ['..gg', 'gg..'], pal)
      stamp(img, 13, 18, ['t', 't'], pal)
    }
    if (rest === 'annoyed') stampPair(img, 12, 12, ['gg...', '..ggg'], pal)
    if (rest === 'shock') stampPair(img, 12, 10, ['.ggg.', 'g...g'], pal)
    if (rest === 'happy') stampPair(img, 10, 21, ['bb'], pal)
    if (rest === 'think') chinHand(img, 9, 25, GOLD, GOLD_D, GOLD, GOLD_D, PAW)

    if (mouth === 'idle')
      stampMid(img, 22, ['....kk....', 'k..k..k..k', '.kkmmmmkk.', '..krrrrk..', '...krrk...', '...krrk...', '....kk....'], pal)
    // A happy bark: the tongue tucks in.
    if (mouth === 'talk') stampMid(img, 22, ['....kk....', 'k..k..k..k', '.kkmmmmkk.', '..kmmmmk..', '..kmrrmk..', '...kkkk...'], pal)
    if (mouth === 'happy')
      stampMid(img, 22, ['....kk....', 'kkkmmmmkkk', '.kmmmmmmk.', '..krrrrk..', '..krrrrk..', '...krrk...', '....kk....'], pal)
    if (mouth === 'sad') stampMid(img, 22, ['...kk...', '..k..k..', '.k....k.'], pal)
    if (mouth === 'think') stampMid(img, 22, ['...kk...', '.kk..kk.'], pal)
    if (mouth === 'annoyed') stampMid(img, 22, ['....kk....', '.kk.kk.kk.', 'k..k..k..k'], pal)
    if (mouth === 'shock') stampMid(img, 22, ['...kk...', '..kmmk..', '..kmmk..', '...kk...'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Bubbles: a white-and-orange fancy goldfish with one small horn, in a bowl on wheels. A nod to
// Goldeen, but her own fish: a round fantail body, an orange cap, a stubby pink horn.

const GLASS = 0xe4f6f8
const GLASS_LINE = 0x2c4f6a
const WATER = 0x9fd8ea
const WATER_D = 0x7cc0dc
const WATER_L = 0xc8ecf4
const FISH = 0xfffaf2
const FISH_D = 0xe8dccf
const ORANGE = 0xf47b2c
const ORANGE_D = 0xd05c1c
const FIN = 0xffa860
const FIN_L = 0xffd6a8
const LIPS_D = 0xe0604c
const HORN = 0xffb8d0
const HORN_D = 0xe58aae
const CART = 0xe2554a
const CART_D = 0xb03c38
const TIRE = 0x4a4250
const HUB = 0xc8c2cc

const bubbles: Character = {
  base(img) {
    part(img, (l) => {
      circle(l, 13, 36.5, 2.6, TIRE)
      circle(l, 27, 36.5, 2.6, TIRE)
      px(l, 12, 36, HUB)
      px(l, 26, 36, HUB)
    })
    part(
      img,
      (l) => {
        circle(l, 20, 18.5, 13.4, GLASS) // 13.4, not 13.5: no one-pixel nub at the sides
        erase(l, (_x, y) => y < 6)
        paint(l, GLASS, (_x, y) => (y >= 10 ? (y === 10 ? WATER_L : WATER) : undefined))
        rim(l, WATER, WATER_D, 1, 1)
        // A curved glint on the upper left of the glass, clear of the bubbles she blows.
        for (const [x, y] of [[11, 10], [10, 10], [9, 11], [8, 12], [8, 13], [8, 14]] as const) px(l, x, y, SHINE)
      },
      GLASS_LINE,
    )
    part(img, (l) => ellipse(l, 20, 6, 8.5, 1.5, GLASS), GLASS_LINE)
    part(img, (l) => {
      rect(l, 9, 31, 22, 3, CART)
      rim(l, CART, CART_D, 0, 1)
    })
    // Fantail and dorsal fin behind the body, kept a pixel clear of the glass all round.
    part(img, (l) => {
      ellipse(l, 27, 16.5, 5, 3, FIN, -40)
      ellipse(l, 27, 24.5, 5, 3, FIN, 40)
      ellipse(l, 25.5, 20.5, 3, 2, FIN)
      poly(l, [[16, 15.5], [19, 10.5], [24, 11.5], [26, 16]], FIN)
      paint(l, FIN, (x, y) => (x >= 29 || y <= 12 ? FIN_L : undefined))
    })
    part(img, (l) => {
      ellipse(l, 19, 20.5, 8, 6, FISH)
      paint(l, FISH, (x, y) => (y <= 16 + (x - 14) * 0.25 && x >= 14 ? ORANGE : undefined))
      rim(l, FISH, FISH_D, 1, 1)
      rim(l, ORANGE, ORANGE_D, 1, 0)
      ellipse(l, 23, 20.5, 1.5, 1.2, ORANGE)
    })
    part(img, (l) => ellipse(l, 18, 26.5, 2.6, 1.4, FIN, 25))
    part(img, (l) => {
      stamp(l, 12, 10, ['h..', 'hh.', '.hh', '.hd'], { h: HORN, d: HORN_D })
    })
  },
  face(img, { eyes, mouth, rest }) {
    // A big round eye and deep coral lips, so her face reads at 1x.
    const pal = withPal({ p: LIPS_D })
    if (eyes === 'idle') stamp(img, 12, 15, ['.kkk.', 'kwwkk', 'kwkkk', 'kkkkk', '.kkk.'], pal)
    if (eyes === 'blink') stamp(img, 12, 17, ['k...k', '.kkk.'], pal)
    if (eyes === 'happy') stamp(img, 12, 17, ['.kkk.', 'k...k'], pal)
    if (eyes === 'sad') stamp(img, 12, 16, ['kkkkk', 'kwkkk', 'kkkkk', '.kkk.'], pal)
    if (eyes === 'think') stamp(img, 12, 14, ['.kkk.', 'kkwwk', 'kkkwk', 'kkkkk', '.kkk.'], pal)
    // A cross little brow slanting down to her snout, over a half-lidded eye.
    if (eyes === 'annoyed') stamp(img, 11, 13, ['....kk', '..kk..', '......', '.kkkkk', '.kwkkk', '..kkk.'], pal)
    if (eyes === 'shock') stamp(img, 12, 15, ['.kkk.', 'kwwwk', 'kwkwk', 'kwwwk', '.kkk.'], pal)

    if (rest === 'sad') stamp(img, 14, 20, ['t', 't'], pal)
    // Bubbles rise from her mouth, up and to the left.
    const bubble = ['.w.', 'w.w', '.w.']
    if (rest === 'idle') stamp(img, 7, 16, bubble, pal)
    if (rest === 'happy') {
      stamp(img, 7, 16, bubble, pal)
      stamp(img, 9, 13, ['w'], pal)
    }
    if (rest === 'think') {
      stamp(img, 8, 18, ['w'], pal)
      stamp(img, 8, 15, ['ww', 'ww'], pal)
      stamp(img, 9, 11, bubble, pal)
    }
    // A burst of bubbles.
    if (rest === 'shock') {
      stamp(img, 7, 15, bubble, pal)
      stamp(img, 9, 12, ['w'], pal)
      stamp(img, 11, 11, ['w'], pal)
    }

    if (mouth === 'idle' || mouth === 'think') stamp(img, 9, 20, ['.pp.', 'pkkp', '.pp.'], pal)
    // Blub, blub: the O stretches open.
    if (mouth === 'talk') stamp(img, 9, 20, ['.pp.', 'pkkp', 'pkkp', '.pp.'], pal)
    if (mouth === 'happy') stamp(img, 9, 21, ['pp..k', '.kkk.'], pal)
    if (mouth === 'sad') stamp(img, 10, 22, ['.kk.', 'k..k'], pal)
    if (mouth === 'annoyed') stamp(img, 9, 20, ['.pp.', 'kkkk', '.pp.'], pal)
    if (mouth === 'shock') stamp(img, 9, 19, ['.pp.', 'pkkp', 'pkkp', 'pkkp', '.pp.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Professor Hoot: an owl in a tweed jacket and round spectacles.

const FEATHER = 0x9c6b45
const FEATHER_D = 0x77502f
const FEATHER_L = 0xbd8c5e
const DISC = 0xf3e0bc
const BEAK = 0xf4a536
const BEAK_D = 0xc77b1f
const IRIS = 0xffcf3e
const IRIS_D = 0xd88a1c
const TWEED = 0x7f7a50
const TWEED_D = 0x625d3b
const SHIRT = 0xfff8ee
const BOWTIE = 0xb8384a
const SPECS = 0x5a3a26

const hoot: Character = {
  base(img) {
    part(img, (l) => {
      ellipse(l, 20, 43, 18, 13, TWEED)
      paint(l, TWEED, (x, y) => ((x + (Math.floor(x / 3) % 2 ? y : -y)) % 3 === 0 ? TWEED_D : undefined))
    })
    part(img, (l) => poly(l, [[14, 29], [26, 29], [20, 38]], SHIRT))
    part(img, (l) => {
      ellipse(l, 20, 17, 14, 12, FEATHER)
      poly(l, [[6, 11], [8, 1.5], [14.5, 7]], FEATHER)
      poly(l, [[34, 11], [32, 1.5], [25.5, 7]], FEATHER)
      rim(l, FEATHER, FEATHER_D, 1, 1)
      rim(l, FEATHER, FEATHER_L, -1, -1)
      ellipse(l, 14.5, 17.5, 6, 6.5, DISC)
      ellipse(l, 25.5, 17.5, 6, 6.5, DISC)
      for (const [x, y] of [[17, 7], [18, 8], [21, 8], [22, 7], [12, 26], [13, 27], [27, 27], [28, 26]] as const) px(l, x, y, FEATHER_D)
    })
    stampMid(img, 30, ['kk..kk', 'kbkkbk', 'kbbbbk', 'kbkkbk', 'kk..kk'], withPal({ b: BOWTIE }))
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ y: IRIS, o: IRIS_D, s: SPECS, a: BEAK, p: BEAK_D, f: FEATHER, d: FEATHER_D, l: FEATHER_L })
    if (eyes === 'idle') stampTwin(img, 12, 14, ['.oooo.', 'oyyyyo', 'oywkyo', 'oykkyo', 'oyyyyo', '.oooo.'], pal)
    // Feathered lids close down over the big eyes.
    if (eyes === 'blink') stampTwin(img, 12, 14, ['.llll.', 'llllll', 'ffffff', 'ffffff', 'kffffk', '.kkkk.'], pal)
    if (eyes === 'happy') stampPair(img, 12, 16, ['.kkkk.', 'k....k'], pal)
    if (eyes === 'sad') stampTwin(img, 12, 14, ['......', '.ffff.', 'kkkkkk', 'oykkyo', 'oyyyyo', '.oooo.'], pal)
    if (eyes === 'think') stampTwin(img, 12, 14, ['.oooo.', 'oywkyo', 'oykkyo', 'oyyyyo', 'oyyyyo', '.oooo.'], pal)
    // A sideways look under lids that slant down toward the beak.
    if (eyes === 'annoyed') {
      stampTwin(img, 12, 14, ['.oooo.', 'oyyyyo', 'oyyyyo', 'okkyyo', 'okkyyo', '.oooo.'], pal)
      stampPair(img, 12, 14, ['.ffff.', 'kkffff', '..kkkk'], pal)
    }
    if (eyes === 'shock') stampTwin(img, 12, 14, ['.oooo.', 'oyyyyo', 'oyykyo', 'oyyyyo', 'oyyyyo', '.oooo.'], pal)
    const specs = ['..ssss..', '.s....s.', 's......s', 's......s', 's......s', 's......s', '.s....s.', '..ssss..']
    stamp(img, 11, 13, specs, pal)
    stamp(img, 21, 13, specs, pal)
    stamp(img, 19, 15, ['ss'], pal)

    if (rest === 'sad') stamp(img, 13, 20, ['t', 't'], pal)
    // His brow feathers jump up over the specs.
    if (rest === 'shock') stampPair(img, 12, 10, ['.dddd.', 'd....d'], pal)
    if (rest === 'annoyed') stampPair(img, 12, 10, ['dd....', '..dddd'], pal)
    if (rest === 'think') chinHand(img, 10, 25, FEATHER, FEATHER_D, TWEED, TWEED_D, PAW)

    if (mouth === 'happy') stampMid(img, 20, ['kaak', 'kkkk', 'kppk', '.kk.'], pal)
    else if (mouth === 'talk') stampMid(img, 20, ['kaak', 'kmmk', 'kppk', '.kk.'], pal)
    else if (mouth === 'shock') stampMid(img, 20, ['kaak', 'kmmk', 'kmmk', 'kppk', '.kk.'], pal)
    else stampMid(img, 20, ['kaak', 'kapk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Web: a man in his 80s, big glasses, big ears, a hearing aid, flannel and suspenders.

const SKIN_W = 0xf3c4a6
const SKIN_W_D = 0xdc9f82
const EAR_IN = 0xe08e7c
const WHITE_HAIR = 0xf4f1ec
const WHITE_HAIR_D = 0xcfc7c4
const FLANNEL = 0xc9443e
const FLANNEL_D = 0x8e2c30
const FLANNEL_L = 0xe2685c
const NAVY = 0x30507e
const NAVY_D = 0x223a5e
const FRAME = 0x3b2c28
const LENS = 0xe2f2f6
const AID = 0xb9c3d0
const AID_D = 0x8a95a6

const web: Character = {
  base(img) {
    part(img, (l) => {
      ellipse(l, 20, 44, 18, 13, FLANNEL)
      paint(l, FLANNEL, (x, y) => (x % 5 === 1 && y % 5 === 3 ? INK : x % 5 === 1 || y % 5 === 3 ? FLANNEL_D : undefined))
    })
    part(img, (l) => {
      rect(l, 16, 24, 8, 9, SKIN_W)
      rim(l, SKIN_W, SKIN_W_D, 0, -1)
    })
    part(img, (l) => {
      poly(l, [[13.5, 30.5], [19.8, 33], [16, 36]], FLANNEL_L)
      poly(l, [[26.5, 30.5], [20.2, 33], [24, 36]], FLANNEL_L)
    })
    part(img, (l) => {
      rect(l, 10, 31, 3, 9, NAVY)
      rect(l, 27, 31, 3, 9, NAVY)
      rim(l, NAVY, NAVY_D, 1, 0)
    })
    part(img, (l) => {
      ellipse(l, 8, 18.5, 3.6, 5.2, SKIN_W)
      ellipse(l, 32, 18.5, 3.6, 5.2, SKIN_W)
      ellipse(l, 8.5, 19, 1.5, 3, EAR_IN)
      ellipse(l, 31.5, 19, 1.5, 3, EAR_IN)
    })
    part(img, (l) => {
      ellipse(l, 20, 16.5, 11, 12, SKIN_W)
      rim(l, SKIN_W, SKIN_W_D, 1, 1)
      rect(l, 16, 8, 3, 1, SKIN_W_D)
      rect(l, 21, 8, 3, 1, SKIN_W_D)
      rect(l, 18, 10, 4, 1, SKIN_W_D)
    })
    // Fluffy white tufts over the ears, and a few wisps on top.
    part(img, (l) => {
      ellipse(l, 9.5, 12.5, 2.2, 3.4, WHITE_HAIR, 20)
      ellipse(l, 30.5, 12.5, 2.2, 3.4, WHITE_HAIR, -20)
      rim(l, WHITE_HAIR, WHITE_HAIR_D, 1, 1)
    })
    stamp(img, 18, 3, ['.w..w', 'w..w.'], { w: WHITE_HAIR_D })
    // The hearing aid sits behind his left ear (viewer's right), with a tube into the ear.
    part(img, (l) => {
      stamp(l, 34, 13, ['.a', 'aa', 'aa', 'ad', '.d'], { a: AID, d: AID_D })
    })
    px(img, 33, 15, AID_D)
    const pal = withPal({ f: FRAME, l: LENS, d: SKIN_W_D })
    stamp(img, 10, 13, ['ff'], pal)
    stamp(img, 28, 13, ['ff'], pal)
    stampPair(img, 12, 12, ['.ffffff.', 'fllllllf', 'fllllllf', 'fllllllf', 'fllllllf', 'fllllllf', '.ffffff.'], pal)
    stampMid(img, 13, ['ffff'], pal)
    stampPair(img, 13, 13, ['w'], pal)
    stampMid(img, 19, ['.d.', 'dd.', 'ddd'], pal)
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ h: WHITE_HAIR, g: WHITE_HAIR_D, d: SKIN_W_D })
    if (eyes === 'idle') stampTwin(img, 15, 15, ['wk', 'kk'], pal)
    if (eyes === 'blink') stampPair(img, 15, 16, ['kk'], pal)
    if (eyes === 'happy') stampPair(img, 14, 15, ['.kk.', 'k..k'], pal)
    if (eyes === 'sad') stampPair(img, 15, 16, ['kk', 'kk'], pal)
    if (eyes === 'think') stampTwin(img, 15, 14, ['wk', 'kk'], pal)
    if (eyes === 'annoyed') stampTwin(img, 14, 15, ['kkk', '.kk'], pal)
    // His big lenses are the whites; the pupils shrink to dots.
    if (eyes === 'shock') {
      stamp(img, 16, 15, ['k'], pal)
      stamp(img, 24, 15, ['k'], pal)
    }

    if (rest === 'idle' || rest === 'think') stampPair(img, 12, 10, ['hhhhh', 'ggggg'], pal)
    if (rest === 'happy') stampPair(img, 12, 9, ['.hhh.', 'hgggh'], pal)
    if (rest === 'sad') {
      stampPair(img, 12, 9, ['....h', '..hhg', 'hhgg.'], pal)
      stamp(img, 15, 19, ['t', 't'], pal)
    }
    // Bushy brows crash down onto his glasses.
    if (rest === 'annoyed') stampPair(img, 12, 10, ['hh...', 'gghhh', '..ggg'], pal)
    if (rest === 'shock') stampPair(img, 12, 7, ['.hhh.', 'hgggh'], pal)
    if (rest === 'think') chinHand(img, 11, 26, SKIN_W, SKIN_W_D, FLANNEL, FLANNEL_D)

    if (mouth === 'idle') stampMid(img, 24, ['k....k', '.kkkk.'], pal)
    if (mouth === 'talk') stampMid(img, 24, ['.kkkk.', 'kmmmmk', '.kkkk.'], pal)
    if (mouth === 'happy') stampMid(img, 23, ['kkkkkk', 'keeeek', '.kmmk.', '..kk..'], pal)
    if (mouth === 'sad') stampMid(img, 24, ['.kkkk.', 'k....k'], pal)
    if (mouth === 'think') stampMid(img, 24, ['kkk'], pal, 1)
    if (mouth === 'annoyed') stampMid(img, 24, ['.kk..k', 'k..kk.'], pal)
    if (mouth === 'shock') stampMid(img, 23, ['.kk.', 'kmmk', 'kmmk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Gary: aggressively ordinary. Neat short hair with a side part, a beige polo, a mild look.

const SKIN_G = 0xf4c8a5
const SKIN_G_D = 0xdca381
const HAIR_G = 0x6b4a33
const HAIR_G_D = 0x4f3626
const HAIR_G_L = 0x8a6446
const POLO = 0xd8c49a
const POLO_D = 0xb9a47b
const POLO_L = 0xeadbb8

const GARY_HAIR = [
  '......hhhhhhhhhhhh......',
  '....hhhhhhhhhhhhhhhh....',
  '...hhhhhhlhhhhhhhhhhh...',
  '..hhhhhhlhhhhhhhhhhhhh..',
  '..hhhhhlhhhhhhhhhhhhhh..',
  '.hhhhhh.hhhhhhhhhhhhhhh.',
  '.hhhh....hhhhhhhhhhhhhh.',
  '.hhh.......hhhhhhhhhhhh.',
  '.hh...........hhhhhhhhh.',
  '.hh.................hhh.',
  '.hh..................hh.',
  '.hh..................hh.',
  '..h..................h..',
]

const gary: Character = {
  base(img) {
    part(img, (l) => {
      ellipse(l, 20, 44, 17, 13, POLO)
      rim(l, POLO, POLO_D, 1, 0)
      rect(l, 19, 33, 2, 5, POLO_D)
      px(l, 19, 34, POLO_L)
      px(l, 19, 36, POLO_L)
    })
    part(img, (l) => {
      rect(l, 16, 25, 8, 8, SKIN_G)
      rim(l, SKIN_G, SKIN_G_D, 0, -1)
    })
    part(img, (l) => {
      poly(l, [[13, 30.5], [20, 32.5], [16, 35.5]], POLO_L)
      poly(l, [[27, 30.5], [20, 32.5], [24, 35.5]], POLO_L)
    })
    part(img, (l) => {
      ellipse(l, 9, 18.5, 2.2, 3.2, SKIN_G)
      ellipse(l, 31, 18.5, 2.2, 3.2, SKIN_G)
      rim(l, SKIN_G, SKIN_G_D, 1, 1)
    })
    part(img, (l) => {
      ellipse(l, 20, 17, 10.5, 12, SKIN_G)
      rim(l, SKIN_G, SKIN_G_D, 1, 1)
    })
    part(img, (l) => {
      stamp(l, 8, 3, GARY_HAIR, { h: HAIR_G, l: HAIR_G_L })
      rim(l, HAIR_G, HAIR_G_D, 1, 1)
    })
    stampMid(img, 20, ['.k', 'kk'], withPal({ k: SKIN_G_D }))
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ h: HAIR_G_D })
    // Plain dots, no shine: he's aggressively ordinary.
    if (eyes === 'idle') stampPair(img, 14, 16, ['kk', 'kk'], pal)
    if (eyes === 'blink') stampPair(img, 14, 17, ['kk'], pal)
    if (eyes === 'happy') stampPair(img, 13, 16, ['.kk.', 'k..k'], pal)
    if (eyes === 'sad') stampPair(img, 14, 17, ['kk', 'kk'], pal)
    if (eyes === 'think') stampTwin(img, 14, 15, ['kk', 'kk'], pal, S / 2, -1)
    if (eyes === 'annoyed') stampTwin(img, 13, 16, ['kkk', '.kk'], pal)
    if (eyes === 'shock') stampTwin(img, 13, 15, ['.kk.', 'kwwk', 'kwkk', '.kk.'], pal)

    if (rest === 'idle') stampPair(img, 13, 14, ['hhhh'], pal)
    if (rest === 'think') {
      stamp(img, 13, 14, ['hhhh'], pal)
      stamp(img, 23, 13, ['hhhh'], pal)
    }
    if (rest === 'happy') stampPair(img, 13, 13, ['hhhh'], pal)
    if (rest === 'sad') {
      stampPair(img, 13, 14, ['..hh', 'hh..'], pal)
      stamp(img, 14, 19, ['t', 't'], pal)
    }
    if (rest === 'annoyed') stampPair(img, 13, 13, ['hh..', '..hh'], pal)
    if (rest === 'shock') stampPair(img, 13, 13, ['hhhh'], pal)
    if (rest === 'think') chinHand(img, 11, 26, SKIN_G, SKIN_G_D, POLO, POLO_D)

    if (mouth === 'idle') stampMid(img, 24, ['kkkk'], pal)
    if (mouth === 'talk') stampMid(img, 24, ['kkkk', 'kmmk', '.kk.'], pal)
    if (mouth === 'happy') stampMid(img, 23, ['k....k', '.kkkk.'], pal)
    if (mouth === 'sad') stampMid(img, 23, ['.kkkk.', 'k....k'], pal)
    if (mouth === 'think') stampMid(img, 24, ['kkk'], pal, 1)
    if (mouth === 'annoyed') stampMid(img, 24, ['.kk..k', 'k..kk.'], pal)
    if (mouth === 'shock') stampMid(img, 23, ['.kk.', 'kmmk', 'kmmk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Rhonda Rush: a roller-derby jammer, star helmet, mouthguard, fierce grin.

const SKIN_R = 0xb7774e
const SKIN_R_D = 0x935a39
const HAIR_R = 0x3a2420
const HAIR_R_L = 0x5c3a30
const HELMET = 0xe8508a
const HELMET_D = 0xb83a6c
const HELMET_L = 0xff86b0
const STAR = 0xffd84a
const JERSEY = 0x2ab3a3
const JERSEY_D = 0x1d887c
const GUARD = 0x7cf06a

const rhonda: Character = {
  base(img) {
    part(img, (l) => {
      ellipse(l, 20, 44, 17, 13, JERSEY)
      rim(l, JERSEY, JERSEY_D, 1, 0)
      paint(l, JERSEY, (_x, y) => (y === 35 || y === 36 ? SHINE : undefined))
    })
    part(img, (l) => {
      rect(l, 16, 25, 8, 8, SKIN_R)
      rim(l, SKIN_R, SKIN_R_D, 0, -1)
    })
    part(img, (l) => {
      ellipse(l, 8.5, 25, 3, 6, HAIR_R, 10)
      ellipse(l, 31.5, 25, 3, 6, HAIR_R, -10)
      paint(l, HAIR_R, (_x, y) => (y % 3 === 0 ? HAIR_R_L : undefined))
    })
    part(img, (l) => {
      ellipse(l, 20, 18.5, 10.5, 11, SKIN_R)
      rim(l, SKIN_R, SKIN_R_D, 1, 1)
    })
    // Helmet: a hard dome that comes down over the ears, with a chin strap.
    part(img, (l) => {
      ellipse(l, 20, 14.5, 12.5, 11.5, HELMET)
      erase(l, (x, y) => y > 20 || (y > 13 && x > 10 && x < 29))
      rim(l, HELMET, HELMET_D, 1, 1)
      rim(l, HELMET, HELMET_L, -1, -1)
      paint(l, HELMET, (_x, y) => (y === 13 ? HELMET_D : undefined))
    })
    stamp(img, 16, 4, ['...y...', '..yyy..', 'yyyyyyy', '.yyyyy.', '.yy.yy.', 'yy...yy'], { y: STAR })
    stamp(img, 10, 21, ['k', 'k', '.k', '.k', '..k', '...kk'], FACE_PAL)
    stamp(img, 25, 21, ['....k', '....k', '...k', '...k', '..k', 'kk'], FACE_PAL)
    stampPair(img, 12, 20, ['kkk', '...', 'kkk'], withPal({ k: HELMET }))
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ g: GUARD, h: HAIR_R })
    if (eyes === 'idle') stampTwin(img, 14, 16, ['wk', 'kk'], pal)
    if (eyes === 'blink') stampPair(img, 14, 17, ['kk'], pal)
    if (eyes === 'happy') stampPair(img, 13, 16, ['.kk.', 'k..k'], pal)
    if (eyes === 'sad') stampPair(img, 14, 17, ['kk', 'kk'], pal)
    if (eyes === 'think') stampTwin(img, 14, 15, ['wk', 'kk'], pal)
    // A row lower than usual, so her scowl doesn't swallow them.
    if (eyes === 'annoyed') stampTwin(img, 13, 17, ['kkk', '.kk'], pal)
    if (eyes === 'shock') stampTwin(img, 13, 15, ['.kk.', 'kwwk', 'kwkk', '.kk.'], pal)

    // Her brows sit right under the helmet's rim, so they tilt rather than rise.
    if (rest === 'idle') stampPair(img, 13, 14, ['hh..', '..hh'], pal)
    if (rest === 'happy') stampPair(img, 13, 14, ['.hhh'], pal)
    if (rest === 'sad') {
      stampPair(img, 13, 14, ['..hh', 'hh..'], pal)
      stamp(img, 14, 19, ['t', 't'], pal)
    }
    if (rest === 'think') {
      stamp(img, 13, 14, ['hhhh'], pal)
      stamp(img, 23, 14, ['hh..', '..hh'], pal)
    }
    if (rest === 'annoyed') stampPair(img, 13, 14, ['hh..', '..hh'], pal)
    if (rest === 'shock') stampPair(img, 13, 14, ['hhhh'], pal)
    if (rest === 'think') chinHand(img, 11, 26, SKIN_R, SKIN_R_D, JERSEY, JERSEY_D)

    if (mouth === 'idle') stampMid(img, 23, ['k........k', '.kkkkkkkk.', '..kggggk..', '...kkkk...'], pal)
    if (mouth === 'talk') stampMid(img, 23, ['..kkkkkk..', '..kggggk..', '..kmmmmk..', '...kkkk...'], pal)
    if (mouth === 'happy') stampMid(img, 23, ['kkkkkkkkkk', '.kggggggk.', '..kmmmmk..', '...kkkk...'], pal)
    if (mouth === 'sad') stampMid(img, 24, ['..kkkk..', '.k....k.'], pal)
    if (mouth === 'think') stampMid(img, 24, ['kkkg'], pal, 1)
    // Gritted teeth on her mouthguard.
    if (mouth === 'annoyed') stampMid(img, 24, ['kkkkkkkk', 'kggggggk', 'kkkkkkkk'], pal)
    if (mouth === 'shock') stampMid(img, 23, ['.kk.', 'kmmk', 'kggk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Jimothy, the viral Seattle raccoon (docs/research/jimothy.md): "shaped sort of like an orb with
// really long legs". A small round body with the head fused in (no neck), four thin, long legs
// with dark paws, a gray fluffy coat, the black mask, and a ringed corkscrew tail.

const FUR = 0x968b85
const FUR_D = 0x716660
const FUR_L = 0xb8aea6
const BELLY = 0xcfc6bd
const MASK = 0x413844
const FACE_W = 0xf4efe8
const RING = 0x4a4048

/** How far the orb sits below the top of the frame; raising it lengthens his legs. */
const J = 3

/** The corkscrew tail, from the body's right edge, curling up and back on itself. */
const TAIL_PATH: readonly Pt[] = (
  [
    [29, 23], [30, 23], [31, 23], [32, 22], [33, 22], [34, 21], [35, 20], [35, 19], [35, 18],
    [34, 17], [33, 16], [32, 16], [31, 17], [30, 18], [30, 19], [31, 20], [32, 20],
  ] as const
).map(([x, y]) => [x, y + J] as const)

/** A one-pixel leg from (x0, y0) to (x1, y1); its outline makes it three pixels wide. */
function legLine(l: PixelImage, x0: number, y0: number, x1: number, y1: number, c: Rgb): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= n; i++) px(l, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c)
}

const jimothy: Character = {
  base(img) {
    // Tail behind everything, ringed every two pixels along its curl.
    part(img, (l) => TAIL_PATH.forEach(([x, y], i) => px(l, x, y, Math.floor(i / 2) % 2 ? RING : FUR_L)))
    // Hind legs, a shade darker and a step back: they peek out beside the front pair.
    part(img, (l) => {
      legLine(l, 12, 22 + J, 11, 34, FUR_D)
      legLine(l, 13, 22 + J, 12, 34, FUR_D)
      legLine(l, 27, 22 + J, 28, 34, FUR_D)
      legLine(l, 26, 22 + J, 27, 34, FUR_D)
      rect(l, 10, 34, 3, 2, MASK)
      rect(l, 27, 34, 3, 2, MASK)
    })
    // Front legs: long (but not gangly), tucked in under the orb, paws planted.
    part(img, (l) => {
      rect(l, 15, 24 + J, 2, 13 - J, FUR)
      rect(l, 23, 24 + J, 2, 13 - J, FUR)
      rect(l, 14, 37, 4, 2, MASK)
      rect(l, 22, 37, 4, 2, MASK)
      rim(l, FUR, FUR_D, 1, 0)
    })
    // Ears.
    part(img, (l) => {
      circle(l, 11.5, 6.5 + J, 3, FUR_D)
      circle(l, 28.5, 6.5 + J, 3, FUR_D)
      circle(l, 11.5, 7 + J, 1.5, MASK)
      circle(l, 28.5, 7 + J, 1.5, MASK)
    })
    // The orb: body and head in one, with a few tufts of fluff on its edge.
    part(img, (l) => {
      circle(l, 20, 15.5 + J, 12, FUR)
      for (const [x, y] of [[7, 12], [7, 18], [32, 12], [32, 18], [14, 3], [25, 3]] as const) px(l, x, y + J, FUR)
      rim(l, FUR, FUR_D, 1, 1)
      rim(l, FUR, FUR_L, -1, -1)
      ellipse(l, 20, 22.5 + J, 7, 3.5, BELLY)
      ellipse(l, 15, 9.5 + J, 3.6, 1.8, FACE_W)
      ellipse(l, 25, 9.5 + J, 3.6, 1.8, FACE_W)
      ellipse(l, 14.5, 13.5 + J, 5, 3, MASK, 12)
      ellipse(l, 25.5, 13.5 + J, 5, 3, MASK, -12)
      ellipse(l, 20, 17.5 + J, 4, 2.8, FACE_W)
      rect(l, 19, 5 + J, 2, 5, FUR_D)
    })
    stampMid(img, 15 + J, ['kkkk', 'kwkk', '.kk.'], FACE_PAL)
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ f: FACE_W, s: MASK })
    // Bright eyes in the mask, pupils toward his nose.
    if (eyes === 'idle') stampPair(img, 13, 11 + J, ['.kk.', 'kwwk', 'kwkk', '.kk.'], pal)
    if (eyes === 'blink') stampPair(img, 13, 12 + J, ['w..w', '.ww.'], pal)
    if (eyes === 'happy') stampPair(img, 13, 12 + J, ['.ww.', 'w..w'], pal)
    if (eyes === 'sad') stampPair(img, 13, 12 + J, ['kkkk', 'kwkk', '.kk.'], pal)
    if (eyes === 'think') stampPair(img, 13, 11 + J, ['.ww.', 'kwkk', 'kkkk', '.kk.'], pal)
    // Flat lids, a sideways look.
    if (eyes === 'annoyed') stampTwin(img, 13, 13 + J, ['wwkk', '.ww.'], pal)
    if (eyes === 'shock') stampTwin(img, 12, 10 + J, ['.www.', 'wwwww', 'wwkww', 'wwwww', '.www.'], pal)

    if (rest === 'sad') stamp(img, 13, 15 + J, ['t', 't'], pal)
    // The white brow patches dip down at the inside.
    if (rest === 'annoyed') stampPair(img, 15, 11 + J, ['.fff'], pal)
    if (rest === 'think') {
      // A little black raccoon hand raised to his cheek.
      part(img, (l) => stamp(l, 6, 16 + J, ['s.s.s', 'sssss', 'sssss', '.sss.'], { s: MASK }))
    }

    if (mouth === 'idle') stampMid(img, 18 + J, ['.k..k.', '..kk..'], pal)
    if (mouth === 'talk') stampMid(img, 18 + J, ['.k..k.', '.kmmk.', '..kk..'], pal)
    if (mouth === 'happy') stampMid(img, 18 + J, ['k.kk.k', '.kmmk.', '..kk..'], pal)
    if (mouth === 'sad') stampMid(img, 18 + J, ['..kk..', '.k..k.'], pal)
    if (mouth === 'think') stampMid(img, 18 + J, ['.kk.'], pal, 1)
    if (mouth === 'annoyed') stampMid(img, 18 + J, ['.kk..k', 'k..kk.'], pal)
    if (mouth === 'shock') stampMid(img, 18 + J, ['.kk.', 'kmmk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Grandmaster Lin: a sharp, fast, rude champion, and very expressive. Steel-gray hair swept back
// into a bun with two red hair sticks, jade drop earrings, red lips with a confident smirk, lashes
// and one arched brow, and her mandarin-collar jacket in jade with red frog buttons.

const SKIN_L = 0xeec29e
const SKIN_L_D = 0xd29e7a
const HAIR_L = 0xa9a7b0
const HAIR_L_D = 0x7d7a86
const HAIR_L_L = 0xd4d3da
const JADE = 0x2f8a6e
const JADE_D = 0x1f6852
const JADE_L = 0x55b292
const BROW_L = 0x5e5a66
const LIPS_L = 0xc8344a
const STICK = 0xd8423a
const STICK_D = 0x9e2a2a
const FROG = 0xe0504a
const STUD = 0xf2c84a

/** The first bare row under Lin's hair in each column, x = 0 to 19 (the right half mirrors it): a widow's peak, sweeping up at the temples and down over her ears. */
const LIN_HAIRLINE = [0, 0, 0, 0, 0, 0, 0, 0, 18, 17, 17, 14, 12, 10, 9, 9, 9, 9, 10, 11]

const lin: Character = {
  base(img) {
    part(img, (l) => {
      ellipse(l, 20, 45, 17, 14, JADE)
      rim(l, JADE, JADE_D, 1, 0)
      rect(l, 19, 32, 1, 8, JADE_D)
    })
    // Red frog buttons down the front.
    stamp(img, 18, 33, ['ff.', '...', '...', 'ff.'], { f: FROG })
    part(img, (l) => {
      rect(l, 16, 25, 8, 5, SKIN_L)
      rim(l, SKIN_L, SKIN_L_D, 0, -1)
    })
    // The mandarin collar: a short standing band, open at the front.
    part(img, (l) => {
      rect(l, 14, 28, 12, 4, JADE)
      erase(l, (x, y) => (x === 19 || x === 20) && y < 31)
      paint(l, JADE, (_x, y) => (y === 28 ? JADE_L : undefined))
    })
    // Two red hair sticks crossed behind the bun.
    part(img, (l) => {
      legLine(l, 13, 2, 21, 7, STICK)
      legLine(l, 27, 2, 19, 7, STICK)
      px(l, 13, 2, STICK_D)
      px(l, 27, 2, STICK_D)
    })
    part(img, (l) => {
      circle(l, 20, 5.5, 3.6, HAIR_L)
      rim(l, HAIR_L, HAIR_L_D, 1, 1)
      for (const [x, y] of [[18, 4], [19, 3], [21, 6]] as const) px(l, x, y, HAIR_L_L)
    })
    part(img, (l) => {
      ellipse(l, 10, 19, 1.8, 2.8, SKIN_L)
      ellipse(l, 30, 19, 1.8, 2.8, SKIN_L)
      rim(l, SKIN_L, SKIN_L_D, 1, 1)
    })
    part(img, (l) => {
      ellipse(l, 20, 17.5, 9.5, 11, SKIN_L)
      ellipse(l, 20, 23, 7, 5.5, SKIN_L)
      rim(l, SKIN_L, SKIN_L_D, 1, 1)
    })
    // Hair swept straight back from a widow's peak, sleek over the tops of her ears.
    part(img, (l) => {
      ellipse(l, 20, 13.5, 10.6, 7.5, HAIR_L)
      ellipse(l, 10.5, 15, 2.4, 3.6, HAIR_L)
      ellipse(l, 29.5, 15, 2.4, 3.6, HAIR_L)
      erase(l, (x, y) => y >= (LIN_HAIRLINE[Math.min(x, S - 1 - x)] ?? 0))
      rim(l, HAIR_L, HAIR_L_D, 1, 1)
      for (const [x0, y0, x1, y1] of [[14, 9, 17, 7], [12, 12, 15, 9], [23, 7, 26, 9], [25, 9, 28, 12]] as const)
        legLine(l, x0, y0, x1, y1, HAIR_L_L)
    })
    // Jade drop earrings on gold studs.
    part(img, (l) => {
      stamp(l, 9, 21, ['g', 'j', 'd'], { g: STUD, j: JADE_L, d: JADE })
      stamp(l, 30, 21, ['g', 'j', 'd'], { g: STUD, j: JADE_L, d: JADE })
    })
    stampMid(img, 19, ['.d', '.d', 'dd'], withPal({ d: SKIN_L_D }))
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ h: BROW_L, d: SKIN_L_D, l: LIPS_L })
    // Eyes with a lash flicking off each outer corner.
    const lash = (y: number) => stampPair(img, 13, y, ['k'], pal)
    if (eyes === 'idle') {
      stampTwin(img, 14, 16, ['wk', 'kk'], pal)
      lash(15)
    }
    if (eyes === 'blink') stampPair(img, 13, 17, ['kkk'], pal)
    if (eyes === 'happy') stampPair(img, 13, 16, ['.kk.', 'k..k'], pal)
    if (eyes === 'sad') {
      stampPair(img, 14, 17, ['kk', 'kk'], pal)
      lash(17)
    }
    if (eyes === 'think') {
      stampTwin(img, 14, 15, ['wk', 'kk'], pal, S / 2, 1)
      lash(14)
    }
    // A withering side-eye.
    if (eyes === 'annoyed') {
      stampTwin(img, 13, 16, ['kkk', '.kk'], pal)
      lash(16)
    }
    if (eyes === 'shock') {
      stampTwin(img, 13, 15, ['.kk.', 'kwwk', 'kwkk', '.kk.'], pal)
      stampPair(img, 12, 14, ['k'], pal)
    }

    // Brows do half her talking: one arched (she has seen it all), both up to gloat, hard down to scold.
    if (rest === 'idle') {
      stamp(img, 13, 14, ['hhhh'], pal)
      stamp(img, 23, 13, ['.hh.', 'h..h'], pal)
    }
    if (rest === 'happy') stampPair(img, 13, 13, ['.hh.', 'h..h'], pal)
    if (rest === 'sad') stampPair(img, 13, 14, ['..hh', 'hh..'], pal)
    if (rest === 'think') {
      stamp(img, 13, 14, ['hhhh'], pal)
      stamp(img, 23, 12, ['.hh.', 'h..h'], pal)
    }
    if (rest === 'annoyed') stampPair(img, 12, 13, ['hh...', '.hhh.', '...hh'], pal)
    if (rest === 'shock') stampPair(img, 13, 12, ['.hh.', 'h..h'], pal)
    if (rest === 'think') chinHand(img, 11, 26, SKIN_L, SKIN_L_D, JADE, JADE_D)

    if (mouth === 'idle') stampMid(img, 23, ['.....l', '.llll.'], pal)
    // Still smirking while she talks.
    if (mouth === 'talk') stampMid(img, 23, ['.....l', '.llll.', '.lmml.', '..ll..'], pal)
    // A gloating cackle.
    if (mouth === 'happy') stampMid(img, 23, ['llllll', 'leeeel', '.lmml.', '..ll..'], pal)
    if (mouth === 'sad') stampMid(img, 24, ['.llll.', 'l....l'], pal)
    if (mouth === 'think') stampMid(img, 24, ['lll'], pal, 1)
    // "Tsk": pulled hard to one side.
    if (mouth === 'annoyed') stampMid(img, 23, ['l.....', '.llll.', '.....l'], pal)
    if (mouth === 'shock') stampMid(img, 23, ['.ll.', 'lmml', 'lmml', '.ll.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Cloudy: a Samoyed, and a diva. A big ruff of long, wispy white fur frames a smooth wedge of a
// face: upright triangular ears, black almond eyes with a diva's lashes, a black nose, black lips
// curled up at the corners in the Samoyed smile, and a pink bow at the base of one ear.

const SNOW = 0xfffaf2
const SNOW_D = 0xe0dbe9
const SNOW_DD = 0xbdb5d0
const EAR_PINK = 0xf2c2cc
const BOW = 0xf0629e
const BOW_D = 0xc23f7c

/**
 * The left edge of Cloudy's ruff, row by row from CLOUDY_RUFF_TOP (the right edge mirrors it): each
 * tuft creeps outward as it hangs and ends in a tip, then the next starts further in.
 */
const CLOUDY_RUFF_TOP = 15
const CLOUDY_RUFF = [9, 8, 7, 6, 4, 6, 5, 4, 2, 5, 4, 3, 1, 4, 3, 2, 0, 3, 2, 1, 0, 2, 1, 0, 0]

/** Cloudy's left ear turned out by this many degrees per pose (pinned back, or drooping sadly). */
const CLOUDY_EAR_TURN: Record<Pose, number> = { up: 0, back: -55, droop: -32 }

const cloudy: Character = {
  pose: dogPose,
  base(img, pose) {
    const deg = CLOUDY_EAR_TURN[pose]
    const ear = turn([[8.5, 13], [8, 2], [16.5, 8]], 12, 10, deg)
    const inner = turn([[10.2, 10.6], [9.6, 5.2], [14.2, 8.6]], 12, 10, deg)
    const pink = turn([[10.8, 10], [10.4, 7], [13, 9]], 12, 10, deg)
    // Upright ears, set wide: furry and pale inside, pink only deep in.
    part(img, (l) => {
      poly(l, ear, SNOW)
      poly(l, mirrorPts(ear), SNOW)
      rim(l, SNOW, SNOW_D, 1, 1)
      poly(l, inner, SNOW_D)
      poly(l, mirrorPts(inner), SNOW_D)
      poly(l, pink, EAR_PINK)
      poly(l, mirrorPts(pink), EAR_PINK)
    })
    // The ruff and chest: long fur rising behind her cheeks and flaring out to the bottom, its edge
    // a run of tufts that hang down and out, with a strand of shade running in from each notch.
    part(img, (l) => {
      CLOUDY_RUFF.forEach((x, i) => {
        const y = CLOUDY_RUFF_TOP + i
        rect(l, x, y, S - 2 * x, 1, SNOW)
      })
      rim(l, SNOW, SNOW_D, 1, 1)
      rim(l, SNOW, SNOW_D, 1, 0)
      CLOUDY_RUFF.forEach((x, i) => {
        const y = CLOUDY_RUFF_TOP + i
        if (i === 0 || x <= CLOUDY_RUFF[i - 1]) return
        // A notch: the tuft above it ends here.
        for (const [dx, dy] of [[1, 0], [2, -1]] as const) {
          px(l, x + dx, y + dy, SNOW_D)
          px(l, S - 1 - x - dx, y + dy, SNOW_D)
        }
      })
      for (const [x, y] of [[16, 31], [15, 32], [12, 34], [11, 35], [17, 36], [16, 37], [8, 38], [13, 39]] as const) {
        px(l, x, y, SNOW_D)
        px(l, S - 1 - x, y, SNOW_D)
      }
    })
    // Her head: a rounded skull and fluffy cheeks narrowing to the muzzle. Against the ruff its edge
    // is a soft gray line, not ink, so the fur reads as one coat; against the sky it is ink.
    const head = blank()
    ellipse(head, 20, 15.5, 10, 9, SNOW)
    for (const [x, y] of [[10.5, 19.5], [12, 23.5]] as const) {
      circle(head, x, y, 3, SNOW)
      circle(head, S - x, y, 3, SNOW)
    }
    ellipse(head, 20, 21, 9, 5, SNOW)
    ellipse(head, 20, 23.5, 5.5, 4.5, SNOW)
    rim(head, SNOW, SNOW_D, 1, 1)
    outline(head, SNOW_DD)
    paint(head, SNOW_DD, (x, y) => (alphaAt(img, x, y) ? undefined : INK))
    over(img, head)
    part(img, (l) => stamp(l, 26, 5, ['bb.bb', 'bbdbb', 'bb.bb'], { b: BOW, d: BOW_D }))
    stampMid(img, 20, ['kkkk', 'kwkk', '.kk.'], FACE_PAL)
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ s: SNOW_DD })
    // Round black eyes (mirrored), shines on the top left (not), and a diva's lash flicking off each
    // outer corner.
    const almond = (y: number, rows: readonly string[]) => stampPair(img, 13, y, rows, pal)
    const shine = (y: number) => stampTwin(img, 14, y, ['w'], pal)
    const lash = (y: number) => stampPair(img, 12, y, ['k'], pal)
    if (eyes === 'idle') {
      almond(14, ['.kk.', 'kkkk', 'kkkk', '.kk.'])
      shine(15)
      lash(14)
    }
    if (eyes === 'blink') almond(16, ['k..k', '.kk.'])
    if (eyes === 'happy') almond(15, ['.kk.', 'k..k'])
    if (eyes === 'sad') {
      almond(15, ['.kkk', 'kkkk', '.kk.'])
      shine(16)
    }
    if (eyes === 'think') {
      almond(13, ['.kk.', 'kkkk', 'kkkk', '.kk.'])
      shine(14)
      lash(13)
    }
    // An unimpressed side-eye under heavy lids.
    if (eyes === 'annoyed') {
      almond(15, ['kkkk', 'kkkk', '.kk.'])
      stampTwin(img, 13, 16, ['w'], pal)
      lash(14)
    }
    if (eyes === 'shock') {
      stampTwin(img, 12, 13, ['.kkk.', 'kwwwk', 'kwkwk', 'kwwwk', '.kkk.'], pal)
      stampPair(img, 11, 12, ['k'], pal)
    }

    if (rest === 'sad') {
      stampPair(img, 13, 12, ['..ss', 'ss..'], pal)
      stamp(img, 13, 18, ['t', 't'], pal)
    }
    if (rest === 'annoyed') stampPair(img, 12, 12, ['ss..', '..ss'], pal)
    if (rest === 'shock') stampPair(img, 12, 10, ['.ss.', 's..s'], pal)
    if (rest === 'happy') stampPair(img, 11, 19, ['bb'], pal)
    if (rest === 'think') chinHand(img, 9, 27, SNOW, SNOW_D, SNOW, SNOW_D, PAW)

    // The Samoyed smile: black lips sweeping up at both corners.
    if (mouth === 'idle') stampMid(img, 23, ['k...kk...k', '.k..kk..k.', '..kkmmkk..', '...kmrrk..', '....kkk...'], pal)
    if (mouth === 'talk') stampMid(img, 23, ['k...kk...k', '.k..kk..k.', '..kkmmkk..', '...kmmmk..', '...kmrrk..', '....kkk...'], pal)
    if (mouth === 'happy') stampMid(img, 23, ['k...kk...k', '.kkkmmkkk.', '..kmmmmk..', '..kmrrrk..', '...krrk...', '....kk....'], pal)
    if (mouth === 'sad') stampMid(img, 23, ['....kk....', '...k..k...', '..k....k..'], pal)
    if (mouth === 'think') stampMid(img, 23, ['....kk....', '..kk..kkk.'], pal)
    // A tight little "hmph".
    if (mouth === 'annoyed') stampMid(img, 23, ['....kk....', '...kkkk...'], pal)
    if (mouth === 'shock') stampMid(img, 23, ['....kk....', '...kmmk...', '...kmmk...', '....kk....'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Captain Shell: a tortoise in a yellow hard hat, steady and a little stern.

const SCALE = 0x8fae5a
const SCALE_D = 0x6b8a42
const SCALE_L = 0xb1c97c
const SHELL = 0xa8743e
const SHELL_D = 0x7e522b
const SHELL_L = 0xc99a5c
const PLASTRON = 0xe6c98a
const PLASTRON_D = 0xc8a868
const HAT = 0xffcc33
const HAT_D = 0xdc9e1c
const HAT_L = 0xfff09a

const shell: Character = {
  base(img) {
    part(img, (l) => {
      ellipse(l, 20, 41, 20, 13, SHELL)
      paint(l, SHELL, (x, y) => ((x - 2) % 9 === 0 || (y === 33 && x % 9 > 1) ? SHELL_D : undefined))
      rim(l, SHELL, SHELL_L, 0, -1)
    })
    part(img, (l) => {
      ellipse(l, 20, 42, 9, 9, PLASTRON)
      paint(l, PLASTRON, (x, y) => (x === 19 || x === 20 || y === 37 ? PLASTRON_D : undefined))
    })
    part(img, (l) => {
      rect(l, 15, 22, 10, 12, SCALE)
      paint(l, SCALE, (x, y) => (y % 3 === 0 && x > 15 && x < 24 ? SCALE_D : undefined))
      rim(l, SCALE, SCALE_D, 1, 0)
    })
    part(img, (l) => {
      ellipse(l, 20, 18.5, 10, 8.5, SCALE)
      rim(l, SCALE, SCALE_D, 1, 1)
      rim(l, SCALE, SCALE_L, -1, -1)
      for (const [x, y] of [[12, 19], [27, 19], [13, 22], [26, 22]] as const) px(l, x, y, SCALE_D)
    })
    part(img, (l) => {
      ellipse(l, 20, 12, 9.5, 7, HAT)
      erase(l, (_x, y) => y > 11)
      rect(l, 8, 11, 24, 2, HAT)
      rim(l, HAT, HAT_D, 0, 1)
      rect(l, 19, 5, 2, 6, HAT_L)
      for (const [x, y] of [[13, 8], [14, 7], [15, 6]] as const) px(l, x, y, HAT_L)
    })
    stampMid(img, 19, ['k..k'], FACE_PAL)
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ s: SCALE_D })
    // Heavy lids: steady, a little stern.
    if (eyes === 'idle') stampPair(img, 13, 15, ['sss', 'kwk', 'kkk'], pal)
    if (eyes === 'blink') stampPair(img, 13, 15, ['sss', 'sss', 'kkk'], pal)
    if (eyes === 'happy') stampPair(img, 13, 16, ['.k.', 'k.k'], pal)
    if (eyes === 'sad') stampPair(img, 13, 15, ['..s', 'ss.', 'kkk', 'kwk'], pal)
    if (eyes === 'think') stampPair(img, 13, 14, ['kwk', 'kkk', 'sss'], pal)
    // Lids slanting down to a scowl, eyes cut to the side.
    if (eyes === 'annoyed') {
      stampPair(img, 13, 15, ['s..', '.ss'], pal)
      stampTwin(img, 13, 17, ['kkk', 'wkk'], pal)
    }
    // The lids fly open.
    if (eyes === 'shock') stampTwin(img, 13, 14, ['.kk.', 'kwwk', 'kwkk', '.kk.'], pal)

    if (rest === 'sad') stamp(img, 13, 19, ['t', 't'], pal)
    // A bead of sweat under the hard hat.
    if (rest === 'shock') stamp(img, 28, 15, ['.t', 'tt', 'tt'], pal)
    if (rest === 'think') chinHand(img, 10, 25, SCALE, SCALE_D, SCALE, SCALE_D, PAW)

    if (mouth === 'idle') stampMid(img, 22, ['.kkkkkk.', 'k......k'], pal)
    // A slow beak of a mouth.
    if (mouth === 'talk') stampMid(img, 22, ['.kkkkkk.', 'kmmmmmmk', '.kkkkkk.'], pal)
    if (mouth === 'happy') stampMid(img, 22, ['k......k', '.kkkkkk.'], pal)
    if (mouth === 'sad') stampMid(img, 22, ['..kkkk..', '.k....k.', 'k......k'], pal)
    if (mouth === 'think') stampMid(img, 22, ['kkkkkk'], pal)
    if (mouth === 'annoyed') stampMid(img, 22, ['.kk..kk.', 'k..kk..k'], pal)
    if (mouth === 'shock') stampMid(img, 22, ['.kk.', 'kmmk', 'kmmk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Great-Grandma Pearl: 102, white hair in a bun, pearls, cat-eye glasses, a card shark's twinkle.
// She sits hunched: a small head sunk low between round, raised shoulders in her cardigan.

const SKIN_P = 0xf6d2bf
const SKIN_P_D = 0xdfab96
const HAIR_P = 0xf6f3f0
const HAIR_P_D = 0xd3cbcd
const CARDIGAN = 0x9f8ac8
const CARDIGAN_D = 0x7c68a6
const CARDIGAN_L = 0xbcaee2
const BLOUSE = 0x6e4a7c
const PEARL = 0xfffaf2
const PEARL_D = 0xcfc4bd
const CATEYE = 0xb8306a
const CATEYE_LENS = 0xf3e8f0
const LIPSTICK = 0xd8566a

/** Pearl's center line. (Her head used to sit left of center with her back humped up behind it, which read as a giant arm.) */
const PCX = 20

const pearl: Character = {
  base(img) {
    part(img, (l) => {
      ellipse(l, 20, 45, 17, 12, CARDIGAN)
      ellipse(l, 8.5, 36, 7, 6, CARDIGAN)
      ellipse(l, 31.5, 36, 7, 6, CARDIGAN)
      rim(l, CARDIGAN, CARDIGAN_D, 1, 1)
      rim(l, CARDIGAN, CARDIGAN_L, -1, -1)
    })
    part(img, (l) => poly(l, [[PCX - 5.5, 29], [PCX + 5.5, 29], [PCX, 39]], BLOUSE))
    part(img, (l) => {
      ellipse(l, PCX, 22, 9.5, 10, SKIN_P)
      rim(l, SKIN_P, SKIN_P_D, 1, 1)
    })
    // Pearls along the neckline.
    stampMid(img, 31, ['p........p', 'q........q', '.p......p.', '.q......q.', '..p....p..', '...pqpq...'], { p: PEARL, q: PEARL_D }, PCX - 20)
    // Soft white curls, and the bun on top, toward the back of her head.
    part(img, (l) => {
      ellipse(l, PCX, 15.5, 11, 6, HAIR_P)
      for (const [x, y] of [[-9.5, 18], [9.5, 18], [-9.5, 21.5], [9.5, 21.5]] as const) circle(l, PCX + x, y, 2.4, HAIR_P)
      erase(l, (x, y) => y > 14 && x > PCX - 8 && x < PCX + 7)
      for (const x of [-6, -3, 0, 3, 6]) circle(l, PCX + x, 14.5, 1.6, HAIR_P)
      rim(l, HAIR_P, HAIR_P_D, 1, 1)
      for (const [x, y] of [[-5, 12], [-1, 11], [3, 12], [-8, 14], [7, 14]] as const) px(l, PCX + x, y, HAIR_P_D)
    })
    part(img, (l) => {
      circle(l, PCX + 2, 7, 4, HAIR_P)
      rim(l, HAIR_P, HAIR_P_D, 1, 1)
      for (const [x, y] of [[0, 6], [1, 5], [2, 5], [3, 7], [2, 8]] as const) px(l, PCX + x, y, HAIR_P_D)
    })
    px(img, PCX + 5, 5, PEARL_D)
    // Cat-eye glasses, wingtips up, with a rhinestone in one corner. The lenses are three rows
    // deep so her eyes have room to show through them.
    const pal = withPal({ f: CATEYE, l: CATEYE_LENS, d: SKIN_P_D })
    stampPair(img, PCX - 10, 18, ['ff.......', '.ffffffff', '.fllllllf', '.fllllllf', '..fllllf.', '...ffff..'], pal, PCX)
    stampMid(img, 20, ['kk'], withPal({ k: CATEYE }), PCX - 20)
    stamp(img, PCX - 10, 18, ['w'], pal)
    stampMid(img, 24, ['.d', 'dd'], pal, PCX - 20)
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ l: LIPSTICK, d: SKIN_P_D })
    const dx = PCX - 20
    // Her eyes sit in the lenses, mirrored around her own center line (PCX); ex moves the
    // positions below (drawn when she sat at 17) along with her.
    const ex = PCX - 17
    const both = (x: number, y: number, rows: readonly string[], glance = 0) => stampTwin(img, x + ex, y, rows, pal, PCX, glance)
    if (eyes === 'idle') both(11, 20, ['wk', 'kk'])
    if (eyes === 'blink') both(11, 21, ['kk'])
    // A card shark's wink.
    if (eyes === 'happy') {
      stamp(img, 10 + ex, 20, ['.kk.', 'k..k'], pal)
      stamp(img, 21 + ex, 20, ['wk', 'kk'], pal)
    }
    if (eyes === 'sad') both(11, 21, ['kk', 'kk'])
    if (eyes === 'think') both(11, 20, ['wk', 'kk'], 1)
    // Peering sideways over the frames.
    if (eyes === 'annoyed') both(10, 20, ['kkk', '.kk'])
    if (eyes === 'shock') both(10, 20, ['.kk.', 'kwwk', '.kk.'])

    stampPair(img, PCX - 8, 25, ['b'], pal, PCX)
    stampPair(img, PCX - 8, 27, ['d', '.d'], pal, PCX)
    if (rest === 'sad') stamp(img, 11 + ex, 24, ['t', 't'], pal)
    if (rest === 'think') chinHand(img, PCX - 9, 29, SKIN_P, SKIN_P_D, CARDIGAN, CARDIGAN_D)

    if (mouth === 'idle') stampMid(img, 27, ['.....l', '.llll.'], pal, dx)
    if (mouth === 'talk') stampMid(img, 27, ['.llll.', 'lmmmml', '.llll.'], pal, dx)
    if (mouth === 'happy') stampMid(img, 27, ['l....l', '.llll.'], pal, dx)
    if (mouth === 'sad') stampMid(img, 27, ['.llll.', 'l....l'], pal, dx)
    if (mouth === 'think') stampMid(img, 28, ['lll'], pal, dx + 1)
    // Pursed: "Well, I never."
    if (mouth === 'annoyed') stampMid(img, 27, ['.ll..', 'l..ll'], pal, dx)
    if (mouth === 'shock') stampMid(img, 27, ['.ll.', 'lmml', '.ll.'], pal, dx)
  },
}

// ---------------------------------------------------------------------------------------------
// Little Pip: 6, pigtails, a juice-box "Nojito" with a mint leaf, a determined little face. A
// small kid in the frame: her head sits low, with room above it.

const SKIN_K = 0xd39a6e
const SKIN_K_D = 0xb27a50
const HAIR_K = 0x3b2621
const HAIR_K_L = 0x5e3d30
const TIE = 0xf2506c
const TEE = 0xff7a6b
const TEE_D = 0xd85a50
const TEE_L = 0xfff2e0
const BOX = 0x6cc04a
const BOX_D = 0x4a9a36
const MINT = 0x2f9e5b
const MINT_L = 0x7fd86a
const STRAW = 0xf2f6ff

const pip: Character = {
  base(img) {
    part(img, (l) => {
      ellipse(l, 20, 42, 11, 10, TEE)
      paint(l, TEE, (_x, y) => (y % 3 === 0 ? TEE_L : undefined))
      rim(l, TEE, TEE_D, 1, 0)
    })
    part(img, (l) => {
      ellipse(l, 7.5, 18, 3.8, 4.5, HAIR_K, 25)
      ellipse(l, 32.5, 18, 3.8, 4.5, HAIR_K, -25)
      rim(l, HAIR_K, HAIR_K_L, -1, -1)
    })
    part(img, (l) => {
      rect(l, 11, 19, 2, 3, TIE)
      rect(l, 27, 19, 2, 3, TIE)
    })
    part(img, (l) => {
      ellipse(l, 20, 22, 9.5, 9, SKIN_K)
      rim(l, SKIN_K, SKIN_K_D, 1, 1)
    })
    part(img, (l) => {
      ellipse(l, 20, 19.5, 10.5, 7.5, HAIR_K)
      erase(l, (x, y) => y > 19 || (y > 17 && x > 12 && x < 27) || ((x === 19 || x === 20) && y < 15))
      rim(l, HAIR_K, HAIR_K_L, -1, -1)
    })
    // The Nojito: a green juice box with a mint sprig and a bendy straw.
    part(img, (l) => {
      rect(l, 33, 21, 1, 6, STRAW)
      rect(l, 32, 20, 1, 2, STRAW)
    })
    part(img, (l) => stamp(l, 28, 23, ['.mm.', 'mmlm', '.mmm', '..s.'], { m: MINT, l: MINT_L, s: MINT }))
    part(img, (l) => {
      rect(l, 28, 27, 7, 9, BOX)
      rim(l, BOX, BOX_D, 1, 0)
      rect(l, 29, 30, 4, 3, SHINE)
      rect(l, 29, 31, 4, 1, MINT_L)
    })
    // Her left hand holds it from the outer side: a little forearm rises from the bottom edge, the
    // palm sits on the box's right edge, and her fingers wrap across the front.
    part(img, (l) => {
      rect(l, 34, 34, 3, 6, SKIN_K)
      rect(l, 35, 37, 3, 3, SKIN_K)
      rim(l, SKIN_K, SKIN_K_D, 1, 0)
    })
    part(img, (l) => stamp(l, 30, 31, ['....ss.', 'sssssss', 'ddddsss', 'sssssss', '.ddddd.'], { s: SKIN_K, d: SKIN_K_D }))
    stampMid(img, 24, ['.k'], withPal({ k: SKIN_K_D }))
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ h: HAIR_K })
    if (eyes === 'idle') stampTwin(img, 15, 22, ['wk', 'kk'], pal)
    if (eyes === 'blink') stampPair(img, 15, 23, ['kk'], pal)
    if (eyes === 'happy') stampPair(img, 14, 22, ['.kk.', 'k..k'], pal)
    if (eyes === 'sad') stampPair(img, 15, 22, ['kk', 'kk'], pal)
    if (eyes === 'think') stampTwin(img, 15, 21, ['wk', 'kk'], pal)
    if (eyes === 'annoyed') stampTwin(img, 14, 22, ['kkk', '.kk'], pal)
    if (eyes === 'shock') stampTwin(img, 14, 21, ['.kk.', 'kwwk', 'kwkk', '.kk.'], pal)

    // Determined little brows.
    if (rest === 'idle') stampPair(img, 14, 20, ['h...', '.hhh'], pal)
    if (rest === 'sad') {
      stampPair(img, 14, 20, ['..hh', 'hh..'], pal)
      stamp(img, 15, 24, ['t', 't'], pal)
    }
    if (rest === 'think') stampPair(img, 14, 19, ['hhh.'], pal)
    if (rest === 'annoyed') stampPair(img, 14, 20, ['hh..', '..hh'], pal)
    if (rest === 'shock') stampPair(img, 14, 19, ['hhh.'], pal)
    // Rosy cheeks, puffed up when she's cross.
    stampPair(img, 12, 25, rest === 'annoyed' ? ['bbb', '.b.'] : ['bb'], pal)
    if (rest === 'think') chinHand(img, 11, 29, SKIN_K, SKIN_K_D, TEE, TEE_D)

    if (mouth === 'idle') stampMid(img, 27, ['kkk'], pal, 1)
    if (mouth === 'talk') stampMid(img, 27, ['kkkk', 'kmmk', '.kk.'], pal)
    if (mouth === 'happy') stampMid(img, 26, ['kkkkkk', 'kmrrmk', '.kkkk.'], pal)
    if (mouth === 'sad') stampMid(img, 27, ['.kk.', 'k..k'], pal)
    if (mouth === 'think') stampMid(img, 27, ['kk'], pal, 2)
    // A pout.
    if (mouth === 'annoyed') stampMid(img, 27, ['.kk.', 'kmmk'], pal)
    if (mouth === 'shock') stampMid(img, 26, ['.kk.', 'kmmk', 'kmmk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Shared by the two later dogs: a fixed scatter for mottling a coat.

/** A fixed pseudo-random number in [0, 100) for a pixel, for coat mottling. */
function speckle(x: number, y: number, seed = 0): number {
  let h = Math.imul(x + 31, 374761393) ^ Math.imul(y + 17, 668265263) ^ Math.imul(seed + 7, 2246822519)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) % 100
}

// ---------------------------------------------------------------------------------------------
// Archie: Josh's blue merle corgi. Huge upright ears, a white blaze from his crown down to a big
// black nose (with a speckle on the bridge), marbled gray-and-black merle around his eyes, a solid
// black pirate patch over his left eye (the viewer's right), pale ice-blue eyes, a white ruff, and
// his teal harness.

const A_WHITE = 0xfbfaf7
const A_WHITE_D = 0xd8d7e2
const MERLE = 0x9aa0b4
const MERLE_L = 0xc9cdda
const MERLE_D = 0x55525f
const PATCH = 0x302c38
const A_EAR_IN = 0x6c6573
const A_EAR_PINK = 0xe7a0ac
const ICE = 0xb4e6fa
const HARNESS = 0x45c2b1
const HARNESS_D = 0x2c9286
const HARNESS_L = 0x8ee3d6
const D_RING = 0xd2d5de

/** His ears: tall triangles, charcoal with merle flecks, a gray hollow and a little pink inside. */
function archieEars(l: PixelImage, tipX = 6, tipY = 0.5): void {
  for (const side of [1, -1]) {
    const m = (x: number) => (side === 1 ? x : 40 - x)
    poly(l, [[m(17), 9], [m(7), 16.5], [m(tipX), tipY]], PATCH)
    const ix = tipX + (12 - tipX) * 0.22
    const iy = tipY + (12.5 - tipY) * 0.22
    poly(l, [[m(14.5), 10.5], [m(9), 14.5], [m(ix), iy]], A_EAR_IN)
    poly(l, [[m(13.5), 11.5], [m(10), 13.5], [m(11), 10]], A_EAR_PINK)
  }
  paint(l, PATCH, (x, y) => (speckle(x, y, 3) < 22 ? MERLE_D : speckle(x, y, 4) < 8 ? MERLE : undefined))
}

/** The parts drawn over Archie's ears: his head, a broad skull tapering to the muzzle. */
function archieHead(l: PixelImage): void {
  ellipse(l, 20, 16.5, 11.5, 9, A_WHITE)
  ellipse(l, 20, 21, 11.5, 6, A_WHITE)
  ellipse(l, 20, 24, 6.5, 4.5, A_WHITE)
  // Fluffy white jowls flaring out under his cheeks.
  poly(l, [[10, 21], [6.5, 26.5], [13, 25]], A_WHITE)
  poly(l, [[30, 21], [33.5, 26.5], [27, 25]], A_WHITE)
}

/**
 * His markings, pixel by pixel over the head (columns x = 8 to 31, from row y = 8): w the white
 * blaze and muzzle, g merle gray, l silver, d dark merle, p the black pirate patch.
 */
const ARCHIE_MARKS = [
  '.......gwwwwwwwwd.......',
  '.....dglwwwwwwwwgdg.....',
  '...ddglggwwwwwwglgddg...',
  '..ddggllgwwwwwwdglgddg..',
  '..gggllddgwwwwgdppdlgd..',
  '.glddddddgwwwwdpppppdgd.',
  '.glddddddgwwwwppppppppd.',
  '.lgdddddddwwwwppppppppp.',
  'gggddddddgwwwwpppppppppd',
  '.glddddddgwwwwppppppppp.',
  '.lggdddggwwwwwwpppppppp.',
  '.gddglglwwwwwwwwppppppd.',
  '.gdglglwwwwwwwwwwpppdpg.',
  '.lggdgwwwwwwwwwwwwppdpg.',
  '.glggwwwwwwwwwwwwwwpdgd.',
]
const ARCHIE_MARK_PAL: Record<string, Rgb> = { w: A_WHITE, g: MERLE, l: MERLE_L, d: MERLE_D, p: PATCH }

/** Where the tips of Archie's ears go for each pose (left ear; the right mirrors it). */
const ARCHIE_EAR_TIP: Record<Pose, [number, number]> = { up: [6, 0.5], back: [1.5, 6], droop: [3.5, 12] }

const archie: Character = {
  pose: dogPose,
  base(img, pose) {
    // Merle shoulders, and the white ruff and chest.
    part(img, (l) => {
      ellipse(l, 20, 45, 18, 12, MERLE)
      paint(l, MERLE, (x, y) => (speckle(x, y, 1) < 28 ? MERLE_D : speckle(x, y, 2) < 18 ? MERLE_L : undefined))
      for (const [x, y, r] of [[6, 37, 2], [34, 36, 2.2], [10, 39, 1.6]] as const) circle(l, x, y, r, PATCH)
      // The ruff rises behind his cheeks, with a few tufts at its edges.
      ellipse(l, 20, 33, 13, 9.5, A_WHITE)
      poly(l, [[8, 27], [4.5, 31.5], [9, 31]], A_WHITE)
      poly(l, [[32, 27], [35.5, 31.5], [31, 31]], A_WHITE)
      poly(l, [[8, 32], [6, 36.5], [10, 35]], A_WHITE)
      poly(l, [[32, 32], [34, 36.5], [30, 35]], A_WHITE)
      rim(l, A_WHITE, A_WHITE_D, 1, 0)
    })
    // The teal harness: straps from his shoulders meet at a D-ring on his chest, one runs on down.
    part(img, (l) => {
      for (let x = 0; x < S; x++) {
        const top = Math.round(36.5 - 0.55 * Math.abs(x + 0.5 - 20))
        for (let y = top; y < top + 2; y++) if (alphaAt(img, x, y)) px(l, x, y, HARNESS)
      }
      rect(l, 18, 38, 4, 2, HARNESS)
      paint(l, HARNESS, (x, y) => (alphaAt(l, x, y - 1) ? HARNESS_D : HARNESS_L))
    })
    part(img, (l) => stamp(l, 18, 36, ['.rr.', 'r..r', '.rr.'], { r: D_RING }), null)
    part(img, (l) => archieEars(l, ...ARCHIE_EAR_TIP[pose]))
    part(img, (l) => {
      archieHead(l)
      stamp(l, 8, 8, ARCHIE_MARKS, ARCHIE_MARK_PAL)
      rim(l, A_WHITE, A_WHITE_D, 1, 1)
    })
    // The big black nose, and the speckle on the white bridge above it.
    stampMid(img, 21, ['.kkkk.', 'kkwkkk', '.kkkk.'], FACE_PAL)
    stamp(img, 21, 19, ['d', 'g'], withPal({ d: PATCH, g: MERLE }))
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ i: ICE })
    if (eyes === 'idle') stampTwin(img, 12, 14, ['.kkk.', 'kwiik', 'kikik', '.kkk.'], pal)
    // A blink puts the bright ice-blue eye out on both sides: a dark lid line on the merle side, and a
    // silver one on the black patch (an ice-blue line there looked too much like the open eye).
    if (eyes === 'blink') {
      stamp(img, 12, 15, ['k...k', '.kkk.'], pal)
      stamp(img, 23, 15, ['l...l', '.lll.'], withPal({ l: MERLE_L }))
    }
    // Happy arcs are drawn in ice blue, so they show on the merle and the black patch alike.
    if (eyes === 'happy') stampPair(img, 12, 15, ['.iii.', 'i...i'], pal)
    if (eyes === 'sad') stampTwin(img, 12, 15, ['kkkkk', 'kikik', '.kkk.'], pal)
    if (eyes === 'think') stampTwin(img, 12, 13, ['.kkk.', 'kwiik', 'kiiik', 'kiikk', '.kkk.'], pal)
    // Flat lids, a sideways look at whoever is making the fuss (he's not barking, you are).
    if (eyes === 'annoyed') stampTwin(img, 12, 15, ['kkkkk', 'kiikk', '.kkk.'], pal)
    if (eyes === 'shock') stampTwin(img, 12, 13, ['.kkk.', 'kiiik', 'kikik', 'kiiik', '.kkk.'], pal)

    if (rest === 'sad') stamp(img, 13, 18, ['t', 't'], pal)

    if (mouth === 'idle') stampMid(img, 24, ['k....kk....k', '.k..k..k..k.', '..kkmmmmkk..', '...kmrrmk...', '...krrrk....', '...krrk.....', '....kk......'], pal)
    // Mid-bark.
    if (mouth === 'talk') stampMid(img, 24, ['k....kk....k', '.k..k..k..k.', '..kkmmmmkk..', '..kmmmmmmk..', '...kmrrmk...', '....kkkk....'], pal)
    if (mouth === 'happy') stampMid(img, 24, ['kk...kk...kk', '.kkkk..kkkk.', '.kmmmmmmmmk.', '..kmmrrmmk..', '...kmrrmk...', '....kkkk....'], pal)
    if (mouth === 'sad') stampMid(img, 25, ['..kk..', '.k..k.'], pal)
    if (mouth === 'think') stampMid(img, 24, ['k..kk..k', '.kkmmkk.', '..keek..', '...kk...'], pal)
    if (mouth === 'annoyed') stampMid(img, 24, ['.....kk.....', '..kkk..kkk..'], pal)
    if (mouth === 'shock') stampMid(img, 24, ['.....kk.....', '....kmmk....', '....kmmk....', '.....kk.....'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Leo: a miniature pinscher with a lion's name. Sleek, glossy black with rust points (eyebrow
// dots, cheeks, muzzle, chest), tall pointed ears, a narrow muzzle, a spiked collar, and the
// intensity of a dog ten times his size.

const COAT = 0x3a3346
const COAT_L = 0x625a78
const COAT_D = 0x2a2434
const RUST = 0xd0783a
const RUST_D = 0xa65826
const RUST_L = 0xeba066
const T_EAR_IN = 0xc98478
const SPIKED = 0xd23a44
const SPIKED_D = 0x9e2632
const SPIKE = 0xe8eaf2
const SPIKE_D = 0xa9adbc

/** His ears: tall, narrow and pointed, set high, with a pinkish-tan inside. */
function leoEars(l: PixelImage, tipX = 9, tipY = 0.5): void {
  for (const side of [1, -1]) {
    const m = (x: number) => (side === 1 ? x : 40 - x)
    poly(l, [[m(17.5), 9.5], [m(11), 15], [m(tipX), tipY]], COAT)
    const ix = tipX + (14.5 - tipX) * 0.3
    const iy = tipY + (12 - tipY) * 0.3
    poly(l, [[m(15.5), 11], [m(12.5), 13.5], [m(ix), iy]], T_EAR_IN)
  }
}

/** The parts drawn over Leo's ears: a small domed head and a narrow muzzle. */
function leoHead(l: PixelImage): void {
  ellipse(l, 20, 16, 8, 7, COAT)
  ellipse(l, 20, 19.5, 7.5, 4.5, COAT)
  ellipse(l, 20, 23, 4.5, 5, COAT)
}

/** Where the tips of Leo's ears go for each pose (left ear; the right mirrors it). */
const LEO_EAR_TIP: Record<Pose, [number, number]> = { up: [9, 0.5], back: [3, 7], droop: [4.5, 13] }

const leo: Character = {
  pose: dogPose,
  base(img, pose) {
    // A puffed-out chest, very proud of itself.
    part(img, (l) => {
      ellipse(l, 20, 44, 15, 13, COAT)
      rim(l, COAT, COAT_D, 1, 0)
      rim(l, COAT, COAT_L, -1, -1)
      for (const [x, y] of [[11, 35], [12, 34], [10, 37]] as const) px(l, x, y, COAT_L)
      ellipse(l, 16, 35.5, 1.8, 1.5, RUST)
      ellipse(l, 24, 35.5, 1.8, 1.5, RUST)
    })
    part(img, (l) => {
      rect(l, 16, 24, 8, 8, COAT)
      ellipse(l, 20, 28, 3, 4, RUST)
    })
    // The spiked collar: a red band studded with silver spikes, two sticking out at the sides.
    part(img, (l) => {
      ellipse(l, 20, 31.5, 8, 2.2, SPIKED)
      rim(l, SPIKED, SPIKED_D, 0, 1)
      stampPair(l, 10, 30, ['ss.'], { s: SPIKE })
      stampPair(l, 14, 30, ['.', 's', 'd'], { s: SPIKE, d: SPIKE_D })
      stampPair(l, 17, 31, ['s', 's', 'd'], { s: SPIKE, d: SPIKE_D })
    })
    part(img, (l) => leoEars(l, ...LEO_EAR_TIP[pose]))
    part(img, (l) => {
      leoHead(l)
      rim(l, COAT, COAT_D, 1, 1)
      // Rust on the cheeks and the lower muzzle; the bridge stays black down to the nose.
      ellipse(l, 14.5, 21.5, 1.8, 1.5, RUST)
      ellipse(l, 25.5, 21.5, 1.8, 1.5, RUST)
      ellipse(l, 20, 25.5, 3.6, 2.5, RUST)
      rim(l, RUST, RUST_D, 1, 1)
      // Gloss on the crown.
      for (const [x, y] of [[15, 11], [16, 10], [17, 10], [14, 12]] as const) px(l, x, y, COAT_L)
    })
    stampMid(img, 22, ['kwkk', '.kk.'], FACE_PAL)
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ o: RUST_L })
    // A glare, pupils toward his nose.
    if (eyes === 'idle') stampPair(img, 13, 16, ['ww..', 'wwkk', '.ww.'], pal)
    if (eyes === 'blink') stampPair(img, 13, 17, ['wwww'], pal)
    if (eyes === 'happy') stampPair(img, 13, 16, ['.ww.', 'w..w'], pal)
    if (eyes === 'sad') stampPair(img, 13, 16, ['www.', 'wkkw', '.kk.'], pal)
    // Distracted: both eyes slide off to the side.
    if (eyes === 'think') stampTwin(img, 13, 16, ['.ww.', 'kkww', '.ww.'], pal)
    // Flat lids and a sideways stare.
    if (eyes === 'annoyed') stampTwin(img, 13, 17, ['wwkk', '.ww.'], pal)
    if (eyes === 'shock') stampTwin(img, 12, 15, ['.www.', 'wwwww', 'wwkww', 'wwwww', '.www.'], pal)

    // Rust eyebrow dots: a scowl, a sad tilt, a startled lift.
    if (rest === 'idle') stampPair(img, 13, 14, ['oo..', '..oo'], pal)
    if (rest === 'happy') stampPair(img, 13, 13, ['.oo.'], pal)
    if (rest === 'sad') {
      stampPair(img, 13, 14, ['..oo', 'oo..'], pal)
      stamp(img, 14, 19, ['t', 't'], pal)
    }
    if (rest === 'think') {
      stamp(img, 13, 13, ['.oo.'], pal)
      stamp(img, 23, 14, ['oo..'], pal)
      stampPair(img, 11, 20, ['bb'], pal)
    }
    if (rest === 'annoyed') stampPair(img, 13, 15, ['oo..', '..oo'], pal)
    if (rest === 'shock') stampPair(img, 13, 12, ['.oo.'], pal)

    if (mouth === 'idle') stampMid(img, 25, ['.kkkk.', 'ke...k'], pal)
    // Yap: an open mouth with both little fangs.
    if (mouth === 'talk') stampMid(img, 25, ['.kkkk.', 'kemmek', '.kkkk.'], pal)
    if (mouth === 'happy') stampMid(img, 24, ['kkkkkk', 'kmmmmk', '.krrk.', '.krrk.', '..kk..'], pal)
    if (mouth === 'sad') stampMid(img, 25, ['..kk..', '.k..k.'], pal)
    if (mouth === 'think') stampMid(img, 25, ['.k.k.', 'k.k.k'], pal, -1)
    // A grumbly little snarl, fangs showing.
    if (mouth === 'annoyed') stampMid(img, 25, ['kkkkkk', 'kekkek'], pal)
    if (mouth === 'shock') stampMid(img, 25, ['.kk.', 'kmmk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// The newcomers (docs/plan-qol.md, Q9). Each has its own section, so one can be swapped out alone.

// ---------------------------------------------------------------------------------------------
// Vizige: one of his wheat-paste street portraits, a head cut out of a posterized black-and-white
// photocopy, with no neck or shoulders: a tall bald dome lit from the top left, ears that stick out,
// deep-set eyes under a heavy brow, a long bright nose, a thick dark mustache and a short stippled
// white-gray beard. The base is a tone map traced from a pixel portrait Josh made with ChatGPT from
// his photos (both in private/photos), resampled to the 40x40 grid and cleaned up by hand; the eyes,
// brows and mouth are stamped per mood on top. Four grays and white, no outlines inside the print.

const VZ_W = 0xf1f4f7
const VZ_L = 0xc2cad4
const VZ_M = 0x8893a3
const VZ_D = 0x4f5868
const VZ_K = 0x1d2129
const VZ_PAL: Record<string, Rgb> = { w: VZ_W, l: VZ_L, m: VZ_M, d: VZ_D, k: VZ_K }

/** The print, one letter per pixel (w white, l light, m mid, d dark, k near black). Rows 16 to 18 under the eyes hold only socket shading. */
const VZ_ART = [
  '........................................',
  '.................wwlllm.................',
  '..............wwwwwllllmmm..............',
  '............lwwwwwllllllmmdd............',
  '...........lwwwwwwwllllllmmdd...........',
  '..........llwwwwwwwwwlllllmmdd..........',
  '..........lwwwwwwwwwwllllllmmd..........',
  '.........lwwwwwwwwwwwllllllmmdd.........',
  '.........wwwwwwwwwwwllllllmmmmd.........',
  '........lwwwwwwwwwwwllllllmmmmdd........',
  '........lwwwwwwwwwwlllllllmmmmdd........',
  '........lwwwwwwwwwwlllllllmmmmmd........',
  '........lwwwwwwwwwllllllllmmmmmdd.......',
  '........lwwwwwwwwllllllllmmmmmmdd.......',
  '........lwwwwwwwwlllwlllmmmmmmmdd.......',
  '.......llwwwwmmmwlllwllmddmmmmmdd.......',
  '.......dlwwmmmmmmmmwwmmmmmmmmmmdd.......',
  '.....wwwlwlmmddddmlwwmmddddmdmddlll.....',
  '.....wdlwllwlmmmmllwwllmmmmlmmdlldl.....',
  '......dmwllddwlllldwwmlllllmdddlmdl.....',
  '......lmllllllllllllwllwwllmmdmlld......',
  '......mmdlwlllllldlwwlllllllmmdldd......',
  '.......dlllwllllldwwwlmlllllmddmd.......',
  '.......ldllllllldlwwwlldlllmmdlml.......',
  '........wdlwlllmdlwwwlldlllmmdlll.......',
  '........lldwllldlllwlmmdmlmmmdlm........',
  '.........wdwlldlmkkmmkkldllmmml.........',
  '..........mwlldldkkkkkkmlmlmmll.........',
  '..........wlllddkkkkkkdkmdlmml..........',
  '..........wwlldkkkkdmkkkkdlmmw..........',
  '..........lwllkkmllllllmkklmll..........',
  '...........wlmkddlwwwmdmmdmlw...........',
  '...........wllmddddkkdmmmdlww...........',
  '............wdldddddmllmdmlw............',
  '............wwldllllllmllmlw............',
  '.............lmlwwwlwwwlwll.............',
  '..............wlwlwwwwwwwl..............',
  '...............wwwwwwwwww...............',
  '.................lwwllw.................',
  '........................................',
]

const vizige: Character = {
  base(img) {
    part(img, (l) => stamp(l, 0, 0, VZ_ART, VZ_PAL))
  },
  face(img, { eyes, mouth, rest }) {
    const pal = VZ_PAL
    // Deep-set eyes under heavy lids, catching a little light (the same for both, not mirrored).
    if (eyes === 'idle') stampTwin(img, 12, 16, ['dkkkkd', 'lkwkkl', 'lmmmml'], pal)
    if (eyes === 'blink') stampTwin(img, 12, 16, ['mmmmmm', 'dkkkkd', 'lmmmml'], pal)
    if (eyes === 'happy') stampTwin(img, 12, 16, ['lkkkkl', 'kllllk', 'llllll'], pal)
    if (eyes === 'sad') stampTwin(img, 12, 16, ['mmmmmm', 'mkkwkm', 'lkkkkl'], pal)
    if (eyes === 'think') stampTwin(img, 12, 16, ['dkwkkd', 'lkkkkl', 'llmmll'], pal, S / 2, 1)
    // A hard, narrow stare.
    if (eyes === 'annoyed') stampTwin(img, 12, 16, ['dddddd', 'kkwkkk', 'llmmll'], pal)
    if (eyes === 'shock') stampTwin(img, 12, 16, ['lwwwwl', 'wwkkww', 'lwwwwl'], pal)

    // Heavy brows sloping down to the nose, knotted most of the time.
    if (rest === 'idle') stampPair(img, 11, 14, ['ddd....', '.dkkkkk'], pal)
    if (rest === 'happy') stampPair(img, 11, 14, ['..dddd.', '.k....k'], pal)
    if (rest === 'sad') stampPair(img, 11, 14, ['....ddk', 'dkkkk..'], pal)
    if (rest === 'think') {
      stamp(img, 11, 14, ['ddd....', '.dkkkkk'], pal)
      stamp(img, 22, 13, ['.dddd..', 'k....k.'], pal)
      // "Who am I?" in marker on the wall beside him.
      stamp(img, 33, 1, ['.kk.', 'k..k', '...k', '..k.', '.k..', '....', '.k..'], { k: INK })
    }
    if (rest === 'annoyed') stampPair(img, 11, 14, ['kk.....', '.kkkk..', '....kkk'], pal)
    if (rest === 'shock') stampPair(img, 11, 13, ['.dddd..', 'k....k.'], pal)

    // The mouth, under the mustache; at rest only the lower lip shows.
    if (mouth === 'idle') stampMid(img, 30, ['mllllm'], pal)
    if (mouth === 'talk') stampMid(img, 30, ['kkkkkk', 'kddddk', 'lkkkkl'], pal)
    if (mouth === 'happy') stampMid(img, 30, ['kwwwwk', 'lkkkkl'], pal)
    if (mouth === 'sad') stampMid(img, 30, ['lkkkkl', 'kllllk'], pal)
    if (mouth === 'think') stampMid(img, 30, ['llkkkl'], pal, 1)
    if (mouth === 'annoyed') stampMid(img, 30, ['kkkkkk', 'llllll'], pal)
    if (mouth === 'shock') stampMid(img, 30, ['lkkkkl', 'kddddk', 'kddddk', 'lkkkkl'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// The Troll: a tribute to the Fremont Troll, the giant concrete troll under the north end of
// Seattle's Aurora Bridge. His huge head rises out of the earth under the bridge's dark underside:
// gray poured concrete, rough and pitted, long stringy hair falling to the ground on both sides, a
// heavy grumpy brow and a bulbous nose. One eye is a chrome hubcap, the other small and beady under
// his hair. Where the sculpture's hand crushes a Volkswagen Beetle, his clutches a giant Mah Jongg
// tile, the Red Dragon. A caricature with its own drawing, not a copy of the sculpture.

const TR_CONC = 0xb1b5b8
const TR_CONC_D = 0x8b9196
const TR_CONC_DD = 0x666c73
const TR_CONC_L = 0xd2d5d6
const TR_GRIME = 0x969286
const TR_HAIR = 0x697077
const TR_HAIR_D = 0x4a5058
const TR_HAIR_L = 0x878d94
const TR_CHROME = 0xd2d9e0
const TR_CHROME_D = 0x929ca8
const TR_CHROME_L = 0xeef2f5
const TR_HUB = 0x5f6874
const TR_DECK = 0x4f565f
const TR_DECK_L = 0x6a727b
const TR_STEEL = 0x353c46
const TR_STEEL_L = 0x56616e
const TR_EARTH = 0x6c5c4b
const TR_EARTH_D = 0x51453a
const TR_EARTH_L = 0x8a7762
const TR_TILE = 0xfff6e3
const TR_TILE_D = 0xeedfc2
const TR_TILE_BACK = 0x4cc6b2
const TR_TILE_RED = 0xdb4436

/** The bottom row of the bridge deck at column x: its underside slants down to the left. */
const trollDeck = (x: number) => Math.floor(5 - x * 0.1)

/** His face: the oval of concrete his hair hangs around (pixel centers). */
const inTrollFace = (cx: number, cy: number) => ((cx - 16) / 10) ** 2 + ((cy - 22) / 11.5) ** 2 <= 1

/** Where a hair strand runs: strands fan out from the crown, then fall straight down. */
function trollStrandU(cx: number, cy: number): number {
  const t = Math.min(1, Math.max(0, (cy - 6) / 12))
  return 16 + (cx - 16) / (0.55 + 0.45 * Math.sin((t * Math.PI) / 2))
}

/**
 * Where his hair is: a mop over his crown and down both sides of his face to the ground, the face
 * showing through under ragged, pointed bangs, and a lock hanging over his beady eye.
 */
function inTrollHair(x: number, y: number): boolean {
  const cx = x + 0.5
  const cy = y + 0.5
  const mop = ((cx - 16) / 14) ** 2 + ((cy - 18) / 12) ** 2 <= 1
  const curtain = cy >= 18 && cx > 1.5 - (cy - 18) * 0.1 && cx < 31 + (cy - 18) * 0.1
  if (!mop && !curtain) return false
  if (!inTrollFace(cx, cy)) return true
  const u = trollStrandU(cx, cy)
  const k = Math.floor(u / 4)
  const f = u - k * 4
  const end = 11 + (speckle(k, 0, 41) % 3)
  if (cy < end || (cy < end + 1 && f >= 1 && f < 3)) return true
  return cx > 23 && cy < 20.5 - Math.abs(cx - 24.5)
}

/** Strand shading: each heavy strand lit on its left, a dark groove between strands. */
function trollStrand(x: number, y: number): Rgb {
  const u = trollStrandU(x + 0.5, y + 0.5)
  const f = u - Math.floor(u / 4) * 4
  return f < 1 ? TR_HAIR_L : f < 3 ? TR_HAIR : TR_HAIR_D
}

/** His heavy brow: one ridge knitted down toward his nose (l), deep shadow under it (d). */
const TROLL_BROW = ['lll............lll', '.llll........lll..', '.dddlll....llldd..', '...dddlllllddd....', '......ddddd.......']

/** The hubcap eye, its glint on the top left. */
const HUBCAP_IDLE = ['..kkkk..', '.kwwmmk.', 'kwwllmrk', 'kmlhhlrk', 'kmlhhlrk', 'kmllllrk', '.krrrrk.', '..kkkk..']

const troll: Character = {
  // The bridge and its girder overhead, and the earth he rises from.
  backdrop: (x, y) => y <= trollDeck(x) + 4 || y >= 33,
  base(img) {
    // His face, poured concrete, rough and pitted, lit from the top left.
    part(img, (l) => {
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          if (!inTrollFace(x + 0.5, y + 0.5)) continue
          const n = (x + 0.5 - 16) / 10 + (y + 0.5 - 22) / 11.5
          px(l, x, y, n > 0.75 ? TR_CONC_D : n < -0.9 ? TR_CONC_L : TR_CONC)
        }
      paint(l, TR_CONC, (x, y) => (speckle(x, y, 31) < 7 ? TR_CONC_D : speckle(x, y, 32) < 5 ? TR_CONC_L : undefined))
      stamp(l, 6, 11, TROLL_BROW, { l: TR_CONC_L, d: TR_CONC_DD })
      // The bridge of his nose, lit on its left.
      for (let y = 16; y < 20; y++) {
        px(l, 15, y, TR_CONC_L)
        px(l, 18, y, TR_CONC_D)
      }
      // The beady eye's socket, the folds from his nose to his mouth, and a little grime.
      ellipse(l, 21.5, 18, 2, 1.6, TR_CONC_DD)
      for (const [x, y] of [[12, 25], [11, 26], [11, 27], [21, 25], [22, 26], [22, 27]] as const) px(l, x, y, TR_CONC_D)
      for (const [x, y] of [[20, 21], [21, 22], [8, 24], [9, 25], [23, 29]] as const) px(l, x, y, TR_GRIME)
    })
    // The hubcap eye; its glint is part of the face.
    part(img, (l) => stamp(l, 7, 14, HUBCAP_IDLE, { k: INK, w: SHINE, l: TR_CHROME_L, m: TR_CHROME, r: TR_CHROME_D, h: TR_HUB }), null)
    // The big bulbous nose.
    part(img, (l) => {
      ellipse(l, 16.5, 22.5, 4, 3.3, TR_CONC)
      rim(l, TR_CONC, TR_CONC_D, 1, 1)
      rim(l, TR_CONC, TR_CONC_L, -1, -1)
      rect(l, 14, 21, 2, 1, TR_CONC_L)
      px(l, 14, 24, TR_CONC_DD)
      px(l, 18, 24, TR_CONC_DD)
    })
    // Long stringy hair over his crown and down both sides of his face to the ground.
    part(img, (l) => {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (inTrollHair(x, y)) px(l, x, y, trollStrand(x, y))
    })
    // The earth he rises out of, lumps of rubble in it.
    part(img, (l) => {
      for (let x = 0; x < S; x++) {
        const top = 33 + (speckle(x, 0, 51) % 3 === 0 ? 1 : 0)
        for (let y = top; y < S; y++) px(l, x, y, y === top ? TR_EARTH_L : speckle(x, y, 52) < 18 ? TR_EARTH_D : TR_EARTH)
      }
      for (const [x, y] of [[3, 37], [12, 37], [21, 36], [29, 38]] as const) {
        rect(l, x, y, 2, 1, TR_CONC_L)
        rect(l, x, y + 1, 2, 1, TR_CONC_D)
      }
    })
    // Chunks of broken concrete heaped where he pushed up through the earth.
    part(img, (l) => {
      for (const [x, y, w] of [[1, 32, 3], [7, 33, 2], [22, 32, 3], [26, 33, 2]] as const) {
        rect(l, x, y, w, 2, TR_CONC)
        rect(l, x, y, w - 1, 1, TR_CONC_L)
        px(l, x + w - 1, y + 1, TR_CONC_D)
      }
    })
    // His forearm, rising out of the earth behind the tile.
    part(img, (l) => {
      poly(l, [[32.5, 34], [35, 15], [41, 14], [41, 34]], TR_CONC)
      rim(l, TR_CONC, TR_CONC_L, -1, 0)
      paint(l, TR_CONC, (x, y) => (speckle(x, y, 61) < 12 ? TR_CONC_D : undefined))
    })
    // The Mah Jongg tile: the Red Dragon, a big red 中 on an ivory face, squat like a real tile,
    // with its edge and a sliver of its jade back showing underneath.
    part(img, (l) => {
      rect(l, 25, 11, 10, 11, TR_TILE)
      rect(l, 34, 11, 1, 11, TR_TILE_D)
      rect(l, 25, 22, 10, 1, TR_TILE_D)
      rect(l, 25, 23, 10, 1, TR_TILE_BACK)
      stamp(l, 26, 12, ['...r...', '...r...', 'rrrrrrr', 'r..r..r', 'r..r..r', 'rrrrrrr', '...r...', '...r...', '...r...'], { r: TR_TILE_RED })
    })
    // His fingers, long and knobbly, curled round its right edge.
    stamp(
      img,
      32,
      16,
      [
        '..kkkkk.',
        '.kllldl.',
        '.kcccdc.',
        'kkkkkkk.',
        'klllldl.',
        'kccccdc.',
        '.kkkkkk.',
        '.kllldl.',
        '.kcccdc.',
        '..kkkkk.',
      ],
      { k: INK, l: TR_CONC_L, c: TR_CONC, d: TR_CONC_D },
    )
    // The bridge overhead, slanting down to the left: the concrete deck, and under it a riveted
    // steel girder with stiffeners down its web.
    part(img, (l) => {
      for (let x = 0; x < S; x++) {
        const d = trollDeck(x)
        for (let y = 0; y < d; y++) px(l, x, y, y === d - 1 ? TR_DECK_L : TR_DECK)
        const stiff = x % 6 === 3
        px(l, x, d, TR_STEEL_L)
        px(l, x, d + 1, stiff ? TR_STEEL_L : TR_STEEL)
        px(l, x, d + 2, stiff ? TR_STEEL_L : TR_STEEL)
        px(l, x, d + 3, x % 6 === 0 ? TR_CONC_L : TR_STEEL_L)
      }
    })
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ l: TR_CHROME_L, m: TR_CHROME, r: TR_CHROME_D, h: TR_HUB, c: TR_CONC, d: TR_CONC_DD, D: TR_CONC_D })
    // The hubcap: its glint slides when he blinks or looks up, and flares when he's happy or shocked.
    if (eyes === 'blink') stamp(img, 7, 14, ['..kkkk..', '.kmmmmk.', 'kmllllrk', 'kmlhhlwk', 'kmlhhwrk', 'kmllllrk', '.krrrrk.'], pal)
    else if (eyes === 'think') stamp(img, 7, 14, ['..kkkk..', '.kmmwwk.', 'kmllwwrk', 'kmlhhlrk', 'kmlhhlrk', 'kmllllrk', '.krrrrk.'], pal)
    else if (eyes === 'happy') stamp(img, 7, 14, ['..kkkk..', '.kwwmmk.', 'kwwwlmrk', 'kmwhhlrk', 'kmlhhlrk', 'kmllllrk', '.krrrrk.'], pal)
    else if (eyes === 'shock') stamp(img, 7, 14, ['..kkkk..', '.kwwwmk.', 'kwwlllrk', 'kwlhhlrk', 'kmlhhlrk', 'kmllllrk', '.krrrrk.'], pal)
    // The beady eye, peering out from under his hair.
    if (eyes === 'idle') stamp(img, 21, 17, ['wk', 'kk'], pal)
    if (eyes === 'blink') stamp(img, 20, 18, ['kkk'], pal)
    if (eyes === 'happy') stamp(img, 20, 17, ['.k.', 'k.k'], pal)
    if (eyes === 'sad') stamp(img, 21, 17, ['kk', 'wk'], pal)
    if (eyes === 'think') stamp(img, 21, 17, ['kw', 'kk'], pal)
    if (eyes === 'annoyed') stamp(img, 20, 18, ['kkk'], pal)
    if (eyes === 'shock') stamp(img, 20, 16, ['www', 'wkw', 'www'], pal)

    // His cheek pushes up under the hubcap when he's happy; otherwise the brow grinds down, lifts or knits.
    if (rest === 'happy') stamp(img, 8, 22, ['.DDDD.', 'D....D'], pal)
    if (rest === 'sad') {
      stamp(img, 7, 12, ['.......dd', '....ddd..'], pal)
      stamp(img, 21, 20, ['t', 't'], pal)
    }
    if (rest === 'annoyed') stamp(img, 7, 13, ['kk......', '..kkkkkk'], pal)
    if (rest === 'shock') stamp(img, 7, 10, ['.dddddd.'], pal)
    if (rest === 'think') chinHand(img, 8, 29, TR_CONC, TR_CONC_D, TR_CONC, TR_CONC_D)

    // A wide, grumpy mouth.
    if (mouth === 'idle') stamp(img, 11, 28, ['.kkkkkkkkk.', 'k.........k'], pal)
    if (mouth === 'talk') stamp(img, 11, 28, ['.kkkkkkkkk.', 'kkmmmmmmmkk', '..kkkkkkk..'], pal)
    if (mouth === 'happy') stamp(img, 11, 27, ['k.........k', '.kkkkkkkkk.', '..kmmmmmk..', '...kkkkk...'], pal)
    if (mouth === 'sad') stamp(img, 11, 27, ['...kkkkk...', '.kk.....kk.', 'k.........k'], pal)
    if (mouth === 'think') stamp(img, 13, 29, ['kkkkk'], pal)
    if (mouth === 'annoyed') stamp(img, 11, 28, ['.kkkkkkkkk.', 'kkeeeeeeekk', '.kkkkkkkkk.'], pal)
    if (mouth === 'shock') stamp(img, 13, 28, ['.kkkkk.', 'kmmmmmk', 'kmmmmmk', '.kkkkk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// The Bigfoot: an original, cheerful sasquatch painted like a bright, flat street mural. Bold flat
// shapes, colored shadows instead of dark ones, a peaked head, big friendly eyes, a wide grin, and
// a pine on each side.

const SQ = 0xa95a34
const SQ_D = 0x6c2f52
const SQ_L = 0xe8904a
const SQ_FACE = 0xf4bf8a
const SQ_FACE_D = 0xd98f66
const SQ_NOSE = 0x5b2c44
const CHEEK_SQ = 0xff7f93
const PINE = 0x2aa278
const PINE_L = 0x6fd8a0
const TRUNK = 0x8e3b52

const bigfoot: Character = {
  base(img) {
    // The pines behind his shoulders.
    part(img, (l) => {
      for (const cx of [4, 36]) {
        for (const [w, y0, y1] of [[2.5, 9, 16], [3.5, 13, 21], [4.5, 18, 27]] as const)
          poly(l, [[cx, y0], [cx + w, y1], [cx - w, y1]], PINE)
      }
      paint(l, PINE, (x, y) => ((x < 4 || (x >= 32 && x < 36)) && y % 5 !== 0 ? PINE_L : undefined))
      rect(l, 3, 27, 2, 4, TRUNK)
      rect(l, 35, 27, 2, 4, TRUNK)
    })
    // Head and shoulders in one shaggy mass, no neck: a gentle crest on top, tufts flaring at the
    // cheeks and shoulders, flat chevrons of highlight on the chest, a colored shadow under the chin.
    part(img, (l) => {
      ellipse(l, 20, 42, 19.5, 13, SQ)
      ellipse(l, 20, 18, 12.5, 12, SQ)
      poly(l, [[13, 9], [20, 3.5], [27, 9]], SQ)
      for (const pts of [
        [[9, 15], [4, 19.5], [8.5, 20.5], [4.5, 25], [9.5, 26]],
        [[3, 32], [-0.5, 34], [2, 36.5], [-0.5, 40], [4, 40]],
      ] as Pt[][]) {
        poly(l, pts, SQ)
        poly(l, mirrorPts(pts), SQ)
      }
      rim(l, SQ, SQ_D, 1, 1)
      rim(l, SQ, SQ_L, -1, -1)
      paint(l, SQ, (x, y) => (y > 32 && (y + Math.abs(x + 0.5 - 20) * 0.6) % 4 < 1 ? SQ_L : undefined))
      // The face: one flat shape, a wide heart under a heavy brow of fur.
      circle(l, 15.5, 17, 4.4, SQ_FACE)
      circle(l, 24.5, 17, 4.4, SQ_FACE)
      ellipse(l, 20, 22, 9, 6.2, SQ_FACE)
      rim(l, SQ_FACE, SQ_FACE_D, 1, 1)
      stampMid(l, 12, ['k..k', '.kk.'], { k: SQ_D })
      for (const [x, y] of [[19, 5], [20, 6], [21, 5], [17, 8], [23, 8], [14, 10], [26, 10]] as const) px(l, x, y, SQ_L)
    })
    stampMid(img, 20, ['.nnnn.', 'nwnnnn', '.nnnn.'], { n: SQ_NOSE, w: SHINE })
    stampPair(img, 12, 22, ['bb'], withPal({ b: CHEEK_SQ }))
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ n: SQ_NOSE, f: SQ_FACE_D, b: CHEEK_SQ })
    // Big round eyes, pupils turned in a little, each with a shine.
    if (eyes === 'idle') stampPair(img, 13, 14, ['.kkk.', 'kwwwk', 'kwwkk', 'kwkkk', '.kkk.'], pal)
    if (eyes === 'blink') stampPair(img, 13, 17, ['k...k', '.kkk.'], pal)
    if (eyes === 'happy') stampPair(img, 13, 16, ['.kkk.', 'k...k'], pal)
    if (eyes === 'sad') stampPair(img, 13, 15, ['kkkkk', 'kwwkk', 'kwkkk', '.kkk.'], pal)
    if (eyes === 'think') stampTwin(img, 13, 14, ['.kkk.', 'kwkkk', 'kwkkk', 'kwwwk', '.kkk.'], pal)
    if (eyes === 'annoyed') stampTwin(img, 13, 16, ['kkkkk', 'kwwkk', '.kkk.'], pal)
    if (eyes === 'shock') stampPair(img, 13, 14, ['.kkk.', 'kwwwk', 'kwkwk', 'kwwwk', '.kkk.'], pal)

    // His brow fur moves with his mood.
    const brow = withPal({ f: SQ_D })
    if (rest === 'sad') {
      stampPair(img, 13, 12, ['...ff', '.ff..'], brow)
      stamp(img, 14, 19, ['t', 't'], pal)
    }
    if (rest === 'annoyed') stampPair(img, 13, 13, ['ff...', '..fff'], brow)
    if (rest === 'shock') stampPair(img, 13, 11, ['.fff.'], brow)
    if (rest === 'happy') stampPair(img, 13, 13, ['.fff.'], brow)
    if (rest === 'think') chinHand(img, 9, 27, SQ, SQ_D, SQ, SQ_D, PAW)

    if (mouth === 'idle') stampMid(img, 24, ['k......k', '.kkkkkk.'], pal)
    if (mouth === 'talk') stampMid(img, 24, ['kkkkkkkk', '.kmmmmk.', '..kkkk..'], pal)
    if (mouth === 'happy') stampMid(img, 23, ['kkkkkkkk', 'keeeeeek', '.kmrrmk.', '..kkkk..'], pal)
    if (mouth === 'sad') stampMid(img, 24, ['..kkkk..', '.k....k.'], pal)
    if (mouth === 'think') stampMid(img, 24, ['.kkk'], pal, 1)
    if (mouth === 'annoyed') stampMid(img, 24, ['.kk..kk.', 'k..kk..k'], pal)
    if (mouth === 'shock') stampMid(img, 23, ['.kk.', 'kmmk', 'kmmk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Dr. Frazzle Heron: a pompous Seattle radio psychiatrist, fussy and refined, who has heard it all
// before. His head is traced from a pixel portrait (private/photos/frazzle-chatgpt.webp), resampled
// to the 40x40 grid and cleaned up by hand: receding gray curly hair, a high dome, warm skin lit
// from the top left, smile lines and a narrow chin. The eyes, brows and mouth are stamped per mood
// on top, around a knowing, slightly smug half smile, with round wire glasses and a thin pencil
// mustache. Under it, a charcoal suit, a burgundy tie and a silver heron pin, with a broadcast
// microphone on its arm at his shoulder.

const FZ_K = 0x261e29
const FZ_HAIR_D = 0x6b5c61
const FZ_HAIR = 0xa89495
const FZ_HAIR_L = 0xdbc7c6
const FZ_CREASE = 0x93726b
const FZ_SKIN_D = 0xd3a389
const FZ_SKIN = 0xefc4a7
const FZ_SKIN_L = 0xfbe2cc
const FZ_BROW = 0x4a3f45
const FZ_IRIS = 0x9a6438
const FZ_IRIS_D = 0x6a4226
const FZ_SUIT = 0x3d4859
const FZ_SUIT_D = 0x2b3443
const FZ_SUIT_L = 0x56637a
const FZ_SHIRT = 0xf6f4ee
const FZ_TIE = 0x8e2a40
const FZ_TIE_D = 0x661c2e
const FZ_HERON = 0xdde6ee
const FZ_MIC = 0xc9ced8
const FZ_MIC_D = 0x8a909e
const FZ_BOOM = 0x45434f
const FZ_GLASSES = 0x5a4632

/** His head's palette: k near black, d dark gray, h gray, l silver (the hair); c crease, z shade, s skin, w highlight. */
const FZ_PAL: Record<string, Rgb> = { k: FZ_K, d: FZ_HAIR_D, h: FZ_HAIR, l: FZ_HAIR_L, c: FZ_CREASE, z: FZ_SKIN_D, s: FZ_SKIN, w: FZ_SKIN_L }

/**
 * The traced head, one letter per pixel (FZ_PAL), from the image's own eight colors. The eye rows (15
 * to 19) and the mouth rows (25 and 26) hold only skin shading and creases, for the stamped face.
 */
const FZ_ART = [
  '........................................',
  '.................hhhhdhh................',
  '...............hhhhhhddddd..............',
  '.............lllllhddhhdddhh............',
  '............llhhwddhhddhhdhhh...........',
  '...........hlddswsssdddzzddkkh..........',
  '..........hhddswwssssszzzzddkh..........',
  '.........llddsswwsssssszzzzdkkh.........',
  '........hhlddswwwssssssszzzdkhhd........',
  '........hhhdswwwwssssssszzzdkkdd........',
  '.......hhlhdsswwssssssszzzzckdddh.......',
  '........hllkkswsssssssszzzzckdddh.......',
  '........ddlkkswsssssssszzzzkkkkhh.......',
  '........ddlkkswssssssszzzzzckkddh.......',
  '........dhhkksswsssssssszzcckkddh.......',
  '........dddksssssssssszzzccckkddd.......',
  '........dddkssssssssszzzzccckkkd........',
  '.........sskssssssssszzzzccckzz.........',
  '.........sckssssssswszzzzzcckcz.........',
  '.........sckssszzzswszzzzccckcz.........',
  '..........szswssssswszsszzcccz..........',
  '..........szssssssswszcsszzczz..........',
  '...........zssssscswszcszzccz...........',
  '...........zsssscskzzkzczzzc............',
  '............ssscsssszzzzczcc............',
  '............ssszsssssszzczcc............',
  '.............szssssssszzczc.............',
  '.............ssssszzzzzzzc..............',
  '..............sswsssszzzcc..............',
  '...............swssssszzc...............',
  '................zsssszzc................',
  '.................zzzzzz.................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
]

const frazzle: Character = {
  base(img) {
    // The suit's shoulders, rising either side of his chin.
    part(img, (l) => {
      ellipse(l, 20, 44, 18, 12.5, FZ_SUIT)
      rim(l, FZ_SUIT, FZ_SUIT_D, 1, 0)
    })
    // Lapels, edged in the suit's shadow, then the shirt and tie between them.
    part(img, (l) => {
      poly(l, [[11.5, 32], [15.5, 32], [20, 40], [14, 37]], FZ_SUIT_L)
      poly(l, mirrorPts([[11.5, 32], [15.5, 32], [20, 40], [14, 37]]), FZ_SUIT_L)
    }, FZ_SUIT_D)
    part(img, (l) => poly(l, [[15, 31], [25, 31], [20, 40]], FZ_SHIRT))
    part(img, (l) => {
      poly(l, [[19, 34], [21, 34], [22, 39], [20, 41], [18, 39]], FZ_TIE)
      rect(l, 19, 32, 2, 2, FZ_TIE_D)
      paint(l, FZ_TIE, (x, y) => ((x + y) % 3 === 0 ? FZ_TIE_D : undefined))
    })
    // The heron pin on his lapel: a little silver heron, neck crooked, standing on one leg.
    stamp(img, 13, 34, ['hh.', '.h.', 'h..', 'hh.', '.h.'], { h: FZ_HERON })
    part(img, (l) => stamp(l, 0, 0, FZ_ART, FZ_PAL))
    // A thin pencil mustache, parted under his nose.
    stamp(img, 16, 24, ['dddd.dddd'], { d: FZ_HAIR_D })
    // The broadcast microphone, swung in on its arm beside his chin, over his shoulder.
    part(img, (l) => poly(l, [[39.5, 31], [39.5, 33], [33, 31], [33, 29]], FZ_BOOM))
    part(img, (l) => {
      ellipse(l, 32.5, 27, 2.5, 4, FZ_MIC, -25)
      paint(l, FZ_MIC, (x, y) => ((x + y) % 2 === 0 ? FZ_MIC_D : undefined))
      paint(l, null, (x, y) => (Math.abs(y - 29 + (x - 32.5) * 0.45) < 0.6 ? INK : undefined))
    })
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ h: FZ_BROW, s: FZ_SKIN, z: FZ_SKIN_D, c: FZ_CREASE, i: FZ_IRIS, I: FZ_IRIS_D, p: FZ_K })
    // Eyes with whites: a lash line over them and a brown iris with its pupil, glancing a little aside.
    if (eyes === 'idle') stampTwin(img, 14, 17, ['kkkk', 'ipww', 'IIwz'], pal)
    if (eyes === 'blink') stampPair(img, 14, 18, ['zkkk', '.zz.'], pal)
    if (eyes === 'happy') stampPair(img, 14, 17, ['.kk.', 'k..k'], pal)
    if (eyes === 'sad') stampTwin(img, 14, 18, ['kkkk', 'wIIw'], pal)
    if (eyes === 'think') stampTwin(img, 14, 17, ['kkkk', 'wwip', 'wwII'], pal)
    if (eyes === 'annoyed') stampTwin(img, 14, 18, ['kkkk', 'wipw'], pal)
    if (eyes === 'shock') stampTwin(img, 13, 16, ['.kkk.', 'kwwwk', 'kwpwk', 'kwwwk', '.kkk.'], pal)
    // Round wire glasses over every look.
    stampTwin(img, 12, 16, ['.gggg.', 'g....g', 'g....g', 'g....g', '.gggg.'], { g: FZ_GLASSES })
    stamp(img, 18, 17, ['gggg'], { g: FZ_GLASSES })

    // One brow up a touch: he knows exactly what you meant.
    if (rest === 'idle') {
      stamp(img, 13, 15, ['.hhhh', 'h....'], pal)
      stamp(img, 22, 14, ['hhhh.', '....h'], pal)
    }
    if (rest === 'happy') stampPair(img, 13, 14, ['.hhhh', 'h....'], pal)
    if (rest === 'sad') {
      stampPair(img, 13, 15, ['...hh', 'hhh..'], pal)
      stamp(img, 14, 20, ['t', 't'], pal)
    }
    if (rest === 'think') {
      stamp(img, 13, 15, ['hhhhh'], pal)
      stamp(img, 22, 14, ['.hhh.', 'h...h'], pal)
      chinHand(img, 12, 28, FZ_SKIN, FZ_SKIN_D, FZ_SUIT, FZ_SUIT_D)
    }
    if (rest === 'annoyed') stampPair(img, 13, 15, ['hh...', '..hhh'], pal)
    if (rest === 'shock') stampPair(img, 13, 13, ['.hhh.', 'h...h'], pal)

    // A knowing half smile, curling up at one end.
    if (mouth === 'idle') stampMid(img, 25, ['k.......', '.kkkkkkk'], pal)
    if (mouth === 'talk') stampMid(img, 25, ['k.......', '.kkkkkkk', '..kmmmk.', '...kkk..'], pal)
    if (mouth === 'happy') stampMid(img, 24, ['k......k', '.keeeek.', '..kkkk..'], pal)
    if (mouth === 'sad') stampMid(img, 25, ['..kkkk..', '.k....k.'], pal)
    if (mouth === 'think') stampMid(img, 25, ['kkk..', '...kk'], pal, 1)
    if (mouth === 'annoyed') stampMid(img, 25, ['kkkkkk'], pal)
    if (mouth === 'shock') stampMid(img, 25, ['.kk.', 'kmmk', 'kmmk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Ike Isotope, Professor of Science: an excitable TV scientist. His head is a tone map traced from a
// pixel portrait (private/photos/ike-chatgpt.webp): curly gray-brown hair, a long face and a knowing
// grin, with safety goggles pushed up on his forehead. Below it, drawn in code: a white lab coat over
// a light-blue shirt collar, a polka-dot bow tie and a pocket full of pens. The eyes, brows and mouth
// are stamped per mood, and the eyes have whites (solid black eyes read as creepy).

/** The traced head's colors: a and b near black, c d f the hair's grays, e g h i j the skin from shadow to highlight, k white. */
const IK_PAL: Record<string, Rgb> = {
  a: 0x231b23, b: 0x393038, c: 0x655457, d: 0x887575, e: 0xad806f, f: 0xbaa6a3,
  g: 0xe0a789, h: 0xecbaa0, i: 0xfdcfaf, j: 0xfde8d2, k: 0xfcf9f8,
}
const SKIN_I = 0xfdcfaf
const SKIN_I_D = 0xe0a789
const IRIS_I = 0x6e4a36
const COAT_I = 0xf4f6f8
const COAT_I_D = 0xc3cbd6
const COLLAR_I = 0xa9cdee
const COLLAR_I_D = 0x7fa6cf
const GOG_STRAP = 0x3a3f4a
const GOG_RIM = 0x5d6675
const GOG_GLASS = 0x9fe0d8
const GOG_GLASS_L = 0xe2fbf6
const BOW_I = 0xf2602c
const BOW_I_D = 0xc0441c
const PEN_R = 0xe23c4a
const PEN_B = 0x3a78d8

/** His head, one letter per pixel (IK_PAL). The brows, eyes and mouth are cleared to plain skin for the moods. */
const IK_ART = [
  '........................................',
  '.................ffccf..................',
  '..............dcffffbcffc...............',
  '............ffaffcbbbbbfccdd............',
  '............ffadcbbffffaadacf...........',
  '............ccadacfcddffaacfcf..........',
  '..........fccciccccaddacffcccaa.........',
  '..........ffcciiccaeeaadcfdaacff........',
  '.........fcdbiijiieiigaacfaaaca.........',
  '.........ffbbiijjiiiiigacageaccc........',
  '.........cffbiijjiiiiiigaageeafc........',
  '.........cbbggjjiiiiiiiggggeeacf........',
  '.........cfbfgjjiiiiiiiggggeacca........',
  '.........ffbcgijiiiiiigigggecaff........',
  '.........cfciiiiiiiiiigggggeaafa........',
  '.........fffiiiiiiiiiigggggeacaa........',
  '..........afbiiiiiiiieggggeeaag.........',
  '..........iibiiiiiigjeggggeeaga.........',
  '..........ibiiiiiiiijgggggeeaag.........',
  '...........iiiiiiiiijggiiigeea..........',
  '...........iiiiiiiiijggiiigebg..........',
  '...........iiiiiiiejjggiiigegg..........',
  '............iaiiieeiiggeigeeg...........',
  '..............iieiiggaegggee............',
  '..............iiiiiiaggggge.............',
  '..............iiiiiiiigggge.............',
  '..............iiiiiiiigggge.............',
  '...............iiiiiiigggee.............',
  '...............iiiiiiiggge..............',
  '................iiiiiiige...............',
  '.................iiiiigg................',
  '..................igggg.................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
]

const ike: Character = {
  base(img) {
    part(img, (l) => {
      ellipse(l, 20, 47, 17, 13, COAT_I)
      rim(l, COAT_I, COAT_I_D, 1, 0)
      // A pocket with pens.
      rect(l, 25, 38, 5, 1, COAT_I_D)
    })
    stamp(img, 26, 36, ['r.b', 'r.b'], { r: PEN_R, b: PEN_B })
    part(img, (l) => poly(l, [[15.5, 32.5], [24.5, 32.5], [20, 41]], COLLAR_I))
    part(img, (l) => {
      poly(l, [[13, 33], [16.5, 33], [19.5, 42], [15, 39]], COAT_I)
      poly(l, mirrorPts([[13, 33], [16.5, 33], [19.5, 42], [15, 39]]), COAT_I)
      rim(l, COAT_I, COAT_I_D, 1, 0)
    })
    part(img, (l) => {
      rect(l, 17, 28, 6, 5, SKIN_I)
      rim(l, SKIN_I, SKIN_I_D, 0, -1)
    })
    part(img, (l) => stamp(l, 0, 0, IK_ART, IK_PAL))
    // Safety goggles pushed up on his forehead: a strap round his head and two tinted lenses.
    part(img, (l) => {
      rect(l, 10, 7, 21, 1, GOG_STRAP)
      for (const cx of [15.5, 24.5]) {
        ellipse(l, cx, 6.5, 3.2, 2.3, GOG_RIM)
        ellipse(l, cx, 6.5, 2.2, 1.3, GOG_GLASS)
        px(l, Math.floor(cx) - 1, 6, GOG_GLASS_L)
      }
    })
    // The shirt collar's points, either side of the bow tie.
    part(img, (l) => {
      poly(l, [[12.5, 32], [18.5, 33.5], [15, 37.5]], COLLAR_I)
      poly(l, mirrorPts([[12.5, 32], [18.5, 33.5], [15, 37.5]]), COLLAR_I)
      rim(l, COLLAR_I, COLLAR_I_D, 0, 1)
    })
    // The bow tie, with polka dots.
    part(img, (l) => stampMid(l, 32, ['bb..bb', 'bwbdbb', 'bbddbb', 'bbbbwb', 'bb..bb'], { b: BOW_I, d: BOW_I_D, w: SHINE }))
  },
  face(img, { eyes, mouth, rest }) {
    const pal: Record<string, Rgb> = { a: IK_PAL.a, b: IK_PAL.b, k: IK_PAL.k, r: IRIS_I, M: MOUTH, R: TONGUE, t: TEAR }
    // Each eye on its own: his face is turned a touch, so they don't mirror across the center line.
    const eye = (y: number, rows: string[]) => {
      stamp(img, 15, y, rows, pal)
      stamp(img, 22, y, rows, pal)
    }
    // Wide, eager eyes: a lash line over the whites and a brown iris with its pupil.
    if (eyes === 'idle') eye(16, ['aaaa', 'krak', 'krrk'])
    if (eyes === 'blink') eye(17, ['aaaa', '.aa.'])
    if (eyes === 'happy') eye(16, ['.aa.', 'a..a'])
    // Looking down, the lids lower.
    if (eyes === 'sad') eye(17, ['aaaa', 'krrk'])
    // Glancing up and aside, working it out.
    if (eyes === 'think') eye(16, ['aaaa', 'kkra', 'kkrr'])
    // Half-lidded and unimpressed.
    if (eyes === 'annoyed') eye(16, ['aaaa', 'aaaa', 'krak'])
    // Wide open, white all round the iris.
    if (eyes === 'shock') eye(16, ['kkkk', 'krak', 'kkkk'])

    // Dark brows, angled down toward his nose for that knowing look.
    const brows = (y: number, left: string[], right: string[]) => {
      stamp(img, 13, y, left, pal)
      stamp(img, 21, y, right, pal)
    }
    if (rest === 'idle') brows(14, ['bbbb..', '...bbb'], ['..bbbb', 'bbb...'])
    if (rest === 'happy') brows(13, ['.bbbb.', 'b....b'], ['.bbbb.', 'b....b'])
    if (rest === 'sad') {
      brows(14, ['....bb', 'bbbb..'], ['bb....', '..bbbb'])
      stamp(img, 16, 19, ['t', 't'], pal)
    }
    if (rest === 'think') {
      brows(14, ['bbbb..', '...bbb'], ['......', '......'])
      stamp(img, 21, 12, ['.bbbb.', 'b....b'], pal)
      chinHand(img, 11, 29, SKIN_I, SKIN_I_D, COAT_I, COAT_I_D)
    }
    if (rest === 'annoyed') brows(14, ['bb....', '.bbbbb'], ['....bb', 'bbbbb.'])
    if (rest === 'shock') brows(12, ['.bbbb.', 'b....b'], ['.bbbb.', 'b....b'])

    // A grin, even at rest.
    if (mouth === 'idle') stampMid(img, 26, ['a....a', '.akka.', '..aa..'], pal)
    if (mouth === 'talk') stampMid(img, 26, ['a....a', '.akka.', '.aMMa.', '..aa..'], pal)
    if (mouth === 'happy') stampMid(img, 26, ['aaaaaaaa', 'akkkkkka', '.aMRRMa.', '..aaaa..'], pal)
    if (mouth === 'sad') stampMid(img, 26, ['.aaaa.', 'a....a'], pal)
    if (mouth === 'think') stampMid(img, 26, ['.aaa', 'a...'], pal, 1)
    if (mouth === 'annoyed') stampMid(img, 27, ['aaaaaa'], pal)
    if (mouth === 'shock') stampMid(img, 26, ['.aa.', 'aMMa', 'aMMa', '.aa.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// Captain Kapow: a masked rock-and-roll superhero. A black pompadour, a black domino mask with
// white lenses, a square jaw, a purple suit with a red cape collar, a gold lightning bolt on a
// black diamond on his chest, a checkered guitar strap, and his guitar's headstock over a shoulder.

const SKIN_C = 0xf1be96
const SKIN_C_D = 0xd59a74
const POMP = 0x221d2e
const POMP_L = 0x4d5a9c
const SUIT_C = 0x6c40c6
const SUIT_C_D = 0x4b2a94
const SUIT_C_L = 0x8f68e2
const CAPE = 0xd83a3e
const CAPE_D = 0x9e2630
const BOLT = 0xffd23c
const MASK_C = 0x1f1a2b
const NECK_W = 0x9a6234
const HEAD_G = 0x2a2433
const PEG = 0xd8dce4

const kapow: Character = {
  base(img) {
    // The guitar on his back: neck and headstock up behind his right shoulder.
    part(img, (l) => {
      poly(l, [[6.5, 32], [3.5, 19], [5, 19], [8.5, 31]], NECK_W)
      poly(l, [[1.5, 19.5], [2, 12.5], [6, 12], [6, 19.5]], HEAD_G)
      for (const y of [14, 16, 18]) {
        px(l, 1, y, PEG)
        px(l, 6, y, PEG)
      }
    })
    // The cape, over his shoulders and down his back.
    part(img, (l) => {
      ellipse(l, 20, 43, 20, 13, CAPE)
      rim(l, CAPE, CAPE_D, 1, 0)
    })
    part(img, (l) => {
      ellipse(l, 20, 45, 15, 13, SUIT_C)
      rim(l, SUIT_C, SUIT_C_D, 1, 0)
      rim(l, SUIT_C, SUIT_C_L, -1, -1)
    })
    // The emblem: a gold lightning bolt on a black diamond.
    part(img, (l) => {
      poly(l, [[20, 30], [26, 35], [20, 40], [14, 35]], MASK_C)
      stamp(l, 18, 31, ['...b', '..b.', '.bb.', 'bbbb', '.bb.', '.b..', 'b...'], { b: BOLT })
    })
    // The guitar strap, checkered, over the shoulder the guitar hangs from.
    part(img, (l) => {
      for (let y = 29; y < S; y++) {
        const x = Math.round(9 + (y - 29) * 0.45)
        for (let dx = 0; dx < 2; dx++) px(l, x + dx, y, (y + dx) % 2 ? SHINE : MASK_C)
      }
    }, null)
    part(img, (l) => {
      rect(l, 16, 24, 8, 6, SKIN_C)
      rim(l, SKIN_C, SKIN_C_D, 0, -1)
    })
    part(img, (l) => {
      ellipse(l, 9.5, 18.5, 2, 3, SKIN_C)
      ellipse(l, 30.5, 18.5, 2, 3, SKIN_C)
      rim(l, SKIN_C, SKIN_C_D, 1, 1)
    })
    // A square heroic jaw.
    part(img, (l) => {
      ellipse(l, 20, 17, 9.8, 10, SKIN_C)
      ellipse(l, 20, 22.5, 8.5, 5, SKIN_C)
      rect(l, 13, 21, 14, 5, SKIN_C)
      rim(l, SKIN_C, SKIN_C_D, 1, 1)
    })
    // The pompadour: short at the sides, a big quiff swept up and forward.
    part(img, (l) => {
      ellipse(l, 20, 10, 10.4, 5, POMP)
      ellipse(l, 17.5, 5, 8, 4.2, POMP, -15)
      ellipse(l, 11, 13, 1.6, 3, POMP)
      ellipse(l, 29, 13, 1.6, 3, POMP)
      erase(l, (x, y) => y > 10 && x > 11 && x < 28)
      rim(l, POMP, POMP_L, -1, -1)
      for (const [x0, y0, x1, y1] of [[12, 6, 16, 3], [17, 7, 22, 3], [23, 7, 26, 5]] as const) legLine(l, x0, y0, x1, y1, POMP_L)
    })
    // The domino mask, its tips swept up.
    part(img, (l) => {
      poly(l, [[8.5, 13], [13, 14], [27, 14], [31.5, 13], [30, 18.5], [22, 18], [20, 17], [18, 18], [10, 18.5]], MASK_C)
    })
    stampMid(img, 19, ['.d', 'dd'], withPal({ d: SKIN_C_D }))
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ h: POMP, d: SKIN_C_D })
    // White comic-book lenses that change shape with his mood.
    if (eyes === 'idle') stampPair(img, 12, 15, ['.www.', 'wwwww', '.www.'], pal)
    if (eyes === 'blink') stampPair(img, 12, 16, ['wwwww'], pal)
    if (eyes === 'happy') stampPair(img, 12, 15, ['.www.', 'ww.ww'], pal)
    if (eyes === 'sad') stampPair(img, 12, 15, ['...ww', '.wwww', 'wwww.'], pal)
    if (eyes === 'think') stampPair(img, 12, 15, ['.....', 'wwwww', '.www.'], pal)
    if (eyes === 'annoyed') stampPair(img, 12, 15, ['ww...', 'wwwww', '..www'], pal)
    if (eyes === 'shock') stampPair(img, 12, 14, ['.www.', 'wwwww', 'wwwww', '.www.'], pal)

    if (rest === 'happy') stampPair(img, 13, 12, ['.hh.'], pal)
    if (rest === 'sad') stamp(img, 13, 18, ['t', 't'], pal)
    if (rest === 'shock') stampPair(img, 13, 11, ['.hhh'], pal)
    if (rest === 'think') chinHand(img, 11, 27, SKIN_C, SKIN_C_D, SUIT_C, SUIT_C_D)

    // A rock-star grin.
    if (mouth === 'idle') stampMid(img, 22, ['k.....k', '.keeek.', '..kkk..'], pal)
    if (mouth === 'talk') stampMid(img, 22, ['k.....k', '.keeek.', '.kmmmk.', '..kkk..'], pal)
    if (mouth === 'happy') stampMid(img, 22, ['kkkkkkk', 'keeeeek', '.kmrmk.', '..kkk..'], pal)
    if (mouth === 'sad') stampMid(img, 23, ['.kkkk.', 'k....k'], pal)
    if (mouth === 'think') stampMid(img, 23, ['kkk.', '...k'], pal, 1)
    if (mouth === 'annoyed') stampMid(img, 22, ['kkkkkk', 'keeeek', 'kkkkkk'], pal)
    if (mouth === 'shock') stampMid(img, 22, ['.kk.', 'kmmk', 'kmmk', '.kk.'], pal)
  },
}

// ---------------------------------------------------------------------------------------------
// The Lenin statue: his head traced from a pixel portrait (private/photos/lenin-chatgpt.webp), cast
// in brown bronze in the portrait's own tones: his cap, the heavy brow, the mustache and pointed
// goatee, turned a little aside and gazing up and away. The eyes and mouth are stamped per mood. Under it, a bust in a suit and
// tie on a granite plinth. In December he wears string lights and a star on top; in June his plinth
// is painted in rainbow stripes.

const BRONZE = 0x957264
const BRONZE_D = 0x654943
const BRONZE_DD = 0x523b37
const BRONZE_L = 0xc79f8a
const BRONZE_K = 0x2c1f1f
const GRANITE = 0x9a958f
const GRANITE_D = 0x76716c
const GRANITE_L = 0xbdb8b0
const PLAQUE = 0xb07c3c
const PLAQUE_D = 0x7e5426
const WIRE = 0x2f3a2c
const BULBS = [0xff4a4a, 0x46d06a, 0xffd23c, 0x4aa8ff] as const
const RAINBOW = [0xe8413c, 0xf39232, 0xf6d43a, 0x4bb84e, 0x3d7ad8, 0x8a4cc4] as const
const STAR_G = 0xffd84a

/** His head's bronze, darkest to lightest: the traced portrait's own eight sepia tones (a to h). */
const LN_PAL: Record<string, Rgb> = {
  a: 0x201019,
  b: BRONZE_K,
  c: BRONZE_DD,
  d: BRONZE_D,
  e: BRONZE,
  f: 0xb68c79,
  g: 0xe0bba4,
  h: 0xf6dcc6,
}

/** The traced head, one letter per pixel (LN_PAL), filling rows 1 to 27. */
const LN_ART = [
  '........................................',
  '.................ggeggg.................',
  '..............gggeeeeeggg...............',
  '.............geeeddddeeeegg.............',
  '............gddbbbbbbddddegg............',
  '...........fdbbggeedddbbddega...........',
  '...........edhgbdddghhddbddega..........',
  '..........hhbbbbbbbbbbeecbddeg..........',
  '.........gdbbbbbbbddbbbbebbddeg.........',
  '........gdbbbbddegfhggddbbbbddg.........',
  '........fbbbbdgegggbbgeedbfdbdeg........',
  '........abbbggeehdbbbbeeeebebbde........',
  '.........bbbdbbhhfdbhfeehgfbdbde........',
  '..........bbbbbhgffefhhhhhgfbbbd........',
  '...........bhfhebgghhhgghhhdbbbd........',
  '...........ahhbbbbdfggffghhgbbbd........',
  '...........hhghhhhhhffdghggfbhb.........',
  '............hgcbbbbhhddehghbdfh.........',
  '............gcbhddcbhhddhghhdh..........',
  '............hbfhhggebfgegggfhh..........',
  '.............bhhhghegfgfgffba...........',
  '.............ghhfhhheefffffh............',
  '.............hhdbbbbhdefddhh............',
  '.............adbbbbbbddbbfhh............',
  '..............fdddddbbbdfggg............',
  '...............ahddeddddfgh.............',
  '................hgfeddbffg..............',
  '..................fedbff................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
]

/** A string of lights from (x0, y0) to (x1, y1), sagging by `sag` in the middle, a bulb every `every` pixels. */
function stringLights(l: PixelImage, x0: number, y0: number, x1: number, y1: number, sag: number, every = 3, offset = 0): void {
  for (let x = x0; x <= x1; x++) {
    const t = (x - x0) / (x1 - x0)
    const y = Math.round(y0 + (y1 - y0) * t + sag * 4 * t * (1 - t))
    px(l, x, y, WIRE)
    if ((x - x0) % every === 0) px(l, x, y + 1, BULBS[(Math.floor((x - x0) / every) + offset) % BULBS.length])
  }
}

/** Where his features sit on the traced head: he's turned and tilted, so the eyes aren't level. */
const LN_EYE_L = { x: 13, y: 12 }
const LN_EYE_R = { x: 19, y: 11 }
const LN_MOUTH = { x: 15, y: 20 }

const lenin: Character = {
  seasonal: true,
  base(img, _pose, season) {
    // The plinth: a granite block with a molding on top and a bronze plaque.
    part(img, (l) => {
      rect(l, 6, 34, 28, 6, GRANITE)
      rect(l, 4, 32, 32, 2, GRANITE_L)
      rim(l, GRANITE, GRANITE_D, 1, 0)
      rim(l, GRANITE_L, GRANITE, 0, 1)
      if (season === 'pride') paint(l, GRANITE, (_x, y) => RAINBOW[y - 34])
      else {
        rect(l, 16, 35, 8, 3, PLAQUE)
        rect(l, 17, 36, 6, 1, PLAQUE_D)
      }
    })
    // The bust: shoulders in a suit, cut off square where it meets the plinth.
    part(img, (l) => {
      poly(l, [[8, 32], [8.5, 26], [13, 22.5], [27, 22.5], [31.5, 26], [32, 32]], BRONZE)
      rim(l, BRONZE, BRONZE_D, 1, 0)
      rim(l, BRONZE, BRONZE_L, -1, -1)
    })
    part(img, (l) => poly(l, [[16, 23], [24, 23], [20, 30]], BRONZE_L))
    part(img, (l) => {
      poly(l, [[13, 23.5], [16.5, 23.5], [19.5, 31.5], [15, 29]], BRONZE_D)
      poly(l, mirrorPts([[13, 23.5], [16.5, 23.5], [19.5, 31.5], [15, 29]]), BRONZE_D)
    })
    part(img, (l) => poly(l, [[19, 24], [21, 24], [21.5, 29], [20, 31], [18.5, 29]], BRONZE_DD), null)
    // The head, with the eyes and the gap under his mustache cleared for the stamped face.
    part(img, (l) => {
      stamp(l, 0, 0, LN_ART, LN_PAL)
      rect(l, LN_EYE_L.x - 1, LN_EYE_L.y - 1, 4, 3, LN_PAL.g)
      rect(l, LN_EYE_R.x - 1, LN_EYE_R.y - 1, 4, 3, LN_PAL.g)
      rect(l, LN_MOUTH.x, LN_MOUTH.y - 1, 5, 2, LN_PAL.g)
    })
    if (season === 'christmas') {
      part(img, (l) => stringLights(l, 8, 28, 32, 28, 3), null)
      part(img, (l) => stringLights(l, 4, 32, 35, 32, 1, 3, 2), null)
      part(img, (l) => stamp(l, 18, 0, ['..s..', 'sssss', '.sss.', 's...s'], { s: STAR_G }))
    }
  },
  face(img, { eyes, mouth, rest }) {
    const pal = withPal({ k: BRONZE_K, h: BRONZE_K, d: BRONZE_D, m: BRONZE_K, e: BRONZE_L, t: BRONZE_L })
    const eye = (dy: number, left: string[], right: string[] = left) => {
      stamp(img, LN_EYE_L.x, LN_EYE_L.y + dy, left, pal)
      stamp(img, LN_EYE_R.x, LN_EYE_R.y + dy, right, pal)
    }
    // Carved eyes, narrowed in a shrewd squint and gazing up and away.
    if (eyes === 'idle') eye(0, ['ke', 'kk'])
    if (eyes === 'blink') eye(1, ['kk'])
    if (eyes === 'happy') eye(0, ['kk', '..'], ['kk', '..'])
    if (eyes === 'sad') eye(1, ['kk'])
    if (eyes === 'think') eye(-1, ['ek', 'kk'])
    if (eyes === 'annoyed') eye(0, ['kk', 'kk'])
    if (eyes === 'shock') eye(-1, ['kk', 'ek', 'kk'])

    const brows = (dy: number, left: string[], right: string[]) => {
      stamp(img, LN_EYE_L.x - 1, LN_EYE_L.y - 1 + dy, left, pal)
      stamp(img, LN_EYE_R.x - 1, LN_EYE_R.y - 1 + dy, right, pal)
    }
    if (rest === 'idle') brows(0, ['hhhh'], ['hhhh'])
    if (rest === 'happy') brows(-1, ['.hh.', 'h..h'], ['.hh.', 'h..h'])
    if (rest === 'sad') {
      brows(0, ['..hh'], ['hh..'])
      stamp(img, LN_EYE_L.x, LN_EYE_L.y + 2, ['t', 't'], pal)
    }
    if (rest === 'think') brows(0, ['hhhh'], ['.hh.'])
    // The famous scowl.
    if (rest === 'annoyed') brows(0, ['hh..', '..hh'], ['..hh', 'hh..'])
    if (rest === 'shock') brows(-1, ['.hh.'], ['.hh.'])
    if (rest === 'think') chinHand(img, 12, 24, BRONZE, BRONZE_D, BRONZE, BRONZE_D)

    // The mouth, in the gap between his mustache and goatee.
    const m = (rows: string[]) => stamp(img, LN_MOUTH.x, LN_MOUTH.y - 1, rows, pal)
    if (mouth === 'idle') m(['.kkk.'])
    if (mouth === 'talk') m(['kkkkk', '.kmk.'])
    if (mouth === 'happy') m(['k...k', '.kkk.'])
    if (mouth === 'sad') m(['.kkk.', 'k...k'])
    if (mouth === 'think') m(['..kk.'])
    if (mouth === 'annoyed') m(['kkkkk'])
    if (mouth === 'shock') m(['.kk..', 'kmmk.'])
  },
}

// ---------------------------------------------------------------------------------------------
// Public API

const CHARACTERS: Record<PortraitId, Character> = {
  biscuit,
  bubbles,
  hoot,
  web,
  gary,
  rhonda,
  jimothy,
  lin,
  cloudy,
  shell,
  pearl,
  pip,
  archie,
  leo,
  vizige,
  troll,
  bigfoot,
  frazzle,
  ike,
  kapow,
  lenin,
}

/** Every character with a portrait: the cast of fourteen, then the seven newcomers. */
export const PORTRAIT_IDS = Object.keys(CHARACTERS) as PortraitId[]
/** Every mood, the four reaction faces first. */
export const MOODS: readonly Mood[] = ['idle', 'happy', 'sad', 'think', 'blink', 'talk', 'annoyed', 'shock']

const baseCache = new Map<string, PixelImage>()

function copy(img: PixelImage): PixelImage {
  return { w: img.w, h: img.h, data: new Uint8ClampedArray(img.data) }
}

function baseOf(id: PortraitId, pose: Pose, season: Season): PixelImage {
  const c = CHARACTERS[id]
  const dress = c.seasonal ? season : 'plain'
  const key = `${id}/${pose}/${dress}`
  let base = baseCache.get(key)
  if (!base) {
    base = blank()
    c.base(base, pose, dress)
    baseCache.set(key, base)
  }
  return base
}

/**
 * A 40x40 bust of a character on a transparent background, with the face for `mood`. `season`
 * dresses the characters who change with the calendar (pass seasonOn(today)); it changes no one else.
 */
export function portrait(id: PortraitId, mood: Mood = 'idle', season: Season = 'plain'): PixelImage {
  const c = CHARACTERS[id]
  const img = copy(baseOf(id, c.pose?.(mood) ?? 'up', season))
  c.face(img, faceOf(mood))
  return img
}

const SIL_FILL = 0x2a2236
const SIL_RIM = 0x6b5c84
const SIL_RIM2 = 0x43385a
/** A scene behind a locked character, dimmer than the figure so its shape still shows. */
const SIL_BACK = 0x4d4366

/**
 * The same shape in solid dark ink with a soft lighter rim, for locked characters: enough to hint
 * at who they are without giving them away.
 */
export function silhouette(id: PortraitId): PixelImage {
  const src = portrait(id, 'idle')
  const out = blank()
  const back = (x: number, y: number) => CHARACTERS[id].backdrop?.(x, y) ?? false
  const empty = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && (!alphaAt(src, x, y) || back(x, y))
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (!alphaAt(src, x, y)) continue
      if (back(x, y)) {
        setPixel(out, x, y, SIL_BACK)
        continue
      }
      const edge = empty(x - 1, y) || empty(x + 1, y) || empty(x, y - 1) || empty(x, y + 1)
      const near =
        empty(x - 2, y) || empty(x + 2, y) || empty(x, y - 2) || empty(x, y + 2) ||
        empty(x - 1, y - 1) || empty(x + 1, y - 1) || empty(x - 1, y + 1) || empty(x + 1, y + 1)
      setPixel(out, x, y, edge ? SIL_RIM : near ? SIL_RIM2 : SIL_FILL)
    }
  return out
}
