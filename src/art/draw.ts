/**
 * Drawing helpers for the tile art: colors, shapes, layers and the 3x5 font. Shared by tileArt.ts,
 * suits.ts and the style sets' own drawings (styles/). Pure (no DOM, no Node).
 */
import { blit, createImage, fillRect, setPixel, stamp, type PixelImage, type Rgb } from './pixels'
import type { TileSet } from './tileSets'

export const TILE_ART_W = 24
export const TILE_ART_H = 32

export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}
/** Inside the face: everything but the outline and the shaded right and bottom edges. */
export const FACE_BOX: Box = { x0: 1, y0: 1, x1: 21, y1: 25 }
/**
 * The top of a face-down tile, under its highlight row and left of its shaded right edge. Like a
 * face it is 21 x 25, odd both ways, so a motif can sit exactly on its middle pixel.
 */
export const BACK_BOX: Box = { x0: 1, y0: 2, x1: 21, y1: 26 }

export const WHITE = 0xffffff

/** Blends two colors: t = 0 gives a, t = 1 gives b. */
export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const ch = (shift: number) => Math.round(((a >> shift) & 0xff) * (1 - t) + ((b >> shift) & 0xff) * t)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

/** A lighter tint of a glyph color, toward the face (or the set's highlight on dark sets). */
export const tint = (set: TileSet, c: Rgb, t = 0.5) => mix(c, set.hi ?? set.face, t)
/** A darker shade of a glyph color, toward the outline (or the set's shadow). */
export const shade = (set: TileSet, c: Rgb, t = 0.35) => mix(c, set.lo ?? set.outline, t)

// ---------------------------------------------------------------------------------------------
// Drawing helpers. Shapes use edge coordinates: a pixel (x, y) has its center at (x + 0.5, y + 0.5),
// so a shape centered on 11.5 is symmetric about the face's middle column (x = 11).

export const newLayer = () => createImage(TILE_ART_W, TILE_ART_H)

export function alphaAt(img: PixelImage, x: number, y: number): number {
  return x < 0 || y < 0 || x >= img.w || y >= img.h ? 0 : img.data[(y * img.w + x) * 4 + 3]
}

export function colorAt(img: PixelImage, x: number, y: number): Rgb {
  const i = (y * img.w + x) * 4
  return (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2]
}

/** Paints every pixel for which `f` returns a color; `f` gets the pixel's center and its index. */
export function paint(img: PixelImage, f: (px: number, py: number, x: number, y: number) => Rgb | undefined): void {
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const c = f(x + 0.5, y + 0.5, x, y)
      if (c !== undefined) setPixel(img, x, y, c)
    }
}

export function disc(img: PixelImage, cx: number, cy: number, r: number, c: Rgb): void {
  paint(img, (px, py) => ((px - cx) ** 2 + (py - cy) ** 2 <= r * r ? c : undefined))
}

export function ring(img: PixelImage, cx: number, cy: number, r0: number, r1: number, c: Rgb): void {
  paint(img, (px, py) => {
    const d = Math.hypot(px - cx, py - cy)
    return d >= r0 && d <= r1 ? c : undefined
  })
}

/** A filled ellipse, optionally turned by `deg` degrees (clockwise). */
export function ellipse(img: PixelImage, cx: number, cy: number, rx: number, ry: number, c: Rgb, deg = 0): void {
  const a = (deg * Math.PI) / 180
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const u = dx * cos + dy * sin
    const v = -dx * sin + dy * cos
    return (u / rx) ** 2 + (v / ry) ** 2 <= 1 ? c : undefined
  })
}

/** A paw print centered at (cx, cy): four toes over a lobed pad, about 13 wide at scale 1. */
export function pawPrint(img: PixelImage, cx: number, cy: number, c: Rgb, s = 1): void {
  for (const [dx, dy, r] of [
    [-2.1, -4.4, 1.8],
    [2.1, -4.4, 1.8],
    [-5, -1.6, 1.6],
    [5, -1.6, 1.6],
    [0, 2.2, 2.9],
    [-2.2, 3.3, 2.1],
    [2.2, 3.3, 2.1],
  ])
    disc(img, cx + dx * s, cy + dy * s, r * s, c)
}

