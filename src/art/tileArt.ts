/**
 * Tile art: every tile face and the tile back as 24x32 pixel bitmaps, drawn in code, for every tile
 * set. Pure (no DOM, no Node), so the same art renders in the browser and in Node previews.
 *
 * Anatomy (docs/requirements.md, Round 6, "Tile anatomy"): a front-on tile seen slightly from
 * above. A 1px outline with cut corners; the face on rows 1-26, shaded along its bottom and right
 * inner edge; the back color showing as the tile's thickness on the bottom rows. Each face has a
 * 4x5 corner index at (2,2), two clear pixels round it (INDEX_CLEAR), and a central glyph below it.
 *
 * What a set may change (tileSets.ts): the face material (colors and a faint texture), a finish on
 * every glyph (neon glow, crayon, carved, embossed), the back (color plus a motif or pattern), the
 * joker and flower pictures, and its own suit and honor drawings (SuitArt; suits.ts draws them and
 * holds Classic's traditional ones). What it may never change: the corner index and the pip
 * layouts, so players never relearn the tiles. The style sets' own drawings live in styles/.
 *
 * How a face is built: the material goes down first, then the glyph and index are drawn on their
 * own transparent layer, the set's finish reads that layer to add halos or edges, and the layer is
 * laid on top. Glyphs stay inside the face box (x 1-21, y 1-25), so the shaded edges never change.
 */
import { BLANK, kindIndex, numberOf, suitOf, type Kind } from '../engine/tiles'
import {
  alphaAt,
  BACK_BOX,
  BCX,
  BCY,
  bigPixels,
  blossom,
  type Box,
  clip,
  colorAt,
  disc,
  drawText,
  eachIn,
  edgeOf,
  ellipse,
  FACE_BOX,
  FONT,
  hash,
  INDEX_FONT,
  inlay,
  inStar,
  jokerWord,
  lay,
  leaf,
  leafPair,
  limeWheel,
  line,
  mix,
  newLayer,
  noise,
  outline,
  outlinedLeaf,
  paint,
  pawPrint,
  poly,
  ring,
  shade,
  sparkleShape,
  TILE_ART_H,
  TILE_ART_W,
  tint,
  twinkle,
  WHITE,
} from './draw'
import { createImage, fillRect, setPixel, stamp, type PixelImage, type Rgb } from './pixels'
import { bigfootBack, bigfootFlower, bigfootJoker, bigfootTexture } from './styles/bigfoot'
import { dahliaFlower, flyingFishJoker, rainBack } from './styles/emeraldCity'
import { firsBack, footprintJoker, trilliumFlower } from './styles/evergreen'
import { frazzleBack, frazzleFlower, frazzleJoker, frazzleTexture } from './styles/frazzle'
import { ikeBack, ikeFlower, ikeJoker, ikeTexture } from './styles/ike'
import { kapowBack, kapowFlower, kapowJoker, kapowTexture } from './styles/kapow'
import { leninBack, leninFlower, leninJoker, leninTexture } from './styles/lenin'
import { mojitoGlassJoker } from './styles/mahjitos'
import { atomicBack, robotJoker, starburstFlower } from './styles/orbit'
import { trollBack, trollFlower, trollJoker, trollTexture } from './styles/troll'
import { vizigeBack, vizigeFlower, vizigeJoker, vizigeTexture } from './styles/vizige'
import { drawSuitGlyph } from './suits'
import type { BackMotif, FlowerArt, JokerArt, TileSet } from './tileSets'

export { TILE_ART_W, TILE_ART_H } from './draw'

/** Last face row (the shaded bottom edge); the thickness runs from here to the outline. */
const FACE_BOTTOM = 26



// ---------------------------------------------------------------------------------------------
// Corner index

const HONOR_INDEX: Record<string, string> = {
  N: 'N',
  E: 'E',
  W: 'W',
  S: 'S',
  DR: 'D',
  DG: 'D',
  DW: '0',
  F: 'F',
  J: 'J',
}

/** The character printed in a tile's top-left corner: 1-9, N/E/W/S, D, 0 for Soap, F, J. */
export function cornerIndex(kind: Kind): string {
  kindIndex(kind) // throws on an unknown kind
  return HONOR_INDEX[kind] ?? String(numberOf(kind))
}

/** Where the corner index sits on every face, and its 4x5 shape ('#' is ink). */
export const CORNER_INDEX_AT = { x: 2, y: 2 } as const
export const CORNER_INDEX_W = 4
export const CORNER_INDEX_H = 5
export function cornerIndexGlyph(kind: Kind): readonly string[] {
  return INDEX_FONT[cornerIndex(kind)]
}

/** Clear face kept on every side of the index, in pixels: nothing else is drawn there. */
export const INDEX_MARGIN = 2

/** The index's box and its margin, clipped to the face, for an index at `at`. */
function clearAround(at: { readonly x: number; readonly y: number }): Box {
  return {
    x0: Math.max(FACE_BOX.x0, at.x - INDEX_MARGIN),
    y0: Math.max(FACE_BOX.y0, at.y - INDEX_MARGIN),
    x1: Math.min(FACE_BOX.x1, at.x + CORNER_INDEX_W - 1 + INDEX_MARGIN),
    y1: Math.min(FACE_BOX.y1, at.y + CORNER_INDEX_H - 1 + INDEX_MARGIN),
  }
}

/** The corner every face keeps for its index: the index plus two clear pixels round it (x 1-7, y 1-8). */
export const INDEX_CLEAR: Box = clearAround(CORNER_INDEX_AT)

/**
 * Where a face's index sits and the clear corner kept round it, or null when the face prints no
 * index (a blank, or an honor on a set with its own glyphs that prints none).
 */
export function indexPlacement(kind: Kind, set: TileSet): { at: { x: number; y: number }; color: Rgb; clear: Box } | null {
  if (kind === BLANK) return null
  const own = set.ownGlyphs
  if (!own) return { at: CORNER_INDEX_AT, color: indexColor(kind, set), clear: INDEX_CLEAR }
  const color = own.indexColor(kind, set)
  return color === null ? null : { at: own.indexAt, color, clear: clearAround(own.indexAt) }
}

const inBox = (b: Box, x: number, y: number) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1

/** Index color: the suit's color, the dragon's color (Soap's frame is blue), or ink for the other honors. */
function indexColor(kind: Kind, set: TileSet): Rgb {
  switch (suitOf(kind)) {
    case 'bam':
      return set.green
    case 'crak':
      return set.red
    case 'dot':
      return set.blue
  }
  if (kind === 'DR') return set.red
  if (kind === 'DG') return set.green
  if (kind === 'DW') return set.blue
  return set.ink
}

// ---------------------------------------------------------------------------------------------
// Tile body

function blankTile(set: TileSet, faceUp: boolean): PixelImage {
  const img = createImage(TILE_ART_W, TILE_ART_H)
  const top = faceUp ? set.face : set.back
  fillRect(img, 1, 1, 22, FACE_BOTTOM, top)
  if (faceUp) {
    fillRect(img, 22, 1, 1, FACE_BOTTOM, set.faceShade)
    fillRect(img, 1, FACE_BOTTOM, 22, 1, set.faceShade)
    fillRect(img, 1, FACE_BOTTOM + 1, 22, 4, set.back)
    fillRect(img, 1, 30, 22, 1, set.backShade)
  } else {
    fillRect(img, 1, 1, 22, 1, set.backHighlight)
    fillRect(img, 22, 2, 1, FACE_BOTTOM - 1, mix(set.back, set.backShade, 0.6))
    fillRect(img, 1, FACE_BOTTOM + 1, 22, 4, set.backShade)
  }
  // Outline, with the four corner pixels cut.
  fillRect(img, 1, 0, 22, 1, set.outline)
  fillRect(img, 1, 31, 22, 1, set.outline)
  fillRect(img, 0, 1, 1, 30, set.outline)
  fillRect(img, 23, 1, 1, 30, set.outline)
  return img
}

// ---------------------------------------------------------------------------------------------
// Face material: a faint texture under the glyphs. Seeded by the kind, so no two tiles match.

function drawTexture(img: PixelImage, set: TileSet, seed: number): void {
  const { face, faceShade } = set
  const light = (t: number) => mix(face, WHITE, t)
  const dark = (t: number) => mix(face, faceShade, t)
  eachIn(FACE_BOX, (x, y) => {
    let c: Rgb | undefined
    switch (set.faceTexture) {
      case 'ruled': // notebook paper
        if (y >= 9 && (y - 9) % 4 === 0) c = mix(face, 0x8fb6e6, 0.3)
        break
      case 'marble': {
        // bakelite swirls
        const v = Math.sin(x * 0.45 + y * 0.3 + seed * 1.7 + 2.6 * Math.sin(y * 0.19 + x * 0.06 + seed * 0.9))
        if (v > 0.9) c = light(0.32)
        else if (v < -0.88) c = dark(0.55)
        break
      }
      case 'jade': {
        const n = noise(x / 3.4, y / 3.4, seed + 17) * 0.7 + noise(x / 1.5, y / 1.5, seed + 5) * 0.3
        if (n > 0.68) c = light(0.35)
        else if (n < 0.3) c = dark(0.5)
        break
      }
      case 'parchment':
        if (hash(x, y, seed) < 0.035) c = dark(0.8)
        else if (noise(x / 4, y / 4, seed + 3) < 0.22) c = dark(0.35)
        break
      case 'speckle': {
        // chew-toy rubber flecks
        const h = hash(x, y, seed + 9)
        if (h < 0.022) c = mix(face, [set.accentB, set.red, set.green][Math.floor(h * 136) % 3], 0.3)
        break
      }
      case 'glass': {
        const d = x + y
        if (d === 13 || d === 14 || d === 17) c = light(0.55)
        break
      }
      case 'brushed': {
        if (hash(Math.floor(x / 6), y, seed) > 0.88) c = light(0.2)
        const d = x + y
        if (d === 12 || d === 13) c = light(0.5)
        break
      }
      case 'merle': {
        // a faint blue merle coat
        const n = noise(x / 3, y / 3, seed + 29) * 0.75 + noise(x / 1.4, y / 1.4, seed + 3) * 0.25
        if (n < 0.3) c = mix(face, set.back, 0.12)
        else if (n > 0.72) c = light(0.6)
        break
      }
      case 'ripple':
        for (let k = 0; k < 3; k++) if (y === 9 + 7 * k + Math.round(Math.sin(x * 0.75 + k * 2.1))) c = mix(face, set.blue, 0.1)
        break
      case 'steel': {
        // galvanized steel: faint brushed streaks and a sheen across the top-left corner
        const h = hash(Math.floor((x + seed) / 4), y, seed + 13)
        if (h > 0.9) c = light(0.7)
        else if (h < 0.07) c = dark(0.4)
        const d = x + y
        if (d === 6 || d === 7) c = light(0.85)
        break
      }
      case 'bone': {
        // carved bone: a fine vertical grain and a few dark pores
        const g = noise(x / 0.9, y / 6, seed + 31)
        if (hash(x, y, seed + 2) < 0.018) c = dark(0.75)
        else if (g > 0.78) c = light(0.6)
        else if (g < 0.2) c = dark(0.32)
        break
      }
      case 'frost': {
        // frost creeping in from the corners
        const e = Math.min(Math.hypot(x - 21, y - 1), Math.hypot(x - 1, y - 25), Math.hypot(x - 21, y - 25))
        const h = hash(x, y, seed + 7)
        if ((e < 2.2 && h < 0.7) || (e < 4.2 && h < 0.22)) c = mix(face, 0xa8c8ea, 0.32)
        else if (e < 5.5 && h < 0.06) c = mix(face, 0xa8c8ea, 0.22)
        break
      }
      case 'pinstripe':
        // racing pinstripes on the diagonal, as on a derby helmet
        if ((x - y + 64) % 9 === 0) c = mix(face, set.accentA, 0.14)
        break
      case 'birch': {
        // birch bark: short dark dashes running across the grain
        const h = hash(Math.floor((x + (y % 3)) / 3), y, seed + 41)
        if (h < 0.07) c = dark(0.55)
        else if (h > 0.96) c = light(0.5)
        break
      }
      case 'rain':
        // faint rain streaks slanting down to the left, three pixels long
        if (hash(x + (y % 3), Math.floor(y / 3), seed + 23) < 0.04) c = mix(face, set.blue, 0.1)
        break
      // The newcomers' materials, drawn in their own files (styles/).
      case 'paste-up':
        c = vizigeTexture(set, x, y, seed)
        break
      case 'stone':
        c = trollTexture(set, x, y, seed)
        break
      case 'brick':
        c = bigfootTexture(set, x, y, seed)
        break
      case 'damask':
        c = frazzleTexture(set, x, y, seed)
        break
      case 'graph':
        c = ikeTexture(set, x, y, seed)
        break
      case 'halftone':
        c = kapowTexture(set, x, y, seed)
        break
      case 'patina':
        c = leninTexture(set, x, y, seed)
        break
    }
    if (c !== undefined) setPixel(img, x, y, c)
  })
}

// ---------------------------------------------------------------------------------------------
// Glyph finishes

/**
 * Whether a stroke at (sx, sy) may light the pixel at (x, y): inside the index's clear corner only
 * the index itself glows, so the picture's halo never creeps up to the number.
 */
const lights = (clear: Box | undefined, x: number, y: number, sx: number, sy: number) =>
  !clear || !inBox(clear, x, y) || inBox(clear, sx, sy)

/** A soft halo: a dim copy of each glyph color around its strokes, as neon glows. */
function glow(img: PixelImage, art: PixelImage, base: Rgb, box: Box, clear?: Box): void {
  eachIn(box, (x, y) => {
    if (alphaAt(art, x, y)) return
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ])
      if (alphaAt(art, x + dx, y + dy) && lights(clear, x, y, x + dx, y + dy))
        return setPixel(img, x, y, mix(colorAt(art, x + dx, y + dy), base, 0.66))
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      if (alphaAt(art, x + dx, y + dy) && lights(clear, x, y, x + dx, y + dy))
        return setPixel(img, x, y, mix(colorAt(art, x + dx, y + dy), base, 0.82))
  })
}

/** A 1px edge below and right of every stroke: a highlight for carved tiles, a shadow for embossed ones. */
function edge(img: PixelImage, art: PixelImage, c: Rgb, box: Box): void {
  eachIn(box, (x, y) => {
    if (!alphaAt(art, x, y) && alphaAt(art, x - 1, y - 1)) setPixel(img, x, y, c)
  })
}

