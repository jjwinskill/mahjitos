import family from 'virtual:family'
import { describe, expect, it } from 'vitest'
import { CAST } from '../cast/cast'
import { BLANK, copyOf, KINDS, suitOf, type Kind } from '../engine/tiles'
import type { Progress } from '../game/progress'
import { isTileSetUnlocked, unlockHint } from '../game/tileSetUnlocks'
import { setPixel, type PixelImage, type Rgb } from './pixels'
import { PORTRAIT_IDS } from './portraits'
import { BAM_PIPS, DOT_PIPS, pipColor, pipsOf, type Pip } from './suits'
import {
  BACK_CENTER,
  backLayers,
  COVERED_FACE_COLUMNS,
  CORNER_INDEX_AT,
  cornerIndex,
  cornerIndexGlyph,
  GLOW_PERIOD_MS,
  glowAlpha,
  INDEX_CLEAR,
  indexPlacement,
  pictureLayer,
  suitLayer,
  tileBack,
  tileBackCovered,
  tileBackGlow,
  tileFace,
  tileGlow,
  TILE_ART_H,
  TILE_ART_W,
} from './tileArt'
import { CLASSIC, EMERALD_CITY, EVERGREEN, MAHJITOS, NEON, ORBIT, TILE_SETS, tileSetById, type BackMotif, type TileSet } from './tileSets'
import { SURFACE, VENUES, venueTable, type VenueId } from './venues'

function pixel(img: PixelImage, x: number, y: number): { rgb: number; a: number } {
  const i = (y * img.w + x) * 4
  return { rgb: (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2], a: img.data[i + 3] }
}

