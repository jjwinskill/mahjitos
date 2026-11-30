/**
 * Player avatars: a 40x40 bust each family member builds from a few choices (skin, hair, outfit,
 * an accessory and a drink), drawn to sit next to the opponent portraits (portraits.ts). Pure (no
 * DOM, no Node).
 *
 * Same rules as the portraits:
 * - Each part is drawn on its own layer and gets a 1px ink outline before it's laid down.
 * - Edge coordinates: x = 20 is the center line. Light from the top left; parts shade bottom right.
 * - The head, ears and neck match Gary's and Lin's proportions, so players and opponents line up.
 *
 * Layer order, back to front: body, back hair (long, bob, curly, ponytail), neck and neckline, ears,
 * head, front hair (outlined only against skin, so it flows into the back hair), a bun, accessory,
 * the drink in the hand, then the face for the mood. A sun hat clips the hair above its brim (a bun
 * hides under it); sunglasses replace the eyes; the thinking hand is on the side away from the drink.
 *
 * Moods are the portraits' moods (portraits.ts), with the same split: a blink changes only the eyes
 * and talking only the mouth, so both line up pixel for pixel with idle. Behind sunglasses a blink
 * is a glint on the lenses instead. Eye shines sit on the top left of both eyes and lenses.
 */
import { createImage, fillRect, setPixel, stamp, type PixelImage, type Rgb } from './pixels'
import type { Mood } from './portraits'

/** The moods an avatar can show: the same eight as the opponents' portraits. */
export type AvatarMood = Mood

const S = 40

// ---------------------------------------------------------------------------------------------
// Options

interface Option {
  id: string
  label: string
}

interface SkinTone extends Option {
  base: Rgb
  shade: Rgb
}

interface HairColor extends Option {
  base: Rgb
  dark: Rgb
  light: Rgb
  brow: Rgb
}

interface OutfitColor extends Option {
  base: Rgb
  dark: Rgb
  light: Rgb
}

const SKINS: readonly SkinTone[] = [
  { id: 'porcelain', label: 'Porcelain', base: 0xf9dcc8, shade: 0xe2b49c },
  { id: 'light', label: 'Light', base: 0xf4c8a5, shade: 0xdca381 },
  { id: 'medium', label: 'Medium', base: 0xe3ad82, shade: 0xc58b62 },
  { id: 'tan', label: 'Tan', base: 0xc98e62, shade: 0xa86e46 },
  { id: 'brown', label: 'Brown', base: 0xa66a44, shade: 0x84502f },
  { id: 'deep', label: 'Deep', base: 0x77492e, shade: 0x5b3521 },
]

const HAIRS: readonly HairColor[] = [
  { id: 'black', label: 'Black', base: 0x3d3848, dark: 0x2a2632, light: 0x5e5870, brow: 0x2a2632 },
  { id: 'darkBrown', label: 'Dark brown', base: 0x4e3326, dark: 0x36221a, light: 0x6e4c3a, brow: 0x36221a },
  { id: 'brown', label: 'Brown', base: 0x7a5236, dark: 0x5a3a26, light: 0x9c7050, brow: 0x4f3626 },
  { id: 'auburn', label: 'Auburn', base: 0xa8482a, dark: 0x7c321e, light: 0xcc6c40, brow: 0x7c321e },
  { id: 'blonde', label: 'Blonde', base: 0xeac36e, dark: 0xc79c4a, light: 0xf8e2a4, brow: 0xb48638 },
  { id: 'gray', label: 'Gray', base: 0xb4b2ba, dark: 0x878490, light: 0xd8d7de, brow: 0x6e6a74 },
  { id: 'silver', label: 'Silver-white', base: 0xeceaf0, dark: 0xc2bdca, light: 0xffffff, brow: 0xa29cab },
]

const OUTFITS: readonly OutfitColor[] = [
  { id: 'mint', label: 'Mint', base: 0x8edbb2, dark: 0x62b48c, light: 0xc4f0d8 },
  { id: 'lime', label: 'Lime', base: 0xb2d64a, dark: 0x86aa30, light: 0xdaf088 },
  { id: 'coral', label: 'Coral', base: 0xff7a6b, dark: 0xd85a50, light: 0xffaa9a },
  { id: 'teal', label: 'Teal', base: 0x2ab3a3, dark: 0x1d887c, light: 0x62d6c6 },
  { id: 'cream', label: 'Cream', base: 0xf4e6c8, dark: 0xd6c49e, light: 0xfff8ea },
  { id: 'navy', label: 'Navy', base: 0x34548a, dark: 0x243c66, light: 0x5476ae },
  { id: 'plum', label: 'Plum', base: 0x8e4c8e, dark: 0x6a346c, light: 0xb474b2 },
]

const ids = (list: readonly Option[]) => list.map(({ id, label }) => ({ id, label }))

