/**
 * Venues: the five rooms Mahjitos is played in (docs/requirements.md, Rounds 4 to 6 and the QoL
 * rounds; docs/plan-qol.md, Q11). Each venue
 * has four layers, all drawn in code at 320x180 and shown at VENUE_SCALE on the 1280x720 stage:
 *
 * - backdrop: the room behind the table, muted and darkened toward the edges so the table pops;
 * - ambient: a transparent overlay drawn between the backdrop and the table, an 8-frame loop of
 *   slow, small motion (rain on the windows, twinkling string lights, a neon pulse). Frame 0 is the
 *   resting state, shown alone when the "still background" setting is on;
 * - table: a transparent overlay with the table surface where play happens (it covers SURFACE,
 *   flat and low-detail so tiles stay readable) and the human's rack ledge along the bottom;
 * - hatch: the center hatch or hole of the automatic table (HATCH_SIZE square, drawn centered on
 *   HATCH_CENTER), from 0 closed to 1 open. Draw it closed during play: on the Home Game's folding
 *   table it's nearly invisible, the folding table's secret.
 *
 * Pure (no DOM, no Node), like the tiles and portraits. Layers are built once and cached; every
 * call returns a fresh copy, so callers may draw on what they get.
 */
import { createImage, setPixel, type PixelImage, type Rgb } from './pixels'
import type { Tray } from './trays'

export type VenueId = 'home-game' | 'havana-patio' | 'night-lounge' | 'rainier-lodge' | 'space-needle'

/**
 * A venue's kit (docs/plan-qol.md, Q11): the tile set and rack it starts on, and its mat. The mat
 * is drawn into the venue's table and always stays with it; the set and rack can be swapped per
 * venue in Game Night setup (src/game/kits.ts). Each venue's two music tracks live in src/audio.
 */
export interface VenueKit {
  /** The id of the tile set it starts on (tileSets.ts). */
  tileSet: string
  /** The id of the rack it starts on (trays.ts). */
  tray: string
  /** The mat, as setup names it. */
  mat: string
}

/** Each venue's name, its one-line blurb and its kit. */
export const VENUES: { id: VenueId; name: string; blurb: string; kit: VenueKit }[] = [
  {
    id: 'home-game',
    name: 'Home Game',
    blurb: 'A cozy Pacific Northwest living room at dusk: rain on the big windows, lamp light, and a folding card table with a turquoise mat.',
    // The first Game Night's room, so its kit is the most familiar one: the Classic tiles on wooden racks.
    kit: { tileSet: 'classic', tray: 'walnut', mat: 'Turquoise' },
  },
  {
    id: 'havana-patio',
    name: 'Havana Patio',
    blurb: "The mojito bar's patio at golden hour, under string lights and swaying palms, round a palm-green mat bound in lime.",
    kit: { tileSet: 'mahjitos', tray: 'bamboo', mat: 'Palm green, bound in lime' },
  },
  {
    id: 'night-lounge',
    name: 'Night Lounge',
    blurb: 'A dim cocktail lounge: velvet booths, a dark automatic table with a velvet mat and a soft neon glow.',
    kit: { tileSet: 'neon', tray: 'lacquer', mat: 'Dark velvet' },
  },
  {
    id: 'rainier-lodge',
    name: 'Rainier Lodge',
    blurb: 'A timber lodge at dusk: Mount Rainier in the big windows, snow falling, a crackling fire and a cedar table with a forest-green mat.',
    kit: { tileSet: 'evergreen', tray: 'cedar', mat: 'Forest green' },
  },
  {
    id: 'space-needle',
    name: 'Space Needle',
    blurb: "The revolving restaurant at night, high over Seattle: the city's lights, Elliott Bay and Mount Rainier drift past a space-age table.",
    kit: { tileSet: 'orbit', tray: 'pearl', mat: 'Orange and cream' },
  },
]

/** The venue ids, in menu order. */
export const VENUE_IDS: readonly VenueId[] = VENUES.map((v) => v.id)

/** Venue art is drawn at 320x180 and shown 4x on the 1280x720 stage. */
export const VENUE_SCALE = 4
export const VENUE_W = 320
export const VENUE_H = 180
/** Frames in the ambient loop. */
export const AMBIENT_FRAMES = 8
/**
 * How long to hold each ambient frame: rain wants a quicker step than a lazy palm sway or a slow
 * neon breath (8 x 600ms is a 4.8-second pulse). Snow and firelight sit in between, and the view
 * from the revolving restaurant creeps a pixel at a time.
 */
export const AMBIENT_FRAME_MS: Record<VenueId, number> = {
  'home-game': 160,
  'havana-patio': 400,
  'night-lounge': 600,
  'rainier-lodge': 240,
  'space-needle': 550,
}
/** The play area every table covers, in art pixels (stage x 96-1184, y 88-592). */
export const SURFACE = { x: 24, y: 22, w: 272, h: 126 } as const
/** The human's rack ledge, in art pixels (stage x 250-1030, y 668-690). */
export const LEDGE = { x: 62, y: 167, w: 196, h: 6 } as const
/** The hatch image is HATCH_SIZE square; its center belongs on the table's center. */
export const HATCH_SIZE = 24
export const HATCH_CENTER = { x: 160, y: 85 } as const

const W = VENUE_W
const H = VENUE_H

// ---------------------------------------------------------------------------------------------
// Colors and dithering

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const ch = (s: number) => Math.round(((a >> s) & 0xff) * (1 - t) + ((b >> s) & 0xff) * t)
  return (ch(16) << 16) | (ch(8) << 8) | ch(0)
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
/** Ordered-dither threshold for a pixel, in (0, 1). */
function bayer(x: number, y: number): number {
  return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16
}

/**
 * Turns a continuous level `s` (0, 1, 2...) into whole steps that stay solid in the middle and
 * dither only near each step boundary (`soft` is the width of the dithered zone, in steps).
 */
function step(s: number, x: number, y: number, soft = 0.5): number {
  const i = Math.floor(s)
  const g = Math.max(0, Math.min(1, (s - i - 0.5) / soft + 0.5))
  return g > bayer(x, y) ? i + 1 : i
}

/** A small seeded random generator, so every layer draws the same way every time. */
function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------------------------------------------------------------------------------------------
// Drawing helpers (coordinates are pixel edges; a pixel is inside a shape if its center is)

type Paint = Rgb | ((x: number, y: number) => Rgb | undefined)
type Pt = readonly [number, number]

function alphaAt(img: PixelImage, x: number, y: number): number {
  return x < 0 || y < 0 || x >= img.w || y >= img.h ? 0 : img.data[(y * img.w + x) * 4 + 3]
}

function colorAt(img: PixelImage, x: number, y: number): Rgb {
  const i = (y * img.w + x) * 4
  return (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2]
}

/** Puts a pixel, blending it over what's there when `a` < 1 (works on transparent layers too). */
function plot(img: PixelImage, x: number, y: number, c: Rgb, a = 1): void {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h || a <= 0) return
  if (a >= 1) return setPixel(img, x, y, c)
  const d = img.data
  const i = (y * img.w + x) * 4
  const da = d[i + 3] / 255
  const oa = a + da * (1 - a)
  const k = (da * (1 - a)) / oa
  d[i] = Math.round(((c >> 16) & 0xff) * (a / oa) + d[i] * k)
  d[i + 1] = Math.round(((c >> 8) & 0xff) * (a / oa) + d[i + 1] * k)
  d[i + 2] = Math.round((c & 0xff) * (a / oa) + d[i + 2] * k)
  d[i + 3] = Math.round(oa * 255)
}

function area(
  img: PixelImage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  inside: (px: number, py: number) => boolean,
  paint: Paint,
  a = 1,
): void {
  const xa = Math.max(0, Math.floor(x0))
  const ya = Math.max(0, Math.floor(y0))
  const xb = Math.min(img.w, Math.ceil(x1))
  const yb = Math.min(img.h, Math.ceil(y1))
  for (let y = ya; y < yb; y++)
    for (let x = xa; x < xb; x++) {
      if (!inside(x + 0.5, y + 0.5)) continue
      const c = typeof paint === 'number' ? paint : paint(x, y)
      if (c !== undefined) plot(img, x, y, c, a)
    }
}

function rect(img: PixelImage, x: number, y: number, w: number, h: number, paint: Paint, a = 1): void {
  area(img, x, y, x + w, y + h, () => true, paint, a)
}

function rrect(img: PixelImage, x: number, y: number, w: number, h: number, r: number, paint: Paint, a = 1): void {
  area(
    img,
    x,
    y,
    x + w,
    y + h,
    (px, py) => {
      const cx = Math.max(x + r, Math.min(x + w - r, px))
      const cy = Math.max(y + r, Math.min(y + h - r, py))
      return (px - cx) ** 2 + (py - cy) ** 2 <= r * r
    },
    paint,
    a,
  )
}

function ellipse(img: PixelImage, cx: number, cy: number, rx: number, ry: number, paint: Paint, a = 1): void {
  area(img, cx - rx, cy - ry, cx + rx, cy + ry, (px, py) => ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1, paint, a)
}

function poly(img: PixelImage, pts: readonly Pt[], paint: Paint, a = 1): void {
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  area(
    img,
    Math.min(...xs),
    Math.min(...ys),
    Math.max(...xs),
    Math.max(...ys),
    (px, py) => {
      let inside = false
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i]
        const [xj, yj] = pts[j]
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
      }
      return inside
    },
    paint,
    a,
  )
}

function line(img: PixelImage, x0: number, y0: number, x1: number, y1: number, c: Rgb, a = 1): void {
  x0 = Math.round(x0)
  y0 = Math.round(y0)
  x1 = Math.round(x1)
  y1 = Math.round(y1)
  const dx = Math.abs(x1 - x0)
  const dy = -Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx + dy
  for (;;) {
    plot(img, x0, y0, c, a)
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

/** A stepped vertical gradient through `stops`, dithered only near each step. */
function vgrad(y0: number, y1: number, stops: readonly Rgb[], soft = 0.5): (x: number, y: number) => Rgb {
  return (x, y) => {
    const s = Math.max(0, Math.min(1, (y + 0.5 - y0) / (y1 - y0))) * (stops.length - 1)
    return stops[Math.min(stops.length - 1, step(s, x, y, soft))]
  }
}

/** Lays a same-size layer `src` over `dst`, with proper alpha blending. */
function over(dst: PixelImage, src: PixelImage): void {
  for (let y = 0; y < src.h; y++)
    for (let x = 0; x < src.w; x++) {
      const a = alphaAt(src, x, y)
      if (a) plot(dst, x, y, colorAt(src, x, y), a / 255)
    }
}

/** Stamps every opaque pixel of `mask` onto `dst` in one color, at one alpha (no double-dipping). */
function tintMask(dst: PixelImage, mask: PixelImage, c: Rgb, a: number): void {
  for (let y = 0; y < mask.h; y++) for (let x = 0; x < mask.w; x++) if (alphaAt(mask, x, y)) plot(dst, x, y, c, a)
}

/** Recolors every opaque pixel where `fn` gives a color. */
function recolor(img: PixelImage, fn: (c: Rgb, x: number, y: number) => Rgb): void {
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const i = (y * img.w + x) * 4
      if (!img.data[i + 3]) continue
      const c = fn(colorAt(img, x, y), x, y)
      img.data[i] = (c >> 16) & 0xff
      img.data[i + 1] = (c >> 8) & 0xff
      img.data[i + 2] = c & 0xff
    }
}

/**
 * Darkens toward the edges in a few dithered steps, toward `shade`. The ellipse is centered on the
 * table, so the room fades out where it meets the frame.
 */
function vignette(img: PixelImage, shade: Rgb, strength: number, steps = 7): void {
  recolor(img, (c, x, y) => {
    const dx = (x + 0.5 - 160) / 205
    const dy = (y + 0.5 - 88) / 125
    const d = Math.sqrt(dx * dx + dy * dy)
    const t = Math.max(0, Math.min(1, (d - 0.55) / 0.55))
    const level = step(t * steps, x, y, 0.35)
    return mix(c, shade, (Math.min(level, steps) / steps) * strength)
  })
}

/** Pulls colors toward their own gray (and a little toward `tint`), for a muted room. */
function mute(img: PixelImage, amount: number, tint: Rgb): void {
  recolor(img, (c) => {
    const r = (c >> 16) & 0xff
    const g = (c >> 8) & 0xff
    const b = c & 0xff
    const l = Math.round(0.3 * r + 0.55 * g + 0.15 * b)
    return mix(c, mix((l << 16) | (l << 8) | l, tint, 0.25), amount)
  })
}

/** A soft round light: stepped rings that blend `c` over what's there, strongest in the middle. */
function glow(img: PixelImage, cx: number, cy: number, rx: number, ry: number, c: Rgb, a: number, rings = 4): void {
  for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(img.h, Math.ceil(cy + ry)); y++)
    for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(img.w, Math.ceil(cx + rx)); x++) {
      const d = Math.sqrt(((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2)
      if (d > 1) continue
      const level = Math.min(rings, step((1 - d) * rings, x, y, 0.7))
      if (level > 0) plot(img, x, y, c, (a * level) / rings)
    }
}

function copy(img: PixelImage): PixelImage {
  return { w: img.w, h: img.h, data: new Uint8ClampedArray(img.data) }
}

// ---------------------------------------------------------------------------------------------
// Shared scenery

/** An evergreen: a tiered, slightly ragged cone. */
function fir(img: PixelImage, cx: number, top: number, h: number, hw: number, c: Rgb, seed: number): void {
  const r = rng(seed)
  const tier = 4 + Math.floor(r() * 3)
  for (let i = 0; i < h; i++) {
    const t = (i + 1) / (hw * 3.2)
    const phase = (i % tier) / (tier - 1)
    const w = hw * Math.min(1, t) * (0.6 + 0.4 * phase) + 0.2
    const xa = Math.round(cx - w - (r() < 0.25 ? 1 : 0))
    const xb = Math.round(cx + w + (r() < 0.25 ? 1 : 0))
    for (let x = xa; x <= xb; x++) plot(img, x, top + i, c)
  }
}

/** A palm frond: a curved rib (quadratic curve) with drooping leaflets on both sides. */
function frond(img: PixelImage, p0: Pt, p1: Pt, p2: Pt, len: number, c: Rgb, droop = 0.55, thick = false): void {
  const steps = 48
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0]
    const y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]
    plot(img, Math.round(x), Math.round(y), c)
    if (thick) plot(img, Math.round(x), Math.round(y) + 1, c)
    if (i % 2 || t < 0.1) continue
    let tx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0])
    let ty = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1])
    const tl = Math.hypot(tx, ty) || 1
    tx /= tl
    ty /= tl
    const l = len * Math.min(1, (t - 0.05) * 3) * (1 - t * 0.55)
    for (const side of [-1, 1]) {
      const a = (side * 62 * Math.PI) / 180
      let dx = tx * Math.cos(a) - ty * Math.sin(a)
      let dy = tx * Math.sin(a) + ty * Math.cos(a) + droop
      const dl = Math.hypot(dx, dy) || 1
      dx /= dl
      dy /= dl
      line(img, x, y, x + dx * l, y + dy * l, c)
      if (thick && t < 0.8) line(img, x, y + 1, x + dx * (l - 1), y + 1 + dy * (l - 1), c)
    }
  }
}