/** A 1px line between two pixels (Bresenham). */
export function line(img: PixelImage, x0: number, y0: number, x1: number, y1: number, c: Rgb): void {
  const dx = Math.abs(x1 - x0)
  const dy = -Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx + dy
  for (;;) {
    setPixel(img, x0, y0, c)
    if (x0 === x1 && y0 === y1) return
    const e2 = 2 * err
    if (e2 >= dy) {
      err += dy
      x0 += sx
    }
    if (e2 <= dx) {
      err += dx
      y0 += sy
    }
  }
}

/** Adds a 1px outline around everything on `img` (4-connected, or 8 with `diag`). */
export function outline(img: PixelImage, c: Rgb, diag = false): void {
  const add: [number, number][] = []
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      if (alphaAt(img, x, y)) continue
      const near =
        alphaAt(img, x - 1, y) || alphaAt(img, x + 1, y) || alphaAt(img, x, y - 1) || alphaAt(img, x, y + 1)
      const corner =
        diag &&
        (alphaAt(img, x - 1, y - 1) || alphaAt(img, x + 1, y - 1) || alphaAt(img, x - 1, y + 1) || alphaAt(img, x + 1, y + 1))
      if (near || corner) add.push([x, y])
    }
  for (const [x, y] of add) setPixel(img, x, y, c)
}

/** Only the edge of a shape: its pixels that touch the outside, recolored. */
export function edgeOf(src: PixelImage, c: Rgb): PixelImage {
  const out = newLayer()
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++)
      if (
        alphaAt(src, x, y) &&
        (!alphaAt(src, x - 1, y) || !alphaAt(src, x + 1, y) || !alphaAt(src, x, y - 1) || !alphaAt(src, x, y + 1))
      )
        setPixel(out, x, y, c)
  return out
}

/** Lays a full-tile layer onto another. */
export const lay = (dst: PixelImage, src: PixelImage) => blit(dst, src, 0, 0)

/** Erases everything outside the box. */
export function clip(img: PixelImage, box: Box): void {
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++)
      if (x < box.x0 || x > box.x1 || y < box.y0 || y > box.y1) img.data[(y * img.w + x) * 4 + 3] = 0
}

export function eachIn(box: Box, f: (x: number, y: number) => void): void {
  for (let y = box.y0; y <= box.y1; y++) for (let x = box.x0; x <= box.x1; x++) f(x, y)
}

/** A repeatable hash of (x, y, seed) in [0, 1). */
export function hash(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

/** Smooth value noise in [0, 1). */
export function noise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = x - xi
  const fy = y - yi
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const a = hash(xi, yi, seed)
  const b = hash(xi + 1, yi, seed)
  const c = hash(xi, yi + 1, seed)
  const d = hash(xi + 1, yi + 1, seed)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}

/**
 * A pointed leaf (or petal) growing from (x0, y0) toward `deg` degrees (0 = right, 90 = down),
 * `len` long and up to `wid` wide on each side of its middle, with an optional vein.
 */
export function leaf(img: PixelImage, x0: number, y0: number, len: number, wid: number, deg: number, fill: Rgb, vein?: Rgb): void {
  const a = (deg * Math.PI) / 180
  const ca = Math.cos(a)
  const sa = Math.sin(a)
  paint(img, (px, py) => {
    const dx = px - x0
    const dy = py - y0
    const u = dx * ca + dy * sa
    const v = -dx * sa + dy * ca
    if (u < 0 || u > len) return undefined
    const t = u / len
    if (Math.abs(v) > wid * Math.sin(Math.PI * t) ** 0.7) return undefined
    return vein !== undefined && Math.abs(v) < 0.5 && t > 0.1 && t < 0.8 ? vein : fill
  })
}

/** True if the point is inside an n-pointed star. */
export function inStar(px: number, py: number, cx: number, cy: number, outer: number, inner: number, n = 5): boolean {
  const pts: [number, number][] = []
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n
    const r = i % 2 === 0 ? outer : inner
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** A tiny four-point twinkle: a plus with a bright center. */
export function twinkle(img: PixelImage, x: number, y: number, c: Rgb, core = WHITE): void {
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ])
    setPixel(img, x + dx, y + dy, c)
  setPixel(img, x, y, core)
}