/** WCAG contrast ratio between two colors. */
function contrast(a: Rgb, b: Rgb): number {
  const lum = (c: Rgb) => {
    const ch = (v: number) => {
      v /= 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * ch((c >> 16) & 0xff) + 0.7152 * ch((c >> 8) & 0xff) + 0.0722 * ch(c & 0xff)
  }
  const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (hi + 0.05) / (lo + 0.05)
}

/** CIE L*a*b* of a color (D65). */
function lab(c: Rgb): [number, number, number] {
  const lin = (v: number) => {
    v /= 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  const r = lin((c >> 16) & 0xff)
  const g = lin((c >> 8) & 0xff)
  const b = lin(c & 0xff)
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047)
  const y = f(r * 0.2126 + g * 0.7152 + b * 0.0722)
  const z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

/** How different two colors look (CIE76 delta E): about 2 is just noticeable, 20+ is plainly different. */
function deltaE(a: Rgb, b: Rgb): number {
  const p = lab(a)
  const q = lab(b)
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}

/** The felt in the middle of each venue's table, where the walls sit. */
const MATS = VENUES.map((v) => {
  const t = venueTable(v.id)
  return [v.id, pixel(t, SURFACE.x + 60, SURFACE.y + 50).rgb] as const
})

/** The color the corner index should be: suit color, dragon color (Soap is blue), or ink. */
function expectedIndexColor(kind: Kind, set: TileSet): Rgb {
  const suit = suitOf(kind)
  if (suit === 'bam' || kind === 'DG') return set.green
  if (suit === 'crak' || kind === 'DR') return set.red
  if (suit === 'dot' || kind === 'DW') return set.blue
  return set.ink
}

/**
 * The mats each set is the venue kit's set on, where its back must stand out twice as far. Classic
 * keeps the Home Game's turquoise mat it was drawn for, though Emerald City is that venue's set now.
 */
const HOME_MATS: Record<string, readonly VenueId[]> = VENUES.reduce<Record<string, VenueId[]>>(
  (out, v) => ({ ...out, [v.kit.tileSet]: [...(out[v.kit.tileSet] ?? []), v.id] }),
  { classic: ['home-game'] },
)

/** The built-in sets; the family build lists its own (private/) ahead of them. */
const EXPECTED_IDS = [
  'classic',
  'mahjitos',
  'evergreen',
  'emerald-city',
  'neon',
  'orbit',
  'jimothy',
  'cloudy',
  'pip',
  'pearl',
  'lin',
  'web',
  'gary',
  'rhonda',
  'biscuit',
  'bubbles',
  'hoot',
  'shell',
  'archie',
  'leo',
  'vizige',
  'troll',
  'bigfoot',
  'frazzle',
  'ike',
  'kapow',
  'lenin',
  'first-jokerless',
  'ten-mahjongs',
  'gold',
  'peppermint',
  'arcade',
  'greenhouse',
  'starry-night',
]

const SET_KINDS = TILE_SETS.flatMap((set) => KINDS.map((kind) => [set.id, kind, set] as const))

describe('TILE_SETS', () => {
  it("lists the thirty-four built-in sets in menu order, after the family's own", () => {
    const own = family.tileSets
    expect(TILE_SETS.slice(0, own.length)).toEqual(own)
    expect(TILE_SETS.slice(own.length).map((s) => s.id)).toEqual(EXPECTED_IDS)
    // The family's sets come with the game; no built-in set draws its own glyphs.
    for (const set of own) expect(set.unlock).toBeUndefined()
    expect(TILE_SETS.slice(own.length).filter((s) => s.ownGlyphs)).toEqual([])
  })

  it('finds sets by id', () => {
    for (const set of TILE_SETS) expect(tileSetById(set.id)).toBe(set)
    expect(tileSetById('nope')).toBeUndefined()
  })

  it('says how each set is earned: six style sets with the game, one per character, three milestones', () => {
    expect(TILE_SETS.filter((s) => s.unlock?.kind === 'venue').map((s) => s.id)).toEqual([
      'classic',
      'mahjitos',
      'evergreen',
      'emerald-city',
      'neon',
      'orbit',
    ])
    // One per character with a portrait: the cast, and the seven newcomers whose cast entries come later.
    const beaten = TILE_SETS.flatMap((s) => (s.unlock?.kind === 'beat' ? [s.unlock.character] : []))
    expect([...beaten].sort()).toEqual([...PORTRAIT_IDS].sort())
    for (const c of CAST) expect(beaten).toContain(c.id)
    for (const set of TILE_SETS) if (set.unlock?.kind === 'beat') expect(set.id).toBe(set.unlock.character)
    expect(TILE_SETS.flatMap((s) => (s.unlock?.kind === 'milestone' ? [[s.id, s.unlock.milestone]] : []))).toEqual([
      ['first-jokerless', 'first-jokerless'],
      ['ten-mahjongs', 'ten-mahjongs'],
      ['gold', 'beat-all'],
    ])
    expect(TILE_SETS.flatMap((s) => (s.unlock?.kind === 'achievement' ? [[s.id, s.unlock.id]] : []))).toEqual([
      ['peppermint', 'winter-night'],
      ['arcade', 'high-score'],
      ['greenhouse', 'green-thumb'],
      ['starry-night', 'night-owl'],
    ])
  })

  it('keeps achievement sets locked until progress lists the achievement', () => {
    const fresh: Progress = { unlocked: [], mahjonggs: 0, jokerlessWins: 0, beaten: [], lessonsDone: [], skippedTutorial: false }
    for (const set of TILE_SETS.filter((s) => s.unlock?.kind === 'achievement')) {
      const id = set.unlock?.kind === 'achievement' ? set.unlock.id : ''
      expect(isTileSetUnlocked(set, fresh), set.id).toBe(false)
      expect(isTileSetUnlocked(set, { ...fresh, achievements: ['something-else'] } as Progress), set.id).toBe(false)
      expect(isTileSetUnlocked(set, { ...fresh, achievements: [id] } as Progress), set.id).toBe(true)
      expect(unlockHint(set).length).toBeGreaterThan(10)
    }
  })

  it.each(TILE_SETS.map((s) => [s.id, s] as const))('%s keeps its glyph colors high-contrast on its face', (_, set) => {
    expect(contrast(set.ink, set.face)).toBeGreaterThanOrEqual(7)
    for (const c of [set.red, set.green, set.blue]) expect(contrast(c, set.face)).toBeGreaterThanOrEqual(3)
  })

  it.each(TILE_SETS.map((s) => [s.id, s] as const))('%s keeps red, green and blue plainly apart', (_, set) => {
    expect(deltaE(set.red, set.green)).toBeGreaterThanOrEqual(60)
    expect(deltaE(set.red, set.blue)).toBeGreaterThanOrEqual(60)
    expect(deltaE(set.green, set.blue)).toBeGreaterThanOrEqual(60)
    expect(deltaE(set.ink, set.blue)).toBeGreaterThanOrEqual(30)
  })

  it.each(TILE_SETS.map((s) => [s.id, s] as const))(
    '%s sets green a step off red in lightness, so the dragons differ by more than hue',
    (_, set) => {
      const dark = lab(set.face)[0] < 50
      const step = lab(set.red)[0] - lab(set.green)[0]
      // light faces: green darker than red; dark faces: green lighter
      expect(dark ? -step : step).toBeGreaterThanOrEqual(8)
    },
  )

  it.each(TILE_SETS.map((s) => [s.id, s] as const))('%s backs stand out from every venue mat', (_, set) => {
    for (const [venue, mat] of MATS) {
      expect(deltaE(set.back, mat), venue).toBeGreaterThanOrEqual(10)
      if (HOME_MATS[set.id]?.includes(venue)) expect(deltaE(set.back, mat), `${venue} on its own mat`).toBeGreaterThanOrEqual(20)
    }
  })
})

describe('tileFace', () => {
  it.each(SET_KINDS)('%s %s renders at 24x32 with an opaque outline and cut corners', (_, kind, set) => {
    const img = tileFace(kind, set)
    expect([img.w, img.h]).toEqual([TILE_ART_W, TILE_ART_H])
    expect(img.data.length).toBe(24 * 32 * 4)
    for (const [x, y] of [
      [1, 0],
      [0, 1],
      [12, 0],
      [23, 16],
      [12, 31],
    ])
      expect(pixel(img, x, y)).toEqual({ rgb: set.outline, a: 255 })
    for (const [x, y] of [
      [0, 0],
      [23, 0],
      [0, 31],
      [23, 31],
    ])
      expect(pixel(img, x, y).a).toBe(0)
  })

  it.each(SET_KINDS)('%s %s keeps its art inside the face', (_, kind, set) => {
    const img = tileFace(kind, set)
    for (let y = 1; y <= 26; y++) expect(pixel(img, 22, y).rgb).toBe(set.faceShade)
    for (let x = 1; x <= 22; x++) {
      expect(pixel(img, x, 26).rgb).toBe(set.faceShade)
      for (let y = 27; y <= 29; y++) expect(pixel(img, x, y).rgb).toBe(set.back)
      expect(pixel(img, x, 30).rgb).toBe(set.backShade)
    }
  })

  it.each(SET_KINDS)('%s %s shows the same corner index, intact and readable', (_, kind, set) => {
    const img = tileFace(kind, set)
    const glyph = cornerIndexGlyph(kind)
    // A set with its own glyphs (the family's own tiles, from private/) places its own number, or none on honors.
    const own = set.ownGlyphs
    const ink = own ? own.indexColor(kind, set) : expectedIndexColor(kind, set)
    if (ink === null) return
    const at = own ? own.indexAt : CORNER_INDEX_AT
    glyph.forEach((row, dy) =>
      [...row].forEach((ch, dx) => {
        const x = at.x + dx
        const y = at.y + dy
        expect(x >= 1 && x <= 21 && y >= 1 && y <= 25).toBe(true)
        const p = pixel(img, x, y)
        if (ch === '#') expect(p).toEqual({ rgb: ink, a: 255 })
        else expect(contrast(p.rgb, ink)).toBeGreaterThanOrEqual(1.8)
      }),
    )
  })

  it.each(SET_KINDS)("%s %s keeps its picture out of the index's clear corner", (_, kind, set) => {
    // Two pixels of bare face on every side of the number, so nothing crowds it (or glows into it).
    const place = indexPlacement(kind, set)
    if (!place) return
    const copies = kind === 'F' ? (set.flowerVariants ?? 1) : 1
    for (let copy = 0; copy < copies; copy++) {
      const img = pictureLayer(kind, set, copy)
      for (let y = place.clear.y0; y <= place.clear.y1; y++)
        for (let x = place.clear.x0; x <= place.clear.x1; x++) expect(pixel(img, x, y).a, `copy ${copy} at ${x},${y}`).toBe(0)
    }
  })

  it.each(SET_KINDS.filter(([, , set]) => set.glyphFx === 'glow'))(
    "%s %s glows only round the number inside the index's clear corner",
    (_, kind, set) => {
      // The picture's halo stays out of the corner: past a pixel from the number, it's bare face.
      const face = tileFace(kind, set)
      const bare = tileFace(BLANK, set)
      const glyph = cornerIndexGlyph(kind)
      const near = (x: number, y: number) =>
        glyph.some((row, dy) => [...row].some((ch, dx) => ch === '#' && Math.max(Math.abs(CORNER_INDEX_AT.x + dx - x), Math.abs(CORNER_INDEX_AT.y + dy - y)) <= 1))
      for (let y = INDEX_CLEAR.y0; y <= INDEX_CLEAR.y1; y++)
        for (let x = INDEX_CLEAR.x0; x <= INDEX_CLEAR.x1; x++) if (!near(x, y)) expect(pixel(face, x, y), `${x},${y}`).toEqual(pixel(bare, x, y))
    },
  )

  it.each(TILE_SETS.filter((s) => s !== CLASSIC && !s.ownGlyphs && !s.suits).map((s) => [s.id, s] as const))(
    '%s, without suits of its own, draws every suit glyph where Classic does',
    (_, set) => {
      // b1's bird eye is face-colored by design, so it's left out.
      for (const kind of KINDS.filter((k) => suitOf(k) && k !== 'b1')) {
        const home = tileFace(kind, CLASSIC)
        const img = tileFace(kind, set)
        for (let y = 7; y <= 25; y++)
          for (let x = 1; x <= 21; x++)
            if (pixel(home, x, y).rgb !== CLASSIC.face) expect(pixel(img, x, y).rgb, `${kind} at ${x},${y}`).not.toBe(set.face)
      }
    },
  )

  it('gives every set its own joker and flower', () => {
    for (const kind of ['J', 'F']) {
      const looks = new Set(TILE_SETS.map((s) => tileFace(kind, s).data.join(',')))
      expect(looks.size).toBe(TILE_SETS.length)
    }
  })

  it('caches per set id and kind', () => {
    expect(tileFace('b1', CLASSIC)).toBe(tileFace('b1', CLASSIC))
    expect(tileFace('b1', CLASSIC)).not.toBe(tileFace('b2', CLASSIC))
    expect(tileFace('b1', { ...CLASSIC })).toBe(tileFace('b1', CLASSIC))
    expect(tileFace('J', MAHJITOS)).not.toBe(tileFace('J', CLASSIC))
  })

  it('rejects unknown kinds', () => {
    expect(() => tileFace('x9', CLASSIC)).toThrow()
    expect(() => tileFace('b10', CLASSIC)).toThrow()
  })
})

describe('tileBack', () => {
  it.each(TILE_SETS.map((s) => [s.id, s] as const))('%s renders at 24x32 with an opaque outline', (_, set) => {
    const img = tileBack(set)
    expect([img.w, img.h]).toEqual([TILE_ART_W, TILE_ART_H])
    expect(pixel(img, 1, 0)).toEqual({ rgb: set.outline, a: 255 })
    expect(pixel(img, 23, 16)).toEqual({ rgb: set.outline, a: 255 })
    for (const [x, y] of [
      [0, 0],
      [23, 0],
      [0, 31],
      [23, 31],
    ])
      expect(pixel(img, x, y).a).toBe(0)
    for (let x = 1; x <= 22; x++) {
      expect(pixel(img, x, 1).rgb).toBe(set.backHighlight)
      for (let y = 27; y <= 30; y++) expect(pixel(img, x, y).rgb).toBe(set.backShade)
    }
  })

  it('keeps the Classic back teal around its inlay', () => {
    expect(pixel(tileBack(CLASSIC), 2, 8).rgb).toBe(CLASSIC.back)
    expect(pixel(tileBack(CLASSIC), 3, 8).rgb).toBe(CLASSIC.motif)
  })

  it('gives every set its own back', () => {
    expect(new Set(TILE_SETS.map((s) => tileBack(s).data.join(','))).size).toBe(TILE_SETS.length)
  })

  it('caches per set id', () => {
    expect(tileBack(CLASSIC)).toBe(tileBack({ ...CLASSIC }))
  })
})

/** The opaque pixels' bounding box, as its center in edge coordinates, or null if empty. */
function opaqueCenter(img: PixelImage, inside = (_x: number, _y: number) => true): { x: number; y: number } | null {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -1, -1]
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++)
      if (inside(x, y) && pixel(img, x, y).a) {
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x)
        y0 = Math.min(y0, y)
        y1 = Math.max(y1, y)
      }
  return x1 < 0 ? null : { x: (x0 + x1 + 1) / 2, y: (y0 + y1 + 1) / 2 }
}