/** Waxy crayon gaps: a few stroke pixels let the paper through. */
function crayon(art: PixelImage, paper: Rgb): void {
  for (let y = 0; y < art.h; y++)
    for (let x = 0; x < art.w; x++)
      if (alphaAt(art, x, y) && hash(x, y, 11) < 0.13) setPixel(art, x, y, mix(colorAt(art, x, y), paper, 0.45))
}

/** Lays the glyph layer down with the set's finish; `clear` is the index's clear corner, if any. */
function finish(img: PixelImage, art: PixelImage, set: TileSet, base: Rgb, box: Box, clear?: Box): void {
  clip(art, box)
  if (set.glyphFx === 'glow') glow(img, art, base, box, clear)
  else if (set.glyphFx === 'carved') edge(img, art, mix(base, WHITE, 0.5), box)
  else if (set.glyphFx === 'emboss') edge(img, art, mix(base, set.outline, 0.3), box)
  lay(img, art)
}

// ---------------------------------------------------------------------------------------------
// Flowers: one picture per style. Each fits x 2-21, y 6-25 and centers on column 11.

type Draw = (img: PixelImage, set: TileSet) => void

/** The Home Game daisy: five petals with a golden center on a leafy stem. 13 wide, 17 tall. */
const DAISY = [
  '.....aaa.....',
  '....aLaaa....',
  '....aaaaa....',
  '.aa..aaa..aa.',
  'aLaa..a..aaaa',
  'aaaaayyyaaaaa',
  '.aaayYyyyaaa.',
  '..a.yyyyy.a..',
  '...aayyyaa...',
  '..aaaa.aaaa..',
  '.aaaaa.aaaaa.',
  '.aaaa.g.aaaa.',
  '..aa..g..aa..',
  '......g......',
  '.ll...g...ll.',
  '.lllg.g.glll.',
  '..lllggglll..',
]

function daisy(img: PixelImage, set: TileSet): void {
  const petal = set.petal ?? set.accentA
  // Home Game has no yellow, so coral + lime makes its gold; sets with their own petal use accentB.
  const yellow = set.petalCenter ?? (set.petal === undefined ? mix(set.accentA, set.accentB, 0.55) : set.accentB)
  stamp(img, 5, 8, DAISY, {
    a: petal,
    L: tint(set, petal, 0.5),
    y: yellow,
    Y: tint(set, yellow, 0.6),
    g: set.green,
    l: tint(set, set.green, 0.2),
  })
}


/** Havana Patio: a big coral hibiscus with a long stamen. */
function hibiscus(img: PixelImage, set: TileSet): void {
  leafPair(img, set, 12.5, 21, 8, 2.6, 25)
  const petal = set.accentA
  const s = newLayer()
  const cx = 12.5
  const cy = 13.5
  const angles = [0, 1, 2, 3, 4].map((k) => ((-90 + 36 + 72 * k) * Math.PI) / 180)
  for (const a of angles) disc(s, cx + Math.cos(a) * 3.6, cy + Math.sin(a) * 3.6, 3.3, petal)
  for (const a of angles)
    line(s, 12, 13, Math.round(12 + Math.cos(a) * 4), Math.round(13 + Math.sin(a) * 4), mix(petal, set.red, 0.5))
  disc(s, cx, cy, 1.7, shade(set, set.red, 0.25))
  // the top-left petal's corner rounded off by a pixel, so its outline clears the corner index
  setPixel(s, 8, 8, 0, 0)
  setPixel(s, 7, 9, 0, 0)
  outline(s, shade(set, petal, 0.5))
  lay(img, s)
  line(img, 13, 12, 16, 8, 0xfff1c2)
  for (const [x, y] of [
    [17, 7],
    [16, 6],
    [18, 8],
  ])
    setPixel(img, x, y, 0xffc93c)
}

/** Night Lounge: a flower drawn in a single neon tube, with a glowing center. */
function neonFlower(img: PixelImage, set: TileSet): void {
  const head = newLayer()
  const cx = 11.5
  const cy = 12.5
  for (let k = 0; k < 5; k++) {
    const a = ((k * 72 - 90) * Math.PI) / 180
    disc(head, cx + Math.cos(a) * 4, cy + Math.sin(a) * 4, 2.7, 1)
  }
  lay(img, edgeOf(head, set.accentA))
  disc(img, cx, cy, 1.5, set.accentB)
  line(img, 11, 19, 11, 25, set.green)
  for (const deg of [200, -20]) {
    const l = newLayer()
    leaf(l, 11.5, 23.5, 6, 2.2, deg, 1)
    lay(img, edgeOf(l, set.green))
  }
}

/** Little Pip: a kid's rainbow flower in crayon, each petal colored in and outlined. */
function crayonFlower(img: PixelImage, set: TileSet): void {
  line(img, 11, 17, 11, 25, set.green)
  for (const deg of [200, -20]) leaf(img, 11.5, 22.5, 5.5, 2, deg, set.green, tint(set, set.green, 0.4))
  const colors = [set.red, 0xff8a1f, set.blue, 0x9b59d9, set.accentB]
  colors.forEach((c, k) => {
    const a = ((k * 72 - 90) * Math.PI) / 180
    const px = 11.5 + Math.cos(a) * 4.5
    const py = 12.5 + Math.sin(a) * 4.5
    disc(img, px, py, 2.6, mix(c, set.face, 0.55))
    // The two upper side petals lose the tip of their outline, so the left one clears the corner index.
    ring(img, px, py, 1.7, k === 1 || k === 4 ? 2.6 : 2.7, c)
  })
  disc(img, 11.5, 12.5, 2, set.accentA)
  ring(img, 11.5, 12.5, 1.3, 2.2, 0xff9f1c)
}

/** Pearl 1937: a stylized deco lily on a stepped stem. 13 wide, 17 tall. */
const DECO_LILY = [
  '......k......',
  '.....kRk.....',
  '....kRrRk....',
  '.k..kRrRk..k.',
  'kRk.kRrRk.kRk',
  'kRRkkRrRkkRRk',
  '.kRRkRrRkRRk.',
  '..kRRRrRRRk..',
  '...kRRRRRk...',
  '....kkkkk....',
  '......g......',
  '.gg...g...gg.',
  '.ggg..g..ggg.',
  '..ggg.g.ggg..',
  '...ggggggg...',
  '......g......',
  '....kkkkk....',
]

function decoFlower(img: PixelImage, set: TileSet): void {
  stamp(img, 5, 8, DECO_LILY, { R: set.red, r: tint(set, set.red, 0.5), g: set.green, k: set.ink })
}


/** Grandmaster Lin: plum blossoms on a dark branch. */
function plum(img: PixelImage, set: TileSet): void {
  // A pixel lower than it was, and the blossom on the left twig a pixel lower again, clear of the corner index.
  const bark = 0x4a2e1e
  line(img, 5, 25, 10, 18, bark)
  line(img, 6, 25, 11, 18, bark)
  line(img, 11, 18, 18, 9, bark)
  line(img, 10, 18, 6, 13, bark)
  line(img, 15, 13, 19, 14, bark)
  const pink = set.petal ?? 0xe2557d
  const edgeC = mix(pink, 0x3a0a18, 0.55)
  blossom(img, 13.5, 13.5, pink, 0xffd84a, edgeC)
  blossom(img, 6.5, 12.5, pink, 0xffd84a, edgeC)
  blossom(img, 18.5, 8.5, pink, 0xffd84a, edgeC)
  blossom(img, 9.5, 20.5, pink, 0xffd84a, edgeC)
  setPixel(img, 20, 14, pink)
  setPixel(img, 4, 17, pink)
}

/** A rose. 11 wide, 10 tall, over a thorny stem. */
const ROSE = [
  '...kkkkk...',
  '..kRRRRRk..',
  '.kRdddddRk.',
  'kRdRRRRRdRk',
  'kRdRdddRdRk',
  'kRdRdRRRdRk',
  'kRRdRddRdRk',
  '.kRRdRRRdk.',
  '..kRRddRk..',
  '...kkkkk...',
]

function rose(img: PixelImage, set: TileSet): void {
  const petal = set.petal ?? set.red
  line(img, 11, 16, 11, 24, set.green)
  setPixel(img, 10, 18, set.green)
  setPixel(img, 12, 21, set.green)
  leafPair(img, set, 11.5, 20.5, 6, 2.2, 30)
  stamp(img, 6, 7, ROSE, { R: petal, d: shade(set, petal, 0.35), k: shade(set, petal, 0.6) })
  setPixel(img, 8, 9, tint(set, petal, 0.5))
}

/** A tulip. 9 wide, 8 tall, on a stem with two long leaves. */
const TULIP = [
  '.k..k..k.',
  'kRkkRkkRk',
  'kRRkRkRRk',
  'kRRRRRRRk',
  'kRhRRRRRk',
  'kRhRRRRdk',
  '.kRRRRdk.',
  '..kkkkk..',
]

function tulip(img: PixelImage, set: TileSet): void {
  const petal = set.petal ?? set.red
  line(img, 11, 16, 11, 24, set.green)
  leafPair(img, set, 11.5, 24, 9, 2.2, 60)
  stamp(img, 7, 9, TULIP, { R: petal, h: tint(set, petal, 0.45), d: shade(set, petal, 0.3), k: shade(set, petal, 0.6) })
}

/** Biscuit: a sunflower, the color of a tennis ball's best friend. */
function sunflower(img: PixelImage, set: TileSet): void {
  // Two pixels right of center, the petal tip by the corner index a pixel short.
  line(img, 13, 17, 13, 24, set.green)
  leafPair(img, set, 13.5, 21.5, 6.5, 2.3, 25)
  const s = newLayer()
  const cx = 13.5
  const cy = 11.5
  paint(s, (px, py, x, y) => {
    const dx = px - cx
    const dy = py - cy
    const d = Math.hypot(dx, dy)
    const a = Math.atan2(dy, dx)
    if (d > 4.3 + 2 * Math.abs(Math.cos(a * 6))) return undefined
    if (d < 3) return (x + y) % 2 === 0 ? 0x5a3412 : 0x7a4a1c
    return d < 4.2 ? 0xf2a51c : 0xffcd2e
  })
  eachIn({ x0: 1, y0: 1, x1: 8, y1: 8 }, (x, y) => setPixel(s, x, y, 0, 0))
  outline(s, 0x8a4a12)
  lay(img, s)
}

/** Bubbles: a water lily on a lily pad. */
function lotus(img: PixelImage, set: TileSet): void {
  const pad = newLayer()
  paint(pad, (px, py) => {
    const dx = (px - 11.5) / 8.6
    const dy = (py - 21.5) / 2.9
    if (dx * dx + dy * dy > 1) return undefined
    if (py < 21.5 && Math.abs(px - 15) < (21.5 - py) * 0.8) return undefined
    return set.green
  })
  outline(pad, shade(set, set.green, 0.5))
  lay(img, pad)
  const pink = set.petal ?? 0xff7aa8
  for (const [deg, len, wid] of [
    [-165, 6.5, 2.1],
    [-15, 6.5, 2.1],
    [-130, 8, 2.4],
    [-50, 8, 2.4],
    [-90, 10, 2.6],
  ]) {
    const l = newLayer()
    leaf(l, 11.5, 19.5, len, wid, deg, pink, tint(set, pink, 0.5))
    outline(l, shade(set, pink, 0.5))
    lay(img, l)
  }
}

/** A toothed leaf (a dandelion's): like `leaf`, with a sawtooth edge. */
function toothedLeaf(img: PixelImage, x0: number, y0: number, len: number, wid: number, deg: number, fill: Rgb): void {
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
    const tooth = 0.55 + 0.45 * ((u / 2.2) % 1)
    return Math.abs(v) <= wid * Math.sin(Math.PI * t) ** 0.7 * tooth ? fill : undefined
  })
}

/** Archie: a dandelion clock with teal seed tips, two seeds drifting off. */
function dandelion(img: PixelImage, set: TileSet): void {
  const teal = set.petal ?? set.accentA
  // A pixel right of and below center, so the clock clears the corner index; the seeds stay put.
  const leaves = newLayer()
  toothedLeaf(leaves, 12.5, 25, 7, 1.7, -150, set.green)
  toothedLeaf(leaves, 12.5, 25, 7, 1.7, -30, set.green)
  outline(leaves, shade(set, set.green, 0.5))
  lay(img, leaves)
  line(img, 12, 18, 12, 25, set.green)
  const cx = 12.5
  const cy = 12.5
  const head = newLayer()
  disc(head, cx, cy, 6.2, mix(set.face, teal, 0.12))
  const spoke = mix(teal, set.face, 0.45)
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6 + Math.PI / 12
    line(head, 12, 12, Math.round(12 + Math.cos(a) * 4.6), Math.round(12 + Math.sin(a) * 4.6), spoke)
  }
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6 + Math.PI / 12
    setPixel(head, Math.floor(cx + Math.cos(a) * 5.6), Math.floor(cy + Math.sin(a) * 5.6), teal)
  }
  disc(head, cx, cy, 1.3, shade(set, set.green, 0.4))
  lay(img, head)
  // Two seeds drifting up and to the right.
  for (const [x, y] of [
    [18, 5],
    [20, 9],
  ]) {
    setPixel(img, x, y, teal)
    setPixel(img, x - 1, y, spoke)
    setPixel(img, x + 1, y, spoke)
    setPixel(img, x, y + 1, spoke)
  }
}

/** Leo: a rust tiger lily, black-spotted like a Min Pin is black and rust. */
function tigerLily(img: PixelImage, set: TileSet): void {
  const petal = set.petal ?? set.accentA
  // Two pixels right of center and a pixel lower on its stem, the petal tip by the corner index a
  // pixel short.
  line(img, 13, 18, 13, 24, set.green)
  leafPair(img, set, 13.5, 23.5, 7, 1.7, 40)
  const cx = 13.5
  const cy = 12.5
  const s = newLayer()
  for (let k = 0; k < 6; k++) leaf(s, cx, cy, 7.4, 2.4, k * 60 - 90, petal, tint(set, petal, 0.35))
  eachIn({ x0: 1, y0: 1, x1: 8, y1: 8 }, (x, y) => setPixel(s, x, y, 0, 0))
  setPixel(s, 7, 9, 0, 0)
  outline(s, shade(set, petal, 0.55))
  lay(img, s)
  const spot = 0x2a1810
  for (let k = 0; k < 6; k++) {
    const a = ((k * 60 - 90) * Math.PI) / 180
    for (const [r, side] of [
      [3.6, 1],
      [5, -1],
    ]) {
      const x = cx + Math.cos(a) * r - Math.sin(a) * side
      const y = cy + Math.sin(a) * r + Math.cos(a) * side
      setPixel(img, Math.floor(x), Math.floor(y), spot)
    }
  }
  disc(img, cx, cy, 1.3, 0xd8e070)
}