export const SKIN_TONES: readonly Option[] = ids(SKINS)
export const HAIR_COLORS: readonly Option[] = ids(HAIRS)
export const OUTFIT_COLORS: readonly Option[] = ids(OUTFITS)
export const HAIR_STYLES: readonly Option[] = [
  { id: 'short', label: 'Short' },
  { id: 'long', label: 'Long' },
  { id: 'bob', label: 'Bob' },
  { id: 'curly', label: 'Curly' },
  { id: 'bun', label: 'Bun' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'pixie', label: 'Pixie' },
  { id: 'bald', label: 'Bald / shaved' },
]
export const ACCESSORIES: readonly Option[] = [
  { id: 'none', label: 'None' },
  { id: 'sunglasses', label: 'Sunglasses' },
  { id: 'sunHat', label: 'Sun hat' },
  { id: 'visor', label: 'Visor' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'earrings', label: 'Earrings' },
  { id: 'flower', label: 'Flower in hair' },
]
export const DRINKS: readonly Option[] = [
  { id: 'mojito', label: 'Mojito' },
  { id: 'nojito', label: 'Nojito' },
  { id: 'icedTea', label: 'Iced tea' },
  { id: 'wine', label: 'White wine' },
  { id: 'lemonade', label: 'Lemonade' },
  { id: 'coffee', label: 'Coffee' },
]

export interface AvatarSpec {
  skin: string
  hairStyle: string
  hairColor: string
  outfit: string
  accessory: string
  drink: string
}

export const DEFAULT_AVATAR: AvatarSpec = {
  skin: 'medium',
  hairStyle: 'short',
  hairColor: 'brown',
  outfit: 'mint',
  accessory: 'none',
  drink: 'mojito',
}

// ---------------------------------------------------------------------------------------------
// Shared colors

const INK = 0x2d2433
const SHINE = 0xffffff
const TEAR = 0x6cc6f2
const MOUTH = 0x7a2e3a
const TONGUE = 0xf07c8c
const BLUSH = 0xf4949a

// ---------------------------------------------------------------------------------------------
// Drawing helpers (the same ones the portraits use)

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

function paint(img: PixelImage, from: Rgb | null, fn: (x: number, y: number) => Rgb | undefined): void {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (!alphaAt(img, x, y) || (from !== null && colorAt(img, x, y) !== from)) continue
      const c = fn(x, y)
      if (c !== undefined) setPixel(img, x, y, c)
    }
}

function erase(img: PixelImage, fn: (x: number, y: number) => boolean): void {
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) if (fn(x, y)) img.data[(y * S + x) * 4 + 3] = 0
}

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

function over(dst: PixelImage, src: PixelImage): void {
  for (let i = 0; i < src.data.length; i += 4) {
    if (!src.data[i + 3]) continue
    dst.data[i] = src.data[i]
    dst.data[i + 1] = src.data[i + 1]
    dst.data[i + 2] = src.data[i + 2]
    dst.data[i + 3] = src.data[i + 3]
  }
}

function part(dst: PixelImage, draw: (l: PixelImage) => void, line: Rgb | null = INK): void {
  const l = blank()
  draw(l)
  if (line !== null) outline(l, line)
  over(dst, l)
}

/**
 * Like part(), but the outline skips pixels where `dst` already shows one of `blend`: front hair
 * flows into the back hair without a seam, and keeps its ink line against the face.
 */
function blendedPart(dst: PixelImage, draw: (l: PixelImage) => void, blend: readonly Rgb[]): void {
  const l = blank()
  draw(l)
  const hits: Pt[] = []
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (alphaAt(l, x, y)) continue
      if (!(alphaAt(l, x - 1, y) || alphaAt(l, x + 1, y) || alphaAt(l, x, y - 1) || alphaAt(l, x, y + 1))) continue
      if (alphaAt(dst, x, y) && blend.includes(colorAt(dst, x, y))) continue
      hits.push([x, y])
    }
  for (const [x, y] of hits) setPixel(l, x, y, INK)
  over(dst, l)
}

const mirrorRows = (rows: readonly string[]) => rows.map((r) => [...r].reverse().join(''))
const widthOf = (rows: readonly string[]) => Math.max(...rows.map((r) => r.length))

function stampPair(img: PixelImage, x: number, y: number, rows: readonly string[], pal: Record<string, Rgb>): void {
  stamp(img, x, y, rows, pal)
  stamp(img, S - x - widthOf(rows), y, mirrorRows(rows), pal)
}

/** Stamps the same `rows` for both eyes (not mirrored), so shines agree; `dx` shifts both (a glance). */
function stampTwin(img: PixelImage, x: number, y: number, rows: readonly string[], pal: Record<string, Rgb>, dx = 0): void {
  stamp(img, x + dx, y, rows, pal)
  stamp(img, S - x - widthOf(rows) + dx, y, rows, pal)
}

function stampMid(img: PixelImage, y: number, rows: readonly string[], pal: Record<string, Rgb>, dx = 0): void {
  stamp(img, 20 - Math.floor(widthOf(rows) / 2) + dx, y, rows, pal)
}