/**
 * How each built-in back's motif is placed. 'both': centered on the back. 'x': centered left to
 * right, with the picture set high or low on purpose. 'free': a composition (scattered bubbles,
 * clouds, a moon off to one side), or the arcade alien, whose doubled pixels can't center on an
 * odd width. Function motifs (family sets) must be centered.
 */
const BACK_PLACEMENT: Record<BackMotif, 'both' | 'x' | 'free'> = {
  diamond: 'both',
  awning: 'x',
  martini: 'both',
  lid: 'both',
  clouds: 'free',
  scribble: 'both',
  bamboo: 'x',
  coin: 'both',
  plaid: 'both',
  plain: 'both',
  derby: 'both',
  paws: 'both',
  bubbles: 'free',
  leather: 'both',
  hazard: 'both',
  purist: 'both',
  'mint-glass': 'free',
  sparkles: 'free',
  merle: 'both',
  eyebrows: 'x',
  peppermint: 'both',
  arcade: 'free',
  terracotta: 'free',
  stars: 'free',
  firs: 'both',
  rain: 'both',
  atomic: 'both',
  'paste-up': 'both',
  girder: 'both',
  track: 'both',
  microphone: 'both',
  atom: 'both',
  lightning: 'both',
  plinth: 'both',
}

describe('tile back centering', () => {
  // Backs turn a quarter at the side racks and walls, so a motif half a pixel off its back's middle
  // leans a different way at every seat. The back's top is 21 x 25, odd both ways, so it can't be.
  it.each(TILE_SETS.map((s) => [s.id, s] as const))('%s centers its motif on the back', (_, set) => {
    const place = typeof set.backMotif === 'function' ? 'both' : BACK_PLACEMENT[set.backMotif]
    const c = opaqueCenter(backLayers(set).art)
    if (!c || place === 'free') return
    expect(c.x).toBe(BACK_CENTER.x)
    if (place === 'both') expect(c.y).toBe(BACK_CENTER.y)
  })

  it.each(TILE_SETS.map((s) => [s.id, s] as const))('%s draws only on the top of the back', (_, set) => {
    // Textures and stripes stay off the shaded right edge, the highlight row and the thickness.
    const { blank, base } = backLayers(set)
    for (let y = 0; y < base.h; y++)
      for (let x = 0; x < base.w; x++) {
        const onTop = x >= 1 && x <= 21 && y >= 2 && y <= 26
        if (!onTop) expect(pixel(base, x, y), `${x},${y}`).toEqual(pixel(blank, x, y))
      }
  })

  it.each(TILE_SETS.map((s) => [s.id, s] as const))('%s covered back shows the middle of the top', (_, set) => {
    const back = tileBack(set)
    const covered = tileBackCovered(set)
    const shift = (21 - COVERED_FACE_COLUMNS) / 2
    for (let y = 0; y < back.h; y++)
      for (let x = 0; x < back.w; x++) {
        const shown = y >= 2 && y <= 26 && x >= 1 && x <= COVERED_FACE_COLUMNS
        expect(pixel(covered, x, y)).toEqual(pixel(back, shown ? x + shift : x, y))
      }
  })
})