/** Wood planks in rows that grow toward the viewer. */
function planks(img: PixelImage, y0: number, y1: number, tones: readonly Rgb[], seam: Rgb, seed: number): void {
  const r = rng(seed)
  let y = y0
  let h = 3
  let row = 0
  while (y < y1) {
    const rh = Math.round(h)
    const len = Math.round(rh * 9 + 10)
    const offset = Math.floor(r() * len)
    for (let yy = y; yy < Math.min(y + rh, y1); yy++)
      for (let x = 0; x < W; x++) {
        const board = Math.floor((x + offset) / len)
        const atSeam = (x + offset) % len === 0
        const tone = tones[(board * 5 + row * 3) % tones.length]
        // A faint grain line through the middle of each board.
        const grain = yy === y + Math.floor(rh / 2) && (x + board * 7) % 11 < 6
        plot(img, x, yy, yy === y || atSeam ? seam : grain ? mix(tone, seam, 0.25) : tone)
      }
    y += rh
    h *= 1.13
    row++
  }
}

/** A potted leafy plant (leaves are little ellipses scattered around a center). */
function plant(img: PixelImage, cx: number, cy: number, spread: number, leaves: readonly Rgb[], seed: number, count = 26): void {
  const r = rng(seed)
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * spread
    const x = cx + Math.cos(a) * d * 1.2
    const y = cy + Math.sin(a) * d * 0.9
    const tone = leaves[Math.min(leaves.length - 1, Math.floor((y - cy + spread) / (spread * 2) * leaves.length + r() * 0.8))]
    ellipse(img, x, y, 2.2 + r() * 1.2, 1.5 + r() * 0.8, tone)
  }
}

// ---------------------------------------------------------------------------------------------
// Home Game: a Pacific Northwest living room at dusk

const HG = {
  sky: [0x29324f, 0x323d5e, 0x3d496b, 0x4a5677, 0x596383],
  firFar: 0x3a4b62,
  firMid: 0x2a394c,
  firNear: 0x1b2631,
  frame: 0x958877,
  frameLit: 0xb4a58e,
  frameShade: 0x6a6056,
  wall: 0x5a4a46,
  wallShade: 0x4a3c3b,
  baseboard: 0x3e3233,
  planks: [0x67402a, 0x6f452d, 0x5f3b27, 0x6a432b],
  seam: 0x43281b,
  rug: 0x7e4c47,
  rugDark: 0x6e423e,
  rugBorder: 0xa48f76,
  rugTeal: 0x3a5f5e,
  lampShade: 0xe9cc95,
  lampLit: 0xfbe7bb,
  lampEdge: 0xb8955f,
  lampPole: 0x29242a,
  warm: 0xffcf8a,
  shelf: 0x4f3222,
  shelfLit: 0x6b4630,
  books: [0x3b6f6a, 0x9c5a4e, 0xa98d4c, 0xb9ad90, 0x3d4864, 0x6f5a78],
  leaves: [0x4a8a5a, 0x3c7550, 0x2e5e42],
  pot: 0x9a5843,
  shadow: 0x15172a,
}

/** Window mullions: 3px bars; the panes between them show the woods outside. */
const HOME_BARS = [0, 1, 2, 3, 4, 5, 6].map((k) => Math.round((k * 319) / 6) - 1)
const HOME_PANE_TOP = 3
const HOME_PANE_BOTTOM = 76
/** The floor lamp, standing in front of the leftmost window. */
const LAMP = { x: 11, shadeTop: 13, shadeBottom: 26, floor: 108 }

function homeIsPane(x: number, y: number): boolean {
  return y >= HOME_PANE_TOP && y <= HOME_PANE_BOTTOM && !HOME_BARS.some((b) => x >= b && x < b + 3)
}

interface Room {
  img: PixelImage
  /** Pixels where the window glass shows (rain runs down these). */
  glass?: Uint8Array
}

function homeOutside(): PixelImage {
  const out = createImage(W, H)
  rect(out, 0, 0, W, 90, vgrad(0, 80, HG.sky))
  const r = rng(11)
  // Three layers of evergreens, fading into the rain as they get farther away.
  for (let x = -4; x < W + 6; x += 4 + Math.floor(r() * 5)) fir(out, x, 13 + Math.floor(r() * 9), 70, 4 + r() * 3, HG.firFar, x + 1)
  rect(out, 0, 34, W, 56, HG.firFar)
  // Rain mist between the layers.
  rect(out, 0, 24, W, 66, HG.sky[3], 0.25)
  for (let x = 2; x < W + 6; x += 8 + Math.floor(r() * 9)) fir(out, x, 8 + Math.floor(r() * 10), 80, 6 + r() * 3, HG.firMid, x + 101)
  rect(out, 0, 44, W, 46, HG.firMid)
  const near = [-3, 22, 44, 84, 236, 266, 290, 318]
  for (const x of near) fir(out, x + Math.floor(r() * 4), 1 + Math.floor(r() * 8), 90, 9 + r() * 4, HG.firNear, x + 301)
  return out
}

function homeRoom(): Room {
  const img = createImage(W, H)
  const glass = new Uint8Array(W * H)
  rect(img, 0, 0, W, 100, HG.wall)

  // The windows: the woods outside, behind cream-painted frames.
  const out = homeOutside()
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (homeIsPane(x, y)) {
        plot(img, x, y, colorAt(out, x, y))
        glass[y * W + x] = 1
      }
  // A faint sheen on the glass, a few diagonal bands.
  for (let y = HOME_PANE_TOP; y <= HOME_PANE_BOTTOM; y++)
    for (let x = 0; x < W; x++) if (homeIsPane(x, y) && (x + y * 2) % 53 < 5) plot(img, x, y, 0x8a96b0, 0.08)
  for (const b of HOME_BARS) {
    rect(img, b, 0, 1, 80, HG.frameLit)
    rect(img, b + 1, 0, 1, 80, HG.frame)
    rect(img, b + 2, 0, 1, 80, HG.frameShade)
  }
  rect(img, 0, 0, W, 1, HG.frameShade)
  rect(img, 0, 1, W, 1, HG.frame)
  rect(img, 0, 2, W, 1, HG.frameShade)
  rect(img, 0, 77, W, 1, HG.frameLit)
  rect(img, 0, 78, W, 1, HG.frame)
  rect(img, 0, 79, W, 1, HG.frameShade)

  // The wall under the windows, and the baseboard.
  rect(img, 0, 80, W, 17, vgrad(80, 97, [HG.wallShade, HG.wall]))
  rect(img, 0, 96, W, 4, HG.baseboard)
  rect(img, 0, 96, W, 1, mix(HG.baseboard, HG.frameLit, 0.4))

  // Wood floor and a rug under the table.
  planks(img, 100, H, HG.planks, HG.seam, 5)
  rug(img)

  // Things standing in front of the windows sit on their own layer, so the rain stays behind them.
  const fg = createImage(W, H)
  lamp(fg)
  bookshelf(fg)
  over(img, fg)
  for (let i = 0; i < W * H; i++) if (fg.data[i * 4 + 3]) glass[i] = 0

  mute(img, 0.12, 0x2a3350)
  vignette(img, HG.shadow, 0.72)

  // The lamp's light: a warm pool around the shade and a spill on the floor, kept after the
  // vignette so the corner stays cozy.
  glow(img, LAMP.x, (LAMP.shadeTop + LAMP.shadeBottom) / 2, 30, 26, HG.warm, 0.22)
  glow(img, LAMP.x + 4, LAMP.floor, 24, 8, HG.warm, 0.14)
  lampShade(img)
  return { img, glass }
}

function rug(img: PixelImage): void {
  const x0 = 6
  const y0 = 112
  const x1 = 314
  const y1 = 176
  rect(img, x0, y0, x1 - x0, y1 - y0, HG.rugBorder)
  rect(img, x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4, HG.rugTeal)
  rect(img, x0 + 3, y0 + 3, x1 - x0 - 6, y1 - y0 - 6, HG.rugBorder)
  rect(img, x0 + 4, y0 + 4, x1 - x0 - 8, y1 - y0 - 8, (x, y) => {
    // A soft diamond lattice.
    const u = (x - 160 + 400) % 12
    const v = (y - y0) % 12
    return Math.abs(u - 6) + Math.abs(v - 6) === 5 ? HG.rugDark : HG.rug
  })
  // Fringe along the front edge.
  for (let x = x0 + 1; x < x1 - 1; x += 2) rect(img, x, y1, 1, 2, HG.rugBorder)
  rect(img, x0, y1 - 1, x1 - x0, 1, mix(HG.rugBorder, HG.rugDark, 0.4))
}

function lamp(img: PixelImage): void {
  const { x, shadeBottom, floor } = LAMP
  rect(img, x - 1, shadeBottom, 2, floor - shadeBottom, HG.lampPole)
  rect(img, x - 1, shadeBottom, 1, floor - shadeBottom, mix(HG.lampPole, HG.lampEdge, 0.35))
  ellipse(img, x, floor + 0.5, 5, 1.8, HG.lampPole)
  rect(img, x - 4, floor - 1, 8, 1, mix(HG.lampPole, HG.lampEdge, 0.3))
}

/** The glowing drum shade, drawn last so the light stays bright. */
function lampShade(img: PixelImage): void {
  const { x, shadeTop: t, shadeBottom: b } = LAMP
  poly(
    img,
    [
      [x - 6, t],
      [x + 6, t],
      [x + 9, b],
      [x - 9, b],
    ],
    vgrad(t, b, [HG.lampShade, HG.lampShade, HG.lampLit]),
  )
  rect(img, x - 6, t, 12, 1, HG.lampEdge)
  rect(img, x - 9, b - 1, 18, 1, 0xfff4d8)
  // Seams on the shade.
  line(img, x - 2, t + 1, x - 3, b - 2, mix(HG.lampShade, HG.lampEdge, 0.4))
  line(img, x + 3, t + 1, x + 4, b - 2, mix(HG.lampShade, HG.lampEdge, 0.4))
}

function bookshelf(img: PixelImage): void {
  const x0 = 290
  const y0 = 62
  rect(img, x0, y0, W - x0, 38, HG.shelf)
  rect(img, x0, y0, W - x0, 2, HG.shelfLit)
  rect(img, x0, y0 + 18, W - x0, 2, HG.shelfLit)
  rect(img, x0, y0, 2, 38, HG.shelfLit)
  const r = rng(29)
  for (const top of [y0 + 3, y0 + 21]) {
    let x = x0 + 3
    while (x < W) {
      const w = 2 + Math.floor(r() * 2)
      const h = 11 + Math.floor(r() * 4)
      const c = HG.books[Math.floor(r() * HG.books.length)]
      rect(img, x, top + 15 - h, w, h, c)
      rect(img, x, top + 15 - h, 1, h, mix(c, 0xffffff, 0.12))
      x += w + (r() < 0.2 ? 1 : 0)
    }
  }
  // A trailing pothos on top.
  plant(img, 305, y0 - 4, 7, HG.leaves, 41, 22)
  rect(img, x0 + 8, y0 - 5, 9, 5, HG.pot)
  rect(img, x0 + 8, y0 - 5, 9, 1, mix(HG.pot, 0xffffff, 0.2))
  for (const [vx, len] of [
    [297, 14],
    [313, 22],
    [318, 9],
  ] as const)
    for (let i = 0; i < len; i++) if (i % 3 !== 2) ellipse(img, vx + Math.sin(i * 0.7) * 1.2, y0 + i, 1.4, 1, HG.leaves[i % 2 ? 1 : 2])
}

