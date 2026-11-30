import { describe, expect, it } from 'vitest'
import { MOODS, PORTRAIT_IDS, PORTRAIT_SIZE, SEASONS, portrait, seasonOn, silhouette, type PortraitId } from './portraits'
import type { PixelImage } from './pixels'

const CAST: PortraitId[] = ['biscuit', 'bubbles', 'hoot', 'web', 'gary', 'rhonda', 'jimothy', 'lin', 'cloudy', 'shell', 'pearl', 'pip', 'archie', 'leo']
/** The seven characters added in the QoL phase (docs/plan-qol.md, Q9). */
const NEWCOMERS: PortraitId[] = ['vizige', 'troll', 'bigfoot', 'frazzle', 'ike', 'kapow', 'lenin']
const ALL: PortraitId[] = [...CAST, ...NEWCOMERS]
const DOGS: PortraitId[] = ['biscuit', 'cloudy', 'archie', 'leo']

function opaque(img: PixelImage): number {
  let n = 0
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 0) n++
  return n
}

/** The pixels (x, y) where two images differ. */
function diff(a: PixelImage, b: PixelImage): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i < a.data.length; i += 4)
    if (a.data[i] !== b.data[i] || a.data[i + 1] !== b.data[i + 1] || a.data[i + 2] !== b.data[i + 2] || a.data[i + 3] !== b.data[i + 3])
      out.push([(i / 4) % a.w, Math.floor(i / 4 / a.w)])
  return out
}

const rows = (px: [number, number][]) => px.map(([, y]) => y)