// ---------------------------------------------------------------------------------------------
// Every set's own suits (QoL round 7): the standard layouts, countable pips, suits that don't look
// alike, and honors of its own.

const STYLE_SETS = [CLASSIC, MAHJITOS, EVERGREEN, EMERALD_CITY, NEON, ORBIT]
/** Sets that draw through the standard layouts: everyone but a private set with its own glyphs. */
const LAID_OUT = TILE_SETS.filter((s) => !s.ownGlyphs).map((s) => [s.id, s] as const)
const PIP_KINDS = KINDS.filter((k) => pipsOf(k).length > 0)
const NUMBERS = [2, 3, 4, 5, 6, 7, 8, 9]

const inBox = (p: Pip, x: number, y: number) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h

/** The layer's opaque pixels as a mask. */
function maskOf(img: PixelImage): boolean[] {
  return Array.from({ length: img.w * img.h }, (_, i) => img.data[i * 4 + 3] > 0)
}

/** How much two masks overlap: shared pixels over all pixels in either (0 to 1). */
function overlap(a: boolean[], b: boolean[]): number {
  let both = 0
  let either = 0
  a.forEach((v, i) => {
    if (v && b[i]) both++
    if (v || b[i]) either++
  })
  return either ? both / either : 0
}

/** The bounding box of a layer's opaque pixels inside a box: [width, height], or [0, 0]. */
function inkSize(img: PixelImage, p: Pip): [number, number] {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -1, -1]
  for (let y = p.y; y < p.y + p.h; y++)
    for (let x = p.x; x < p.x + p.w; x++)
      if (pixel(img, x, y).a) {
        x0 = Math.min(x0, x)
        x1 = Math.max(x1, x)
        y0 = Math.min(y0, y)
        y1 = Math.max(y1, y)
      }
  return x1 < 0 ? [0, 0] : [x1 - x0 + 1, y1 - y0 + 1]
}