function homeAmbient(room: Room, frame: number): PixelImage {
  const img = createImage(W, H)
  const glass = room.glass!
  const onGlass = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && glass[y * W + x] === 1
  // Rain outside: faint slanted streaks, falling 4px a frame, repeating every 32px.
  const r = rng(77)
  for (let i = 0; i < 150; i++) {
    const x0 = Math.floor(r() * (W + 20)) - 10
    const y0 = Math.floor(r() * 32)
    const len = 3 + Math.floor(r() * 3)
    for (let rep = -1; rep < 3; rep++) {
      const top = ((y0 + frame * 4) % 32) + rep * 32
      for (let k = 0; k < len; k++) {
        const y = top + k
        const x = x0 - Math.floor((top + k) / 6)
        if (onGlass(x, y)) plot(img, x, y, 0x9fb2cc, 0.16)
      }
    }
  }
  // Drops running down the glass: a bright head and a short trail, 2px a frame.
  const d = rng(91)
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(d() * W)
    const y0 = Math.floor(d() * 16)
    const trail = 3 + Math.floor(d() * 4)
    for (let rep = 0; rep < 6; rep++) {
      const head = ((y0 + frame * 2) % 16) + rep * 16 + HOME_PANE_TOP
      if (onGlass(x, head)) plot(img, x, head, 0xc9d8ea, 0.5)
      for (let k = 1; k <= trail; k++) if (onGlass(x, head - k)) plot(img, x, head - k, 0xb0c2da, 0.22 * (1 - k / (trail + 1)))
    }
  }
  // The lamp's warmth breathes a little.
  const breathe = [1, 0.85, 0.7, 0.8, 1, 0.9, 0.75, 0.9][frame]
  glow(img, LAMP.x, (LAMP.shadeTop + LAMP.shadeBottom) / 2, 22, 19, HG.warm, 0.1 * breathe, 3)
  return img
}

// ---------------------------------------------------------------------------------------------
// Havana Patio: the mojito bar's patio at golden hour

const HP = {
  sky: [0xc97a5c, 0xd68a5e, 0xe09c62, 0xe8ae69, 0xeec077],
  skyline: 0xa4675e,
  palm: 0x3a3529,
  palmLit: 0x4d4632,
  trunk: 0x4a3b2c,
  trunkRing: 0x3a2e23,
  stucco: 0xc98f74,
  stuccoLit: 0xd9a487,
  stuccoShade: 0xa7735d,
  awningA: 0x82bfa3,
  awningB: 0xe6d7b8,
  awningShade: 0x5f8f79,
  barBack: 0x4a2c1e,
  barShelf: 0x6b3f24,
  bottles: [0x9fc865, 0xd59a48, 0xcfe0d6, 0xbf5848, 0x7fcfb0, 0xe0c27a],
  tileCream: 0xc4ae8e,
  tileTeal: 0x6f9888,
  tileCoral: 0xb98068,
  grout: 0xa9957a,
  wire: 0x33251e,
  bulb: 0xffe6a6,
  bulbCore: 0xfff8e0,
  pot: 0xa75e46,
  potLit: 0xc27a5c,
  leaves: [0x5e9450, 0x4c7f45, 0x3b6639],
  shadow: 0x3a2120,
}

/** The string lights: catenary swags, each [x0, y0, x1, y1, sag]. Bulbs hang every 9px. */
const SWAGS = [
  [-4, 2, 112, 3, 14],
  [112, 3, 226, 4, 8],
  [226, 9, 324, 5, 9],
] as const

function swagY(s: (typeof SWAGS)[number], x: number): number {
  const [x0, y0, x1, y1, sag] = s
  const t = (x - x0) / (x1 - x0)
  return y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)
}

function bulbs(): { x: number; y: number; phase: number }[] {
  const out: { x: number; y: number; phase: number }[] = []
  let n = 0
  for (const s of SWAGS)
    for (let x = s[0] + 6; x < s[2] - 2; x += 9) {
      if (x < 0 || x >= W) continue
      out.push({ x, y: Math.round(swagY(s, x)) + 1, phase: (n * 3) % 8 })
      n++
    }
  return out
}

function patioRoom(): Room {
  const img = createImage(W, H)
  // Golden-hour sky and the hazy old town beyond the patio wall.
  rect(img, 0, 0, W, 70, vgrad(0, 66, HP.sky))
  glow(img, 150, 62, 120, 30, 0xf6d9a0, 0.35)
  const r = rng(3)
  for (let x = 0; x < W; ) {
    const w = 8 + Math.floor(r() * 14)
    const h = 6 + Math.floor(r() * 12)
    rect(img, x, 52 - h, w, h + 20, HP.skyline)
    if (r() < 0.25) ellipse(img, x + w / 2, 52 - h, w / 3, 4, HP.skyline)
    x += w
  }
  // The patio's low stucco wall.
  rect(img, 0, 56, W, 44, vgrad(56, 100, [HP.stuccoLit, HP.stucco, HP.stuccoShade]))
  rect(img, 0, 56, W, 2, mix(HP.stuccoLit, 0xffffff, 0.2))
  rect(img, 0, 58, W, 1, HP.stuccoShade)

  // Cement-tile floor.
  floorTiles(img, 100)

  // The little bar at the back right: a striped awning over shelves of bottles.
  bar(img)

  // A palm leaning in from the left, and potted plants by the walls.
  palm(img)
  pot(img, 302, 150, 1)
  pot(img, 14, 156, 2)

  // The string lights.
  for (const s of SWAGS)
    for (let x = Math.max(0, Math.floor(s[0])); x <= Math.min(W - 1, s[2]); x++) plot(img, x, Math.round(swagY(s, x)), HP.wire)
  for (const b of bulbs()) {
    rect(img, b.x, b.y, 1, 1, HP.wire)
    rect(img, b.x - 1, b.y + 1, 2, 2, HP.bulb)
    plot(img, b.x - 1, b.y + 1, HP.bulbCore)
  }

  mute(img, 0.14, 0x6b4a40)
  vignette(img, HP.shadow, 0.66)
  for (const b of bulbs()) glow(img, b.x - 0.5, b.y + 2, 3.5, 3.5, HP.bulb, 0.35, 2)
  return { img }
}

function floorTiles(img: PixelImage, y0: number): void {
  const S = 12
  rect(img, 0, y0, W, H - y0, (x, y) => {
    const u = (x + 4) % S
    const v = (y - y0 + 3) % S
    if (u === 0 || v === 0) return HP.grout
    // Quarter circles at each corner meet across tiles into round flowers; a diamond in the middle.
    const cu = Math.min(u, S - u)
    const cv = Math.min(v, S - v)
    const rr = cu * cu + cv * cv
    if (rr <= 10) return HP.tileTeal
    if (Math.abs(u - 6) + Math.abs(v - 6) <= 1) return HP.tileCoral
    return HP.tileCream
  })
  // Long evening shade from the wall falls across the near floor.
  rect(img, 0, y0, W, 3, HP.stuccoShade, 0.5)
}

function bar(img: PixelImage): void {
  const x0 = 222
  rect(img, x0, 0, W - x0, 62, HP.barBack)
  // The counter: a wooden top over a mint-painted, slatted front, standing on the floor.
  rect(img, x0 - 4, 60, W - x0 + 4, 3, HP.barShelf)
  rect(img, x0 - 4, 60, W - x0 + 4, 1, mix(HP.barShelf, 0xffffff, 0.25))
  rect(img, x0 - 3, 63, W - x0 + 3, 37, (x) => ((x - x0) % 5 === 0 ? HP.awningShade : HP.awningA))
  rect(img, x0 - 3, 63, W - x0 + 3, 2, HP.awningShade)
  rect(img, x0 - 3, 96, W - x0 + 3, 4, HP.barShelf)
  // Shelves of bottles, backlit warm.
  glow(img, 272, 18, 52, 14, 0xf2b46a, 0.3)
  const r = rng(17)
  for (const shelfY of [19, 31]) {
    rect(img, x0 + 2, shelfY, W - x0 - 2, 2, HP.barShelf)
    rect(img, x0 + 2, shelfY, W - x0 - 2, 1, mix(HP.barShelf, 0xffffff, 0.2))
    let x = x0 + 5
    while (x < W - 2) {
      const h = 5 + Math.floor(r() * 4)
      const c = HP.bottles[Math.floor(r() * HP.bottles.length)]
      rect(img, x, shelfY - h + 2, 3, h - 2, c)
      rect(img, x + 1, shelfY - h, 1, 2, c)
      plot(img, x, shelfY - h + 3, mix(c, 0xffffff, 0.45))
      x += 4 + Math.floor(r() * 3)
    }
  }
  // Posts and the striped awning with a scalloped edge.
  rect(img, x0, 0, 3, 60, HP.trunk)
  rect(img, x0, 0, 1, 60, mix(HP.trunk, 0xffffff, 0.15))
  rect(img, x0 + 2, 9, W - x0 - 2, 1, mix(HP.barBack, 0x000000, 0.3))
  for (let x = x0 - 2; x < W; x++) {
    const stripe = Math.floor((x - x0 + 2) / 6) % 2 === 0
    const c = stripe ? HP.awningA : HP.awningB
    const scallop = 9 + (Math.abs(((x - x0 + 2) % 6) - 2.5) < 2 ? 1 : 0)
    for (let y = 0; y <= scallop; y++) plot(img, x, y, y === scallop ? HP.awningShade : y < 2 ? mix(c, 0xffffff, 0.12) : c)
  }
  rect(img, x0 - 2, 0, W - x0 + 2, 1, HP.awningShade)
}

function palm(img: PixelImage): void {
  // Trunk: a gentle curve up the left edge, with rings.
  for (let y = 0; y < 150; y++) {
    const cx = 5 + Math.sin(y / 40) * 3 + (150 - y) * 0.02
    const w = 3 + y / 60
    for (let x = Math.round(cx - w / 2); x <= Math.round(cx + w / 2); x++) plot(img, x, y, y % 4 === 0 ? HP.trunkRing : x <= cx ? mix(HP.trunk, 0xffffff, 0.08) : HP.trunk)
  }
  const crown: Pt = [7, -2]
  const fronds: [Pt, Pt, number][] = [
    [[30, -6], [62, 6], 7],
    [[26, 4], [48, 20], 7],
    [[14, 10], [22, 30], 6],
    [[40, -10], [90, -2], 7],
    [[-2, 8], [-4, 26], 6],
  ]
  for (const [c, tip, len] of fronds) frond(img, crown, c, tip, len, HP.palm, 0.55, true)
  frond(img, crown, [34, 0], [70, 13], 5, HP.palmLit, 0.55, true)
}

function pot(img: PixelImage, cx: number, base: number, seed: number): void {
  plant(img, cx, base - 18, 11, HP.leaves, seed * 13, 34)
  poly(
    img,
    [
      [cx - 8, base - 12],
      [cx + 8, base - 12],
      [cx + 6, base],
      [cx - 6, base],
    ],
    HP.pot,
  )
  rect(img, cx - 9, base - 13, 18, 3, HP.potLit)
  rect(img, cx - 9, base - 10, 18, 1, mix(HP.pot, 0x000000, 0.2))
}

/** Palm-frond shadows cast across the floor and wall; `sway` bends them from their base. */
function palmShadows(img: PixelImage, sway: number): void {
  const mask = createImage(W, H)
  const sets: [Pt, Pt, Pt, number][] = [
    [[-8, 184], [18, 160], [60, 158], 6],
    [[-8, 150], [8, 166], [34, 184], 5],
    [[-6, 64], [14, 88], [22, 126], 5],
    [[328, 184], [302, 160], [262, 160], 6],
    [[328, 136], [314, 158], [300, 186], 5],
  ]
  for (const [base, c, tip, len] of sets) {
    const s = base[0] < 160 ? sway : -sway
    frond(mask, base, [c[0] + s * 0.5, c[1]], [tip[0] + s, tip[1] - Math.abs(s) * 0.3], len, 0x000000, 0.25, true)
  }
  tintMask(img, mask, HP.shadow, 0.3)
}

function patioAmbient(frame: number): PixelImage {
  const img = createImage(W, H)
  // Palm shadows sway: 0, 1, 2, 1, 0, -1, -2, -1 pixels at the tips.
  palmShadows(img, [0, 1, 2, 1, 0, -1, -2, -1][frame])
  // String lights twinkle: each bulb swells and fades on its own phase.
  for (const b of bulbs()) {
    const k = 0.5 + 0.5 * Math.cos(((frame - b.phase) / AMBIENT_FRAMES) * Math.PI * 2)
    glow(img, b.x - 0.5, b.y + 2, 5.5, 5, HP.bulb, 0.12 + 0.28 * k, 3)
    if (k > 0.6) plot(img, b.x, b.y + 1, HP.bulbCore, 0.8)
  }
  return img
}

// ---------------------------------------------------------------------------------------------
// Night Lounge: a dim cocktail lounge with a soft neon glow

const NL = {
  wall: 0x2a1e31,
  wallLit: 0x33263b,
  wallDark: 0x211828,
  rail: 0x4a3340,
  wainscot: 0x2e1c26,
  wainscotLit: 0x3d2632,
  velvet: 0x5a2540,
  velvetLit: 0x75345a,
  velvetDark: 0x401a2f,
  tuft: 0x2f1022,
  brassDark: 0x7a5d36,
  neon: 0x9ee6c4,
  neonCore: 0xe8fff5,
  neonCoral: 0xff8a78,
  neonLime: 0xc8f169,
  floor: 0x1a1820,
  floorLine: 0x24202b,
  deco: 0x3a3028,
  backlight: 0xd8954e,
  shelf: 0x3b2622,
  bottles: [0x6f9a52, 0xb07a3a, 0x9fb5aa, 0x8a3d3a, 0x5aa58c, 0xb59a5a],
  shadow: 0x0c0a12,
}