describe('portraits', () => {
  it('covers every opponent in the cast and the seven newcomers', () => {
    expect([...PORTRAIT_IDS].sort()).toEqual([...ALL].sort())
  })

  it('has the eight moods, the four reaction faces first', () => {
    expect(MOODS).toEqual(['idle', 'happy', 'sad', 'think', 'blink', 'talk', 'annoyed', 'shock'])
  })

  describe.each(ALL)('%s', (id) => {
    it.each(MOODS)('renders %s at 40x40 with some opaque pixels', (mood) => {
      const img = portrait(id, mood)
      expect(img.w).toBe(PORTRAIT_SIZE)
      expect(img.h).toBe(PORTRAIT_SIZE)
      expect(img.data.length).toBe(PORTRAIT_SIZE * PORTRAIT_SIZE * 4)
      expect(opaque(img)).toBeGreaterThan(200)
    })

    it('defaults to the idle mood', () => {
      expect(portrait(id).data).toEqual(portrait(id, 'idle').data)
    })

    it('shows a different face for every mood', () => {
      const looks = MOODS.map((mood) => portrait(id, mood).data.join(','))
      expect(new Set(looks).size).toBe(MOODS.length)
    })

    it('blinks with the eyes only and talks with the mouth only, so both line up with idle', () => {
      const idle = portrait(id, 'idle')
      const eyes = rows(diff(idle, portrait(id, 'blink')))
      const mouth = rows(diff(idle, portrait(id, 'talk')))
      expect(eyes.length).toBeGreaterThan(0)
      expect(mouth.length).toBeGreaterThan(0)
      // The eyes sit above the mouth, and each change stays within a few rows.
      expect(Math.max(...eyes)).toBeLessThan(Math.min(...mouth))
      expect(Math.max(...eyes) - Math.min(...eyes)).toBeLessThan(7)
      expect(Math.max(...mouth) - Math.min(...mouth)).toBeLessThan(7)
    })

    it('keeps the same outline in every mood, except think (a hand comes up) and the dogs\' ear poses', () => {
      const shape = (mood: (typeof MOODS)[number]) => {
        const img = portrait(id, mood)
        return Array.from({ length: PORTRAIT_SIZE * PORTRAIT_SIZE }, (_, i) => (img.data[i * 4 + 3] > 0 ? 1 : 0)).join('')
      }
      const idle = shape('idle')
      for (const mood of MOODS.filter((m) => !(DOGS.includes(id) && (m === 'annoyed' || m === 'sad')) && m !== 'think'))
        expect(shape(mood)).toEqual(idle)
    })

    it('has a silhouette with the same shape as the portrait', () => {
      const sil = silhouette(id)
      const idle = portrait(id, 'idle')
      expect(sil.w).toBe(PORTRAIT_SIZE)
      expect(sil.h).toBe(PORTRAIT_SIZE)
      expect(opaque(sil)).toBe(opaque(idle))
    })
  })

  // Bubbles faces left in profile, so only she blinks with one eye.
  it.each(ALL.filter((id) => id !== 'bubbles'))('%s blinks with both eyes', (id) => {
    const px = diff(portrait(id, 'idle'), portrait(id, 'blink'))
    expect(px.filter(([x]) => x < PORTRAIT_SIZE / 2).length).toBeGreaterThan(0)
    expect(px.filter(([x]) => x >= PORTRAIT_SIZE / 2).length).toBeGreaterThan(0)
  })

  it.each(DOGS)('%s puts its ears back when annoyed and lets them droop when sad', (id) => {
    const idle = portrait(id, 'idle')
    // The ears are outside the face: high on the head or out at the sides.
    const ears = (px: [number, number][]) => px.filter(([x, y]) => y < 12 || x < 9 || x > 30)
    expect(ears(diff(idle, portrait(id, 'annoyed'))).length).toBeGreaterThan(5)
    expect(ears(diff(idle, portrait(id, 'sad'))).length).toBeGreaterThan(5)
    expect(portrait(id, 'annoyed').data).not.toEqual(portrait(id, 'sad').data)
  })

  it("draws Bubbles' eye and mouth big enough to read at 1x", () => {
    const idle = portrait('bubbles', 'idle')
    expect(diff(idle, portrait('bubbles', 'blink')).length).toBeGreaterThanOrEqual(12)
    expect(diff(idle, portrait('bubbles', 'talk')).length).toBeGreaterThanOrEqual(6)
  })

  it("puts out both of Archie's ice-blue eyes when he blinks, the one on his black patch too", () => {
    // Ice blue: clearly bluer than it is red, and bright.
    const ice = (img: PixelImage, left: boolean) => {
      let n = 0
      for (let y = 10; y < 20; y++)
        for (let x = left ? 0 : 20; x < (left ? 20 : 40); x++) {
          const i = (y * img.w + x) * 4
          if (img.data[i + 2] - img.data[i] > 50 && img.data[i + 1] > 200) n++
        }
      return n
    }
    const idle = portrait('archie', 'idle')
    const blink = portrait('archie', 'blink')
    for (const left of [true, false]) {
      expect(ice(idle, left)).toBeGreaterThan(0)
      expect(ice(blink, left)).toBe(0)
    }
  })

  it('returns a fresh image each time, so callers can draw on it', () => {
    const a = portrait('gary')
    a.data.fill(0)
    expect(opaque(portrait('gary'))).toBeGreaterThan(0)
  })

  describe('seasons', () => {
    it('dresses for December and June, and is plain the rest of the year', () => {
      expect(seasonOn(new Date(2026, 11, 24))).toBe('christmas')
      expect(seasonOn(new Date(2027, 5, 15))).toBe('pride')
      expect(seasonOn(new Date(2027, 0, 1))).toBe('plain')
      expect(seasonOn(new Date(2027, 6, 4))).toBe('plain')
    })

    it('changes the Lenin statue in each season, and only him', () => {
      const looks = SEASONS.map((s) => portrait('lenin', 'idle', s).data.join(','))
      expect(new Set(looks).size).toBe(SEASONS.length)
      for (const id of ALL.filter((c) => c !== 'lenin'))
        for (const s of SEASONS) expect(portrait(id, 'happy', s).data).toEqual(portrait(id, 'happy').data)
    })

    it.each(SEASONS)('keeps every mood distinct in the %s dress, with the blink and talk frames lined up', (season) => {
      const looks = MOODS.map((mood) => portrait('lenin', mood, season).data.join(','))
      expect(new Set(looks).size).toBe(MOODS.length)
      const idle = portrait('lenin', 'idle', season)
      expect(Math.max(...rows(diff(idle, portrait('lenin', 'blink', season))))).toBeLessThan(
        Math.min(...rows(diff(idle, portrait('lenin', 'talk', season)))),
      )
    })
  })
})