/** The widest 8-connected run of opaque pixels on a layer, in columns. */
function widestPart(img: PixelImage): number {
  const seen = new Set<number>()
  let widest = 0
  for (let start = 0; start < img.w * img.h; start++) {
    if (seen.has(start) || !img.data[start * 4 + 3]) continue
    let [lo, hi] = [Infinity, -1]
    const stack = [start]
    seen.add(start)
    while (stack.length) {
      const i = stack.pop()!
      const x = i % img.w
      const y = Math.floor(i / img.w)
      lo = Math.min(lo, x)
      hi = Math.max(hi, x)
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          const j = ny * img.w + nx
          if (nx >= 0 && ny >= 0 && nx < img.w && ny < img.h && !seen.has(j) && img.data[j * 4 + 3]) {
            seen.add(j)
            stack.push(j)
          }
        }
    }
    widest = Math.max(widest, hi - lo + 1)
  }
  return widest
}

describe('the standard pip layouts', () => {
  it('give every Dot and Bam from 2 to 9 its count of boxes, a pixel or more apart, inside the face', () => {
    for (const n of NUMBERS)
      for (const pips of [DOT_PIPS[n], BAM_PIPS[n]]) {
        expect(pips).toHaveLength(n)
        for (const p of pips) {
          expect(p.x >= 1 && p.y >= 7 && p.x + p.w <= 22 && p.y + p.h <= 26, `${n}: ${JSON.stringify(p)}`).toBe(true)
          for (const q of pips)
            if (q !== p) expect(p.x + p.w < q.x || q.x + q.w < p.x || p.y + p.h < q.y || q.y + q.h < p.y, `${n}: boxes touch`).toBe(true)
        }
      }
    expect(DOT_PIPS[1]).toEqual([{ x: 5, y: 10, w: 13, h: 13, color: 'b' }])
  })
})