/** "Mahjitos" in a 9-row neon script: two ascender rows, five x-height rows, two descender rows. */
const NEON_GLYPHS: Record<string, readonly string[]> = {
  M: ['#.....#', '##...##', '#.#.#.#', '#..#..#', '#.....#', '#.....#', '#.....#', '.......', '.......'],
  a: ['....', '....', '.##.', '...#', '.###', '#..#', '.###', '....', '....'],
  h: ['#...', '#...', '#.#.', '##.#', '#..#', '#..#', '#..#', '....', '....'],
  j: ['..#', '...', '.##', '..#', '..#', '..#', '..#', '#.#', '.#.'],
  i: ['#', '.', '#', '#', '#', '#', '#', '.', '.'],
  t: ['.#.', '.#.', '###', '.#.', '.#.', '.#.', '..#', '...', '...'],
  o: ['....', '....', '.##.', '#..#', '#..#', '#..#', '.##.', '....', '....'],
  s: ['....', '....', '.###', '#...', '.##.', '...#', '###.', '....', '....'],
}

/** A little mojito glass with a lime wheel and a straw, in neon. */
const NEON_GLASS = ['....#..', '....#..', '#...#.#', '#...#.#', '#..#..#', '#.....#', '#.....#', '.#####.', '.......']

const SIGN = { x: 258, y: 5 }

/** Pixels of the neon tubes: [x, y, color] (letters in mint, the glass in coral with a lime straw). */
function neonPixels(): [number, number, Rgb][] {
  const out: [number, number, Rgb][] = []
  const word = 'Mahjitos'
  let x = SIGN.x
  NEON_GLASS.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      if (row[dx] !== '#') continue
      const straw = dx === 4 || (dy === 4 && dx === 3)
      out.push([x + dx, SIGN.y + dy, straw ? NL.neonLime : NL.neonCoral])
    }
  })
  x += NEON_GLASS[0].length + 3
  for (const ch of word) {
    const g = NEON_GLYPHS[ch]
    g.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) if (row[dx] === '#') out.push([x + dx, SIGN.y + dy, NL.neon])
    })
    x += g[0].length + 1
  }
  return out
}

function loungeRoom(): Room {
  const img = createImage(W, H)
  // Plum walls with soft vertical fluting, a brass picture rail and dark wainscoting.
  rect(img, 0, 0, W, 100, (x) => {
    const u = x % 8
    return u === 0 ? NL.wallDark : u === 1 ? NL.wallLit : NL.wall
  })
  rect(img, 0, 24, W, 1, NL.brassDark)
  rect(img, 0, 25, W, 1, NL.rail)
  rect(img, 0, 70, W, 30, NL.wainscot)
  rect(img, 0, 70, W, 1, NL.wainscotLit)
  for (let x = 4; x < W; x += 26) {
    rect(img, x, 74, 22, 22, NL.wainscotLit)
    rect(img, x + 1, 75, 20, 20, NL.wainscot)
  }

  // The back bar at the top left: shelves of bottles, softly backlit.
  backBar(img)

  // Dark floor with a faint art deco fan pattern.
  rect(img, 0, 100, W, H - 100, (x, y) => {
    const u = (x + 400) % 24
    const v = (y - 100) % 16
    const cx = u - 12
    const ry = 16 - v
    const d = Math.sqrt(cx * cx + ry * ry)
    if (Math.abs(d - 12) < 0.5 || (d < 12 && Math.abs(cx) < 0.5)) return NL.deco
    return v === 0 ? NL.floorLine : NL.floor
  })

  // Velvet booths along both sides.
  booth(img, -10, 1)
  booth(img, W - 22, -1)

  // The neon sign at the top right, glowing on the wall.
  const neon = neonPixels()
  glow(img, SIGN.x + 32, SIGN.y + 5, 46, 16, NL.neon, 0.16, 4)
  mute(img, 0.1, 0x2a1e31)
  vignette(img, NL.shadow, 0.7)
  for (const [x, y, c] of neon) {
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      plot(img, x + dx, y + dy, c, 0.28)
  }
  for (const [x, y, c] of neon) plot(img, x, y, mix(c, NL.neonCore, 0.45))
  return { img }
}

function backBar(img: PixelImage): void {
  const x1 = 92
  rect(img, 0, 0, x1, 23, 0x1d1419)
  glow(img, 44, 10, 56, 16, NL.backlight, 0.28)
  const r = rng(23)
  for (const shelfY of [9, 20]) {
    let x = 3
    while (x < x1 - 4) {
      const h = 4 + Math.floor(r() * 4)
      const c = NL.bottles[Math.floor(r() * NL.bottles.length)]
      rect(img, x, shelfY - h + 2, 3, h - 2, c)
      rect(img, x + 1, shelfY - h, 1, 2, c)
      plot(img, x, shelfY - h + 3, mix(c, 0xffffff, 0.35))
      x += 4 + Math.floor(r() * 3)
    }
    rect(img, 0, shelfY, x1, 2, NL.shelf)
    rect(img, 0, shelfY, x1, 1, NL.brassDark)
  }
  rect(img, x1, 0, 2, 25, NL.brassDark)
}

/** A tall tufted velvet booth back seen from the side of the table. */
function booth(img: PixelImage, x0: number, dir: 1 | -1): void {
  const w = 32
  const top = 30
  rrect(img, x0, top, w, 112, 8, NL.velvetDark)
  rrect(img, x0 + 1, top + 1, w - 2, 110, 7, (x, y) => {
    // Diamond tufting: buttons on a staggered grid, with soft pleats between them.
    const u = (x - x0 + 200) % 8
    const v = (y - top) % 10
    const row = Math.floor((y - top) / 10) % 2
    const bu = row ? (u + 4) % 8 : u
    if (bu === 4 && v === 5) return NL.tuft
    if (Math.abs(bu - 4) + Math.abs(v - 5) === 4) return NL.velvetDark
    return (dir === 1 ? x - x0 > w - 8 : x - x0 < 8) ? NL.velvetLit : NL.velvet
  })
  // Seat cushion at the bottom.
  rrect(img, x0 - 2, top + 104, w + 4, 16, 5, NL.velvetDark)
  rrect(img, x0 - 1, top + 104, w + 2, 12, 4, NL.velvet)
  rect(img, x0 - 1, top + 105, w + 2, 1, NL.velvetLit)
  rect(img, x0, top + 120, w, 10, NL.shadow, 0.5)
}

function loungeAmbient(frame: number): PixelImage {
  const img = createImage(W, H)
  // The neon breathes slowly: brightest at frame 0, softest at frame 4.
  const k = 0.5 + 0.5 * Math.cos((frame / AMBIENT_FRAMES) * Math.PI * 2)
  glow(img, SIGN.x + 32, SIGN.y + 5, 40, 13, NL.neon, 0.08 + 0.1 * k, 4)
  for (const [x, y, c] of neonPixels()) {
    plot(img, x, y, NL.neonCore, 0.15 + 0.3 * k)
    for (const [dx, dy] of [
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ])
      plot(img, x + dx, y + dy, c, 0.06 + 0.12 * k)
  }
  return img
}

// ---------------------------------------------------------------------------------------------
// Mount Rainier, seen from both new venues

interface PeakColors {
  /** The lit flank's snow, near the summit and lower down. */
  lit: Rgb
  snow: Rgb
  /** The shadowed flank's snow, near the summit and lower down. */
  shade: Rgb
  deep: Rgb
  rock: Rgb
}

/** Rock ribs running down the flanks: [x where they start, 3px below the summit; slope]. */
const RAINIER_RIBS = [
  [-4, -1.1],
  [3, 0.55],
  [9, 1.2],
] as const

/** The top edge of Mount Rainier at column x: a broad crown, steep upper flanks, long shoulders, Little Tahoma on the left. */
function rainierTop(x: number, cx: number, top: number, k: number): number {
  const d = (x + 0.5 - cx) / k
  const a = Math.abs(d)
  let y = a < 5 ? a * a * 0.06 : a < 22 ? 1.5 + (a - 5) * 0.3 : 6.6 + (a - 22) * 0.17
  if (d < -20 && d > -36) y = Math.min(y, 5.2 + Math.abs(d + 28) * 0.55)
  return top + y * k
}

/**
 * Mount Rainier, down to row `bottom`, scaled by `k`. One flank catches the light (`litLeft` says
 * which), rock ribs streak the snow, and the base fades into `haze`.
 */