/** Mixes two colors: t = 0 is `a`, t = 1 is `b`. */
function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const ch = (shift: number) => Math.round(((a >> shift) & 0xff) * (1 - t) + ((b >> shift) & 0xff) * t)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

// ---------------------------------------------------------------------------------------------
// The resolved look: every option looked up once (unknown ids fall back to the first option, so
// an old or hand-edited save still draws).

interface Look {
  skin: SkinTone
  hair: HairColor
  outfit: OutfitColor
  style: string
  accessory: string
  drink: string
}

function pick<T extends Option>(list: readonly T[], id: string): T {
  return list.find((o) => o.id === id) ?? list[0]
}

function lookOf(spec: AvatarSpec): Look {
  const known = (list: readonly Option[], id: string) => pick(list, id).id
  return {
    skin: pick(SKINS, spec.skin),
    hair: pick(HAIRS, spec.hairColor),
    outfit: pick(OUTFITS, spec.outfit),
    style: known(HAIR_STYLES, spec.hairStyle),
    accessory: known(ACCESSORIES, spec.accessory),
    drink: known(DRINKS, spec.drink),
  }
}

// ---------------------------------------------------------------------------------------------
// Hair. Front bitmaps are 24 wide, stamped at x = 8 (one pixel past the head on each side); h is
// the hair color, l a highlight strand. Each layer is shaded with rim() like the portraits' hair.

interface HairStyle {
  /** Styles that cover the ears don't draw them (the hair's edge would show a sliver of ear). */
  hidesEars?: boolean
  /** Behind the neck and head: long lengths, volume, a ponytail. */
  back?(l: PixelImage, k: Look): void
  /** On the crown, over the front hair (a bun); hidden under a sun hat. */
  top?(l: PixelImage, k: Look): void
  /** Over the head. */
  front?(l: PixelImage, k: Look): void
}

const hairPal = (k: Look) => ({ h: k.hair.base, l: k.hair.light, d: k.hair.dark })

function shadeHair(l: PixelImage, k: Look): void {
  rim(l, k.hair.base, k.hair.dark, 1, 1)
}

/** Curl marks: a highlight with a shadow under it, in a staggered grid. */
function curls(l: PixelImage, k: Look): void {
  const { base, light, dark } = k.hair
  paint(l, base, (x, y) => {
    const row = Math.floor(y / 3)
    if (y % 3 === 0 && (x + row * 2) % 4 === 0) return light
    if (y % 3 === 1 && (x - 1 + row * 2) % 4 === 0) return dark
    return undefined
  })
}

const SHORT_FRONT = [
  '.......hhhhhhhhhh.......',
  '.....hhhhhhhhhhhhhh.....',
  '...hhhhhhhhhhhlhhhhh....',
  '..hhhhhhhhhhhlhhhhhhh...',
  '..hhhhhlhhhhlhhhhhhhhh..',
  '.hhhhhlhhhhlhhhhhhhhhhh.',
  '.hhhhhhhhhlhhhhhhhhhhhh.',
  '.hhhhhhhhhhhhhhh.hhhhhh.',
  '.hhhhhhhhhhhhh.....hhhh.',
  '.hhhhh..hhhh........hhh.',
  '.hhh.................hh.',
  '.hh..................hh.',
  '..h..................h..',
]

const LONG_TOP = [
  '........hhhhhhhh........',
  '.....hhhhhhhhhhhhhh.....',
  '....hhhhhhhhhhlhhhhh....',
  '...hhhhhhhhhhlhhhhhhh...',
  '..hhhhhhhhhhlhhhhhhhhh..',
  '..hhhhhhhhhl.hhhhhhhhh..',
  '.hhhhhhhhhl...hhhhhhhhh.',
  '.hhhhhhhh.......hhhhhhh.',
  '.hhhhhh...........hhhhh.',
  '.hhhh..............hhhh.',
]

const BOB_TOP = [
  '.......hhhhhhhhhh.......',
  '.....hhhhhhhhhhhhhh.....',
  '...hhhhhlhhhhhhhhhhhh...',
  '..hhhhhlhhhhhhlhhhhhhh..',
  '..hhhhlhhhhhhlhhhhhhhh..',
  '.hhhhlhhhhhhlhhhhhhhhhh.',
  '.hhhhhhhhhhhhhhhhhhhhhh.',
  '.hhhhhhhhhhhhhhhhhhhhhh.',
  '.hhhhhhhhhhhhhhhhhhhhhh.',
  '.hhhh.hhh.hhhh.hhh.hhhh.',
  '.hhh................hhh.',
]

const PULLED_BACK = [
  '........hhhhhhhh........',
  '.....hhhhhhhhhhhhhh.....',
  '...hhhhhllhhhhhllhhhh...',
  '..hhhhhlhhhhhhhhhlhhhh..',
  '..hhhhlhhhhhhhhhhhlhhh..',
  '.hhhhhhhhhhhhhhhhhhhhhh.',
  '.hhhhhhh........hhhhhhh.',
  '.hhhh..............hhhh.',
  '.hhh................hhh.',
  '.hh..................hh.',
  '.hh..................hh.',
  '..h..................h..',
]