describe('every set keeps its pips countable', () => {
  it.each(LAID_OUT)('%s draws each pip inside its own box', (_, set) => {
    for (const kind of PIP_KINDS) {
      const pips = pipsOf(kind)
      const img = suitLayer(kind, set)
      for (let y = 0; y < img.h; y++)
        for (let x = 0; x < img.w; x++) if (pixel(img, x, y).a) expect(pips.some((p) => inBox(p, x, y)), `${kind} at ${x},${y}`).toBe(true)
    }
  })

  it.each(LAID_OUT)('%s fills every box enough to see and count', (_, set) => {
    for (const kind of PIP_KINDS) {
      const img = suitLayer(kind, set)
      for (const p of pipsOf(kind)) {
        let ink = 0
        for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) if (pixel(img, x, y).a) ink++
        expect(ink / (p.w * p.h), `${kind} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual(0.25)
        expect(inkSize(img, p)[1], `${kind} ${JSON.stringify(p)} height`).toBeGreaterThanOrEqual(Math.ceil(p.h * 0.6))
      }
    }
  })

  it.each(LAID_OUT)('%s keeps the face showing between pips, halos and all', (_, set) => {
    // On the finished face, nothing outside the boxes looks more like a pip's ink than like the
    // face, so a glow or a texture never joins two pips.
    for (const kind of PIP_KINDS) {
      const pips = pipsOf(kind)
      const face = tileFace(kind, set)
      const inks = [...new Set(pips.map((p) => pipColor(set, p.color)))]
      for (let y = 7; y <= 25; y++)
        for (let x = 1; x <= 21; x++) {
          if (pips.some((p) => inBox(p, x, y))) continue
          const c = pixel(face, x, y).rgb
          for (const ink of inks) expect(deltaE(c, set.face), `${kind} at ${x},${y}`).toBeLessThan(deltaE(c, ink))
        }
    }
  })
})

describe("every set's three suits look different", () => {
  it.each(LAID_OUT)('%s draws Dots round and Bams tall', (_, set) => {
    for (const n of NUMBERS) {
      const dots = suitLayer(`d${n}`, set)
      for (const p of DOT_PIPS[n]) {
        const [w, h] = inkSize(dots, p)
        expect(h / w, `d${n} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual(0.6)
        expect(h / w, `d${n} ${JSON.stringify(p)}`).toBeLessThanOrEqual(1.4)
      }
      const bams = suitLayer(`b${n}`, set)
      for (const p of BAM_PIPS[n]) {
        const [w, h] = inkSize(bams, p)
        expect(h / w, `b${n} ${JSON.stringify(p)}`).toBeGreaterThanOrEqual(1.5)
      }
    }
  })

  it.each(LAID_OUT)('%s letters its Craks in one wide piece, not in pips', (_, set) => {
    // Pips stay in boxes 7 wide at most; a Crak's lettering runs at least 11 across.
    for (const n of NUMBERS) {
      expect(widestPart(suitLayer(`c${n}`, set)), `c${n}`).toBeGreaterThanOrEqual(11)
      expect(widestPart(suitLayer(`d${n}`, set)), `d${n}`).toBeLessThanOrEqual(7)
      expect(widestPart(suitLayer(`b${n}`, set)), `b${n}`).toBeLessThanOrEqual(4)
    }
  })

  it.each(LAID_OUT)("%s doesn't let any two suits share their shapes", (_, set) => {
    const mean = (a: string, b: string) =>
      NUMBERS.reduce((sum, n) => sum + overlap(maskOf(suitLayer(`${a}${n}`, set)), maskOf(suitLayer(`${b}${n}`, set))), 0) / NUMBERS.length
    expect(mean('d', 'b')).toBeLessThan(0.45)
    expect(mean('d', 'c')).toBeLessThan(0.45)
    expect(mean('b', 'c')).toBeLessThan(0.45)
  })
})

