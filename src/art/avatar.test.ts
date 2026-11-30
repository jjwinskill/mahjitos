import { describe, expect, it } from 'vitest'
import {
  ACCESSORIES,
  DEFAULT_AVATAR,
  DRINKS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  SKIN_TONES,
  avatar,
  randomAvatar,
  type AvatarSpec,
} from './avatar'
import type { PixelImage } from './pixels'
import { MOODS } from './portraits'

const OPTIONS: [keyof AvatarSpec, readonly { id: string; label: string }[], number][] = [
  ['skin', SKIN_TONES, 6],
  ['hairStyle', HAIR_STYLES, 8],
  ['hairColor', HAIR_COLORS, 7],
  ['outfit', OUTFIT_COLORS, 7],
  ['accessory', ACCESSORIES, 7],
  ['drink', DRINKS, 6],
]

function opaque(img: PixelImage): number {
  let n = 0
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 0) n++
  return n
}

function expectBust(img: PixelImage): void {
  expect(img.w).toBe(40)
  expect(img.h).toBe(40)
  expect(img.data.length).toBe(40 * 40 * 4)
  expect(opaque(img)).toBeGreaterThan(400)
}

/** The RGBA bytes of a rectangle, for comparing parts of two images. */
function region(img: PixelImage, x0: number, y0: number, x1: number, y1: number): number[] {
  const out: number[] = []
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) out.push(...img.data.subarray((y * 40 + x) * 4, (y * 40 + x) * 4 + 4))
  return out
}

/** The rows where two images differ. */
function diffRows(a: PixelImage, b: PixelImage): number[] {
  const out: number[] = []
  for (let i = 0; i < a.data.length; i += 4)
    if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2] || a.data[i + 3] !== b.data[i + 3])
      out.push(Math.floor(i / 4 / 40))
  return out
}