/** Jimothy: a scavenged soup can for a planter, with one bright flower in it. */
function tinCan(img: PixelImage, set: TileSet): void {
  const petal = set.petal ?? set.accentB
  // The flower leans two pixels right on its stem, clear of the corner index.
  line(img, 13, 12, 11, 17, set.green)
  outlinedLeaf(img, set, 11.5, 15.5, 5, 1.8, -155)
  outlinedLeaf(img, set, 11.5, 14.5, 5, 1.8, -25)
  const head = newLayer()
  for (let k = 0; k < 6; k++) {
    const a = ((k * 60 - 90) * Math.PI) / 180
    disc(head, 13.5 + Math.cos(a) * 2.9, 9.5 + Math.sin(a) * 2.9, 1.9, petal)
  }
  disc(head, 13.5, 9.5, 1.6, 0x6a3e18)
  setPixel(head, 13, 9, 0x9a6230)
  outline(head, shade(set, petal, 0.55))
  lay(img, head)
  const steel = 0xb4bcc2
  const can = newLayer()
  fillRect(can, 7, 17, 10, 8, steel)
  fillRect(can, 7, 19, 10, 4, set.red)
  fillRect(can, 7, 20, 10, 1, mix(set.red, WHITE, 0.55))
  fillRect(can, 8, 17, 1, 8, mix(steel, WHITE, 0.55))
  fillRect(can, 8, 19, 1, 4, mix(set.red, WHITE, 0.35))
  fillRect(can, 15, 17, 2, 8, mix(steel, 0x4a5258, 0.35))
  fillRect(can, 15, 19, 2, 4, shade(set, set.red, 0.3))
  fillRect(can, 7, 23, 10, 1, mix(steel, 0x4a5258, 0.3))
  setPixel(can, 13, 17, mix(steel, 0x4a5258, 0.5)) // a dent in the rim
  setPixel(can, 12, 18, mix(steel, 0x4a5258, 0.3))
  outline(can, set.outline)
  lay(img, can)
}

/** Cloudy: a hydrangea head, a puffy cloud of tiny blue and lilac florets. */
function hydrangea(img: PixelImage, set: TileSet): void {
  outlinedLeaf(img, set, 11.5, 19.5, 7.5, 2.6, 155)
  outlinedLeaf(img, set, 11.5, 19.5, 7.5, 2.6, 25)
  line(img, 11, 18, 11, 25, set.green)
  const blue = set.petal ?? set.blue
  const lilac = set.petalCenter ?? set.accentB
  const parts: [number, number, number][] = [
    [8, 12.5, 3.5],
    [15, 12.5, 3.5],
    [11.5, 9.6, 3.8],
    [11.5, 14.6, 3.6],
    [6.4, 15.4, 2.3],
    [16.6, 15.4, 2.3],
  ]
  // A pixel lower than it was, its top corners squared off a little to clear the corner index.
  const notch = (x: number, y: number) => {
    const m = Math.min(x, 23 - x)
    return (m <= 7 && y <= 9) || (m <= 8 && y <= 8)
  }
  const s = newLayer()
  paint(s, (px, py, x, yy) => {
    if (notch(x, yy) || !parts.some(([cx, cy, r]) => (px - cx) ** 2 + (py - cy) ** 2 <= r * r)) return undefined
    // Florets laid out as when the head sat a pixel higher.
    const y = yy - 1
    const off = Math.floor(y / 3) % 2 ? 1 : 0
    const cell = Math.floor((x + off) / 3) + Math.floor(y / 3) * 7
    const lx = (x + off) % 3
    const ly = y % 3
    const c = [blue, lilac, mix(blue, WHITE, 0.3)][cell % 3]
    if (lx === 1 && ly === 1) return mix(c, WHITE, 0.75)
    if (lx === 1 || ly === 1) return c
    return shade(set, c, 0.3)
  })
  outline(s, shade(set, blue, 0.55))
  lay(img, s)
}

/** Professor Hoot: a Scottish thistle, as tweedy as flowers get. */
function thistle(img: PixelImage, set: TileSet): void {
  const purple = set.petal ?? 0x9a5aa8
  // Two pixels right of center and one down, so the tuft clears the corner index.
  const leaves = newLayer()
  toothedLeaf(leaves, 13.5, 22.5, 7.5, 2, -160, set.green)
  toothedLeaf(leaves, 13.5, 20.5, 7, 1.9, -20, set.green)
  outline(leaves, shade(set, set.green, 0.5))
  lay(img, leaves)
  line(img, 13, 16, 13, 25, set.green)
  line(img, 14, 16, 14, 25, shade(set, set.green, 0.3))
  const tuft = newLayer()
  for (let a = -160; a <= -20; a += 14) {
    const r = (a * Math.PI) / 180
    line(tuft, 13, 12, Math.round(13.5 + Math.cos(r) * 6), Math.round(11.5 + Math.sin(r) * 6), purple)
    line(tuft, 14, 12, Math.round(14 + Math.cos(r) * 5.5), Math.round(11.5 + Math.sin(r) * 5.5), purple)
  }
  for (let a = -150; a <= -30; a += 24) {
    const r = (a * Math.PI) / 180
    setPixel(tuft, Math.round(13.5 + Math.cos(r) * 5.4), Math.round(11.5 + Math.sin(r) * 5.4), tint(set, purple, 0.55))
  }
  outline(tuft, shade(set, purple, 0.5))
  lay(img, tuft)
  const bulb = newLayer()
  paint(bulb, (px, py, x, y) => {
    if (((px - 13.5) / 3.4) ** 2 + ((py - 14.5) / 2.6) ** 2 > 1) return undefined
    return (x + y) % 3 === 0 || (x - y + 29) % 3 === 0 ? shade(set, set.green, 0.3) : tint(set, set.green, 0.2)
  })
  outline(bulb, shade(set, set.green, 0.55))
  lay(img, bulb)
}

/** Captain Shell: a desert tortoise's favorite snack, a prickly pear in bloom. */
function pricklyPear(img: PixelImage, set: TileSet): void {
  // Two pixels right of center, the left bloom on its pad's inner shoulder, clear of the corner index.
  const pad = newLayer()
  ellipse(pad, 13.5, 20.5, 3.8, 4.6, set.green)
  ellipse(pad, 9.3, 13.8, 2.6, 3.4, set.green, -22)
  ellipse(pad, 17.7, 13.4, 2.6, 3.4, set.green, 22)
  paint(pad, (_px, _py, x, y) =>
    alphaAt(pad, x, y) && hash(x - 2, y, 4) < 0.16 ? mix(set.face, WHITE, 0.6) : undefined,
  )
  outline(pad, shade(set, set.green, 0.5))
  lay(img, pad)
  for (const [x, y] of [
    [12, 18],
    [8, 12],
    [17, 12],
  ])
    setPixel(img, x, y, tint(set, set.green, 0.4))
  const petal = set.petal ?? set.red
  for (const [cx, cy] of [
    [10.5, 10],
    [18.5, 8.5],
  ]) {
    const b = newLayer()
    disc(b, cx - 1.2, cy, 1.4, petal)
    disc(b, cx + 1.2, cy, 1.4, petal)
    disc(b, cx, cy - 1, 1.4, tint(set, petal, 0.3))
    setPixel(b, Math.floor(cx), Math.floor(cy), 0xffd84a)
    outline(b, shade(set, petal, 0.5))
    lay(img, b)
  }
  const bud = newLayer()
  ellipse(bud, 13.5, 15.4, 1.1, 1.5, tint(set, petal, 0.2))
  outline(bud, shade(set, petal, 0.5))
  lay(img, bud)
}

/** Purist: lily of the valley, white bells hanging from an arching stem over two tall leaves. */
function lilyOfTheValley(img: PixelImage, set: TileSet): void {
  outlinedLeaf(img, set, 9.5, 24.5, 12, 2.1, -112)
  outlinedLeaf(img, set, 10.5, 24.5, 7, 1.7, -140)
  const stem = shade(set, set.green, 0.1)
  line(img, 11, 24, 11, 9, stem)
  for (const [x, y] of [
    [12, 8],
    [13, 7],
    [14, 7],
    [15, 7],
    [16, 8],
    [17, 8],
    [18, 9],
    [19, 10],
    [19, 11],
  ])
    setPixel(img, x, y, stem)
  const bells = newLayer()
  const BELL = ['.ww.', 'wwws', 'wwws', 'wwws', 'w.ws']
  for (const [x, y] of [
    [11, 10],
    [14, 9],
    [17, 11],
    [18, 16],
  ])
    stamp(bells, x, y, BELL, { w: 0xe2f4e9, s: tint(set, set.accentA, 0.45) })
  outline(bells, shade(set, set.green, 0.35))
  lay(img, bells)
  for (const [x, y] of [
    [12, 9],
    [15, 8],
    [18, 10],
    [19, 12],
    [19, 13],
    [19, 14],
    [19, 15],
  ])
    setPixel(img, x, y, stem)
}

/** Ten Mojitos: lime blossoms and a little lime on a leafy branch. */
function limeBlossom(img: PixelImage, set: TileSet): void {
  const bark = 0x5a4a2a
  line(img, 6, 24, 15, 10, bark)
  line(img, 7, 24, 16, 10, bark)
  line(img, 11, 18, 17, 17, bark)
  outlinedLeaf(img, set, 9.5, 20, 6.5, 2.2, 200, 0x3f9a3a)
  outlinedLeaf(img, set, 13.5, 14, 6, 2.1, -15, 0x3f9a3a)
  outlinedLeaf(img, set, 16.5, 17.5, 4.5, 1.7, 40, 0x3f9a3a)
  const lime = newLayer()
  disc(lime, 8.5, 13, 2.8, 0x8cc63a)
  setPixel(lime, 7, 11, 0xd8f29a)
  setPixel(lime, 8, 11, 0xc4e872)
  setPixel(lime, 7, 12, 0xc4e872)
  outline(lime, 0x3a6a1c)
  lay(img, lime)
  setPixel(img, 10, 10, bark)
  const petal = set.petal ?? WHITE
  const center = set.petalCenter ?? 0xffd84a
  for (const [cx, cy, r] of [
    [15.5, 8.5, 2.2],
    [18.5, 14.5, 1.7],
  ]) {
    const b = newLayer()
    for (let k = 0; k < 5; k++) {
      const a = ((k * 72 - 90) * Math.PI) / 180
      disc(b, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.75, petal)
    }
    disc(b, cx, cy, 0.9, center)
    outline(b, mix(set.green, set.outline, 0.3))
    lay(img, b)
  }
}

/** Solid Gold: a chrysanthemum, the imperial flower, in cream and gold. */
function chrysanthemum(img: PixelImage, set: TileSet): void {
  const leaves = newLayer()
  toothedLeaf(leaves, 11.5, 23.5, 7, 2.2, -160, set.green)
  toothedLeaf(leaves, 11.5, 23.5, 7, 2.2, -20, set.green)
  outline(leaves, shade(set, set.green, 0.5))
  lay(img, leaves)
  line(img, 11, 19, 11, 25, set.green)
  const petal = set.petal ?? set.accentA
  const center = set.petalCenter ?? set.accentB
  const head = newLayer()
  for (let k = 0; k < 16; k++) leaf(head, 11.5, 13.5, 6, 1.25, k * 22.5 + 11, petal)
  for (let k = 0; k < 12; k++) leaf(head, 11.5, 13.5, 4.6, 1.15, k * 30, mix(petal, center, 0.35))
  disc(head, 11.5, 13.5, 1.6, center)
  outline(head, shade(set, center, 0.45))
  lay(img, head)
  setPixel(img, 11, 13, mix(center, WHITE, 0.5))
}

/** Peppermint: a poinsettia, red bracts over green leaves. */
function poinsettia(img: PixelImage, set: TileSet): void {
  const red = set.petal ?? set.red
  const g = newLayer()
  // the top two leaves turn out a little, clear of the corner index
  for (let k = 0; k < 5; k++) leaf(g, 11.5, 15.5, 9, 2.2, k * 72 - 54 + (k === 0 ? 15 : k === 4 ? -15 : 0), set.green, tint(set, set.green, 0.3))
  outline(g, shade(set, set.green, 0.5))
  lay(img, g)
  const b = newLayer()
  for (let k = 0; k < 6; k++) leaf(b, 11.5, 15.5, 7.5, 2.5, k * 60 - 90, red, tint(set, red, 0.4))
  for (let k = 0; k < 6; k++) leaf(b, 11.5, 15.5, 4.8, 1.8, k * 60 - 60, shade(set, red, 0.15))
  outline(b, shade(set, red, 0.55))
  lay(img, b)
  const c = set.petalCenter ?? 0xffd23a
  for (const [x, y] of [
    [11, 15],
    [12, 15],
    [11, 16],
    [12, 16],
  ])
    setPixel(img, x, y, (x + y) % 2 ? c : mix(c, set.green, 0.5))
}

/** Arcade: an 8-bit flower in chunky 2x2 pixels. */
const PIXEL_FLOWER = ['.pp..pp.', 'pPPppPPp', 'pPPyyPPp', '.ppyypp.', 'pPPppPPp', 'pPPggPPp', '.ppggpp.', 'LL.gg.LL', 'LLLggLLL']

function pixelFlower(img: PixelImage, set: TileSet): void {
  const petal = set.petal ?? set.accentB
  // two rows low, clear of the corner index: the foot of the leaves runs off the bottom row
  bigPixels(img, 4, 9, PIXEL_FLOWER, {
    p: shade(set, petal, 0.25),
    P: petal,
    y: set.petalCenter ?? 0xffe23a,
    g: set.green,
    L: tint(set, set.green, 0.15),
  })
}