function rainier(img: PixelImage, cx: number, top: number, bottom: number, k: number, c: PeakColors, litLeft: boolean, haze: Rgb): void {
  for (let x = 0; x < W; x++) {
    const edge = rainierTop(x, cx, top, k)
    for (let y = Math.max(0, Math.floor(edge)); y < bottom; y++) {
      if (y + 0.5 < edge) continue
      const d = (x + 0.5 - cx) / k
      const depth = (y + 0.5 - top) / k
      // The summit ridge leans toward the shadowed side as it comes down; dither across it.
      const ridge = (litLeft ? 0.3 : -0.3) * depth
      const side = (litLeft ? ridge - d : d - ridge) + (bayer(x, y) - 0.5) * 2.5
      let col = side > 0 ? (depth < 4 ? c.lit : c.snow) : depth < 5 ? c.shade : c.deep
      if (side > 0 && depth >= 3 && depth < 5 && bayer(x, y) > 0.5) col = c.lit
      for (const [r0, slope] of RAINIER_RIBS)
        if (depth > 4 && Math.abs(d - (r0 + slope * (depth - 3))) < 0.5 && bayer(x, y) < 0.8) col = mix(col, c.rock, 0.4)
      const hz = Math.max(0, Math.min(1, (depth - 5) / 8))
      col = mix(col, haze, (step(hz * 3, x, y, 0.6) / 3) * 0.55)
      plot(img, x, y, col)
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Rainier Lodge: a timber lodge at dusk, Mount Rainier framed in the big windows

const RL = {
  sky: [0x30355f, 0x433f6c, 0x5e4a74, 0x82587a, 0xa6687c, 0xc27e7e],
  peak: { lit: 0xffe2d2, snow: 0xf0cfca, shade: 0xa9add2, deep: 0x8a8fb8, rock: 0x55506c } as PeakColors,
  ridgeFar: 0x4b4d72,
  ridge: 0x33374f,
  fir: 0x1d2335,
  log: 0x8c5a34,
  logLit: 0xa66e40,
  logDark: 0x6a4226,
  logSeam: 0x3e2414,
  beam: 0x4e2e1a,
  beamLit: 0x6e4428,
  frame: 0x5e3a20,
  frameLit: 0x80542f,
  frameShade: 0x3e2614,
  stones: [0x7c7470, 0x8c837c, 0x6a625e, 0x968c84, 0x5e5654],
  mortar: 0x3e3634,
  fire: 0xff7f32,
  fireLit: 0xffbf5a,
  fireCore: 0xfff0b4,
  firewood: 0x3a2014,
  planks: [0x5c3a24, 0x643f27, 0x553522, 0x603d26],
  seam: 0x382214,
  rugBase: 0x2e2826,
  rugRed: 0xa03c30,
  rugCream: 0xd8c6a2,
  rugTeal: 0x3c6e6a,
  rugGold: 0xc8943c,
  plaidRed: 0xa0302a,
  plaidMid: 0x6a2222,
  plaidDark: 0x2e1616,
  iron: 0x26201f,
  lanternGlass: 0xffd98e,
  warm: 0xffc47a,
  shadow: 0x1a1220,
}

/** The big windows: glass between timber posts, under the ceiling beam, with two mullions. */
const RL_GLASS = { x0: 25, x1: 299, y0: 3, y1: 64 } as const
const RL_MULLIONS = [100, 222]
/** The mountain sits right of center, clear of the far player's seat card. */
const RL_RAINIER = { x: 176, top: 3 }
/** The middle of the fire's base, in the stone fireplace at the left. */
const RL_FIRE = { x: 10, y: 93 }
const RL_LANTERN = { x: 311, y: 76 }

function lodgeIsPane(x: number, y: number): boolean {
  const g = RL_GLASS
  return x >= g.x0 && x < g.x1 && y >= g.y0 && y < g.y1 && !RL_MULLIONS.some((m) => x >= m && x < m + 4)
}

function lodgeOutside(): PixelImage {
  const out = createImage(W, H)
  rect(out, 0, 0, W, RL_GLASS.y1, vgrad(2, 19, RL.sky))
  rainier(out, RL_RAINIER.x, RL_RAINIER.top, 30, 1, RL.peak, false, RL.sky[4])
  // Foothills in the dusk haze, a ridge of firs, and near firs at the windows' corners.
  for (let x = 0; x < W; x++) {
    // The foothills dip below the mountain, so all of it that clears the table shows.
    const dip = Math.max(0, 1 - Math.abs(x - RL_RAINIER.x) / 60) * 3
    const far = 13 + dip + 1.2 * Math.sin(x / 21) + 0.8 * Math.sin(x / 7.3 + 2)
    rect(out, x, Math.round(far), 1, RL_GLASS.y1, RL.ridgeFar)
  }
  rect(out, 0, 12, W, 52, RL.sky[4], 0.18)
  const r = rng(7)
  for (let x = 18; x < W; x += 3 + Math.floor(r() * 5)) {
    const nearPeak = Math.abs(x - RL_RAINIER.x) < 56
    fir(out, x, 13 + Math.floor(r() * 5) + (nearPeak ? 5 : 0), 60, 3 + r() * 2, RL.ridge, x + 7)
  }
  rect(out, 0, 24, W, 40, RL.ridge)
  for (const x of [27, 33, 41, 49, 58, 70, 248, 259, 268, 277, 286, 295]) fir(out, x + Math.floor(r() * 3), 5 + Math.floor(r() * 6), 60, 5 + r() * 2, RL.fir, x + 77)
  return out
}

function lodgeRoom(): Room {
  const img = createImage(W, H)
  const glass = new Uint8Array(W * H)
  // Log walls: round logs stacked 7px apart, each lit on top with a dark seam under it.
  rect(img, 0, 0, W, 100, (x, y) => {
    const v = (y + 2) % 7
    if (v === 0) return RL.logSeam
    if (v === 1) return RL.logLit
    if (v >= 5) return RL.logDark
    const log = Math.floor((y + 2) / 7)
    return v === 3 && (x * 3 + log * 17) % 23 < 3 ? mix(RL.log, RL.logDark, 0.5) : RL.log
  })

  // The windows, Rainier in the middle pane.
  const out = lodgeOutside()
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (lodgeIsPane(x, y)) {
        plot(img, x, y, colorAt(out, x, y))
        glass[y * W + x] = 1
      }
  for (let y = RL_GLASS.y0; y < RL_GLASS.y1; y++)
    for (let x = 0; x < W; x++) if (lodgeIsPane(x, y) && (x + y * 2) % 61 < 4) plot(img, x, y, 0xb0a8c8, 0.07)
  const post = (x0: number, w: number) => {
    const y0 = RL_GLASS.y0 - 1
    const h = RL_GLASS.y1 - y0
    rect(img, x0, y0, w, h, RL.frame)
    rect(img, x0, y0, 1, h, RL.frameLit)
    rect(img, x0 + w - 1, y0, 1, h, RL.frameShade)
  }
  post(RL_GLASS.x0 - 3, 3)
  post(RL_GLASS.x1, 3)
  for (const m of RL_MULLIONS) post(m, 4)
  const sillX = RL_GLASS.x0 - 4
  const sillW = RL_GLASS.x1 - RL_GLASS.x0 + 8
  rect(img, sillX, RL_GLASS.y1, sillW, 4, RL.frame)
  rect(img, sillX, RL_GLASS.y1, sillW, 1, RL.frameLit)
  rect(img, sillX, RL_GLASS.y1 + 4, sillW, 1, RL.frameShade)
  // The ceiling beam.
  rect(img, 0, 0, W, 3, RL.beam)
  rect(img, 0, 1, W, 1, RL.beamLit)
  rect(img, 0, 2, W, 1, mix(RL.beam, 0x000000, 0.35))

  // Wide floorboards, a log baseboard and a striped wool rug under the table.
  planks(img, 100, H, RL.planks, RL.seam, 9)
  rect(img, 0, 96, W, 4, RL.logDark)
  rect(img, 0, 96, W, 1, RL.log)
  lodgeRug(img)

  // The stone fireplace, the lantern and the armchair stand in front of the walls.
  const fg = createImage(W, H)
  chimney(fg)
  lantern(fg)
  armchair(fg)
  over(img, fg)
  for (let i = 0; i < W * H; i++) if (fg.data[i * 4 + 3]) glass[i] = 0

  mute(img, 0.1, 0x3a2a40)
  vignette(img, RL.shadow, 0.68)

  // The fire and the lantern light the room, kept after the vignette so the corners stay warm.
  glow(img, RL_FIRE.x, RL_FIRE.y - 8, 46, 40, RL.warm, 0.24)
  glow(img, RL_FIRE.x + 8, 104, 34, 10, RL.warm, 0.16)
  glow(img, RL_LANTERN.x, RL_LANTERN.y, 20, 20, RL.warm, 0.22)
  rect(img, RL_LANTERN.x - 2, RL_LANTERN.y - 2, 4, 5, RL.lanternGlass)
  rect(img, RL_LANTERN.x - 1, RL_LANTERN.y, 2, 2, 0xfff4d0)
  // The ember bed under the logs.
  for (let x = RL_FIRE.x - 6; x <= RL_FIRE.x + 6; x++) {
    plot(img, x, RL_FIRE.y + 1, bayer(x, 0) > 0.4 ? RL.fire : RL.fireLit)
    plot(img, x, RL_FIRE.y + 2, bayer(x, 1) > 0.6 ? 0xb8401c : RL.fire)
  }
  return { img, glass }
}

/** A stone chimney up the left wall, with a timber mantel and an arched firebox. */
function chimney(img: PixelImage): void {
  const x1 = 22
  const stones = createImage(W, H)
  rect(stones, 0, 0, x1, 100, RL.mortar)
  const r = rng(53)
  for (let y = 0; y < 100; ) {
    const h = 4 + Math.floor(r() * 3)
    for (let x = -Math.floor(r() * 5); x < x1; ) {
      const w = 5 + Math.floor(r() * 5)
      const c = RL.stones[Math.floor(r() * RL.stones.length)]
      rrect(stones, x + 0.5, y + 0.5, w - 1, h - 1, 1.6, c)
      rect(stones, x + 1.5, y + 0.5, w - 3, 1, mix(c, 0xffffff, 0.14))
      x += w
    }
    y += h
  }
  for (let y = 0; y < 100; y++) for (let x = 0; x < x1; x++) plot(img, x, y, colorAt(stones, x, y))
  rect(img, x1, 0, 1, 96, mix(RL.mortar, 0x000000, 0.3))
  // The mantel.
  rect(img, 0, 64, x1 + 3, 4, RL.beam)
  rect(img, 0, 64, x1 + 3, 1, RL.beamLit)
  rect(img, 0, 68, x1 + 3, 1, mix(RL.beam, 0x000000, 0.4))
  // The firebox: an arched opening, sooty inside, with two logs on the grate.
  area(
    img,
    3,
    72,
    18,
    96,
    (px, py) => py > 78 || ((px - 10.5) / 7.5) ** 2 + ((py - 79) / 6) ** 2 <= 1,
    vgrad(72, 96, [0x0d0908, 0x171010, 0x261812]),
  )
  rect(img, RL_FIRE.x - 6, RL_FIRE.y - 1, 12, 2, RL.firewood)
  rect(img, RL_FIRE.x - 5, RL_FIRE.y - 3, 10, 2, mix(RL.firewood, 0x6a4226, 0.4))
  plot(img, RL_FIRE.x + 6, RL_FIRE.y - 1, 0x8a5a34)
  plot(img, RL_FIRE.x - 6, RL_FIRE.y - 3, 0x8a5a34)
  // The hearth slab.
  rect(img, 0, 96, x1 + 4, 4, RL.stones[3])
  rect(img, 0, 96, x1 + 4, 1, mix(RL.stones[3], 0xffffff, 0.2))
  rect(img, 0, 99, x1 + 4, 1, RL.mortar)
}

/** An iron lantern on a bracket, on the right-hand wall (its glass is lit after the vignette). */
function lantern(img: PixelImage): void {
  const { x, y } = RL_LANTERN
  rect(img, x + 3, y - 8, 6, 1, RL.iron)
  rect(img, x + 8, y - 9, 2, 4, RL.iron)
  rect(img, x, y - 7, 1, 3, RL.iron)
  poly(
    img,
    [
      [x - 3, y - 3],
      [x + 3, y - 3],
      [x + 1, y - 5],
      [x - 1, y - 5],
    ],
    RL.iron,
  )
  rect(img, x - 3, y - 3, 6, 7, RL.iron)
  rect(img, x - 4, y + 4, 8, 1, RL.iron)
}

/** A buffalo-plaid armchair's side, peeking out on the right. */
function armchair(img: PixelImage): void {
  const x0 = 300
  const y0 = 112
  rrect(img, x0, y0, 30, 54, 5, (x, y) => {
    const a = Math.floor((x - x0) / 3) % 2
    const b = Math.floor((y - y0) / 3) % 2
    return a && b ? RL.plaidDark : a || b ? RL.plaidMid : RL.plaidRed
  })
  rrect(img, x0, y0, 30, 6, 3, (x) => (Math.floor((x - x0) / 3) % 2 ? RL.plaidMid : mix(RL.plaidRed, 0xffffff, 0.12)))
  rect(img, x0 + 2, y0 + 6, 28, 1, RL.plaidDark)
  rect(img, x0 + 5, y0 + 54, 2, 6, RL.logDark)
  rect(img, x0 + 5, y0 + 54, 1, 6, RL.log)
  rect(img, x0 + 2, y0 + 60, 20, 2, 0x000000, 0.25)
}

/** A striped wool camp blanket of a rug: red, gold and teal bands of stepped diamonds round a charcoal field. */
function lodgeRug(img: PixelImage): void {
  const x0 = 8
  const y0 = 110
  const x1 = 312
  const y1 = 176
  rect(img, x0, y0, x1 - x0, y1 - y0, (x, y) => {
    const dx = Math.min(x - x0, x1 - 1 - x)
    const dy = Math.min(y - y0, y1 - 1 - y)
    const e = Math.min(dx, dy)
    const along = dy <= dx ? x : y
    if (e === 0) return RL.rugCream
    if (e <= 2) return RL.rugRed
    if (e === 3 || e === 9) return RL.rugGold
    if (e <= 8) {
      const u = ((along + 400) % 10) - 5
      const m = Math.abs(u) + Math.abs(e - 6)
      return m === 0 ? RL.rugRed : m <= 2 ? RL.rugCream : RL.rugTeal
    }
    const u = (x - 160 + 400) % 16
    return u === Math.abs(((y - y0) % 16) - 8) ? mix(RL.rugBase, RL.rugRed, 0.35) : RL.rugBase
  })
  for (let x = x0 + 1; x < x1 - 1; x += 2) rect(img, x, y1, 1, 2, RL.rugCream)
}

/** Flames licking up from the logs; each tongue rises and leans on its own beat. */
function flames(img: PixelImage, frame: number): void {
  const tongues = [
    [6, 8, 0],
    [9, 12, 3],
    [12, 10, 6],
    [15, 6, 2],
  ] as const
  const grow = [0, 1, 2, 1, -1, 0, 2, -1]
  const lean = [0, 0, 1, 1, 0, -1, -1, 0]
  for (const [tx, th, ph] of tongues) {
    const f = (frame + ph) % AMBIENT_FRAMES
    const h = th + grow[f]
    for (let i = 0; i < h; i++) {
      const t = i / h
      const w = 2.1 * (1 - t) ** 0.8 + 0.25
      const cx = tx + lean[f] * t * 1.5
      const c = t < 0.3 ? RL.fireCore : t < 0.62 ? RL.fireLit : RL.fire
      for (let x = Math.round(cx - w); x <= Math.round(cx + w - 0.5); x++) plot(img, x, RL_FIRE.y - 2 - i, c, t > 0.85 ? 0.6 : 1)
    }
  }
}

function lodgeAmbient(room: Room, frame: number): PixelImage {
  const img = createImage(W, H)
  const glass = room.glass!
  const onGlass = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && glass[y * W + x] === 1
  // Snow drifting down past the windows: 2px a frame, repeating every 16px, each flake swaying.
  const sway = [0, 1, 1, 1, 0, -1, -1, -1]
  const r = rng(131)
  for (let i = 0; i < 70; i++) {
    const x0 = Math.floor(r() * W)
    const y0 = Math.floor(r() * 16)
    const big = r() < 0.3
    const x = x0 + sway[(frame + Math.floor(r() * 8)) % AMBIENT_FRAMES]
    for (let rep = 0; rep < 5; rep++) {
      const y = ((y0 + frame * 2) % 16) + rep * 16 + RL_GLASS.y0
      if (!onGlass(x, y)) continue
      plot(img, x, y, 0xf6f2ff, big ? 0.8 : 0.5)
      if (big && onGlass(x + 1, y)) plot(img, x + 1, y, 0xf6f2ff, 0.35)
    }
  }
  // Firelight flickers on the stone and the floor.
  const k = [1, 0.8, 0.95, 0.72, 0.9, 1, 0.78, 0.9][frame]
  glow(img, RL_FIRE.x, RL_FIRE.y - 10, 36, 32, RL.warm, 0.14 * k, 3)
  flames(img, frame)
  return img
}

// ---------------------------------------------------------------------------------------------
// Space Needle: the revolving restaurant at night, high over Seattle

const SN = {
  sky: [0x0d1230, 0x131a3c, 0x1b2148, 0x262a56, 0x36305e, 0x4a3a66],
  star: 0xdce4ff,
  moon: 0xf2ead2,
  moonShade: 0xc9c1aa,
  peak: { lit: 0xe6eaf8, snow: 0xc4cbe4, shade: 0x8089b0, deep: 0x6a7399, rock: 0x434868 } as PeakColors,
  hills: 0x151730,
  water: [0x1b2850, 0x142046, 0x0f183a, 0x0c1430],
  ground: 0x14132a,
  lights: [0xffd27a, 0xfff0cc, 0xffb05a, 0xc4e2ff],
  ceiling: 0x17151f,
  ceilingLit: 0x24212f,
  downlight: 0xffe0a0,
  frame: 0x9a9eaa,
  frameLit: 0xd2d6e0,
  frameShade: 0x575b68,
  sill: 0x221e2a,
  ring: 0x191726,
  carpet: 0x1c3034,
  carpetDark: 0x172629,
  starburst: 0x8e7440,
  brass: 0xc9a050,
  brassDark: 0x846628,
  shell: 0xe8e3d8,
  shellShade: 0xaea89c,
  cushion: 0xd2562c,
  leaf: 0x2e5a3a,
  leafEdge: 0xb8b45a,
  shadow: 0x06060e,
}

const SN_GLASS = { y0: 3, y1: 92 } as const
/** Slim aluminum mullions, 2px wide. */
const SN_MULLIONS = [6, 52, 98, 144, 190, 236, 282]
/** The far shore and the hills sit on this row; the city and the bay are below it. */
const SN_HORIZON = 12
const SN_RAINIER = { x: 210, top: 3 }
const SN_MOON = { x: 120, y: 6 }
/** A starburst chandelier hanging in front of the glass, right of the mountain. */
const SPUTNIK = { x: 276, y: 8 }

function needleIsPane(x: number, y: number): boolean {
  return y >= SN_GLASS.y0 && y < SN_GLASS.y1 && !SN_MULLIONS.some((m) => x >= m && x < m + 2)
}

/** Elliott Bay fills the lower left of the view, down to the waterfront; the rest is city. */
function needleIsBay(x: number, y: number): boolean {
  return y > SN_HORIZON && y < 74 + x * 0.1 && x < 150 - (y - SN_HORIZON) * 1.4
}

function needleOutside(): PixelImage {
  const out = createImage(W, H)
  rect(out, 0, 0, W, SN_HORIZON + 1, vgrad(3, SN_HORIZON + 1, SN.sky))
  for (const [x, y, a] of [
    [24, 5, 0.6],
    [36, 9, 0.35],
    [82, 6, 0.5],
    [104, 4, 0.4],
    [158, 8, 0.35],
    [168, 4, 0.55],
    [256, 5, 0.45],
    [298, 9, 0.3],
    [310, 4, 0.5],
  ] as const)
    plot(out, x, y, SN.star, a)
  glow(out, SN_MOON.x, SN_MOON.y, 9, 7, SN.moon, 0.2, 3)
  ellipse(out, SN_MOON.x, SN_MOON.y, 2.6, 2.6, SN.moon)
  plot(out, SN_MOON.x, SN_MOON.y - 1, SN.moonShade)
  plot(out, SN_MOON.x + 1, SN_MOON.y + 1, SN.moonShade)
  rainier(out, SN_RAINIER.x, SN_RAINIER.top, SN_HORIZON + 2, 1, SN.peak, true, SN.sky[5])
  // Low hills on the far side; below them, the dark bay and the city.
  for (let x = 0; x < W; x++) {
    const top = SN_HORIZON - 0.3 + 0.7 * Math.sin(x / 17) + 0.4 * Math.sin(x / 5.3 + 1)
    rect(out, x, Math.round(top), 1, SN_HORIZON + 2 - Math.round(top), SN.hills)
  }
  rect(out, 0, SN_HORIZON + 1, W, SN_GLASS.y1, (x, y) =>
    needleIsBay(x, y) ? vgrad(SN_HORIZON + 1, 70, SN.water)(x, y) : y < SN_HORIZON + 3 ? SN.hills : SN.ground,
  )
  // The city's own glow, low over the rooftops.
  glow(out, 300, 60, 60, 40, 0xffb05a, 0.1, 3)
  glow(out, 10, 86, 40, 14, 0xffb05a, 0.08, 3)
  return out
}

interface CityLight {
  x: number
  y: number
  c: Rgb
  /** Brightest alpha. */
  b: number
  /** The frame this light comes into view on. */
  phase: number
  /** Length of its shimmering reflection on the water, if any. */
  streak: number
}

let cityLights: CityLight[] | null = null

/**
 * The lights of the city and the bay, which drift past as the restaurant turns. Each light slides
 * a pixel a frame for one 8-frame life, fading in and out, so the loop never jumps back.
 */
function needleLights(): CityLight[] {
  if (cityLights) return cityLights
  const out: CityLight[] = []
  const r = rng(404)
  const pick = () => SN.lights[Math.floor(r() * SN.lights.length)]
  const add = (x: number, y: number, b: number, streak = 0, c = pick()) => out.push({ x, y, c, b, phase: Math.floor(r() * 8), streak })
  // The far shore and the city along the horizon: sparse across the bay, dense on the city side.
  for (const y of [SN_HORIZON, SN_HORIZON + 1])
    for (let x = 0; x < W + 8; x += 1 + Math.floor(r() * 3)) {
      const dense = x > 140 ? 0.8 : 0.4
      if (r() < dense) add(x, y, 0.45 + r() * 0.5, x < 150 && y === SN_HORIZON + 1 ? 3 + Math.floor(r() * 8) : 0)
    }
  // Glints on the bay, and a ferry's lights.
  for (let i = 0; i < 260; i++) {
    const x = Math.floor(r() * (W + 8))
    const y = SN_HORIZON + 2 + Math.floor(r() * 70)
    if (needleIsBay(x, y)) add(x, y, 0.2 + r() * 0.3, 0, r() < 0.6 ? 0x9fb6e0 : SN.lights[0])
  }
  // City streets below, in rows that open up toward the window.
  let y = SN_HORIZON + 2
  let gap = 1.5
  while (y < SN_GLASS.y1) {
    const street = r() < 0.4
    for (let x = Math.floor(r() * 3); x < W + 8; x += Math.max(1, Math.round(gap * (0.6 + r() * 0.9)))) {
      if (needleIsBay(x, y) || r() < 0.2) continue
      add(x, y, (street ? 0.7 : 0.45) + r() * 0.3)
    }
    y += Math.max(1, Math.round(gap))
    gap = Math.min(5, gap * 1.1)
  }
  // Windows and porch lights scattered between the streets.
  for (let i = 0; i < 1400; i++) {
    const x = Math.floor(r() * (W + 8))
    const ly = SN_HORIZON + 3 + Math.floor(r() * (SN_GLASS.y1 - SN_HORIZON - 3))
    if (!needleIsBay(x, ly)) add(x, ly, 0.25 + r() * 0.35)
  }
  // The waterfront along the bay's near shore: piers and the road beside them, bright and close.
  for (let wy = 76; wy < SN_GLASS.y1; wy += 3)
    for (let x = Math.floor(r() * 2); x < 90; x += 2 + Math.floor(r() * 2)) if (!needleIsBay(x, wy) && r() < 0.75) add(x, wy, 0.55 + r() * 0.4)
  cityLights = out
  return out
}

/** How bright a light is through its 8-frame life. */
const LIGHT_LIFE = [0.25, 0.6, 0.9, 1, 1, 0.9, 0.6, 0.25]

function needleRoom(): Room {
  const img = createImage(W, H)
  rect(img, 0, 0, W, SN_GLASS.y1, SN.ceiling)
  const out = needleOutside()
  for (let y = SN_GLASS.y0; y < SN_GLASS.y1; y++) for (let x = 0; x < W; x++) if (needleIsPane(x, y)) plot(img, x, y, colorAt(out, x, y))
  // The glass leans out a little; a faint reflection of the room's lights lies on it.
  for (let y = SN_GLASS.y0; y < SN_GLASS.y1; y++)
    for (let x = 0; x < W; x++) if (needleIsPane(x, y) && (x * 2 + y) % 47 < 3) plot(img, x, y, 0xb0a0c8, 0.05)
  for (const m of SN_MULLIONS) {
    rect(img, m, SN_GLASS.y0, 1, SN_GLASS.y1 - SN_GLASS.y0, SN.frameLit)
    rect(img, m + 1, SN_GLASS.y0, 1, SN_GLASS.y1 - SN_GLASS.y0, SN.frameShade)
  }
  // The ceiling: dark, with a ring of small warm downlights, over the window head.
  rect(img, 0, 0, W, 2, SN.ceiling)
  rect(img, 0, 1, W, 1, SN.ceilingLit)
  rect(img, 0, 2, W, 1, SN.frame)
  rect(img, 0, 2, W, 1, SN.frameLit, 0.5)
  for (let x = 20; x < W; x += 40) rect(img, x, 0, 2, 1, SN.downlight)
  // The sill, the narrow fixed ledge by the windows, the brass seam, and the turning floor's carpet.
  rect(img, 0, SN_GLASS.y1, W, 1, SN.frameLit)
  rect(img, 0, SN_GLASS.y1 + 1, W, 4, SN.sill)
  rect(img, 0, SN_GLASS.y1 + 5, W, 6, SN.ring)
  rect(img, 0, SN_GLASS.y1 + 11, W, 1, SN.brassDark)
  rect(img, 0, SN_GLASS.y1 + 12, W, H, (x, y) => {
    // Little gold starbursts on a deep teal carpet, in staggered rows.
    const row = Math.floor((y - SN_GLASS.y1 - 12) / 12)
    const u = ((x + (row % 2) * 8 + 400) % 16) - 8
    const v = ((y - SN_GLASS.y1 - 12) % 12) - 6
    const au = Math.abs(u)
    const av = Math.abs(v)
    if ((au <= 2 && v === 0) || (av <= 2 && u === 0) || (au === 1 && av === 1)) return au + av === 0 ? mix(SN.starburst, 0xffffff, 0.2) : SN.starburst
    return (x + y) % 2 && av === 6 ? SN.carpetDark : SN.carpet
  })

  const fg = createImage(W, H)
  sputnik(fg)
  tulipChair(fg, 314, 130)
  snakePlant(fg, 9, 134)
  over(img, fg)

  mute(img, 0.08, 0x1a1a3a)
  vignette(img, SN.shadow, 0.66)
  for (let x = 20; x < W; x += 40) glow(img, x + 1, 1, 7, 4, SN.downlight, 0.3, 3)
  glow(img, SPUTNIK.x, SPUTNIK.y, 16, 14, SN.downlight, 0.22, 3)
  for (const [bx, by] of sputnikBulbs()) plot(img, bx, by, 0xfff6dc)
  return { img }
}

/** Where the chandelier's bulbs sit, at the ends of its spokes. */
function sputnikBulbs(): Pt[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 + 0.2
    const l = i % 2 ? 5 : 6.5
    return [Math.round(SPUTNIK.x + Math.cos(a) * l), Math.round(SPUTNIK.y + Math.sin(a) * l * 0.8)] as const
  })
}

/** A 1960s starburst chandelier: a brass ball on a rod, with spokes tipped in little bulbs. */
function sputnik(img: PixelImage): void {
  const { x, y } = SPUTNIK
  rect(img, x, 0, 1, y - 1, SN.brassDark)
  for (const [bx, by] of sputnikBulbs()) line(img, x, y, bx, by, SN.brassDark)
  ellipse(img, x + 0.5, y + 0.5, 2, 2, SN.brass)
  plot(img, x, y, mix(SN.brass, 0xffffff, 0.4))
}

/** A white tulip chair with an orange cushion, on its one stem. */
function tulipChair(img: PixelImage, cx: number, seatY: number): void {
  ellipse(img, cx + 4, seatY + 17, 9, 2, 0x000000, 0.3)
  rect(img, cx - 1, seatY + 1, 3, 15, SN.shellShade)
  ellipse(img, cx, seatY + 16, 7, 2, SN.shell)
  ellipse(img, cx, seatY - 10, 10, 14, SN.shellShade)
  ellipse(img, cx - 1, seatY - 11, 9, 13, SN.shell)
  rrect(img, cx - 9, seatY - 3, 18, 4, 2, SN.cushion)
  rect(img, cx - 8, seatY - 3, 16, 1, mix(SN.cushion, 0xffffff, 0.25))
}

/** A snake plant in a white planter on brass hairpin legs. */
function snakePlant(img: PixelImage, cx: number, base: number): void {
  for (const [dx, h, lean] of [
    [-3, 22, -0.12],
    [-1, 30, -0.04],
    [1, 26, 0.06],
    [3, 19, 0.16],
    [0, 16, 0.0],
  ] as const) {
    for (let i = 0; i < h; i++) {
      const x = cx + dx + lean * i
      const w = i > h - 4 ? 0 : 1
      plot(img, Math.round(x - w), base - 12 - i, SN.leafEdge)
      if (w) plot(img, Math.round(x), base - 12 - i, SN.leaf)
    }
  }
  rect(img, cx - 5, base - 13, 11, 9, SN.shell)
  rect(img, cx + 3, base - 13, 3, 9, SN.shellShade)
  rect(img, cx - 5, base - 13, 11, 1, 0xffffff)
  line(img, cx - 4, base - 4, cx - 5, base + 4, SN.brass)
  line(img, cx + 4, base - 4, cx + 5, base + 4, SN.brassDark)
}

/** Whether the space-age table's top hides this pixel of the room. */
function behindSpaceTable(x: number, y: number): boolean {
  return x >= SURFACE.x - 8 && x < SURFACE.x + SURFACE.w + 8 && y >= SURFACE.y - 6
}

function needleAmbient(frame: number): PixelImage {
  const img = createImage(W, H)
  // The view turns slowly past the windows: every light slides left a pixel a frame. Lights the
  // table hides aren't drawn.
  for (const l of needleLights()) {
    const age = (frame - l.phase + AMBIENT_FRAMES) % AMBIENT_FRAMES
    const x = l.x - age
    const a = l.b * LIGHT_LIFE[age]
    if (!needleIsPane(x, l.y) || behindSpaceTable(x, l.y)) continue
    plot(img, x, l.y, l.c, a)
    for (let k = 1; k <= l.streak; k++) if (k % 2 && needleIsPane(x, l.y + k) && !behindSpaceTable(x, l.y + k)) plot(img, x, l.y + k, l.c, a * 0.35 * (1 - k / (l.streak + 1)))
  }
  return img
}

// ---------------------------------------------------------------------------------------------
// Tables

/**
 * Felt that's flat in the middle and a step or two darker in a soft band along its edges (with
 * rounded corners), so the play area reads as lit without any pattern under the tiles.
 */
function feltPaint(x0: number, y0: number, w: number, h: number, tones: readonly Rgb[], band = 14): (x: number, y: number) => Rgb {
  const R = 16
  return (x, y) => {
    const ex = Math.min(x - x0, x0 + w - 1 - x)
    const ey = Math.min(y - y0, y0 + h - 1 - y)
    const e = R - Math.hypot(Math.max(0, R - ex), Math.max(0, R - ey))
    const s = Math.max(0, 1 - e / band) * (tones.length - 1)
    return tones[Math.min(tones.length - 1, step(s, x, y, 0.35))]
  }
}

/** Shadow of the table on the floor, so it sits in the room. */
function tableShadow(img: PixelImage, x: number, y: number, w: number, h: number, r: number): void {
  rrect(img, x - 2, y + 2, w + 4, h + 4, r + 2, 0x000000, 0.22)
  rrect(img, x - 1, y + 1, w + 2, h + 2, r + 1, 0x000000, 0.2)
}

/** A 5x7 capital font for the mat's lettering (drawn at twice the venue's pixel detail). */
const MAT_FONT: Record<string, readonly string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  ',': ['..', '..', '..', '..', '.#', '.#', '#.'],
  "'": ['#', '#', '.', '.', '.', '.', '.'],
  ' ': ['...', '...', '...', '...', '...', '...', '...'],
}