const PONY_FRONT = [
  '........hhhhhhhh........',
  '.....hhhhhhhhhhhhhh.....',
  '...hhhhhhlhhhhhllhhhh...',
  '..hhhhhhlhhhhhhhhlhhhh..',
  '..hhhhhlhhhhhhhhhhlhhh..',
  '.hhhhhlhhhhhhhhhhhhhhhh.',
  '.hhhhhhhhhhhhhh..hhhhhh.',
  '.hhhhhhhhhh.........hhh.',
  '.hhhhhh..............hh.',
  '.hh..................hh.',
  '.hh..................hh.',
  '..h..................h..',
]

const PIXIE_FRONT = [
  '.......hhhhhhhhhh.......',
  '.....hhhhhhhhhhhhhh.....',
  '...hhhhhhhhhhhhhhhhhh...',
  '..hhhhhhhhhhhhlhhhhhhh..',
  '..hhhhhhhhhhhlhhhhhhhh..',
  '.hhhhhhhhhhhlhhhhhhhhhh.',
  '.hhhhhhhhhhlhhhhhhhhhhh.',
  '.hhhhhhhhhlhhhhhhhhhhhh.',
  '.hhhhhhhhhhhhhhhhh.hhhh.',
  '.hhh.hhhhhhhhhhh....hhh.',
  '.hh...hhh.hhhh.h.....hh.',
  '.hh....h...hh........hh.',
  '.hh..................hh.',
  '.hh..................hh.',
  '..h..................h..',
]

const HAIR: Record<string, HairStyle> = {
  short: {
    front(l, k) {
      stamp(l, 8, 2, SHORT_FRONT, hairPal(k))
      shadeHair(l, k)
    },
  },
  long: {
    hidesEars: true,
    back(l, k) {
      ellipse(l, 20, 14.5, 12, 11, k.hair.base)
      rect(l, 8, 14, 24, 19, k.hair.base)
      erase(l, (x, y) => y === 32 && (x === 8 || x === 31))
      rim(l, k.hair.base, k.hair.dark, 1, 0)
      paint(l, k.hair.base, (x, y) => (y > 14 && (x === 13 || x === 26) ? k.hair.dark : undefined))
    },
    front(l, k) {
      stamp(l, 8, 2, LONG_TOP, hairPal(k))
      // Locks down each side of the face, past the chin and over the shoulders.
      poly(l, [[9, 11], [12, 11], [12, 24], [13, 32], [11, 33], [10, 32], [8, 33], [8.5, 20]], k.hair.base)
      poly(l, [[31, 11], [28, 11], [28, 24], [27, 32], [29, 33], [30, 32], [32, 33], [31.5, 20]], k.hair.base)
      shadeHair(l, k)
      paint(l, k.hair.base, (x, y) => (y > 12 && y < 30 && (x === 10 || x === 29) ? k.hair.light : undefined))
    },
  },
  bob: {
    hidesEars: true,
    back(l, k) {
      ellipse(l, 20, 14.5, 12, 11, k.hair.base)
      rect(l, 8, 14, 24, 12, k.hair.base)
      rim(l, k.hair.base, k.hair.dark, 1, 0)
    },
    front(l, k) {
      stamp(l, 8, 2, BOB_TOP, hairPal(k))
      poly(l, [[9, 12], [12, 12], [12, 22], [13, 26], [9, 26], [8.5, 20]], k.hair.base)
      poly(l, [[31, 12], [28, 12], [28, 22], [27, 26], [31, 26], [31.5, 20]], k.hair.base)
      shadeHair(l, k)
    },
  },
  curly: {
    hidesEars: true,
    back(l, k) {
      ellipse(l, 20, 14, 13, 11, k.hair.base)
      for (let a = -20; a <= 200; a += 22) {
        const r = (a * Math.PI) / 180
        circle(l, 20 + Math.cos(r + Math.PI) * 13, 14 - Math.sin(r) * 10, 3.2, k.hair.base)
      }
      circle(l, 8, 22.5, 2.6, k.hair.base)
      circle(l, 32, 22.5, 2.6, k.hair.base)
      rim(l, k.hair.base, k.hair.dark, 1, 1)
      rim(l, k.hair.base, k.hair.light, -1, -1)
      curls(l, k)
    },
    front(l, k) {
      for (const x of [12, 16, 20, 24, 28]) circle(l, x, 8.5, 2.6, k.hair.base)
      circle(l, 10.5, 12, 2.2, k.hair.base)
      circle(l, 29.5, 12, 2.2, k.hair.base)
      ellipse(l, 20, 6, 10, 4, k.hair.base)
      shadeHair(l, k)
      curls(l, k)
    },
  },
  bun: {
    top(l, k) {
      circle(l, 20, 4.5, 3.6, k.hair.base)
      shadeHair(l, k)
      for (const [x, y] of [[17, 4], [18, 3], [19, 2], [20, 5], [21, 4]] as const) px(l, x, y, k.hair.light)
      for (const [x, y] of [[18, 5], [19, 6], [22, 3]] as const) px(l, x, y, k.hair.dark)
    },
    front(l, k) {
      stamp(l, 8, 4, PULLED_BACK, hairPal(k))
      shadeHair(l, k)
    },
  },
  ponytail: {
    back(l, k) {
      poly(l, [[12, 6.5], [8, 7.5], [5, 11], [3.5, 17], [4, 23], [6.5, 29.5], [8, 23], [8.5, 17], [10, 12.5], [12, 11]], k.hair.base)
      shadeHair(l, k)
      for (const [x, y] of [[6, 12], [5, 15], [5, 18], [5, 21], [6, 24]] as const) px(l, x, y, k.hair.light)
      for (const [x, y] of [[6, 9], [7, 9], [7, 10], [8, 10]] as const) px(l, x, y, k.outfit.base)
    },
    front(l, k) {
      stamp(l, 8, 2, PONY_FRONT, hairPal(k))
      shadeHair(l, k)
    },
  },
  pixie: {
    front(l, k) {
      stamp(l, 8, 2, PIXIE_FRONT, hairPal(k))
      shadeHair(l, k)
    },
  },
  bald: {},
}