/** Greenhouse: a fat little succulent in a terracotta pot, with a pink flower stalk. */
function succulent(img: PixelImage, set: TileSet): void {
  const leafC = set.petal ?? set.accentA
  const tip = set.petalCenter ?? set.accentB
  line(img, 13, 13, 16, 7, set.green)
  line(img, 16, 7, 17, 6, set.green)
  for (const [x, y] of [
    [17, 5],
    [18, 6],
    [16, 5],
    [15, 8],
  ])
    setPixel(img, x, y, tip)
  setPixel(img, 17, 6, mix(tip, WHITE, 0.4))
  const r = newLayer()
  for (const [deg, len, wid] of [
    [-175, 6, 1.9],
    [-5, 6, 1.9],
    [-145, 6.6, 2],
    [-35, 6.6, 2],
    [-115, 6.4, 2],
    [-65, 6.4, 2],
  ])
    leaf(r, 11.5, 17.5, len, wid, deg, leafC, tint(set, leafC, 0.4))
  for (const deg of [-130, -90, -50]) leaf(r, 11.5, 17.5, 4.2, 1.6, deg, tint(set, leafC, 0.25))
  outline(r, shade(set, leafC, 0.5))
  lay(img, r)
  for (const [deg, len] of [
    [-175, 6],
    [-5, 6],
    [-145, 6.6],
    [-35, 6.6],
    [-115, 6.4],
    [-65, 6.4],
  ]) {
    const a = (deg * Math.PI) / 180
    setPixel(img, Math.floor(11.5 + Math.cos(a) * (len - 0.6)), Math.floor(17.5 + Math.sin(a) * (len - 0.6)), tip)
  }
  const pot = newLayer()
  poly(pot, [
    [7, 18],
    [17, 18],
    [16, 25],
    [8, 25],
  ], set.back)
  fillRect(pot, 7, 18, 10, 2, set.backHighlight)
  fillRect(pot, 7, 20, 10, 1, set.backShade)
  fillRect(pot, 9, 21, 1, 3, mix(set.back, WHITE, 0.3))
  outline(pot, set.outline)
  clip(pot, { x0: 0, y0: 17, x1: 23, y1: 25 })
  lay(img, pot)
}

/** Starry Night: a moonflower, a pale trumpet that opens at night, on a twining vine. */
function moonflower(img: PixelImage, set: TileSet): void {
  const vine = newLayer()
  for (let y = 16; y <= 25; y++) setPixel(vine, Math.round(11 + Math.sin(y * 0.8) * 1.6), y, set.green)
  lay(img, vine)
  // the flower sits low, behind its leaves, to clear the corner index
  const petal = set.petal ?? WHITE
  const head = newLayer()
  disc(head, 11.5, 14.5, 6, petal)
  outline(head, shade(set, set.accentB, 0.35))
  lay(img, head)
  const star = set.petalCenter ?? 0xfff0a0
  for (let k = 0; k < 5; k++) {
    const a = ((k * 72 - 90) * Math.PI) / 180
    line(img, 11, 14, Math.round(11.5 + Math.cos(a) * 4.6 - 0.5), Math.round(14.5 + Math.sin(a) * 4.6 - 0.5), mix(star, set.accentB, 0.25))
  }
  disc(img, 11.5, 14.5, 1.5, star)
  for (const [x, y, deg] of [
    [10.5, 20.5, 200],
    [12.5, 23, -25],
  ]) {
    const l = newLayer()
    paint(l, (px, py) => {
      const a = (deg * Math.PI) / 180
      const u = (px - x) * Math.cos(a) + (py - y) * Math.sin(a)
      const v = -(px - x) * Math.sin(a) + (py - y) * Math.cos(a)
      // a heart: two lobes near the stem, a point at the far end
      if (u < 0 || u > 6) return undefined
      const half = u < 2.6 ? 1.2 + Math.sqrt(Math.max(0, 2.6 * 2.6 - (u - 2.6) ** 2)) * 0.75 : 2.6 * (1 - (u - 2.6) / 3.4) + 0.2
      return Math.abs(v) <= half ? set.green : undefined
    })
    outline(l, shade(set, set.green, 0.5))
    lay(img, l)
  }
  twinkle(img, 20, 4, set.accentA)
  twinkle(img, 20, 18, set.accentA)
}

const FLOWERS: Record<FlowerArt, Draw> = {
  daisy,
  hibiscus,
  neon: neonFlower,
  'tin-can': tinCan,
  hydrangea,
  crayon: crayonFlower,
  deco: decoFlower,
  plum,
  rose,
  tulip,
  sunflower,
  lotus,
  thistle,
  'prickly-pear': pricklyPear,
  dandelion,
  'tiger-lily': tigerLily,
  'lily-of-the-valley': lilyOfTheValley,
  'lime-blossom': limeBlossom,
  chrysanthemum,
  poinsettia,
  pixel: pixelFlower,
  succulent,
  moonflower,
  trillium: trilliumFlower,
  dahlia: dahliaFlower,
  starburst: starburstFlower,
  wheat: vizigeFlower,
  edelweiss: trollFlower,
  fireweed: bigfootFlower,
  orchid: frazzleFlower,
  'test-tube': ikeFlower,
  poppy: kapowFlower,
  'string-lights': leninFlower,
}

// ---------------------------------------------------------------------------------------------
// Jokers: one picture per style, most with JOKER spelled underneath. The picture fits x 2-21 and
// y 7-19 (higher on the right, clear of the corner index).


/** Home Game: a three-point jester hat with bells, outlined in ink. 19 wide, 12 tall. */
const JESTER_HAT = [
  '.........k.........',
  '........kpk........',
  '...kkk.kpppk.kkk...',
  '..kLLLk.kpk.kRRRk..',
  '.kLLLLLkkMkkRRRRRk.',
  'kLLLkLLLMMMRRRkRRRk',
  'kLLk.kLLMMMRRk.kRRk',
  'koLk..kLMMMRk..kRpk',
  'kook.kkMMMMMkk.kppk',
  '.kk.kkkkkkkkkkk.kk.',
  '....kkqkkqkkqkk....',
  '.....kkkkkkkkk.....',
]

function jester(img: PixelImage, set: TileSet): void {
  stamp(img, 2, 7, JESTER_HAT, {
    L: set.accentA,
    M: set.blue,
    R: set.accentB,
    o: set.accentB,
    p: set.accentA,
    q: set.accentB,
    k: set.ink,
  })
  jokerWord(img, set.ink)
}

/** Havana Patio: a happy joker wearing a tilted cocktail umbrella as a hat. */
function umbrella(img: PixelImage, set: TileSet): void {
  const face = newLayer()
  disc(face, 11.5, 15.4, 4.4, 0xffdcbc)
  outline(face, set.ink)
  for (const [x, y] of [
    [8, 15],
    [9, 14],
    [10, 15],
    [13, 15],
    [14, 14],
    [15, 15],
  ])
    setPixel(face, x, y, set.ink)
  for (const [x, y] of [
    [10, 17],
    [11, 18],
    [12, 18],
    [13, 17],
  ])
    setPixel(face, x, y, set.red)
  setPixel(face, 8, 17, tint(set, set.accentA, 0.25))
  setPixel(face, 15, 17, tint(set, set.accentA, 0.25))
  lay(img, face)
  // The umbrella: a striped dome turned 15 degrees, its stick planted in the joker's head.
  line(img, 11, 11, 13, 8, 0x8a5a2b)
  const canopy = newLayer()
  const a = (15 * Math.PI) / 180
  const stripes = [set.accentA, WHITE, set.accentB, WHITE, set.accentA]
  paint(canopy, (px, py) => {
    const dx = px - 13
    const dy = py - 8.6
    const u = dx * Math.cos(a) + dy * Math.sin(a)
    const v = -(-dx * Math.sin(a) + dy * Math.cos(a))
    if (v < 0 || (u / 6.8) ** 2 + (v / 4.4) ** 2 > 1) return undefined
    const k = Math.min(4, Math.floor(((Math.atan2(v, u) / Math.PI) * 5) % 5))
    return stripes[4 - k]
  })
  outline(canopy, set.ink)
  lay(img, canopy)
  setPixel(img, 12, 3, set.ink)
  jokerWord(img, set.ink)
}

/** A martini glass in neon tube, with an olive. 13 wide, 10 tall. */
const MARTINI = [
  'ppppppppppppp',
  '.p......s..p.',
  '..p...os..p..',
  '...p.ooo.p...',
  '....p.o.p....',
  '.....p.p.....',
  '......p......',
  '......p......',
  '......p......',
  '....ppppp....',
]

/** Night Lounge: a little neon sign, glass and word. */
function neonSign(img: PixelImage, set: TileSet): void {
  stamp(img, 5, 9, MARTINI, { p: set.accentA, o: set.green, s: set.accentB })
  twinkle(img, 19, 10, set.accentB)
  twinkle(img, 4, 17, set.accentB)
  jokerWord(img, set.blue)
}

/** Jimothy: a raccoon's masked face. 17 wide, 12 tall: its ears are short, to clear the corner index. */
const RACCOON = [
  '.kk...........kk.',
  'kgdkkkkkkkkkkkdgk',
  '.kgggwwwwwwwgggk.',
  'kggwwwgggggwwwggk',
  'kgMMMMMgggMMMMMgk',
  'kMMwkMMMgMMMkwMMk',
  'kMMMMMMwwwMMMMMMk',
  '.kgMMMwwwwwMMMgk.',
  '..kggwwkkkwwggk..',
  '...kgwwwkwwwgk...',
  '....kkwwwwwkk....',
  '......kkkkk......',
]

function raccoon(img: PixelImage, set: TileSet): void {
  stamp(img, 3, 9, RACCOON, { k: 0x1e2024, g: set.accentA, d: 0x585d66, w: 0xf6f6f2, M: 0x3a3d45 })
  jokerWord(img, set.ink, 21)
}

/** A star drawn in crayon, smiling. 15 wide, 13 tall. */
const CRAYON_STAR = [
  '.......o.......',
  '......oyo......',
  '......oyo......',
  '.....oyyyo.....',
  'ooooooyyyoooooo',
  '.oyyyyyyyyyyyo.',
  '..oyykyyykyyo..',
  '...oykyyykyo...',
  '...oyykkkyyo...',
  '..oyyyyyyyyyo..',
  '..oyyyoooyyyo..',
  '.oyyoo...ooyyo.',
  '.ooo.......ooo.',
]

/** Little Pip: a crayon scribble star and a wobbly rainbow JOKER. */
function scribble(img: PixelImage, set: TileSet): void {
  stamp(img, 4, 6, CRAYON_STAR, { o: 0xff7b1c, y: set.accentA, k: set.ink })
  // Scribbled fill: diagonal strokes with paper between them.
  for (let y = 6; y < 19; y++)
    for (let x = 4; x < 19; x++)
      if (alphaAt(img, x, y) && colorAt(img, x, y) === set.accentA && (x + y) % 3 === 0)
        setPixel(img, x, y, mix(set.accentA, set.face, 0.6))
  const colors = [set.red, 0xff8a1f, set.green, set.blue, 0x9b59d9]
  ;[...'JOKER'].forEach((ch, i) => stamp(img, 2 + i * 4, 20 + (i % 2), FONT[ch], { '#': colors[i] }))
}

/** Pearl 1937: an art deco sunburst fan over a stepped base, with a pearl. */
function deco(img: PixelImage, set: TileSet): void {
  const cx = 11.5
  const cy = 17
  paint(img, (px, py) => {
    const dx = px - cx
    const dy = py - cy
    if (dy > 0) return undefined
    const d = Math.hypot(dx, dy)
    if (d > 9.2) return undefined
    if (d > 8.2) return set.ink
    if (d < 3.3) return d < 2.5 ? undefined : set.ink
    const f = Math.atan2(-dy, dx) / (Math.PI / 9)
    return Math.floor(f) % 2 === 0 ? set.accentA : set.accentB
  })
  disc(img, 11.5, 16.5, 2.1, set.accentB)
  setPixel(img, 10, 15, WHITE)
  fillRect(img, 2, 17, 19, 1, set.ink)
  fillRect(img, 5, 18, 13, 1, set.accentA)
  jokerWord(img, set.ink)
}

/** Grandmaster Lin: a carved jade bi disc on a red cord. */
function jadeDisc(img: PixelImage, set: TileSet): void {
  // A pixel lower than the other jokers, word and all, to clear the corner index.
  const cx = 11.5
  const cy = 14
  paint(img, (px, py, x, y) => {
    const d = Math.hypot(px - cx, py - cy)
    if (d > 6.6 || d < 2) return undefined
    if (d > 5.8 || d < 2.8) return set.backShade
    if (x % 2 === 0 && y % 2 === (x % 4 === 0 ? 1 : 0)) return set.backHighlight
    return set.back
  })
  line(img, 11, 5, 11, 7, set.accentA)
  stamp(img, 10, 2, ['.r.', 'rRr', '.r.'], { r: set.accentA, R: set.accentB })
  jokerWord(img, set.ink, 21)
}

/** Gary: the word JOKER. That's it. */
function plain(img: PixelImage, set: TileSet): void {
  drawText(img, 2, 14, 'JOKER', set.ink)
}

/** A quad roller skate with a star decal and teal wheels. 17 wide, 15 tall. */
const SKATE = [
  '...kkkkk.........',
  '...kPPPk.........',
  '...kwwPk.........',
  '...kPPPk.........',
  '...kwwPk.........',
  '..kPPPPkkkk......',
  '..kPPPPPPPPkk....',
  '..kPPPyPPPPPPk...',
  '..kPPyyyPPPPPPk..',
  '..kPPPyPPPPPPPrk.',
  '..kkkkkkkkkkkkkk.',
  '...kssssssssssk..',
  '..kWWk.....kWWk..',
  '..kWWk.....kWWk..',
  '...kk.......kk...',
]

/** Rhonda Rush: her skate. */
function skate(img: PixelImage, set: TileSet): void {
  // Two pixels right of center, the cuff a pixel slimmer at the back, so it clears the corner index.
  stamp(img, 5, 5, SKATE, {
    k: set.ink,
    P: set.accentA,
    w: WHITE,
    y: set.motifAlt ?? 0xfff06a,
    r: set.red,
    s: 0xa7adb5,
    W: set.accentB,
  })
  jokerWord(img, set.ink)
}

/** A chew bone with bite marks. 18 wide, 9 tall. */
const BONE = [
  '.kkk..........kkk.',
  'kwwwk........kwwwk',
  'kwwwwkkkkkkkkwwwwk',
  '.kwwwwwkwkwwwwwwk.',
  '.kwwwwwwwwwwwwwwk.',
  '.kwwssssssssssswk.',
  'kwwwwkkkkkkkkwwssk',
  'kwssk........kssk.',
  '.kkk..........kk..',
]