describe('the six style sets', () => {
  it('keep Classic traditional, and give each of the other five its own suits and honors', () => {
    expect(CLASSIC.suits).toBeUndefined()
    for (const set of STYLE_SETS.filter((s) => s !== CLASSIC)) {
      expect(Object.keys(set.suits ?? {}).sort(), set.id).toEqual(['bam', 'crak', 'dot', 'dragon', 'oneBam', 'wind'])
      // Every suit tile, wind and dragon differs from what Classic's drawings make in the same colors.
      const plain: TileSet = { ...set, suits: undefined }
      for (const kind of KINDS.filter((k) => k !== 'F' && k !== 'J'))
        expect(suitLayer(kind, set).data.join(','), `${set.id} ${kind}`).not.toBe(suitLayer(kind, plain).data.join(','))
    }
  })

  it('differ from one another on every suit and honor', () => {
    for (const kind of KINDS.filter((k) => k !== 'F' && k !== 'J')) {
      const looks = new Set(STYLE_SETS.map((s) => suitLayer(kind, s).data.join(',')))
      expect(looks.size, kind).toBe(STYLE_SETS.length)
    }
  })

  it('give Rainier Lodge and the Space Needle backs that stand out from their mats', () => {
    const mat = (id: VenueId) => MATS.find(([v]) => v === id)![1]
    expect(mat('rainier-lodge')).toBe(0x2e5e42)
    expect(mat('space-needle')).toBe(0xe8701e)
    expect(deltaE(EVERGREEN.back, 0x2e5e42)).toBeGreaterThanOrEqual(20)
    expect(deltaE(ORBIT.back, 0xe8701e)).toBeGreaterThanOrEqual(20)
  })

  it('find the sets they replaced by the old ids', () => {
    expect(tileSetById('home-game')).toBe(CLASSIC)
    expect(tileSetById('havana-patio')).toBe(MAHJITOS)
    expect(tileSetById('night-lounge')).toBe(NEON)
  })
})