/** A shaved head: a soft stubble cap in a wash of the hair color, and a shine on the scalp. */
function shavedHead(img: PixelImage, k: Look): void {
  const stubble = mix(k.skin.base, k.hair.dark, 0.3)
  const head = blank()
  ellipse(head, 20, 17, 10.5, 12, 1)
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (!alphaAt(head, x, y)) continue
      const side = x <= 11 || x >= 28
      const line = side ? 15 : 9 + Math.abs(x - 19.5) * 0.12
      if (y <= line && !(side && y > 12 && (x + y) % 2)) px(img, x, y, stubble)
    }
  rect(img, 14, 7, 2, 1, mix(k.skin.base, SHINE, 0.45))
  px(img, 13, 8, mix(k.skin.base, SHINE, 0.45))
}

// ---------------------------------------------------------------------------------------------
// Accessories

const GOLD = 0xffd84a
const GOLD_D = 0xd8a22a
const FRAME = 0x4a2c24
const LENS = 0xe2f2f6
const SHADES = 0x3a3452
const SHADES_L = 0x5a5280
const SHADES_SHINE = 0xb8b0dc
const STRAW_HAT = 0xf2d58a
const STRAW_HAT_D = 0xcfa95a
const STRAW_HAT_L = 0xfbebb8
const PETAL = 0xf0629e
const PETAL_D = 0xc23f7c
const LEAF = 0x2f9e5b

/** Glasses frames, drawn before the face so the eyes show through the lenses. */
function glasses(img: PixelImage, k: Look): void {
  const pal = { f: FRAME, l: LENS, w: SHINE }
  stampTwin(img, 12, 15, ['.ffff.', 'fwlllf', 'fllllf', 'fllllf', '.ffff.'], pal)
  stampMid(img, 16, ['ffff'], pal)
  if (!HAIR[k.style].hidesEars) stampPair(img, 10, 16, ['ff'], pal)
}

function sunglasses(img: PixelImage, k: Look): void {
  const pal = { k: INK, d: SHADES, e: SHADES_L, w: SHADES_SHINE }
  stampTwin(img, 11, 15, ['kkkkkkk', 'kwedddk', 'keddddk', '.kdddk.', '..kkk..'], pal)
  stampMid(img, 15, ['kkkk'], pal)
  if (!HAIR[k.style].hidesEars) stampPair(img, 9, 15, ['kk'], pal)
}

function sunHat(img: PixelImage, k: Look): void {
  const band = k.outfit.id === 'cream' ? 0x2ab3a3 : k.outfit.base
  part(img, (l) => {
    ellipse(l, 20, 8.5, 8.5, 6.5, STRAW_HAT)
    erase(l, (_x, y) => y > 9)
    rim(l, STRAW_HAT, STRAW_HAT_L, -1, -1)
    paint(l, null, (_x, y) => (y === 6 || y === 7 ? band : undefined))
    ellipse(l, 20, 10, 16.5, 2.3, STRAW_HAT)
    rim(l, STRAW_HAT, STRAW_HAT_D, 0, 1)
    paint(l, STRAW_HAT, (x, y) => ((x * 2 + y) % 5 === 0 ? STRAW_HAT_D : undefined))
  })
}

function visor(img: PixelImage, k: Look): void {
  const o = k.outfit
  part(img, (l) => {
    ellipse(l, 20, 17, 11, 12.5, o.base)
    erase(l, (_x, y) => y < 7 || y > 8)
  })
  part(img, (l) => {
    ellipse(l, 20, 9, 12.5, 3, o.base)
    erase(l, (_x, y) => y < 9)
    rim(l, o.base, o.dark, 0, 1)
    paint(l, o.base, (_x, y) => (y === 9 ? o.light : undefined))
  })
}

function earrings(img: PixelImage): void {
  part(img, (l) => stampPair(l, 8, 21, ['g', 'd'], { g: GOLD, d: GOLD_D }))
}

