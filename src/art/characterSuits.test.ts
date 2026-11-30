import { describe, expect, it } from 'vitest'
import { KINDS, suitOf } from '../engine/tiles'
import type { PixelImage, Rgb } from './pixels'
import { suitLayer } from './tileArt'
import {
  ARCHIE,
  BISCUIT,
  BUBBLES,
  CLASSIC,
  CLOUDY,
  EMERALD_CITY,
  EVERGREEN,
  GARY,
  HOOT,
  JIMOTHY,
  LEO,
  LIN,
  MAHJITOS,
  NEON,
  ORBIT,
  PEARL,
  PIP,
  RHONDA,
  SHELL,
  WEB,
  type TileSet,
} from './tileSets'

// The fourteen character signature sets each draw their own suits and honors (QoL round 7,
// docs/plan-qol.md Q10). The pip layouts, countable pips, suits that don't look alike and the corner
// index are checked for every set in tileArt.test.ts; this file checks what is particular to these.

const CHARACTER_SETS = [JIMOTHY, CLOUDY, PIP, PEARL, LIN, WEB, GARY, RHONDA, BISCUIT, BUBBLES, HOOT, SHELL, ARCHIE, LEO]
const STYLE_SETS = [CLASSIC, MAHJITOS, EVERGREEN, EMERALD_CITY, NEON, ORBIT]
/** Every kind a set's suits draw: suit tiles, winds and dragons (the flower and joker have hooks of their own). */
const DRAWN = KINDS.filter((k) => k !== 'F' && k !== 'J')
/** The pictures rather than the pips: the 1 Dot, the 1 Bam, a Crak, the winds and the dragons. */
const PICTURES = DRAWN.filter((k) => !suitOf(k) || k === 'd1' || k === 'b1' || suitOf(k) === 'crak')

const opaque = (img: PixelImage, x: number, y: number) => img.data[(y * img.w + x) * 4 + 3] > 0
const colorAt = (img: PixelImage, x: number, y: number) => {
  const i = (y * img.w + x) * 4
  return (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2]
}

/** CIE76 delta E between two colors: about 2 is just noticeable, 20+ is plainly different. */
function deltaE(a: Rgb, b: Rgb): number {
  const lab = (c: Rgb) => {
    const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    const r = lin((c >> 16) & 0xff)
    const g = lin((c >> 8) & 0xff)
    const bl = lin(c & 0xff)
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
    const x = f((r * 0.4124 + g * 0.3576 + bl * 0.1805) / 0.95047)
    const y = f(r * 0.2126 + g * 0.7152 + bl * 0.0722)
    const z = f((r * 0.0193 + g * 0.1192 + bl * 0.9505) / 1.08883)
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
  }
  const p = lab(a)
  const q = lab(b)
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}

describe('the fourteen character sets', () => {
  it.each(CHARACTER_SETS.map((s) => [s.id, s] as const))('%s draws every suit and honor its own way', (_, set) => {
    expect(Object.keys(set.suits ?? {}).sort()).toEqual(['bam', 'crak', 'dot', 'dragon', 'oneBam', 'wind'])
    // Not one suit tile, wind or dragon comes out as Classic's drawing in the set's own colors.
    const plain: TileSet = { ...set, suits: undefined }
    for (const kind of DRAWN) expect(suitLayer(kind, set).data.join(','), kind).not.toBe(suitLayer(kind, plain).data.join(','))
  })

  it('differ from one another and from the six style sets on every suit and honor', () => {
    const sets = [...STYLE_SETS, ...CHARACTER_SETS]
    for (const kind of DRAWN) {
      const looks = new Set(sets.map((s) => suitLayer(kind, s).data.join(',')))
      expect(looks.size, kind).toBe(sets.length)
    }
  })

  it.each(CHARACTER_SETS.map((s) => [s.id, s] as const))('%s draws its pictures to stand off the face', (_, set) => {
    // A picture may use face-like colors for a highlight, a cameo or a seal's carving, but most of it
    // has to stand plainly off the face to read at the table's 1x size.
    for (const kind of PICTURES) {
      const img = suitLayer(kind, set)
      let drawn = 0
      let standing = 0
      for (let y = 0; y < img.h; y++)
        for (let x = 0; x < img.w; x++) {
          if (!opaque(img, x, y)) continue
          drawn++
          if (deltaE(colorAt(img, x, y), set.face) >= 12) standing++
        }
      expect(standing, `${kind} pixels standing off the face`).toBeGreaterThanOrEqual(30)
      expect(standing / drawn, `${kind} share standing off the face`).toBeGreaterThanOrEqual(0.5)
    }
  })
})