describe('glow', () => {
  const GLOWING = TILE_SETS.filter((s) => s.glow)

  it('belongs to Neon and Orbit, whose faces also carry the still halo', () => {
    expect(GLOWING.map((s) => s.id)).toEqual(['neon', 'orbit'])
    expect(NEON.glow?.blend).toBe('add')
    expect(ORBIT.glow?.blend).toBe('normal')
    for (const set of GLOWING) expect(set.glyphFx).toBe('glow')
  })

  it.each(GLOWING.flatMap((set) => KINDS.map((kind) => [set.id, kind, set] as const)))(
    '%s %s has a glow layer: a soft halo inside the face, fading out',
    (_, kind, set) => {
      const g = tileGlow(kind, set)!
      expect([g.w, g.h]).toEqual([TILE_ART_W, TILE_ART_H])
      const alphas = new Set<number>()
      for (let y = 0; y < g.h; y++)
        for (let x = 0; x < g.w; x++) {
          const { a } = pixel(g, x, y)
          if (!a) continue
          alphas.add(a)
          expect(x >= 1 && x <= 21 && y >= 1 && y <= 25, `${x},${y}`).toBe(true)
          expect(a).toBeLessThan(255)
        }
      expect(alphas.size).toBeGreaterThanOrEqual(3)
      expect(tileGlow(kind, set)).toBe(g)
    },
  )

  it('draws a back glow on the top only, and the covered back shows its middle', () => {
    for (const set of GLOWING) {
      const g = tileBackGlow(set)!
      const covered = tileBackGlow(set, true)!
      expect(tileBackGlow(set)).toBe(g)
      let lit = 0
      for (let y = 0; y < g.h; y++)
        for (let x = 0; x < g.w; x++)
          if (pixel(g, x, y).a) {
            lit++
            expect(x >= 1 && x <= 21 && y >= 2 && y <= 26, `${set.id} ${x},${y}`).toBe(true)
          }
      expect(lit).toBeGreaterThan(20)
      const shift = (21 - COVERED_FACE_COLUMNS) / 2
      for (let y = 2; y <= 26; y++)
        for (let x = 1; x <= COVERED_FACE_COLUMNS; x++) expect(pixel(covered, x, y)).toEqual(pixel(g, x + shift, y))
    }
  })

  it('is null for sets that do not glow', () => {
    for (const set of TILE_SETS.filter((s) => !s.glow)) {
      expect(tileGlow('b5', set), set.id).toBeNull()
      expect(tileBackGlow(set), set.id).toBeNull()
      expect(tileBackGlow(set, true), set.id).toBeNull()
    }
  })

  it('pulses slowly between 0.2 and 0.8, and holds still with the still background', () => {
    expect(glowAlpha(0)).toBeCloseTo(0.2)
    expect(glowAlpha(GLOW_PERIOD_MS / 2)).toBeCloseTo(0.8)
    expect(glowAlpha(GLOW_PERIOD_MS)).toBeCloseTo(0.2)
    expect(GLOW_PERIOD_MS).toBeGreaterThanOrEqual(3000)
    for (let t = 0; t < GLOW_PERIOD_MS; t += 97) {
      expect(glowAlpha(t)).toBeGreaterThanOrEqual(0.2 - 1e-9)
      expect(glowAlpha(t)).toBeLessThanOrEqual(0.8 + 1e-9)
      expect(glowAlpha(t, true)).toBe(0.5)
    }
    expect(glowAlpha(Number.NaN)).toBe(0.5)
  })

  it('breathes once every 4.8 seconds, rising then falling, the same on every lap', () => {
    expect(GLOW_PERIOD_MS).toBe(4800)
    for (let t = 0; t + 100 <= GLOW_PERIOD_MS / 2; t += 100) expect(glowAlpha(t + 100)).toBeGreaterThan(glowAlpha(t))
    for (let t = GLOW_PERIOD_MS / 2; t + 100 <= GLOW_PERIOD_MS; t += 100) expect(glowAlpha(t + 100)).toBeLessThan(glowAlpha(t))
    expect(glowAlpha(GLOW_PERIOD_MS / 4)).toBeCloseTo(0.5)
    // performance.now() at the table can be hours in: the pulse keeps its shape, and still holds.
    const late = 3_600_000 * 5
    for (const t of [0, 1200, 2400, 3600]) {
      expect(glowAlpha(late + t)).toBeCloseTo(glowAlpha(t), 6)
      expect(glowAlpha(late + t, true)).toBe(0.5)
    }
  })
})

describe('cornerIndex', () => {
  it('shows 0 on Soap, since it doubles as zero in year hands', () => {
    expect(cornerIndex('DW')).toBe('0')
  })

  it('shows numbers, winds, D, F and J', () => {
    expect(['b1', 'c5', 'd9'].map(cornerIndex)).toEqual(['1', '5', '9'])
    expect(['N', 'E', 'W', 'S'].map(cornerIndex)).toEqual(['N', 'E', 'W', 'S'])
    expect(['DR', 'DG', 'F', 'J'].map(cornerIndex)).toEqual(['D', 'D', 'F', 'J'])
  })
})

describe('flower pictures by copy', () => {
  it('numbers each tile within its kind', () => {
    expect([0, 3, 4, 107].map(copyOf)).toEqual([0, 3, 0, 3])
    expect(Array.from({ length: 8 }, (_, i) => copyOf(136 + i))).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
    expect(copyOf(151)).toBe(7)
    expect(() => copyOf(152)).toThrow()
  })

  it('draws one flower for a set without variants, from one cache entry', () => {
    for (const set of TILE_SETS.filter((s) => !s.flowerVariants)) expect(tileFace('F', set, 5)).toBe(tileFace('F', set))
  })

  it('cycles a set with variants through its flowers by copy', () => {
    const set: TileSet = {
      ...CLASSIC,
      id: 'test-flower-variants',
      flower: (img, _set, variant) => setPixel(img, 5 + variant, 10, 0x000000),
      flowerVariants: 3,
    }
    const faces = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => tileFace('F', set, c))
    expect(new Set(faces.slice(0, 3)).size).toBe(3)
    expect(faces[3]).toBe(faces[0])
    expect(faces[7]).toBe(faces[1])
    // Other kinds ignore the copy.
    expect(tileFace('b5', set, 3)).toBe(tileFace('b5', set))
  })
})