function flower(img: PixelImage): void {
  part(img, (l) => stamp(l, 25, 6, ['..g', '.gg', 'gg.'], { g: LEAF }))
  part(img, (l) => {
    stamp(l, 26, 3, ['.pp.p', 'ppdpp', 'pdydp', 'ppdpp', '.p.pp'], { p: PETAL, d: PETAL_D, y: GOLD })
  })
}

// ---------------------------------------------------------------------------------------------
// Drinks, held up in the left hand (the viewer's right). Each glass is one outlined part; the hand
// wraps the glass from the front and a forearm runs down to the bottom edge.

const GLASS = 0xe4f6f8
const GLASS_D = 0xb6dbe4
const MINT = 0x2f9e5b
const MINT_L = 0x7fd86a
const LIME = 0x8cc63a
const LIME_L = 0xe2f59a
const SUGAR = 0xffffff
const SUGAR_D = 0xd8e4ea
const STRAW = 0x5cc8a0
const TEA = 0xc06a2a
const TEA_L = 0xe0944a
const ICE = 0xf4ece0
const LEMON = 0xffde4a
const LEMON_L = 0xfff4b0
const LEMONADE = 0xfff0a0
const LEMONADE_D = 0xf2d468
const WINE = 0xf6eaa0
const WINE_D = 0xe6d478
const MUG = 0xfff8ee
const MUG_D = 0xddd2c4
const COFFEE = 0x6a3e26
const STEAM = 0xf4f1ec
const PINK = 0xf2708c
const JAR_BAND = 0xd4d0dc
const JAR_BAND_D = 0xa29cb0

const DRINK_PAL: Record<string, Rgb> = {
  g: GLASS,
  G: GLASS_D,
  w: SHINE,
  m: MINT,
  M: MINT_L,
  l: LIME,
  L: LIME_L,
  s: SUGAR,
  S: SUGAR_D,
  z: STRAW,
  t: TEA,
  T: TEA_L,
  i: ICE,
  y: LEMON,
  Y: LEMON_L,
  a: LEMONADE,
  A: LEMONADE_D,
  v: WINE,
  V: WINE_D,
  c: MUG,
  C: MUG_D,
  k: COFFEE,
  p: PINK,
  e: JAR_BAND,
  E: JAR_BAND_D,
}

/** Highball with mint, lime and a straw, at (29, 21); `sugar` frosts the rim. */
function mojitoRows(sugar: boolean): string[] {
  return [
    '.....z...',
    '.....z...',
    '....z..ll',
    '....z.lLl',
    sugar ? 'sSsSzSsls' : '.ggGzggl.',
    sugar ? '.SsSzsSg.' : '.wgMzgmg.',
    '.wmmzMgg.',
    '.wgMziig.',
    '.wggmiiG.',
    '.wMmgmMG.',
    '.wgmMgmG.',
    '.wggmgMG.',
    '.wgMggGG.',
    '..GGGGG..',
  ]
}

const ICED_TEA = [
  '......z..',
  '......z..',
  '.....z.yy',
  '.....zyYy',
  '.ggggzgy.',
  '.wTTTzTT.',
  '.wtiiztt.',
  '.wtiizit.',
  '.wttiiit.',
  '.wttiitt.',
  '.wtttttt.',
  '.wtttttt.',
  '.wttttTt.',
  '..ttttt..',
]

const LEMONADE_JAR = [
  '....p....',
  '....z....',
  '....p..yy',
  '....z.yYy',
  '.eeepeey.',
  '.EEEzEEE.',
  '.wAAAAAa.',
  '.waYYyaa.',
  '.wayYYaa.',
  '.waaaaaA.',
  '.waaaaaA.',
  '.waaaaAA.',
  '.waaaaAA.',
  '..AAAAA..',
]

const WINE_GLASS = [
  '..ggggg..',
  '.wgggggg.',
  '.wgggggG.',
  '.wVVVVVG.',
  '.wvvvvvG.',
  '..vvvvV..',
  '...VVV...',
  '....g....',
  '....g....',
  '....g....',
  '....g....',
  '..ggggg..',
]

const COFFEE_MUG = [
  '.kkkkkk...',
  '.cccccc...',
  '.wccccCcc.',
  '.wcccccCc.',
  '.wcpcpcC.c',
  '.wcpppcC.c',
  '.wccpccCcc',
  '.wcccccC..',
  '.wccccCC..',
  '..CCCCC...',
]

/**
 * A left hand holding a glass, seen from the front: the palm and the back of the hand sit on the
 * glass's outer edge (the arm comes up from that side), the fingers wrap across the front toward
 * the body, and the thumb tip shows over the top.
 */
const GRIP = ['...sss.', 'sssssss', 'ddddssd', 'sssssss', '.dddds.']