/** True if the point is inside the polygon (even-odd rule). */
export function inPoly(px: number, py: number, pts: readonly (readonly [number, number])[]): boolean {
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** A filled polygon, in edge coordinates. */
export function poly(img: PixelImage, pts: readonly (readonly [number, number])[], c: Rgb): void {
  paint(img, (px, py) => (inPoly(px, py, pts) ? c : undefined))
}

/** Stamps a bitmap with every character drawn as a 2x2 block: chunky 8-bit pixels. */
export function bigPixels(img: PixelImage, x: number, y: number, rows: readonly string[], palette: Record<string, Rgb>): void {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const c = palette[row[dx]]
      if (c !== undefined) fillRect(img, x + dx * 2, y + dy * 2, 2, 2, c)
    }
  })
}

// ---------------------------------------------------------------------------------------------
// The 3x5 font (the joker's word and other small lettering) and the corner index's 4x5 font

export const FONT: Record<string, readonly string[]> = {
  '0': ['.#.', '#.#', '#.#', '#.#', '.#.'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['##.', '..#', '.#.', '#..', '###'],
  '3': ['##.', '..#', '.#.', '..#', '##.'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '##.', '..#', '##.'],
  '6': ['.##', '#..', '##.', '#.#', '.#.'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['.#.', '#.#', '.#.', '#.#', '.#.'],
  '9': ['.#.', '#.#', '.##', '..#', '##.'],
  N: ['#.#', '###', '###', '#.#', '#.#'],
  E: ['###', '#..', '##.', '#..', '###'],
  W: ['#.#', '#.#', '###', '###', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  F: ['###', '#..', '##.', '#..', '#..'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
}

/**
 * The corner index's font: 4 wide and 5 tall, a column wider than FONT so the number reads at a
 * glance. Every character a corner index can show: 0 (Soap) to 9, the winds, D, F and J.
 */
export const INDEX_FONT: Record<string, readonly string[]> = {
  '0': ['.##.', '#..#', '#..#', '#..#', '.##.'],
  '1': ['..#.', '.##.', '..#.', '..#.', '.###'],
  '2': ['.##.', '#..#', '..#.', '.#..', '####'],
  '3': ['###.', '...#', '.##.', '...#', '###.'],
  '4': ['#..#', '#..#', '####', '...#', '...#'],
  '5': ['####', '#...', '###.', '...#', '###.'],
  '6': ['.##.', '#...', '###.', '#..#', '.##.'],
  '7': ['####', '...#', '..#.', '.#..', '.#..'],
  '8': ['.##.', '#..#', '.##.', '#..#', '.##.'],
  '9': ['.##.', '#..#', '.###', '...#', '.##.'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  E: ['####', '#...', '###.', '#...', '####'],
  W: ['#..#', '#..#', '####', '####', '#..#'],
  S: ['.###', '#...', '.##.', '...#', '###.'],
  D: ['###.', '#..#', '#..#', '#..#', '###.'],
  F: ['####', '#...', '###.', '#...', '#...'],
  J: ['...#', '...#', '...#', '#..#', '.##.'],
}

export function drawText(img: PixelImage, x: number, y: number, text: string, color: Rgb): void {
  for (let i = 0; i < text.length; i++) stamp(img, x + i * 4, y, FONT[text[i]], { '#': color })
}

/** Two leaves at the foot of a stem, each with its own outline. */
export function leafPair(img: PixelImage, set: TileSet, x: number, y: number, len: number, wid: number, spread: number): void {
  for (const deg of [180 - spread, spread]) {
    const l = newLayer()
    leaf(l, x, y, len, wid, deg, set.green, tint(set, set.green, 0.35))
    outline(l, shade(set, set.green, 0.5))
    lay(img, l)
  }
}

/** A five-petal blossom about 5 across, outlined. */
export function blossom(img: PixelImage, cx: number, cy: number, petal: Rgb, center: Rgb, edgeC: Rgb): void {
  const s = newLayer()
  for (let k = 0; k < 5; k++) {
    const a = ((k * 72 - 90) * Math.PI) / 180
    disc(s, cx + Math.cos(a) * 1.6, cy + Math.sin(a) * 1.6, 1.3, petal)
  }
  disc(s, cx, cy, 0.8, center)
  outline(s, edgeC)
  lay(img, s)
}

/** One leaf with its own darker outline. */
export function outlinedLeaf(img: PixelImage, set: TileSet, x: number, y: number, len: number, wid: number, deg: number, fill = set.green): void {
  const l = newLayer()
  leaf(l, x, y, len, wid, deg, fill, tint(set, fill, 0.35))
  outline(l, shade(set, fill, 0.5))
  lay(img, l)
}

export const jokerWord = (img: PixelImage, color: Rgb, y = 20) => drawText(img, 2, y, 'JOKER', color)

/** A concave four-point sparkle; core is the radius of its white center. */
export function sparkleShape(img: PixelImage, cx: number, cy: number, r: number, body: Rgb, core: number): void {
  const k = r ** (2 / 3)
  paint(img, (px, py) => {
    const ax = Math.abs(px - cx)
    const ay = Math.abs(py - cy)
    if (ax ** (2 / 3) + ay ** (2 / 3) > k) return undefined
    return Math.hypot(ax, ay) < core ? WHITE : body
  })
}

/**
 * Back center, in edge coordinates: the middle of pixel (11, 14), since the back's top spans
 * x 1-21 and y 2-26. Every centered motif is symmetric about it (tileArt.test.ts checks).
 */
export const BCX = 11.5
export const BCY = 14.5

/** A 1px frame inset `inset` pixels into the back's top, with its corners cut. */
export function inlay(art: PixelImage, inset: number, c: Rgb): void {
  const x0 = BACK_BOX.x0 + inset
  const x1 = BACK_BOX.x1 - inset
  const y0 = BACK_BOX.y0 + inset
  const y1 = BACK_BOX.y1 - inset
  fillRect(art, x0 + 1, y0, x1 - x0 - 1, 1, c)
  fillRect(art, x0 + 1, y1, x1 - x0 - 1, 1, c)
  fillRect(art, x0, y0 + 1, 1, y1 - y0 - 1, c)
  fillRect(art, x1, y0 + 1, 1, y1 - y0 - 1, c)
}

/** A lime wheel: rind, pith and eight segments. */
export function limeWheel(art: PixelImage, cx: number, cy: number, r: number, rind: Rgb, flesh: Rgb): void {
  const pith = 0xf6fbe4
  const seg = Math.PI / 4
  paint(art, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    if (d > r) return undefined
    if (d > r - 1) return rind
    if (d > r - 1.9 || d < 1) return pith
    const m = (((Math.atan2(dy, dx) + Math.PI / 8) % seg) + seg) % seg
    return Math.min(m, seg - m) * d < 0.5 ? pith : flesh
  })
}

/** A box on the face: top-left pixel and size (a pip's box, say). */
export interface PixelBox {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

/** Stamps a bitmap centered in a box (rounding left and up when it can't center exactly). */
export function stampIn(img: PixelImage, box: PixelBox, rows: readonly string[], palette: Record<string, Rgb>): void {
  stamp(img, box.x + Math.floor((box.w - rows[0].length) / 2), box.y + Math.floor((box.h - rows.length) / 2), rows, palette)
}

/** A bitmap leaned right like italic lettering: the top row moves `slant` pixels, the bottom none. */
export function italic(rows: readonly string[], slant: number): string[] {
  const last = rows.length - 1
  return rows.map((row, i) => {
    const shift = Math.round(((last - i) * slant) / last)
    return '.'.repeat(shift) + row + '.'.repeat(slant - shift)
  })
}

/** The only-edge outline of a bitmap's shape: the pixels of `chars` that touch a pixel outside it. */
export function bitmapEdge(rows: readonly string[], chars: string): string[] {
  const on = (x: number, y: number) => y >= 0 && y < rows.length && x >= 0 && x < rows[y].length && chars.includes(rows[y][x])
  return rows.map((row, y) =>
    [...row].map((_, x) => (on(x, y) && (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) ? '#' : '.')).join(''),
  )
}