/** Biscuit: a squeaky bone. */
function bone(img: PixelImage, set: TileSet): void {
  stamp(img, 3, 11, BONE, { k: set.ink, w: set.accentA, s: mix(set.accentA, set.faceShade, 0.8) })
  stamp(img, 15, 5, ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: set.red })
  jokerWord(img, set.ink)
}

/** A little horned goldfish facing left. 8 wide, 5 tall. */
const FISH = ['...h....', '..ooo..f', '.oeoooff', '.ooowoff', '..ooo..f']

/** Bubbles: a big bubble with Bubbles inside it. */
function bubble(img: PixelImage, set: TileSet): void {
  // Two pixels right of center, the little bubble beside it with it, so it clears the corner index.
  const cx = 13.5
  const cy = 12.5
  const r = 6.6
  const rim = shade(set, set.accentB, 0.2)
  disc(img, cx, cy, r, mix(set.face, set.accentB, 0.15))
  ring(img, cx, cy, r - 1, r, rim)
  paint(img, (px, py) => {
    const d = Math.hypot(px - cx, py - cy)
    const a = (Math.atan2(py - cy, px - cx) * 180) / Math.PI
    return d > r - 2.4 && d < r - 1.3 && a > -165 && a < -105 ? WHITE : undefined
  })
  stamp(img, 10, 10, FISH, { o: set.accentA, e: set.ink, f: mix(set.accentA, WHITE, 0.35), w: WHITE, h: 0xfff2c8 })
  ring(img, 18.5, 4.5, 0.8, 1.8, rim)
  setPixel(img, 18, 4, WHITE)
  ring(img, 21, 17.5, 0.3, 1.3, rim)
  ring(img, 4.5, 18, 0.3, 1.2, rim)
  jokerWord(img, set.ink)
}

/** First jokerless Mah Jongg: a clean mint sprig. */
function mintSprig(img: PixelImage, set: TileSet): void {
  const s = newLayer()
  line(s, 11, 11, 11, 19, set.accentB)
  const vein = mix(set.accentA, WHITE, 0.45)
  leaf(s, 11.5, 16, 7.5, 2.7, -155, set.accentA, vein)
  leaf(s, 11.5, 16, 7.5, 2.7, -25, set.accentA, vein)
  leaf(s, 11.5, 12, 7.5, 2.6, -90, set.accentA, vein)
  outline(s, set.accentB)
  lay(img, s)
  jokerWord(img, set.ink)
}

/** A mojito: highball glass, mint, ice, a lime wheel on the rim and a striped straw. 15 wide, 16 tall. */
const MOJITO = [
  '..............r',
  '.............w.',
  '.....LLLL...r..',
  '....LlllLL.w...',
  '...LlpllplL....',
  'kgggggggggrgk..',
  'kqqmmqqqqRqqk..',
  'khqmMmqqRqqqk..',
  'khqqmqqRqiiik..',
  'khiiiqqRqiiik..',
  'khiiiqRqqiiik..',
  'khiiiqRqqqqqk..',
  'khqqqqRqmmqqk..',
  'khqqqqqmMmqqk..',
  '.kqqqqqqqqqk...',
  '..kkkkkkkkk....',
]

/** Ten Mah Jonggs: your tenth mojito. */
function mojito(img: PixelImage, set: TileSet): void {
  const liquid = mix(set.face, set.accentA, 0.45)
  stamp(img, 5, 4, MOJITO, {
    k: set.outline,
    g: 0xf4fff6,
    h: mix(liquid, WHITE, 0.6),
    q: liquid,
    m: set.accentB,
    M: shade(set, set.accentB, 0.4),
    i: 0xf4fffb,
    R: mix(set.red, liquid, 0.4),
    r: set.red,
    w: WHITE,
    L: 0x4f9a24,
    l: 0xd4f27a,
    p: 0xf8ffe0,
  })
  jokerWord(img, set.ink)
}


/** Solid Gold: a big sparkle and two little ones. */
function sparkle(img: PixelImage, set: TileSet): void {
  const s = newLayer()
  sparkleShape(s, 11.5, 12.5, 7.8, set.accentA, 2)
  sparkleShape(s, 18.5, 5.5, 3, set.accentA, 0.8)
  sparkleShape(s, 4.5, 14.5, 2.6, set.accentA, 0.8)
  outline(s, set.ink)
  lay(img, s)
  jokerWord(img, set.ink)
}

/**
 * A blue merle corgi's face: big fluffy ears, a pirate patch over one ice-blue eye, a white blaze
 * down to the muzzle, a big smile with the tongue out over his teal harness collar. 17 wide, 16 tall.
 */
const CORGI = [
  '....k.......k....',
  '...kmk.....kmk...',
  '...kmfk...kfmk...',
  '...kmfmk.kmfmk...',
  '...kmpfmkmfpmk...',
  '.kmmfpfmmmfpfmmk.',
  'kmmmffmmwmmffmmmk',
  'kddddmmmwmmmssmmk',
  'kdddeedwwwdeesmmk',
  'kmddeodwwwdoedmmk',
  '.kmddwwwwwwwmmsk.',
  '.kmmwwwwwwwwwmmk.',
  '..kmwwwnnnwwwmk..',
  '...kwkwwnwwkwk...',
  '...kwwktttkwwk...',
  '...hhhhktkhhhh...',
]

/** Archie: his own face. */
function corgi(img: PixelImage, set: TileSet): void {
  // Two pixels right of center, his ears a pixel slimmer at their base, so his ear clears the corner index.
  stamp(img, 5, 4, CORGI, {
    k: set.outline,
    m: 0x8e9bab,
    d: 0x343a44,
    s: 0xc9d2db,
    w: WHITE,
    f: 0xd9dfe7,
    p: 0xe8a2ac,
    e: set.accentB,
    o: 0x1a2230,
    n: 0x1a1d22,
    t: 0xf0707a,
    h: set.accentA,
  })
  jokerWord(img, set.ink)
}

/**
 * A miniature pinscher's face: tall pointed ears, black coat, rust eyebrow dots knitted into a
 * glare, a rust muzzle, and a spiked collar. 15 wide, 17 tall.
 */
const MIN_PIN = [
  '.....k.....k...',
  '....kbk...kbk..',
  '....kpk...kpk..',
  '....kbpk.kpbk..',
  '....kppk.kppbk.',
  '....kppbkbppbk.',
  'kbbbbpbbbbpbbbk',
  'kbRRbbbbbbbRRbk',
  'kbbbRRbbbRRbbbk',
  'kbwwobbbbbowwbk',
  'kbbbbbbbbbbbbbk',
  '.kRbbbbbbbbbRk.',
  '.kRRbbbbbbbRRk.',
  '..kRRRbbbRRRk..',
  '...kRRnnnRRk...',
  '...skRRRRRks...',
  '..LsLsLsLsLsL..',
]

/** A cartoon anger mark. 5x5. */
const ANGER = ['.a.a.', 'aa.aa', '.....', 'aa.aa', '.a.a.']

/** Leo: his face, very serious about it, in the lion's mane he believes he has. */
function minPin(img: PixelImage, set: TileSet): void {
  const mane = 0xe8a83a
  const maneD = 0xc47a22
  const m = newLayer()
  paint(m, (px, py) => {
    const dx = px - 11.5
    const dy = py - 11.5
    const a = Math.atan2(dy, dx)
    const d = Math.hypot(dx, dy)
    const r = 8.3 + 1.1 * Math.cos(a * 11)
    if (d > r || py > 19.5) return undefined
    return Math.cos(a * 11) > 0.3 && d > r - 1.8 ? mix(mane, WHITE, 0.4) : d > 6.2 ? mane : maneD
  })
  outline(m, shade(set, maneD, 0.4))
  clip(m, { x0: 1, y0: 1, x1: 21, y1: 19 })
  // The mane stops short of the corner index, and his left ear is tucked in clear of it.
  eachIn(INDEX_CLEAR, (x, y) => setPixel(m, x, y, 0, 0))
  lay(img, m)
  stamp(img, 17, 2, ANGER, { a: set.red })
  stamp(img, 4, 3, MIN_PIN, {
    k: set.outline,
    b: 0x2b262b,
    p: mix(set.accentA, 0xf0a090, 0.3),
    R: set.accentA,
    w: WHITE,
    o: 0x140f10,
    n: 0x0e0b0c,
    L: set.motifAlt ?? set.red,
    s: set.accentB,
  })
  jokerWord(img, set.ink)
}

/** Cloudy: her own fluffy Samoyed face with the Sammie smile and a diva's bow, against the sky. */
function samoyed(img: PixelImage, set: TileSet): void {
  const snow = 0xffffff
  const fluff = 0xdfe7f2
  const pink = 0xf2b8c6
  const head = newLayer()
  // Her left ear stands three pixels in from where its mirror would be, clear of the corner index.
  stamp(head, 9, 4, ['ss.', 'sss', 'sss'], { s: snow })
  poly(head, [
    [18, 10],
    [16.4, 3.2],
    [12.4, 7],
  ], snow)
  ellipse(head, 11.5, 12.5, 6.2, 5.3, snow)
  for (let a = 0; a < 360; a += 30) {
    const r = (a * Math.PI) / 180
    disc(head, 11.5 + Math.cos(r) * 6.1, 12.9 + Math.sin(r) * 5, 1.6, snow)
  }
  // soft shading under the cheeks and chin
  paint(head, (px, py, x, y) => (alphaAt(head, x, y) && py > 15.5 + Math.abs(px - 11.5) * 0.15 ? fluff : undefined))
  // The fur at her top left gives way to the corner index, outline and all, rounding off at (5,10).
  for (let y = 0; y <= 10; y++) for (let x = 0; x <= [8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 5][y]; x++) setPixel(head, x, y, 0, 0)
  outline(head, shade(set, set.accentA, 0.6))
  stamp(head, 9, 5, ['.p.', '.pp', '.pp', 'p..'], { p: pink })
  poly(head, [
    [16.6, 8.6],
    [16, 5],
    [13.6, 7.2],
  ], pink)
  lay(img, head)
  const k = 0x1a1d26
  fillRect(img, 8, 11, 2, 2, k)
  fillRect(img, 14, 11, 2, 2, k)
  setPixel(img, 8, 11, WHITE)
  setPixel(img, 14, 11, WHITE)
  fillRect(img, 10, 14, 4, 1, k)
  fillRect(img, 11, 15, 2, 1, k)
  for (const [x, y] of [
    [8, 16],
    [9, 17],
    [10, 17],
    [13, 17],
    [14, 17],
    [15, 16],
  ])
    setPixel(img, x, y, k)
  fillRect(img, 11, 16, 2, 2, 0xf0707a)
  setPixel(img, 7, 14, pink)
  setPixel(img, 16, 14, pink)
  stamp(img, 15, 3, ['bb.bb', 'bbdbb', 'bb.bb'], { b: set.accentB, d: shade(set, set.accentB, 0.35) })
  jokerWord(img, set.ink)
}

/** Web: his face. Big glasses, big ears, white tufts, the hearing aid whining away. */
function webFace(img: PixelImage, set: TileSet): void {
  const skin = 0xf3c4a6
  const skinD = 0xdc9f82
  const hair = 0xf4f1ec
  const frame = 0x3b2c28
  const lens = 0xe2f2f6
  const flannel = set.back
  const s = newLayer()
  fillRect(s, 6, 17, 12, 3, flannel)
  for (let x = 6; x < 18; x++) if (x % 3 === 0) fillRect(s, x, 17, 1, 3, shade(set, flannel, 0.4))
  fillRect(s, 6, 18, 12, 1, shade(set, flannel, 0.3))
  fillRect(s, 8, 17, 1, 3, 0x30507e)
  fillRect(s, 15, 17, 1, 3, 0x30507e)
  fillRect(s, 10, 16, 4, 2, skin)
  ellipse(s, 5.6, 11, 1.9, 2.9, skin)
  ellipse(s, 17.4, 11, 1.9, 2.9, skin)
  ellipse(s, 11.5, 10.5, 5.2, 6.1, skin)
  // His left tuft sits in from where its mirror would be, and his head and left ear give way to the
  // corner index at their top left, outline and all.
  ellipse(s, 10.2, 6, 1.4, 2.1, hair, 20)
  ellipse(s, 16.4, 7.8, 1.4, 2.1, hair, -20)
  for (let y = 0; y <= 9; y++) for (let x = 0; x <= (y <= 8 ? 8 : 7); x++) setPixel(s, x, y, 0, 0)
  // the hearing aid behind his right ear
  stamp(s, 19, 8, ['.a', 'aa', 'aa', 'ad', '.d'], { a: set.accentA, d: shade(set, set.accentA, 0.3) })
  outline(s, set.ink)
  setPixel(s, 6, 11, 0xe08e7c)
  setPixel(s, 6, 12, 0xe08e7c)
  setPixel(s, 17, 11, 0xe08e7c)
  setPixel(s, 17, 12, 0xe08e7c)
  setPixel(s, 10, 5, mix(skin, WHITE, 0.55))
  setPixel(s, 11, 5, mix(skin, WHITE, 0.55))
  lay(img, s)
  // big round glasses, eyes magnified
  for (const cx of [8.6, 14.4]) {
    disc(img, cx, 10.5, 2.1, lens)
    ring(img, cx, 10.5, 2.1, 3, frame)
  }
  // The left frame cuts across its top-left corner, clear of the corner index.
  setPixel(img, 6, 8, 0, 0)
  setPixel(img, 7, 8, 0, 0)
  setPixel(img, 7, 9, frame)
  setPixel(img, 8, 8, frame)
  setPixel(img, 11, 10, frame)
  setPixel(img, 12, 10, frame)
  for (const x of [8, 14]) {
    fillRect(img, x, 10, 2, 2, 0x2a2440)
    setPixel(img, x, 10, WHITE)
  }
  fillRect(img, 11, 12, 2, 2, skinD)
  for (const [x, y] of [
    [9, 14],
    [10, 15],
    [11, 15],
    [12, 15],
    [13, 15],
    [14, 14],
  ])
    setPixel(img, x, y, 0x9a4a3a)
  // eeeEEEeee: feedback off the hearing aid
  for (const [x, y] of [
    [21, 6],
    [21, 7],
    [20, 5],
    [21, 12],
    [21, 13],
    [20, 14],
  ])
    setPixel(img, x, y, set.accentB)
  jokerWord(img, set.ink)
}