function heldDrink(img: PixelImage, k: Look): void {
  const pal = DRINK_PAL
  let handX = 31
  let handY = 29
  switch (k.drink) {
    case 'mojito':
    case 'nojito':
      part(img, (l) => stamp(l, 29, 21, mojitoRows(k.drink === 'mojito'), pal))
      break
    case 'icedTea':
      part(img, (l) => stamp(l, 29, 21, ICED_TEA, pal))
      break
    case 'lemonade':
      part(img, (l) => stamp(l, 29, 21, LEMONADE_JAR, pal))
      break
    case 'wine':
      // Held by the stem.
      part(img, (l) => stamp(l, 29, 24, WINE_GLASS, pal))
      handX = 30
      handY = 31
      break
    case 'coffee':
      // Held by the handle, on the mug's outer side.
      stamp(img, 31, 23, ['.w..', 'w.w.', '.w.w', 'w.w.'], { w: STEAM })
      part(img, (l) => stamp(l, 29, 26, COFFEE_MUG, pal))
      handX = 33
      handY = 29
      break
  }
  const o = k.outfit
  // The forearm rises from the bottom edge on the outer side to the heel of the hand.
  part(img, (l) => {
    poly(l, [[handX + 3.5, handY + 3], [handX + 7, handY + 3], [handX + 10, S + 1], [handX + 4, S + 1]], o.base)
    rim(l, o.base, o.dark, 1, 0)
  })
  part(img, (l) => stamp(l, handX, handY, GRIP, { s: k.skin.base, d: k.skin.shade }))
}

// ---------------------------------------------------------------------------------------------
// The bust

/** A fist propped under the chin for the thinking pose, with a forearm down to the bottom edge. */
function chinHand(img: PixelImage, x: number, y: number, k: Look): void {
  const o = k.outfit
  part(img, (l) => {
    poly(l, [[x + 0.5, y + 3], [x + 5.5, y + 3], [x + 3, S + 1], [x - 4, S + 1]], o.base)
    rim(l, o.base, o.dark, 1, 0)
  })
  part(img, (l) => stamp(l, x, y, ['.ssss.', 'sdsdss', 'ssssss', 'ssssss', '.dddd.'], { s: k.skin.base, d: k.skin.shade }))
}

function drawBase(k: Look): PixelImage {
  const img = blank()
  const { skin, outfit: o } = k
  const style = HAIR[k.style]
  const hat = k.accessory === 'sunHat'
  /** Under a sun hat, hair above the brim is hidden (the crown and brim cover the rest). */
  const clipped = (draw: (l: PixelImage, k: Look) => void) => (l: PixelImage) => {
    draw(l, k)
    if (hat) erase(l, (_x, y) => y < 10)
  }
  const { base, dark, light } = k.hair

  // The top: a soft blouse with an open collar.
  part(img, (l) => {
    ellipse(l, 20, 44, 17, 13, o.base)
    rim(l, o.base, o.dark, 1, 0)
  })
  if (style.back) part(img, clipped(style.back))
  part(img, (l) => {
    rect(l, 16, 25, 8, 8, skin.base)
    paint(l, null, (_x, y) => (y === 29 ? skin.shade : undefined))
  })
  part(img, (l) => poly(l, [[15.5, 30], [24.5, 30], [20, 35.5]], skin.base))
  part(img, (l) => {
    poly(l, [[13, 30.5], [16.5, 30.5], [20, 35], [16, 36]], o.light)
    poly(l, [[27, 30.5], [23.5, 30.5], [20, 35], [24, 36]], o.light)
  })

  if (!style.hidesEars)
    part(img, (l) => {
      ellipse(l, 9, 18.5, 2.2, 3.2, skin.base)
      ellipse(l, 31, 18.5, 2.2, 3.2, skin.base)
      rim(l, skin.base, skin.shade, 1, 1)
    })
  part(img, (l) => {
    ellipse(l, 20, 17, 10.5, 12, skin.base)
    rim(l, skin.base, skin.shade, 1, 1)
  })
  stampMid(img, 20, ['.k', 'kk'], { k: skin.shade })

  if (k.style === 'bald') shavedHead(img, k)
  if (style.front) blendedPart(img, clipped(style.front), [base, dark, light])
  if (style.top && !hat) part(img, (l) => style.top!(l, k))

  switch (k.accessory) {
    case 'glasses':
      glasses(img, k)
      break
    case 'sunglasses':
      sunglasses(img, k)
      break
    case 'sunHat':
      sunHat(img, k)
      break
    case 'visor':
      visor(img, k)
      break
    case 'earrings':
      earrings(img)
      break
    case 'flower':
      flower(img)
      break
  }

  heldDrink(img, k)
  return img
}

/** Which mood each piece of the face shows: a blink is idle with the eyes shut, talking idle with the mouth open. */
function faceOf(mood: Mood): { eyes: Mood; mouth: Mood; rest: Mood } {
  if (mood === 'blink') return { eyes: 'blink', mouth: 'idle', rest: 'idle' }
  if (mood === 'talk') return { eyes: 'idle', mouth: 'talk', rest: 'idle' }
  return { eyes: mood, mouth: mood, rest: mood }
}