/**
 * Writes a line of mat lettering centered on (cx, cy) along one side: 0 reads left to right
 * (bottom edge), 180 upside down (top), 90 top to bottom (left), 270 bottom to top (right). For
 * the side lines, cx is the column and cy the center; for the top and bottom, cy is the top row.
 * Each letter has a 1px drop shadow toward its own bottom-right.
 */
function matText(img: PixelImage, text: string, cx: number, cy: number, turn: 0 | 90 | 180 | 270, c: Rgb, shadow: Rgb): void {
  const glyphs = [...text].map((ch) => MAT_FONT[ch] ?? MAT_FONT[' '])
  const starts: number[] = []
  let len = -1
  for (const g of glyphs) {
    starts.push(len + 1)
    len += g[0].length + 1
  }
  const H = 6
  const put = (u: number, v: number, col: Rgb) => {
    // (u, v) in the line's own frame: u along the line, v down from its top.
    if (turn === 0) plot(img, Math.round(cx - len / 2) + u, cy + v, col)
    else if (turn === 180) plot(img, Math.round(cx + len / 2) - u, cy + H - v, col)
    else if (turn === 90) plot(img, cx + H - v, Math.round(cy - len / 2) + u, col)
    else plot(img, cx + v, Math.round(cy + len / 2) - u, col)
  }
  for (const pass of [shadow, c])
    glyphs.forEach((g, i) =>
      g.forEach((row, v) =>
        [...row].forEach((on, du) => {
          if (on !== '#') return
          if (pass === shadow) put(starts[i] + du + 1, v + 1, shadow)
          else put(starts[i] + du, v, c)
        }),
      ),
    )
}