/** A small seeded generator (mulberry32), so failures repeat. */
function seeded(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('avatar options', () => {
  it.each(OPTIONS)('%s has the right number of options, with unique ids and labels', (_field, list, count) => {
    expect(list).toHaveLength(count)
    expect(new Set(list.map((o) => o.id)).size).toBe(count)
    for (const o of list) expect(o.label.length).toBeGreaterThan(0)
  })

  it('has a default made of real options', () => {
    for (const [field, list] of OPTIONS) expect(list.map((o) => o.id)).toContain(DEFAULT_AVATAR[field])
  })
})

describe('avatar', () => {
  describe.each(OPTIONS)('every %s', (field, list) => {
    it.each(list.map((o) => o.id))('renders %s at 40x40 in every mood', (id) => {
      for (const mood of MOODS) expectBust(avatar({ ...DEFAULT_AVATAR, [field]: id }, mood))
    })
  })

  it('renders every hair style with every accessory and drink', () => {
    for (const hairStyle of HAIR_STYLES)
      for (const accessory of ACCESSORIES)
        for (const drink of DRINKS) expectBust(avatar({ ...DEFAULT_AVATAR, hairStyle: hairStyle.id, accessory: accessory.id, drink: drink.id }))
  })

  it('makes each option look different', () => {
    for (const [field, list] of OPTIONS) {
      const looks = list.map((o) => avatar({ ...DEFAULT_AVATAR, [field]: o.id }).data.join(','))
      expect(new Set(looks).size).toBe(list.length)
    }
  })

  it('defaults to the idle mood, and shows a different face for every mood', () => {
    expect(avatar(DEFAULT_AVATAR).data).toEqual(avatar(DEFAULT_AVATAR, 'idle').data)
    for (const accessory of ACCESSORIES) {
      const looks = MOODS.map((mood) => avatar({ ...DEFAULT_AVATAR, accessory: accessory.id }, mood).data.join(','))
      expect(new Set(looks).size).toBe(MOODS.length)
    }
  })

  it('blinks with the eyes only and talks with the mouth only, so both line up with idle', () => {
    for (const hairStyle of HAIR_STYLES)
      for (const accessory of ACCESSORIES) {
        const spec = { ...DEFAULT_AVATAR, hairStyle: hairStyle.id, accessory: accessory.id }
        const idle = avatar(spec, 'idle')
        const eyes = diffRows(idle, avatar(spec, 'blink'))
        const mouth = diffRows(idle, avatar(spec, 'talk'))
        expect(eyes.length).toBeGreaterThan(0)
        expect(mouth.length).toBeGreaterThan(0)
        expect(Math.max(...eyes)).toBeLessThan(Math.min(...mouth))
        expect(Math.max(...eyes) - Math.min(...eyes)).toBeLessThan(5)
        expect(Math.max(...mouth) - Math.min(...mouth)).toBeLessThan(5)
      }
  })

  it('holds the drink the same way in every mood', () => {
    for (const drink of DRINKS) {
      const spec = { ...DEFAULT_AVATAR, drink: drink.id }
      const hand = region(avatar(spec, 'idle'), 29, 20, 40, 40)
      for (const mood of MOODS) expect(region(avatar(spec, mood), 29, 20, 40, 40)).toEqual(hand)
    }
  })

  it('puts a sun hat over every hair style: nothing pokes out above the brim', () => {
    const top = (hairStyle: string) => region(avatar({ ...DEFAULT_AVATAR, hairStyle, accessory: 'sunHat' }), 0, 0, 40, 8)
    const bald = top('bald')
    for (const style of HAIR_STYLES) expect(top(style.id)).toEqual(bald)
  })

  it('puts sunglasses over the eyes in every mood; a blink is only a glint on a lens', () => {
    for (const style of HAIR_STYLES) {
      const spec = { ...DEFAULT_AVATAR, hairStyle: style.id, accessory: 'sunglasses' }
      const idle = avatar(spec, 'idle')
      const lenses = region(idle, 11, 15, 29, 20)
      for (const mood of MOODS.filter((m) => m !== 'blink')) expect(region(avatar(spec, mood), 11, 15, 29, 20)).toEqual(lenses)
      const glint = diffRows(idle, avatar(spec, 'blink'))
      expect(glint.length).toBeGreaterThan(0)
      expect(glint.length).toBeLessThan(8)
    }
  })

  it('draws unknown ids (an old or hand-edited save) with the first option', () => {
    const odd = { skin: '?', hairStyle: '?', hairColor: '?', outfit: '?', accessory: '?', drink: '?' }
    const first = Object.fromEntries(OPTIONS.map(([field, list]) => [field, list[0].id])) as unknown as AvatarSpec
    expect(avatar(odd).data).toEqual(avatar(first).data)
  })

  it('returns a fresh image each time, so callers can draw on it', () => {
    const a = avatar(DEFAULT_AVATAR)
    a.data.fill(0)
    expect(opaque(avatar(DEFAULT_AVATAR))).toBeGreaterThan(0)
  })
})

describe('randomAvatar', () => {
  it('always picks real options, and they always render', () => {
    const rand = seeded(7)
    for (let i = 0; i < 300; i++) {
      const spec = randomAvatar(rand)
      for (const [field, list] of OPTIONS) expect(list.map((o) => o.id)).toContain(spec[field])
      expectBust(avatar(spec, MOODS[i % MOODS.length]))
    }
  })

  it('copes with the ends of the range', () => {
    for (const r of [0, 0.999999, 1]) expectBust(avatar(randomAvatar(() => r)))
  })

  it('reaches every option', () => {
    const rand = seeded(42)
    const seen = new Map<keyof AvatarSpec, Set<string>>()
    for (let i = 0; i < 2000; i++) {
      const spec = randomAvatar(rand)
      for (const [field] of OPTIONS) (seen.get(field) ?? seen.set(field, new Set()).get(field)!).add(spec[field])
    }
    for (const [field, list] of OPTIONS) expect(seen.get(field)!.size).toBe(list.length)
  })
})