function drawFace(img: PixelImage, k: Look, mood: Mood): void {
  const { eyes, mouth, rest } = faceOf(mood)
  const pal = { k: INK, w: SHINE, t: TEAR, m: MOUTH, r: TONGUE, b: BLUSH, h: k.hair.brow }
  const shades = k.accessory === 'sunglasses'
  const specs = k.accessory === 'glasses'
  const brim = k.accessory === 'sunHat' || k.accessory === 'visor'
  if (shades) {
    // The eyes stay hidden; a blink is a little "ting" of light off the left lens.
    if (eyes === 'blink') stamp(img, 11, 14, ['.w.', 'www', '.w.'], pal)
  } else {
    if (eyes === 'idle') stampTwin(img, 14, 16, ['wk', 'kk'], pal)
    if (eyes === 'blink') stampPair(img, 14, 17, ['kk'], pal)
    if (eyes === 'happy') stampPair(img, 13, 16, ['.kk.', 'k..k'], pal)
    if (eyes === 'sad') stampPair(img, 14, 17, ['kk', 'kk'], pal)
    if (eyes === 'think') stampTwin(img, 14, 16, ['wk', 'kk'], pal, -1)
    // Half-lidded, glancing sideways.
    if (eyes === 'annoyed') stampTwin(img, 13, 16, ['kkk', '.kk'], pal)
    // Wide open. Behind glasses the lenses are the whites, so the pupils shrink to dots.
    if (eyes === 'shock') {
      if (specs) {
        stamp(img, 14, 17, ['k'], pal)
        stamp(img, 24, 17, ['k'], pal)
      } else stampTwin(img, 13, 15, ['.kk.', 'kwwk', 'kwkk', '.kk.'], pal)
    }
  }

  if (rest === 'idle') stampPair(img, 13, 14, ['hhhh'], pal)
  if (rest === 'happy') {
    stampPair(img, 13, 13, ['.hh.', 'h..h'], pal)
    stampPair(img, 11, 21, ['bb'], pal)
  }
  if (rest === 'sad') {
    stampPair(img, 13, 13, ['..hh', 'hh..'], pal)
    stamp(img, 14, shades || specs ? 20 : 19, ['t', 't'], pal)
  }
  if (rest === 'think') {
    stamp(img, 13, 13, ['hhhh'], pal)
    stamp(img, 23, 14, ['hhhh'], pal)
    chinHand(img, 11, 26, k)
  }
  if (rest === 'annoyed') stampPair(img, 13, 13, ['hh..', '..hh'], pal)
  // Brows shoot up (only one row up under a brim, which sits just above them).
  if (rest === 'shock') stampPair(img, 13, brim ? 13 : 12, ['.hh.', 'h..h'], pal)

  if (mouth === 'idle') stampMid(img, 24, ['k....k', '.kkkk.'], pal)
  if (mouth === 'talk') stampMid(img, 24, ['.kkkk.', '.kmmk.', '..kk..'], pal)
  if (mouth === 'happy') stampMid(img, 23, ['kkkkkk', 'kmrrmk', '.kkkk.'], pal)
  if (mouth === 'sad') stampMid(img, 24, ['.kkkk.', 'k....k'], pal)
  if (mouth === 'think') stampMid(img, 24, ['kkk'], pal, 1)
  if (mouth === 'annoyed') stampMid(img, 24, ['.kk..k', 'k..kk.'], pal)
  if (mouth === 'shock') stampMid(img, 23, ['.kk.', 'kmmk', 'kmmk', '.kk.'], pal)
}

// ---------------------------------------------------------------------------------------------
// Public API

const baseCache = new Map<string, PixelImage>()
const CACHE_SIZE = 48

function baseOf(k: Look): PixelImage {
  const key = [k.skin.id, k.hair.id, k.outfit.id, k.style, k.accessory, k.drink].join('/')
  let base = baseCache.get(key)
  if (!base) {
    base = drawBase(k)
    if (baseCache.size >= CACHE_SIZE) baseCache.delete(baseCache.keys().next().value!)
    baseCache.set(key, base)
  }
  return base
}

/** A player's 40x40 bust on a transparent background, with the face for `mood`. */
export function avatar(spec: AvatarSpec, mood: AvatarMood = 'idle'): PixelImage {
  const k = lookOf(spec)
  const base = baseOf(k)
  const img: PixelImage = { w: S, h: S, data: new Uint8ClampedArray(base.data) }
  drawFace(img, k, mood)
  return img
}

/** A random look, one pick per option, from `rand` (returning [0, 1), like Math.random). */
export function randomAvatar(rand: () => number): AvatarSpec {
  const any = (list: readonly Option[]) => list[Math.min(list.length - 1, Math.floor(rand() * list.length))].id
  return {
    skin: any(SKIN_TONES),
    hairStyle: any(HAIR_STYLES),
    hairColor: any(HAIR_COLORS),
    outfit: any(OUTFIT_COLORS),
    accessory: any(ACCESSORIES),
    drink: any(DRINKS),
  }
}