/** The lettering layer is drawn at twice the venue's resolution, so it shows at half its pixel size. */
export const LETTERING_SCALE = 2

/** Whether a venue's table has lettering (only the Home Game's mat). */
export function venueHasLettering(id: VenueId): boolean {
  return id === 'home-game'
}

/**
 * The Home Game mat's lettering: a line along each side facing that side's player, in a 5x7 font
 * at twice the venue's pixel detail so it reads clearly. Transparent elsewhere; other venues have none.
 */
export function venueLettering(id: VenueId): PixelImage | null {
  check(id)
  if (!venueHasLettering(id)) return null
  const k = LETTERING_SCALE
  const img = createImage(W * k, H * k)
  const t = HOME_TABLE
  const { x, y, w, h } = SURFACE
  const cx = HATCH_CENTER.x * k
  const cy = HATCH_CENTER.y * k
  matText(img, 'MAHJ, MINT AND MISCHIEF', cx, (y + h) * k - 15, 0, t.letter, t.letterShadow)
  matText(img, 'MUDDLE THROUGH', cx, y * k + 7, 180, t.letter, t.letterShadow)
  matText(img, 'ONE MORE ROUND', x * k + 7, cy, 90, t.letter, t.letterShadow)
  matText(img, 'PASS THE LIMES', (x + w) * k - 15, cy, 270, t.letter, t.letterShadow)
  return img
}

const HOME_TABLE = {
  rim: 0x7a4a2c,
  rimLit: 0x9a6439,
  rimDark: 0x4e2c1a,
  edge: 0x5a3420,
  leg: 0x2c2a2e,
  legLit: 0x58545a,
  // A turquoise mat with pale pink binding, a cream medallion in the middle and a line of
  // lettering along each side, facing that side's player.
  mat: [0x1ba6c3, 0x1897b3],
  matLine: 0xf2d2dc,
  matLineShade: 0xc79aa9,
  medallion: 0xfbf3e6,
  medallionLine: 0x1793ae,
  letter: 0xfffaf4,
  letterShadow: 0xe7a3c4,
  stitch: 0x2aa595,
  rack: 0x6b3f24,
  rackTop: 0x9a6439,
  rackBack: 0x5a3420,
  rackDark: 0x3e2416,
}

function homeTable(): PixelImage {
  const t = HOME_TABLE
  const img = createImage(W, H)
  const { x, y, w, h } = SURFACE
  // Legs: folding steel legs under the front corners, splayed a touch.
  tableShadow(img, x - 4, y - 4, w + 8, h + 12, 6)
  for (const lx of [x + 1, x + w - 4]) {
    rect(img, lx, y + h + 6, 3, 22, t.leg)
    rect(img, lx, y + h + 6, 1, 22, t.legLit)
    rect(img, lx - 1, y + h + 27, 5, 2, t.leg)
  }
  ellipse(img, x + 2.5, y + h + 30, 4, 1.2, 0x000000, 0.25)
  ellipse(img, x + w - 2.5, y + h + 30, 4, 1.2, 0x000000, 0.25)
  // Wooden frame, with its front edge showing the table's thickness.
  rrect(img, x - 5, y - 5, w + 10, h + 13, 6, t.rimDark)
  rrect(img, x - 4, y - 4, w + 8, h + 11, 5, t.edge)
  rrect(img, x - 4, y - 4, w + 8, h + 8, 5, t.rim)
  rect(img, x - 1, y - 4, w + 2, 1, t.rimLit)
  rect(img, x - 4, y - 1, 1, h + 2, t.rimLit)
  // The turquoise mat, bound in pale pink.
  rrect(img, x, y, w, h, 2, feltPaint(x, y, w, h, t.mat))
  rrect(img, x, y, w, h, 2, (px, py) => (px === x || py === y || px === x + w - 1 || py === y + h - 1 ? t.matLine : undefined))
  rect(img, x + 1, y + h - 1, w - 2, 1, t.matLineShade)
  // The medallion: a cream disc with a fine turquoise ring and four pink dots on it.
  const { x: cx, y: cy } = HATCH_CENTER
  ellipse(img, cx, cy, 17, 17, t.medallion)
  for (let py = cy - 16; py <= cy + 16; py++)
    for (let px = cx - 16; px <= cx + 16; px++) {
      const d = Math.hypot(px + 0.5 - cx, py + 0.5 - cy)
      if (d >= 14 && d < 15) plot(img, px, py, t.medallionLine)
    }
  for (const [dx, dy] of [
    [0, -15.5],
    [15.5, 0],
    [0, 15.5],
    [-15.5, 0],
  ])
    plot(img, Math.round(cx + dx), Math.round(cy + dy), t.letterShadow)
  return img
}

/**
 * Your tile tray, in the color picked in Settings: a back wall peeking between the tiles, with
 * a screw at each end, and the ledge they stand on, with a groove along it. Drawn on its own
 * transparent layer at venue scale, over the table.
 */
export function venueTray(tray: Tray): PixelImage {
  const img = createImage(W, H)
  const { x, y, w, h } = LEDGE
  rect(img, x + 1, y + h, w - 2, 2, 0x000000, 0.3)
  rrect(img, x + 2, y - 12, w - 4, 13, 2, tray.dark)
  rrect(img, x + 3, y - 11, w - 6, 12, 2, tray.face)
  rect(img, x + 4, y - 11, w - 8, 1, tray.top)
  plot(img, x + 6, y - 8, tray.lit)
  plot(img, x + w - 7, y - 8, tray.lit)
  rrect(img, x, y, w, h, 2, tray.dark)
  rrect(img, x + 1, y, w - 2, h - 1, 2, tray.face)
  rect(img, x + 2, y, w - 4, 2, tray.top)
  rect(img, x + 2, y, w - 4, 1, tray.lit)
  rect(img, x + 2, y + 3, w - 4, 1, mix(tray.face, tray.dark, 0.5))
  return img
}

interface AutoTableStyle {
  body: Rgb
  bodyLit: Rgb
  bodyDark: Rgb
  trim: Rgb
  felt: readonly Rgb[]
  feltLine: Rgb
  base: Rgb
  cup: Rgb
  cupHole: Rgb
  /** The seat lights around the dice button. */
  light: Rgb
}

// Havana Patio's kit mat: palm green, bound in lime.
const PATIO_TABLE: AutoTableStyle = {
  body: 0xe4d4b2,
  bodyLit: 0xfaf0d8,
  bodyDark: 0xb8a684,
  trim: 0xb6e33c,
  felt: [0x5a8a32, 0x52802e],
  feltLine: 0x3e6224,
  base: 0x6e604c,
  cup: 0xd4c39e,
  cupHole: 0x6a5a46,
  light: 0xff7a6b,
}

// Night Lounge's kit mat: dark wine velvet, like the booths, inside a brass trim.
const LOUNGE_TABLE: AutoTableStyle = {
  body: 0x24202a,
  bodyLit: 0x3a3442,
  bodyDark: 0x121016,
  trim: 0xb08a50,
  felt: [0x4a1a34, 0x421630],
  feltLine: 0x2c0e20,
  base: 0x15131a,
  cup: 0x8a6a3c,
  cupHole: 0x0c0a0e,
  light: 0x9ee6c4,
}

/** A modern automatic table: a thick rounded body, a trim line, felt, and cup holders on the corners. */
function autoTable(s: AutoTableStyle): PixelImage {
  const img = createImage(W, H)
  const { x, y, w, h } = SURFACE
  tableShadow(img, x - 6, y - 6, w + 12, h + 20, 10)
  // The cabinet underneath, in the shade of the top (mostly hidden behind the rack).
  rect(img, x + 46, y + h + 6, w - 92, 26, vgrad(y + h + 6, y + h + 32, [mix(s.base, 0x000000, 0.4), s.base]))
  // The top: body, front thickness, trim, felt.
  rrect(img, x - 7, y - 7, w + 14, h + 19, 10, s.bodyDark)
  rrect(img, x - 6, y - 6, w + 12, h + 16, 9, mix(s.body, s.bodyDark, 0.45))
  rrect(img, x - 6, y - 6, w + 12, h + 12, 9, s.body)
  rect(img, x + 2, y - 6, w - 4, 1, s.bodyLit)
  rect(img, x - 6, y + 2, 1, h - 4, s.bodyLit)
  rrect(img, x - 1, y - 1, w + 2, h + 2, 3, s.trim)
  rrect(img, x, y, w, h, 2, feltPaint(x, y, w, h, s.felt))
  rect(img, x + 1, y, w - 2, 1, s.feltLine)
  rect(img, x, y + 1, 1, h - 2, mix(s.felt[1], s.feltLine, 0.5))
  // Cup holders on the four corners.
  for (const [cx, cy] of [
    [x - 3, y - 3],
    [x + w + 3, y - 3],
    [x - 3, y + h + 3],
    [x + w + 3, y + h + 3],
  ] as const) {
    ellipse(img, cx, cy, 5, 4.5, s.bodyDark)
    ellipse(img, cx, cy, 4, 3.5, s.cup)
    ellipse(img, cx, cy + 0.5, 2.6, 2.2, s.cupHole)
  }
  return img
}

function patioTable(): PixelImage {
  return autoTable(PATIO_TABLE)
}

function loungeTable(): PixelImage {
  return autoTable(LOUNGE_TABLE)
}

const LODGE_TABLE = {
  rim: 0xa85a32,
  rimLit: 0xcc7c4a,
  rimDark: 0x5a2a16,
  edge: 0x7c3e22,
  grain: 0x8e4628,
  leg: 0x7a4426,
  legLit: 0x9c5e36,
  legDark: 0x4a2414,
  // A forest-green mat bound in tan, with a tan compass ring round the hatch.
  mat: [0x2e5e42, 0x285439],
  matLine: 0xc9a46c,
  matLineShade: 0x8e7046,
}

/** Rainier Lodge: a thick cedar slab on log legs, its grain running round the rim. */
function lodgeTable(): PixelImage {
  const t = LODGE_TABLE
  const img = createImage(W, H)
  const { x, y, w, h } = SURFACE
  tableShadow(img, x - 6, y - 6, w + 12, h + 16, 8)
  for (const lx of [x + 2, x + w - 8]) {
    rect(img, lx, y + h + 8, 6, 22, t.leg)
    rect(img, lx, y + h + 8, 1, 22, t.legLit)
    rect(img, lx + 5, y + h + 8, 1, 22, t.legDark)
    for (let ly = y + h + 11; ly < y + h + 29; ly += 4) rect(img, lx + 1, ly, 4, 1, mix(t.leg, t.legDark, 0.45))
    ellipse(img, lx + 3, y + h + 30, 5, 1.3, 0x000000, 0.25)
  }
  rrect(img, x - 7, y - 7, w + 14, h + 17, 8, t.rimDark)
  rrect(img, x - 6, y - 6, w + 12, h + 15, 7, t.edge)
  rrect(img, x - 6, y - 6, w + 12, h + 12, 7, (px, py) => {
    // Grain lines that wander along each rail.
    const side = px < x || px >= x + w
    const u = side ? py : px
    const v = side ? px : py
    const g = (v * 2.3 + Math.sin(u * 0.07 + v) * 1.6 + u * 0.02) % 3
    return g < 0.45 ? t.grain : t.rim
  })
  rect(img, x - 1, y - 6, w + 2, 1, t.rimLit)
  rect(img, x - 6, y - 1, 1, h + 2, t.rimLit)
  rect(img, x - 6, y + h + 6, w + 12, 1, mix(t.edge, t.rimLit, 0.3))
  // The mat, bound in tan.
  rrect(img, x, y, w, h, 2, feltPaint(x, y, w, h, t.mat))
  rrect(img, x, y, w, h, 2, (px, py) => (px === x || py === y || px === x + w - 1 || py === y + h - 1 ? t.matLine : undefined))
  rect(img, x + 1, y + h - 1, w - 2, 1, t.matLineShade)
  // A compass ring round the hatch, with a tick at each wind.
  const { x: cx, y: cy } = HATCH_CENTER
  for (let py = cy - 20; py <= cy + 20; py++)
    for (let px = cx - 20; px <= cx + 20; px++) {
      const d = Math.hypot(px + 0.5 - cx, py + 0.5 - cy)
      if (d >= 17.5 && d < 18.5) plot(img, px, py, t.matLine)
    }
  for (const [dx, dy] of [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ]) {
    for (let k = 19; k <= 21; k++) plot(img, Math.floor(cx + dx * k - (dx === 0 ? 0.5 : dx < 0 ? 1 : 0)), Math.floor(cy + dy * k - (dy === 0 ? 0.5 : dy < 0 ? 1 : 0)), t.matLine)
  }
  return img
}