/** Professor Hoot: an owl in round spectacles and a bow tie. */
function owl(img: PixelImage, set: TileSet): void {
  const feather = set.accentA
  const discC = set.accentB
  const b = newLayer()
  ellipse(b, 13.5, 12, 7, 6.8, feather)
  poly(b, [
    [7.4, 9],
    [8.2, 3.2],
    [12, 6.4],
  ], feather)
  poly(b, [
    [19.6, 9],
    [18.8, 3.2],
    [15, 6.4],
  ], feather)
  paint(b, (_px, py, x, y) =>
    alphaAt(b, x, y) && py > 15 && (x + 1 + (y % 2 ? 1 : 0)) % 3 === 0 ? shade(set, feather, 0.3) : undefined,
  )
  outline(b, set.ink)
  lay(img, b)
  for (const cx of [10.7, 16.3]) {
    disc(img, cx, 10.8, 3, discC)
    disc(img, cx, 10.8, 1.8, 0xffcf3e)
    ring(img, cx, 10.8, 2.6, 3.4, 0x5a3a26)
  }
  setPixel(img, 13, 10, 0x5a3a26)
  setPixel(img, 14, 10, 0x5a3a26)
  for (const x of [10, 16]) {
    fillRect(img, x, 10, 2, 2, 0x1a1210)
    setPixel(img, x, 10, WHITE)
  }
  stamp(img, 13, 13, ['aa', 'ap', '.p'], { a: 0xf4a536, p: 0xc77b1f })
  stamp(img, 10, 17, ['bb..bb', 'bbbbbb', 'bb..bb'], { b: 0xb8384a })
  fillRect(img, 13, 18, 2, 1, shade(set, 0xb8384a, 0.35))
  // Two pixels right of center (centered, the corner would cut into his spectacles): the side of his
  // head and his left ear tuft tuck in a pixel, clear of the corner index, their edge inked.
  eachIn(INDEX_CLEAR, (x, y) => setPixel(img, x, y, 0, 0))
  for (let y = 3; y <= 7; y++) setPixel(img, 8, y, set.ink)
  setPixel(img, 7, 9, set.ink)
  jokerWord(img, set.ink)
}

/** Captain Shell: the captain himself, a tortoise in his hard hat. */
function tortoise(img: PixelImage, set: TileSet): void {
  const scale = 0x8fae5a
  const scaleD = 0x6b8a42
  const shellC = 0xa8743e
  const shellD = 0x7e522b
  const hat = 0xffcc33
  const t = newLayer()
  // legs and tail
  fillRect(t, 4, 16, 3, 3, scale)
  fillRect(t, 12, 16, 3, 3, scale)
  poly(t, [
    [2.5, 15.5],
    [4.5, 13.5],
    [5, 16],
  ], scale)
  // neck and head
  poly(t, [
    [14, 15],
    [16, 11.5],
    [18.5, 12.5],
    [16.5, 16],
  ], scale)
  disc(t, 18, 12.3, 2.6, scale)
  // shell: a dome with plates
  paint(t, (px, py, x, y) => {
    if (py > 15.5 || ((px - 9.5) / 7) ** 2 + ((py - 15.5) / 7) ** 2 > 1) return undefined
    // The dome's top-left corner rounds off a pixel, so its outline clears the corner index.
    if (y === 9 && x < 8) return undefined
    if ((x - 2) % 4 === 0 || y === 12) return shellD
    return shellC
  })
  fillRect(t, 3, 15, 14, 2, 0xe6c98a)
  // hard hat
  paint(t, (px, py) => (py < 11 && Math.hypot(px - 18, py - 11) < 2.9 ? hat : undefined))
  fillRect(t, 15, 10, 7, 1, hat)
  outline(t, set.ink)
  clip(t, { x0: 1, y0: 1, x1: 21, y1: 19 })
  lay(img, t)
  setPixel(img, 18, 8, mix(hat, WHITE, 0.6))
  setPixel(img, 17, 9, mix(hat, WHITE, 0.6))
  fillRect(img, 15, 10, 7, 1, mix(hat, shellD, 0.35))
  setPixel(img, 19, 12, 0x1a1a1a)
  setPixel(img, 20, 14, scaleD)
  setPixel(img, 19, 14, scaleD)
  for (const [x, y] of [
    [8, 10],
    [12, 11],
    [5, 13],
  ])
    setPixel(img, x, y, 0xc99a5c)
  jokerWord(img, set.ink)
}

/** Peppermint: a snowman in a top hat and a candy-striped scarf. */
function snowman(img: PixelImage, set: TileSet): void {
  const snow = WHITE
  const s = newLayer()
  disc(s, 11.5, 15, 4.6, snow)
  // the head sits a row low (and a hair smaller) to clear the corner index
  disc(s, 11.5, 10, 3.3, snow)
  paint(s, (px, py, x, y) => (alphaAt(s, x, y) && px - 11.5 + (py - 12) * 0.2 > 2.2 ? 0xdde8f4 : undefined))
  outline(s, mix(set.outline, 0x8aa0c0, 0.4))
  lay(img, s)
  // hat
  fillRect(img, 9, 4, 6, 4, 0x22222a)
  fillRect(img, 8, 7, 8, 1, 0x22222a)
  fillRect(img, 9, 6, 6, 1, set.accentA)
  // face
  setPixel(img, 10, 9, 0x22222a)
  setPixel(img, 13, 9, 0x22222a)
  setPixel(img, 12, 11, 0xff8a1f)
  setPixel(img, 13, 11, 0xff8a1f)
  setPixel(img, 14, 11, 0xe86a10)
  for (const x of [10, 11, 12, 13]) setPixel(img, x, 12, x % 2 ? 0x55555f : 0x22222a)
  // scarf, candy-striped, with a tail
  for (let x = 8; x <= 15; x++) setPixel(img, x, 13, x % 2 ? set.red : WHITE)
  for (let x = 8; x <= 15; x++) setPixel(img, x, 14, x % 2 ? WHITE : set.red)
  for (let y = 14; y <= 17; y++) setPixel(img, 14, y, y % 2 ? WHITE : set.red)
  for (let y = 14; y <= 17; y++) setPixel(img, 15, y, y % 2 ? set.red : WHITE)
  // buttons and stick arms
  for (const y of [15, 17]) setPixel(img, 11, y, 0x22222a)
  line(img, 7, 14, 4, 11, 0x7a4a24)
  line(img, 4, 11, 3, 10, 0x7a4a24)
  setPixel(img, 5, 11, 0x7a4a24)
  line(img, 16, 14, 19, 11, 0x7a4a24)
  setPixel(img, 18, 11, 0x7a4a24)
  twinkle(img, 19, 5, 0xa8c8ea)
  twinkle(img, 4, 17, 0xa8c8ea)
  jokerWord(img, set.ink)
}

/** A friendly one-eyed pixel alien, 8 big pixels wide and 9 tall. */
const ALIEN = ['...aa...', '...gg...', '.gggggg.', 'ggwwwwgg', 'ggwkkwgg', 'ggwwwwgg', 'gggggggg', 'g.gmmg.g', 'gg.gg.gg']

/** Arcade: the alien, in chunky pixels, outlined so it pops off the bezel. */
function invader(img: PixelImage, set: TileSet): void {
  const a = newLayer()
  // Chunky pixels two wide, and two tall but for the head's top, the white over the pupil and the
  // band under the eye; with JOKER a row low, that keeps the whole alien clear of the corner index.
  const tall = [2, 2, 1, 1, 2, 2, 1, 2, 2]
  const palette: Record<string, Rgb> = { a: set.accentB, g: set.accentA, w: WHITE, k: set.ink, m: shade(set, set.accentA, 0.6) }
  let top = 6
  ALIEN.forEach((row, r) => {
    for (let dx = 0; dx < row.length; dx++) if (palette[row[dx]] !== undefined) fillRect(a, 4 + dx * 2, top, 2, tall[r], palette[row[dx]])
    top += tall[r]
  })
  paint(a, (_px, _py, x, y) => (alphaAt(a, x, y) && colorAt(a, x, y) === set.accentA && (x + y) % 2 === 0 && y > 16 ? shade(set, set.accentA, 0.12) : undefined))
  outline(a, set.ink)
  clip(a, { x0: 1, y0: 1, x1: 21, y1: 20 })
  lay(img, a)
  for (const [x, y] of [
    [18, 3],
    [3, 12],
    [20, 12],
  ])
    twinkle(img, x, y, set.motifAlt ?? 0xffe23a)
  jokerWord(img, set.ink, 21)
}

/** Greenhouse: a potted saguaro, delighted to see you, with a pink flower on top. */
function cactus(img: PixelImage, set: TileSet): void {
  const g = set.accentA
  const c = newLayer()
  fillRect(c, 9, 4, 6, 12, g)
  disc(c, 12, 4.5, 3, g)
  fillRect(c, 5, 11, 4, 3, g)
  disc(c, 6.5, 11.5, 1.5, g)
  fillRect(c, 15, 9, 4, 3, g)
  fillRect(c, 16, 5, 3, 6, g)
  disc(c, 17.5, 5.5, 1.5, g)
  for (const x of [10, 13]) fillRect(c, x, 4, 1, 12, tint(set, g, 0.3))
  outline(c, shade(set, g, 0.6))
  lay(img, c)
  for (const [x, y] of [
    [9, 6],
    [14, 13],
    [6, 11],
    [17, 7],
    [11, 14],
  ])
    setPixel(img, x, y, WHITE)
  setPixel(img, 10, 9, 0x1a2a1a)
  setPixel(img, 13, 9, 0x1a2a1a)
  setPixel(img, 11, 11, 0x1a2a1a)
  setPixel(img, 12, 11, 0x1a2a1a)
  setPixel(img, 10, 10, mix(g, set.accentB, 0.6))
  setPixel(img, 13, 10, mix(g, set.accentB, 0.6))
  const f = newLayer()
  disc(f, 12, 2.5, 1.6, set.accentB)
  outline(f, shade(set, set.accentB, 0.5))
  lay(img, f)
  setPixel(img, 12, 2, 0xffe060)
  const pot = newLayer()
  poly(pot, [
    [7, 15],
    [17, 15],
    [16, 19],
    [8, 19],
  ], set.back)
  fillRect(pot, 7, 15, 10, 2, set.backHighlight)
  fillRect(pot, 7, 17, 10, 1, set.backShade)
  outline(pot, set.outline)
  clip(pot, { x0: 1, y0: 1, x1: 21, y1: 19 })
  lay(img, pot)
  jokerWord(img, set.ink)
}

/** Starry Night: a sleepy crescent moon in a nightcap, among the stars. */
function moon(img: PixelImage, set: TileSet): void {
  const gold = set.accentA
  // A tenth smaller than it was and a little lower, with JOKER a row low, so the moon and its cap
  // clear the corner index.
  const m = newLayer()
  paint(m, (px, py) => (Math.hypot(px - 11.5, py - 14) <= 5.94 && Math.hypot(px - 14.65, py - 12.74) > 4.86 ? gold : undefined))
  outline(m, shade(set, gold, 0.5))
  lay(img, m)
  paint(img, (px, py, x, y) =>
    alphaAt(m, x, y) && colorAt(m, x, y) === gold && Math.hypot(px - 11.5, py - 14) > 5.13 && px < 11 ? mix(gold, WHITE, 0.5) : undefined,
  )
  // closed eye and a rosy cheek on the inner edge
  setPixel(img, 8, 13, shade(set, gold, 0.6))
  setPixel(img, 9, 14, shade(set, gold, 0.6))
  setPixel(img, 10, 14, shade(set, gold, 0.6))
  setPixel(img, 9, 16, 0xf09080)
  // the nightcap on the top horn, drooping to a pom-pom
  const cap = newLayer()
  poly(cap, [
    [7.5, 10.5],
    [13, 7.6],
    [17, 7.5],
    [20.5, 10.5],
    [19.6, 12.6],
    [16, 9.8],
    [13.5, 10.8],
  ], set.accentB)
  paint(cap, (_px, _py, x, y) => (alphaAt(cap, x, y) && (x + y) % 4 < 2 ? mix(set.accentB, WHITE, 0.65) : undefined))
  outline(cap, set.ink)
  lay(img, cap)
  disc(img, 20.5, 13.5, 1.4, WHITE)
  twinkle(img, 19, 18, gold)
  twinkle(img, 16, 5, gold)
  setPixel(img, 21, 16, gold)
  setPixel(img, 4, 18, gold)
  stamp(img, 15, 14, ['###', '..#', '.#.', '#..', '###'], { '#': set.accentB })
  jokerWord(img, set.ink, 21)
}

const JOKERS: Record<JokerArt, Draw> = {
  jester,
  umbrella,
  'neon-sign': neonSign,
  raccoon,
  samoyed,
  scribble,
  deco,
  'jade-disc': jadeDisc,
  web: webFace,
  plain,
  skate,
  bone,
  bubble,
  owl,
  tortoise,
  'mint-sprig': mintSprig,
  mojito,
  sparkle,
  corgi,
  'min-pin': minPin,
  snowman,
  invader,
  cactus,
  moon,
  'mojito-glass': mojitoGlassJoker,
  footprint: footprintJoker,
  'flying-fish': flyingFishJoker,
  robot: robotJoker,
  'paste-up': vizigeJoker,
  troll: trollJoker,
  sasquatch: bigfootJoker,
  heron: frazzleJoker,
  beaker: ikeJoker,
  guitar: kapowJoker,
  bust: leninJoker,
}

// ---------------------------------------------------------------------------------------------
// Backs: a motif on the art layer (it gets the set's finish), or a pattern straight onto the back.

type BackDraw = (img: PixelImage, art: PixelImage, set: TileSet) => void

/** Home Game: a calm cream diamond with a coral center, inside a cream inlay. */
const BACK_DIAMOND = [
  '.....c.....',
  '....c.c....',
  '...c...c...',
  '..c..m..c..',
  '.c..mmm..c.',
  'c..mmmmm..c',
  '.c..mmm..c.',
  '..c..m..c..',
  '...c...c...',
  '....c.c....',
  '.....c.....',
]

const motifOf = (set: TileSet) => set.motif ?? mix(set.back, set.face, 0.4)
const motifAltOf = (set: TileSet) => set.motifAlt ?? set.backHighlight


function diamondBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  inlay(art, 2, motifOf(set))
  stamp(art, 6, 9, BACK_DIAMOND, { c: motifOf(set), m: motifAltOf(set) })
  for (const [x, y] of [
    [5, 6],
    [17, 6],
    [5, 22],
    [17, 22],
  ])
    setPixel(art, x, y, motifOf(set))
}


/** Havana Patio: the patio's striped awning along the top, and a lime wheel under it. */
function awningBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  const stripe = motifOf(set)
  eachIn(BACK_BOX, (x, y) => {
    const i = Math.floor((x - 1) / 3)
    const mid = (x - 1) % 3 === 1
    const bottom = 7 + (mid ? 1 : 0)
    if (y <= bottom) setPixel(img, x, y, i % 2 === 0 ? stripe : y === 2 ? set.backHighlight : set.back)
    else if (y === bottom + 1) setPixel(img, x, y, mix(set.back, set.backShade, 0.6))
  })
  limeWheel(art, BCX, BCY + 2.5, 6.4, 0x2f6e1e, motifAltOf(set))
}

/** The neon martini with one more row of stem, so it is 13 x 11 and centers exactly on a back. */
const MARTINI_BACK = [...MARTINI.slice(0, 9), MARTINI[8], MARTINI[9]]

function martiniBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  stamp(art, 5, 9, MARTINI_BACK, { p: motifOf(set), o: motifAltOf(set), s: set.accentB })
}

/** Jimothy: a galvanized trash-can lid, ridged, with a handle. */
function lidBack(img: PixelImage, _art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    const dx = x + 0.5 - BCX
    const dy = y + 0.5 - BCY
    const d = Math.hypot(dx, dy)
    for (const r of [4, 7.5, 11])
      if (Math.abs(d - r) < 0.5) setPixel(img, x, y, dx + dy < 0 ? set.backHighlight : set.backShade)
  })
  const metal = mix(set.back, set.backShade, 0.25)
  fillRect(img, 7, 13, 9, 3, set.outline)
  fillRect(img, 8, 14, 7, 1, metal)
  setPixel(img, 7, 13, metal)
  setPixel(img, 15, 13, metal)
  setPixel(img, 7, 15, metal)
  setPixel(img, 15, 15, metal)
  // a dent
  setPixel(img, 17, 20, set.backShade)
  setPixel(img, 18, 20, set.backShade)
  setPixel(img, 17, 19, set.backHighlight)
}

/** Cloudy: fluffy clouds. */
function cloudsBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  const cloud = (parts: readonly (readonly [number, number, number])[], bottom: number) => {
    const inside = (px: number, py: number) => py < bottom && parts.some(([cx, cy, r]) => (px - cx) ** 2 + (py - cy) ** 2 <= r * r)
    paint(art, (px, py) => (inside(px, py) ? (inside(px, py + 1.5) ? motifOf(set) : motifAltOf(set)) : undefined))
  }
  cloud(
    [
      [7.5, 10, 2.6],
      [11, 8, 3.6],
      [15.5, 9, 3],
      [18.5, 11, 2.2],
      [12, 11, 3.2],
    ],
    13.2,
  )
  cloud(
    [
      [5, 20.5, 2],
      [8, 18.5, 2.8],
      [11.5, 19.5, 2.4],
      [8, 20.5, 2.5],
    ],
    22.2,
  )
  cloud(
    [
      [16, 23.5, 1.6],
      [18.5, 22.5, 2.2],
      [20.5, 23.8, 1.4],
    ],
    25.2,
  )
}

/** Little Pip: a smiling crayon sun. */
function scribbleBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  const sun = motifOf(set)
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + Math.PI / 8
    // Pixel indices: the back's middle pixel is (11, 14).
    const at = (r: number) => [Math.round(11 + Math.cos(a) * r), Math.round(14 + Math.sin(a) * r)] as const
    line(art, ...at(6), ...at(8.6), sun)
  }
  paint(art, (px, py, x, y) => (Math.hypot(px - BCX, py - BCY) <= 4.6 && (x + 2 * y) % 4 !== 0 ? sun : undefined))
  ring(art, BCX, BCY, 3.8, 4.8, 0xff9f1c)
  for (const [x, y] of [
    [10, 12],
    [12, 12],
    [9, 15],
    [10, 16],
    [11, 16],
    [12, 16],
    [13, 15],
  ])
    setPixel(art, x, y, set.ink)
}

/** Pearl 1937: honey bamboo with its fine grain, and a deco fan carved into it. */
function bambooBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    const g = noise(x / 0.85, y / 7, 53)
    if (g > 0.74) setPixel(img, x, y, mix(set.back, set.backHighlight, 0.45))
    else if (g < 0.24) setPixel(img, x, y, mix(set.back, set.backShade, 0.35))
  })
  const gold = motifOf(set)
  const cy = 18
  paint(art, (px, py) => {
    const dx = px - BCX
    const dy = py - cy
    if (dy > 0) return undefined
    const d = Math.hypot(dx, dy)
    if (d > 9.6) return undefined
    if (d > 8.7) return gold
    if (d < 2.8) return motifAltOf(set)
    if (d < 3.7) return undefined
    return Math.floor(Math.atan2(-dy, dx) / (Math.PI / 11)) % 2 === 0 ? gold : undefined
  })
  fillRect(art, 3, 19, 17, 1, gold)
  fillRect(art, 6, 21, 11, 1, gold)
  fillRect(art, 9, 23, 5, 1, gold)
}

/** Grandmaster Lin: mottled jade with a gold cash coin. */
function coinBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    const n = noise(x / 3, y / 3, 41) * 0.7 + noise(x / 1.4, y / 1.4, 7) * 0.3
    if (n > 0.68) setPixel(img, x, y, mix(set.back, set.backHighlight, 0.4))
    else if (n < 0.3) setPixel(img, x, y, mix(set.back, set.backShade, 0.5))
  })
  const gold = set.accentB
  const rim = shade(set, gold, 0.35)
  paint(art, (px, py) => {
    const dx = px - BCX
    const dy = py - BCY
    const d = Math.hypot(dx, dy)
    if (d > 6.6) return undefined
    const ax = Math.abs(dx)
    const ay = Math.abs(dy)
    if (ax < 1.5 && ay < 1.5) return undefined
    if (ax < 2.5 && ay < 2.5) return rim
    return d > 5.7 ? rim : gold
  })
  for (const [x, y, w, h] of [
    [10, 9, 3, 2],
    [10, 18, 3, 2],
    [6, 13, 2, 3],
    [15, 13, 2, 3],
  ])
    fillRect(art, x, y, w, h, rim)
}

/** Web: flannel plaid, like his shirt. */
function plaidBack(img: PixelImage, _art: PixelImage, set: TileSet): void {
  const dark = motifOf(set)
  eachIn(BACK_BOX, (x, y) => {
    const u = (x + 1) % 8
    const v = (y + 2) % 8
    const vb = u < 3
    const hb = v < 3
    let c = set.back
    if (vb && hb) c = mix(set.back, dark, 0.85)
    else if (vb || hb) c = (x + y) % 2 === 0 ? mix(set.back, dark, 0.6) : set.back
    if (u === 5 || v === 5) c = (x + y) % 2 === 0 ? mix(c, motifAltOf(set), 0.6) : c
    setPixel(img, x, y, c)
  })
}

/** Gary: nothing. A perfectly normal back. */
function plainBack(): void {}

/** Rhonda Rush: the jammer's star between racing stripes. */
function derbyBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  const dark = motifOf(set)
  for (const x of [3, 18]) fillRect(img, x, 2, 2, 25, dark)
  for (const x of [5, 17]) fillRect(img, x, 2, 1, 25, WHITE)
  // A star's points reach higher than its feet go low; half a pixel down centers its outline.
  paint(art, (px, py) => (inStar(px, py, BCX, BCY + 0.5, 6, 2.6) ? motifAltOf(set) : undefined))
  outline(art, dark)
}

/** Biscuit: a big paw print on red rubber. */
function pawsBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  // The toes sit higher than the pad hangs, so the print's outline centers half a pixel lower.
  pawPrint(art, BCX, BCY + 0.5, motifOf(set), 1.2)
}

/** Bubbles: rising bubbles. */
function bubblesBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  const c = motifOf(set)
  for (const [cx, cy, r] of [
    [8, 8.5, 3.2],
    [16, 12.5, 2.5],
    [9.5, 17, 2.2],
    [16.5, 21, 3],
    [18.5, 5.5, 2],
  ]) {
    ring(art, cx, cy, r - 0.95, r, c)
    setPixel(art, Math.floor(cx - r * 0.45), Math.floor(cy - r * 0.45), WHITE)
  }
  setPixel(art, 6, 22, c)
  setPixel(art, 12, 5, c)
}

/** An owl's spectacled face, for tooling into leather. 9 wide, 7 tall. */
const OWL_EMBLEM = ['g.......g', '.ggg.ggg.', 'g...g...g', 'g.g.g.g.g', 'g...g...g', '.ggg.ggg.', '....g....']

/** Professor Hoot: a leather binding with a gilt border and an owl. */
function leatherBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    if (hash(x, y, 5) < 0.08) setPixel(img, x, y, mix(set.back, set.backShade, 0.6))
  })
  const gilt = motifOf(set)
  fillRect(art, 3, 4, 17, 1, gilt)
  fillRect(art, 3, 24, 17, 1, gilt)
  fillRect(art, 3, 4, 1, 21, gilt)
  fillRect(art, 19, 4, 1, 21, gilt)
  for (const [x, y] of [
    [5, 6],
    [17, 6],
    [5, 22],
    [17, 22],
  ])
    setPixel(art, x, y, gilt)
  stamp(art, 7, 11, OWL_EMBLEM, { g: gilt })
}

/** Captain Shell: black and yellow hazard stripes. */
function hazardBack(img: PixelImage, _art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    if (Math.floor((x + y) / 3) % 2 === 0) setPixel(img, x, y, motifOf(set))
  })
}

/** First jokerless: white porcelain, a thin mint inlay and a single mint leaf. Nothing extra. */
function puristBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  inlay(art, 2, motifOf(set))
  const l = newLayer()
  line(l, 10, 21, 11, 19, motifAltOf(set))
  leaf(l, 11, 19.5, 9.5, 3.2, -62, motifOf(set), mix(motifOf(set), WHITE, 0.55))
  outline(l, motifAltOf(set))
  lay(art, l)
}

/** Ten Mah Jonggs: green glass with a mint leaf and soda bubbles. */
function mintGlassBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    const d = x + y
    if (d === 9 || d === 10 || d === 13) setPixel(img, x, y, mix(set.back, WHITE, 0.3))
  })
  const l = newLayer()
  leaf(l, 7.5, 19.5, 13, 4, -50, motifOf(set), mix(motifOf(set), set.backHighlight, 0.6))
  outline(l, shade(set, motifOf(set), 0.4))
  lay(art, l)
  for (const [cx, cy, r] of [
    [17, 19, 1.5],
    [19, 14, 1.1],
    [6, 7, 1.2],
  ])
    ring(art, cx, cy, r - 0.8, r, motifAltOf(set))
}

/** Solid Gold: sparkles. */
function sparklesBack(_img: PixelImage, art: PixelImage, set: TileSet): void {
  sparkleShape(art, BCX, BCY, 7.5, motifOf(set), 1.6)
  sparkleShape(art, 5.5, 21.5, 2.6, motifOf(set), 0.7)
  sparkleShape(art, 18.5, 6.5, 2.6, motifOf(set), 0.7)
  sparkleShape(art, 18.5, 22.5, 1.6, motifOf(set), 0.6)
}

/** Archie: blue merle marble (black and silver mottling over gray) with a white blaze down the middle. */
function merleBack(img: PixelImage, _art: PixelImage, set: TileSet): void {
  const black = motifOf(set)
  const silver = motifAltOf(set)
  eachIn(BACK_BOX, (x, y) => {
    const n = noise(x / 3.2, y / 3.2, 23) * 0.75 + noise(x / 1.3, y / 1.3, 61) * 0.25
    let c: Rgb | undefined
    if (n < 0.27) c = black
    else if (n < 0.32) c = mix(set.back, black, 0.55)
    else if (n > 0.74) c = silver
    else if (hash(x, y, 19) < 0.06) c = set.backShade
    if (c !== undefined) setPixel(img, x, y, c)
  })
  const blaze = mix(WHITE, set.face, 0.5)
  eachIn(BACK_BOX, (x, y) => {
    const t = (y - BACK_BOX.y0) / (BACK_BOX.y1 - BACK_BOX.y0)
    const half = 1 + 2.5 * t * t
    const d = Math.abs(x + 0.5 - BCX)
    if (d < half) setPixel(img, x, y, blaze)
    else if (d < half + 0.8) setPixel(img, x, y, mix(blaze, silver, 0.5))
  })
}

/** Leo: glossy black with two rust eyebrow dots and a little spiked collar. */
function eyebrowsBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    const d = x + y
    if (d === 8 || d === 9) setPixel(img, x, y, mix(set.back, set.backHighlight, 0.5))
    else if (d === 11) setPixel(img, x, y, mix(set.back, set.backHighlight, 0.3))
  })
  const rust = motifOf(set)
  // Knitted into a glare: the inner ends sit lower.
  stamp(art, 6, 10, ['RR..', 'RRRR', '.RRR'], { R: rust })
  stamp(art, 13, 10, ['..RR', 'RRRR', 'RRR.'], { R: rust })
  setPixel(art, 7, 10, tint(set, rust, 0.35))
  setPixel(art, 15, 10, tint(set, rust, 0.35))
  const leather = motifAltOf(set)
  fillRect(img, 1, 20, 21, 3, leather)
  fillRect(img, 1, 20, 21, 1, mix(leather, WHITE, 0.25))
  for (const x of [5, 9, 13, 17]) {
    stamp(img, x - 1, 18, ['.s.', 'sSs'], { s: set.accentB, S: WHITE })
    setPixel(img, x, 21, set.accentB)
  }
}