interface SpaceTableStyle extends AutoTableStyle {
  chrome: Rgb
  orbit: Rgb
  star: Rgb
}

const SPACE_TABLE: SpaceTableStyle = {
  body: 0xf2ead8,
  bodyLit: 0xfffaf0,
  bodyDark: 0xb2a890,
  trim: 0xe0a030,
  felt: [0xe8701e, 0xd86418],
  feltLine: 0xb4520e,
  base: 0xd8ceb8,
  cup: 0xc8ccd4,
  cupHole: 0x5a4a3a,
  light: 0xfff2d0,
  chrome: 0xc8ccd4,
  orbit: 0xfbeacc,
  star: 0xe0a030,
}

/** A four-point starburst, `r` pixels to each tip. */
function starburst(img: PixelImage, cx: number, cy: number, r: number, c: Rgb): void {
  for (let k = -r; k <= r; k++) {
    plot(img, cx + k, cy, c)
    plot(img, cx, cy + k, c)
  }
  for (const [dx, dy] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ])
    plot(img, cx + dx, cy + dy, c)
}

/**
 * Space Needle: a 1962 space-age table. A cream fiberglass top with round ends, chrome and a gold
 * pinstripe round an orange felt, cream orbits round the hatch, on a flared tulip pedestal.
 */
function spaceTable(): PixelImage {
  const s = SPACE_TABLE
  const img = createImage(W, H)
  const { x, y, w, h } = SURFACE
  const cx = x + w / 2
  tableShadow(img, x - 8, y - 6, w + 16, h + 20, 13)
  poly(
    img,
    [
      [cx - 12, y + h + 10],
      [cx + 12, y + h + 10],
      [cx + 30, y + h + 29],
      [cx - 30, y + h + 29],
    ],
    vgrad(y + h + 10, y + h + 29, [mix(s.base, 0x000000, 0.45), s.base]),
  )
  ellipse(img, cx, y + h + 29, 32, 2.5, s.base)
  rect(img, cx - 30, y + h + 28, 60, 1, s.bodyLit)
  rrect(img, x - 9, y - 7, w + 18, h + 20, 13, s.bodyDark)
  rrect(img, x - 8, y - 6, w + 16, h + 18, 12, mix(s.body, s.bodyDark, 0.5))
  rrect(img, x - 8, y - 6, w + 16, h + 14, 12, s.body)
  rect(img, x + 4, y - 6, w - 8, 1, s.bodyLit)
  rect(img, x - 8, y + 5, 1, h - 10, s.bodyLit)
  rrect(img, x - 2, y - 2, w + 4, h + 4, 4, s.chrome)
  rect(img, x + 2, y - 2, w - 4, 1, mix(s.chrome, 0xffffff, 0.5))
  rrect(img, x - 1, y - 1, w + 2, h + 2, 3, s.trim)
  rrect(img, x, y, w, h, 2, feltPaint(x, y, w, h, s.felt))
  rrect(img, x, y, w, h, 2, (px, py) => (px === x || py === y || px === x + w - 1 || py === y + h - 1 ? s.orbit : undefined))
  rect(img, x + 1, y + 1, w - 2, 1, s.feltLine)
  rect(img, x + 1, y + h - 1, w - 2, 1, mix(s.orbit, s.feltLine, 0.4))
  // Three cream orbits round the middle, each with its little moon, and a cream ring under the hatch.
  const { x: hx, y: hy } = HATCH_CENTER
  for (const [i, th] of [0, Math.PI / 3, (2 * Math.PI) / 3].entries()) {
    for (let k = 0; k < 400; k++) {
      const t = (k / 400) * Math.PI * 2
      const ex = 34 * Math.cos(t)
      const ey = 10 * Math.sin(t)
      plot(img, Math.floor(hx + ex * Math.cos(th) - ey * Math.sin(th)), Math.floor(hy + ex * Math.sin(th) + ey * Math.cos(th)), s.orbit, 0.5)
    }
    const t = 0.8 + i * 2.1
    const ex = 34 * Math.cos(t)
    const ey = 10 * Math.sin(t)
    ellipse(img, hx + ex * Math.cos(th) - ey * Math.sin(th), hy + ex * Math.sin(th) + ey * Math.cos(th), 1.5, 1.5, s.orbit, 0.8)
  }
  ellipse(img, hx, hy, 14.5, 14.5, s.orbit)
  ellipse(img, hx, hy, 13, 13, s.felt[0])
  // Gold starbursts on the top's four corners.
  for (const [sx, sy] of [
    [x - 4, y - 3],
    [x + w + 3, y - 3],
    [x - 4, y + h + 3],
    [x + w + 3, y + h + 3],
  ] as const)
    starburst(img, sx, sy, 2, s.star)
  return img
}

// ---------------------------------------------------------------------------------------------
// Hatches

interface FlapHatchStyle {
  /** The flaps, matching the mat or medallion they sit in. */
  lid: Rgb
  /** The hairline seam that's all you see when it's closed. */
  seam: Rgb
  /** The hole's rim and the flaps' edges. */
  line: Rgb
  /** The well, top to bottom, and its far wall catching the light. */
  well: readonly Rgb[]
  lip: Rgb
  /** The mechanism's light. */
  light: Rgb
}

const HOME_FLAPS: FlapHatchStyle = {
  lid: HOME_TABLE.medallion,
  seam: mix(HOME_TABLE.medallion, HOME_TABLE.medallionLine, 0.18),
  line: HOME_TABLE.medallionLine,
  well: [0x2a5a55, 0x10302e, 0x0b2120, 0x0b2120],
  lip: 0x37706a,
  light: 0x9ee6c4,
}

const LODGE_FLAPS: FlapHatchStyle = {
  lid: LODGE_TABLE.mat[0],
  seam: mix(LODGE_TABLE.mat[0], LODGE_TABLE.matLine, 0.3),
  line: LODGE_TABLE.matLine,
  well: [0x4a3424, 0x22160e, 0x160e09, 0x160e09],
  lip: 0x5e4430,
  light: 0xffc47a,
}

/**
 * A square hatch of two flaps that slide apart under the mat (Home Game's, in its cream medallion,
 * and Rainier Lodge's, in the green mat). Closed, only a hairline seam gives the secret away.
 */
function flapHatch(s: FlapHatchStyle, open: number): PixelImage {
  const S = HATCH_SIZE
  const img = createImage(S, S)
  if (open <= 0) {
    rrect(img, 1, 1, S - 2, S - 2, 2, (x, y) => (x === 1 || y === 1 || x === S - 2 || y === S - 2 ? s.seam : s.lid))
    rect(img, S / 2, 2, 1, S - 4, (_x, y) => (y % 2 ? s.seam : s.lid))
    return img
  }
  // The hole: a dark well, its far wall catching a little light, a glow from the mechanism.
  rrect(img, 1, 1, S - 2, S - 2, 2, s.line)
  rect(img, 2, 2, S - 4, S - 4, vgrad(2, S - 2, s.well))
  rect(img, 2, 2, S - 4, 2, s.lip)
  glow(img, S / 2, S - 6, 8, 4, s.light, 0.35 * open, 3)
  // Flaps: each half shrinks toward its side as it slides under the mat.
  const half = (S - 4) / 2
  const fw = Math.round(half * (1 - open))
  if (fw > 0) {
    rect(img, 2, 2, fw, S - 4, s.lid)
    rect(img, S - 2 - fw, 2, fw, S - 4, s.lid)
    rect(img, 2 + fw - 1, 2, 1, S - 4, s.line)
    rect(img, S - 2 - fw, 2, 1, S - 4, s.line)
  }
  return img
}

/** Automatic tables: a round hole. The ring opens around a center lid (with the dice button) that rises. */
function autoHatch(s: AutoTableStyle, ring: Rgb, ringLit: Rgb, button: Rgb, open: number): PixelImage {
  const S = HATCH_SIZE
  const img = createImage(S, S)
  const c = S / 2
  ellipse(img, c, c, 11.5, 11.5, s.feltLine)
  ellipse(img, c, c, 11, 11, (x, y) => (x + y < S - 1 ? ringLit : ring))
  // The hole, seen as an opening ring between the rim and the lid.
  const lidR = 9.5 - 4.5 * open
  const lift = Math.round(2 * open)
  ellipse(img, c, c, 9.5, 9.5, open > 0 ? vgrad(c - 9.5, c + 9.5, [0x2c3b3a, 0x0e1717, 0x0a0f10]) : s.felt[0])
  if (open > 0) {
    glow(img, c, c + 5, 8, 4, 0x9ee6c4, 0.25 * open, 3)
    ellipse(img, c + 0.5, c + 1.5, lidR, lidR * 0.9, 0x000000, 0.45)
  }
  // The lid: felt-topped, with a ring and the round dice button in the middle.
  const ly = c - lift
  ellipse(img, c, ly, lidR, lidR, ring)
  ellipse(img, c, ly, lidR - 1, lidR - 1, s.felt[0])
  if (lidR >= 7) {
    // Four seat lights around the button.
    for (const [dx, dy] of [
      [0, -5],
      [5, 0],
      [0, 5],
      [-5, 0],
    ])
      plot(img, Math.floor(c + dx), Math.floor(ly + dy), s.light)
  }
  ellipse(img, c, ly, 2.6, 2.6, mix(button, 0x000000, 0.35))
  ellipse(img, c - 0.4, ly - 0.4, 1.9, 1.9, button)
  plot(img, Math.floor(c - 1), Math.floor(ly - 1), mix(button, 0xffffff, 0.6))
  return img
}

// ---------------------------------------------------------------------------------------------
// Public API

const ROOMS: Record<VenueId, () => Room> = {
  'home-game': homeRoom,
  'havana-patio': patioRoom,
  'night-lounge': loungeRoom,
  'rainier-lodge': lodgeRoom,
  'space-needle': needleRoom,
}

const AMBIENTS: Record<VenueId, (room: Room, frame: number) => PixelImage> = {
  'home-game': homeAmbient,
  'havana-patio': (_room, f) => patioAmbient(f),
  'night-lounge': (_room, f) => loungeAmbient(f),
  'rainier-lodge': lodgeAmbient,
  'space-needle': (_room, f) => needleAmbient(f),
}

const TABLES: Record<VenueId, () => PixelImage> = {
  'home-game': homeTable,
  'havana-patio': patioTable,
  'night-lounge': loungeTable,
  'rainier-lodge': lodgeTable,
  'space-needle': spaceTable,
}

const HATCHES: Record<VenueId, (open: number) => PixelImage> = {
  'home-game': (o) => flapHatch(HOME_FLAPS, o),
  'havana-patio': (o) => autoHatch(PATIO_TABLE, 0xd4c39e, 0xf3e7cc, 0xff7a6b, o),
  'night-lounge': (o) => autoHatch(LOUNGE_TABLE, 0x7a5d36, 0xc9a464, 0x9ee6c4, o),
  'rainier-lodge': (o) => flapHatch(LODGE_FLAPS, o),
  'space-needle': (o) => autoHatch(SPACE_TABLE, 0xf2ead8, 0xfffaf0, 0xe0a030, o),
}

const rooms = new Map<VenueId, Room>()
const tables = new Map<VenueId, PixelImage>()
const ambients = new Map<string, PixelImage>()

function room(id: VenueId): Room {
  let r = rooms.get(id)
  if (!r) {
    r = ROOMS[id]()
    rooms.set(id, r)
  }
  return r
}

function check(id: VenueId): void {
  if (!VENUES.some((v) => v.id === id)) throw new Error(`Unknown venue ${id}`)
}

/** The room behind the table, 320x180, opaque. */
export function venueBackdrop(id: VenueId): PixelImage {
  check(id)
  return copy(room(id).img)
}

/** A 320x180 transparent overlay for gentle motion, drawn over the backdrop; `frame` loops every 8. */
export function venueAmbient(id: VenueId, frame: number): PixelImage {
  check(id)
  const f = ((Math.floor(frame) % AMBIENT_FRAMES) + AMBIENT_FRAMES) % AMBIENT_FRAMES
  const key = `${id}:${f}`
  let img = ambients.get(key)
  if (!img) {
    img = AMBIENTS[id](room(id), f)
    ambients.set(key, img)
  }
  return copy(img)
}

/** A 320x180 transparent overlay: the table surface where play happens, and the human's rack. */
export function venueTable(id: VenueId): PixelImage {
  check(id)
  let img = tables.get(id)
  if (!img) {
    img = TABLES[id]()
    tables.set(id, img)
  }
  return copy(img)
}

/** The center hatch or hole, HATCH_SIZE square, from 0 (closed) to 1 (open). */
export function venueHatch(id: VenueId, open: number): PixelImage {
  check(id)
  return HATCHES[id](Math.max(0, Math.min(1, open)))
}