/** Peppermint: a wrapped peppermint swirl on candy red. */
function peppermintBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    if ((x * 3 + y * 5) % 23 === 0) setPixel(img, x, y, mix(set.back, WHITE, 0.25))
  })
  const white = motifOf(set)
  const wrap = mix(white, set.back, 0.18)
  const w = newLayer()
  poly(w, [
    [1, 10],
    [7, 13],
    [7, 16],
    [1, 19],
  ], wrap)
  poly(w, [
    [22, 10],
    [16, 13],
    [16, 16],
    [22, 19],
  ], wrap)
  paint(w, (_px, _py, x, y) => (alphaAt(w, x, y) && (x + y) % 3 === 0 ? mix(wrap, set.back, 0.3) : undefined))
  lay(art, w)
  const red = set.red
  paint(art, (px, py) => {
    const dx = px - BCX
    const dy = py - BCY
    const d = Math.hypot(dx, dy)
    if (d > 6.8) return undefined
    if (d > 6) return shade(set, red, 0.3)
    if (d < 1.8) return white
    // a starlight mint: eight slim red wedges with a slight curl, white between
    const t = (Math.atan2(dy, dx) + d * 0.08) / (Math.PI / 8)
    const f = ((t % 2) + 2) % 2
    return f > 0.45 && f < 1.55 ? white : red
  })
  setPixel(art, 9, 10, WHITE)
  setPixel(art, 10, 9, WHITE)
}

/** Arcade: a cabinet marquee in rainbow stripes, scanlines, and the alien in chunky pixels. */
function arcadeBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    if (y % 2 === 1) setPixel(img, x, y, mix(set.back, set.backShade, 0.55))
  })
  const bands = [set.accentB, motifAltOf(set), motifOf(set), 0x3cc8ff]
  bands.forEach((c, i) => fillRect(img, 1, 3 + i, 21, 1, c))
  fillRect(img, 1, 7, 21, 1, set.backShade)
  bigPixels(art, 4, 9, ALIEN.slice(2), { g: motifOf(set), w: WHITE, k: set.backShade, m: set.backShade })
  for (const x of [8, 11, 14]) fillRect(art, x, 23, 2, 2, set.accentB)
}

/** Greenhouse: a terracotta pot's rim, its clay, and a seedling sprouting from the soil. */
function terracottaBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  eachIn(BACK_BOX, (x, y) => {
    const h = hash(x, y, 71)
    if (h < 0.05) setPixel(img, x, y, mix(set.back, set.backShade, 0.5))
    else if (h > 0.95) setPixel(img, x, y, mix(set.back, set.backHighlight, 0.5))
  })
  fillRect(img, 1, 2, 21, 5, mix(set.back, set.backHighlight, 0.35))
  fillRect(img, 1, 2, 21, 1, set.backHighlight)
  fillRect(img, 1, 7, 21, 1, set.backShade)
  const soil = 0x5a3424
  const s = newLayer()
  ellipse(s, BCX, 23, 6, 2, soil)
  lay(img, s)
  const g = motifOf(set)
  const sprout = newLayer()
  line(sprout, 11, 22, 11, 15, g)
  leaf(sprout, 11.5, 15.5, 6.5, 2.4, -150, g, mix(g, WHITE, 0.4))
  leaf(sprout, 12, 14.5, 7, 2.6, -30, g, mix(g, WHITE, 0.4))
  outline(sprout, shade(set, g, 0.55))
  lay(art, sprout)
}

/** Starry Night: midnight blue, a crescent moon, a few bright stars and a field of dim ones. */
function starsBack(img: PixelImage, art: PixelImage, set: TileSet): void {
  const dim = motifAltOf(set)
  eachIn(BACK_BOX, (x, y) => {
    const h = hash(x, y, 97)
    if (h < 0.035) setPixel(img, x, y, mix(set.back, dim, 0.75))
    else if (h < 0.07) setPixel(img, x, y, mix(set.back, dim, 0.35))
  })
  const gold = motifOf(set)
  paint(art, (px, py) => (Math.hypot(px - 10, py - 12) <= 5.2 && Math.hypot(px - 12.6, py - 10.4) > 4.2 ? gold : undefined))
  for (const [x, y] of [
    [17, 7],
    [16, 19],
    [6, 21],
  ])
    twinkle(art, x, y, gold)
  setPixel(art, 19, 13, gold)
  setPixel(art, 11, 22, gold)
  setPixel(art, 4, 5, gold)
}

const BACKS: Record<BackMotif, BackDraw> = {
  diamond: diamondBack,
  awning: awningBack,
  martini: martiniBack,
  lid: lidBack,
  clouds: cloudsBack,
  scribble: scribbleBack,
  bamboo: bambooBack,
  coin: coinBack,
  plaid: plaidBack,
  plain: plainBack,
  derby: derbyBack,
  paws: pawsBack,
  bubbles: bubblesBack,
  leather: leatherBack,
  hazard: hazardBack,
  purist: puristBack,
  'mint-glass': mintGlassBack,
  sparkles: sparklesBack,
  merle: merleBack,
  eyebrows: eyebrowsBack,
  peppermint: peppermintBack,
  arcade: arcadeBack,
  terracotta: terracottaBack,
  stars: starsBack,
  firs: firsBack,
  rain: rainBack,
  atomic: atomicBack,
  'paste-up': vizigeBack,
  girder: trollBack,
  track: bigfootBack,
  microphone: frazzleBack,
  atom: ikeBack,
  lightning: kapowBack,
  plinth: leninBack,
}

// ---------------------------------------------------------------------------------------------
// Faces, back and cache

function drawGlyph(art: PixelImage, kind: Kind, set: TileSet, variant: number): void {
  if (set.ownGlyphs?.draw(art, kind, set)) return
  if (drawSuitGlyph(art, kind, set)) return
  if (kind === 'F') (typeof set.flower === 'function' ? set.flower : FLOWERS[set.flower])(art, set, variant)
  else if (kind === 'J') (typeof set.joker === 'function' ? set.joker : JOKERS[set.joker])(art, set, 0)
}

/**
 * A face's glyph layer: its picture and corner index, clipped to the face, before the finish lays
 * it down. The glow layer is grown from it.
 */
function faceArt(kind: Kind, set: TileSet, variant: number): PixelImage {
  const art = newLayer()
  // A blank (the blanks table rule) is the set's bare face: no picture and no corner index.
  if (kind === BLANK) return art
  drawGlyph(art, kind, set, variant)
  if (set.glyphFx === 'crayon') crayon(art, set.face)
  // A set with its own pictures places its own number (or none, say on honors that carry names).
  const index = indexPlacement(kind, set)
  if (index) stamp(art, index.at.x, index.at.y, cornerIndexGlyph(kind), { '#': index.color })
  clip(art, FACE_BOX)
  return art
}

/**
 * A face's picture alone, without its corner index, on a clear layer clipped to the face: what
 * has to stay clear of the index. `copy` picks the flower picture, as in tileFace.
 */
export function pictureLayer(kind: Kind, set: TileSet, copy = 0): PixelImage {
  const art = newLayer()
  if (kind === BLANK) return art
  drawGlyph(art, kind, set, faceVariant(kind, set, copy))
  clip(art, FACE_BOX)
  return art
}

function drawFace(kind: Kind, set: TileSet, variant: number): PixelImage {
  const img = blankTile(set, true)
  if (set.faceTexture) drawTexture(img, set, kindIndex(kind))
  finish(img, faceArt(kind, set, variant), set, set.face, FACE_BOX, indexPlacement(kind, set)?.clear)
  return img
}

/**
 * A suit tile's pips alone, on a clear layer clipped to the face: no index, no finish. Tests use it
 * to check that every set keeps the standard pip layouts.
 */
export function suitLayer(kind: Kind, set: TileSet): PixelImage {
  const art = newLayer()
  drawSuitGlyph(art, kind, set)
  clip(art, FACE_BOX)
  return art
}

/**
 * A back in its layers before the finish: the blank tile, the tile with the motif's own drawing
 * on it (textures, stripes), and the motif layer, clipped to the top. Tests measure the motif here.
 */
export function backLayers(set: TileSet): { blank: PixelImage; base: PixelImage; art: PixelImage } {
  const blank = blankTile(set, false)
  const base = blankTile(set, false)
  const art = newLayer()
  const back = typeof set.backMotif === 'function' ? set.backMotif : BACKS[set.backMotif]
  back(base, art, set)
  clip(art, BACK_BOX)
  return { blank, base, art }
}

/** The middle of a back's top, in edge coordinates, for tests. */
export const BACK_CENTER = { x: BCX, y: BCY } as const

function drawBack(set: TileSet): PixelImage {
  const { base: img, art } = backLayers(set)
  if (set.glyphFx === 'crayon') crayon(art, set.back)
  finish(img, art, set, set.back, BACK_BOX)
  return img
}

/**
 * Face columns that still show on a side-wall tile when the next stack covers its near end
 * (screen rows 0-17 of a tile turned a quarter, so face columns 1-17 of 21).
 */
export const COVERED_FACE_COLUMNS = 17

const cache = new Map<string, Map<string, PixelImage>>()

function cached(set: TileSet, key: string, draw: () => PixelImage): PixelImage {
  let bySet = cache.get(set.id)
  if (!bySet) cache.set(set.id, (bySet = new Map()))
  let img = bySet.get(key)
  if (!img) bySet.set(key, (img = draw()))
  return img
}

/**
 * Which of a set's pictures a tile shows: for a flower, its copy (copyOf) among the set's flower
 * pictures; 0 for everything else and for sets with one flower.
 */
export function faceVariant(kind: Kind, set: TileSet, copy: number): number {
  return kind === 'F' && set.flowerVariants ? copy % set.flowerVariants : 0
}

/**
 * A face-up tile, 24x32; `copy` is which copy of the kind (copyOf), for sets whose flowers vary.
 * Cached per set id, kind and picture: treat the result as read-only.
 */
export function tileFace(kind: Kind, set: TileSet, copy = 0): PixelImage {
  kindIndex(kind) // throws on an unknown kind before anything is cached
  const v = faceVariant(kind, set, copy)
  return cached(set, v ? `${kind}#${v}` : kind, () => drawFace(kind, set, v))
}

/** A face-down tile, 24x32. Cached per set id: treat the result as read-only. */
export function tileBack(set: TileSet): PixelImage {
  return cached(set, ':back', () => drawBack(set))
}

/**
 * A face-down tile for a side-wall stack whose near end the next stack covers. Its top shows the
 * middle 17 face columns of the usual back, so the motif sits in the middle of what can be seen
 * instead of running under the next stack. Cached per set id: treat the result as read-only.
 */
export function tileBackCovered(set: TileSet): PixelImage {
  return cached(set, ':back-covered', () => coveredCopy(tileBack(set)))
}

/** A copy of a back (or its glow) with the top's middle 17 columns moved to its left end. */
function coveredCopy(src: PixelImage): PixelImage {
  const img = createImage(src.w, src.h)
  img.data.set(src.data)
  const shift = (BACK_BOX.x1 - BACK_BOX.x0 + 1 - COVERED_FACE_COLUMNS) / 2
  for (let y = BACK_BOX.y0; y <= BACK_BOX.y1; y++)
    for (let x = BACK_BOX.x0; x < BACK_BOX.x0 + COVERED_FACE_COLUMNS; x++) {
      const from = (y * src.w + x + shift) * 4
      img.data.set(src.data.subarray(from, from + 4), (y * src.w + x) * 4)
    }
  return img
}

// ---------------------------------------------------------------------------------------------
// Glow (Neon and Orbit; docs/plan-qol.md, Q10)
//
// A glowing set's faces and backs already carry a soft, still halo (glyphFx 'glow'), so previews,
// overlays and the still background look right with nothing else. For the slow pulse in play, the
// table lays a glow layer over each tile and breathes its alpha. The renderer's side, for the
// chunk that wires it into src/table (nothing here draws on the stage):
//
// - Only when `set.glow` is present (tileSets.ts). Other sets return null from every call here.
// - Face-up tile: a Sprite of glowTexture(kind, copy) (textures.ts, cached like faceTexture),
//   with the face sprite's position, scale and rotation, drawn right above it.
// - Face-down tile: backGlowTexture(covered), the same way over the back sprite.
// - blendMode = set.glow.blend ('add' on Neon's dark faces, 'normal' on Orbit's cream ones).
// - Every frame, one alpha for every glow sprite: glowAlpha(now, settings.stillBackground), so the
//   whole table breathes together. With the still background on it holds steady, as the plan asks.
// - The layer is 24 x 32 like the tile, transparent except for the halo, so it scales and turns
//   with the tile and needs no offset.

/** One slow breath of the glow, in milliseconds. */
export const GLOW_PERIOD_MS = 4800

/** The glow layer's alpha at `ms`: a slow pulse from 0.2 to 0.8, held at 0.5 when `still`. */
export function glowAlpha(ms: number, still = false): number {
  if (still || !Number.isFinite(ms)) return 0.5
  return 0.5 - 0.3 * Math.cos((2 * Math.PI * ms) / GLOW_PERIOD_MS)
}

/**
 * The brighter halo around every stroke of a glyph layer: the strokes themselves lightened toward
 * white, then the tube's color fading out over two pixels. Alpha carries the falloff.
 */
function glowOf(art: PixelImage, box: Box, clear?: Box): PixelImage {
  const out = newLayer()
  eachIn(box, (x, y) => {
    if (alphaAt(art, x, y)) return setPixel(out, x, y, mix(colorAt(art, x, y), WHITE, 0.45), 110)
    let best = Infinity
    let c = 0
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const d = Math.hypot(dx, dy)
        if (d < best && alphaAt(art, x + dx, y + dy) && lights(clear, x, y, x + dx, y + dy)) {
          best = d
          c = colorAt(art, x + dx, y + dy)
        }
      }
    if (best <= 1) setPixel(out, x, y, c, 170)
    else if (best <= 1.5) setPixel(out, x, y, c, 115)
    else if (best <= 2.3) setPixel(out, x, y, c, 55)
  })
  return out
}

/**
 * A face's glow layer for the table to pulse (see the notes above), or null when the set doesn't
 * glow. Cached per set id, kind and picture, like tileFace: treat the result as read-only.
 */
export function tileGlow(kind: Kind, set: TileSet, copy = 0): PixelImage | null {
  kindIndex(kind)
  if (!set.glow) return null
  const v = faceVariant(kind, set, copy)
  return cached(set, `glow:${kind}${v ? `#${v}` : ''}`, () => glowOf(faceArt(kind, set, v), FACE_BOX, indexPlacement(kind, set)?.clear))
}

/** A back's glow layer, or the covered back's with `covered` (see tileBackCovered); null when the set doesn't glow. */
export function tileBackGlow(set: TileSet, covered = false): PixelImage | null {
  if (!set.glow) return null
  const whole = cached(set, 'glow::back', () => glowOf(backLayers(set).art, BACK_BOX))
  return covered ? cached(set, 'glow::back-covered', () => coveredCopy(whole)) : whole
}
