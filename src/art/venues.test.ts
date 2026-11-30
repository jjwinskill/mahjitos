import { describe, expect, it } from 'vitest'
import type { PixelImage } from './pixels'
import {
  AMBIENT_FRAMES,
  AMBIENT_FRAME_MS,
  HATCH_SIZE,
  LEDGE,
  SURFACE,
  VENUE_H,
  VENUE_SCALE,
  VENUE_W,
  VENUES,
  VENUE_IDS,
  venueAmbient,
  venueBackdrop,
  venueHatch,
  venueLettering,
  venueTable,
  venueTray,
  LETTERING_SCALE,
  type VenueId,
} from './venues'
import { TRAYS, trayById } from './trays'
import { tileSetById } from './tileSets'

const IDS: VenueId[] = ['home-game', 'havana-patio', 'night-lounge', 'rainier-lodge', 'space-needle']

function alpha(img: PixelImage, x: number, y: number): number {
  return img.data[(y * img.w + x) * 4 + 3]
}

function expectSize(img: PixelImage, w: number, h: number) {
  expect(img.w).toBe(w)
  expect(img.h).toBe(h)
  expect(img.data.length).toBe(w * h * 4)
}

describe('venues', () => {
  it('lists the five venues, Home Game first, each with a kit of a real set and rack', () => {
    expect(VENUES.map((v) => v.id)).toEqual(IDS)
    expect(VENUE_IDS).toEqual(IDS)
    expect(VENUES.map((v) => v.name)).toEqual(['Home Game', 'Havana Patio', 'Night Lounge', 'Rainier Lodge', 'Space Needle'])
    expect(VENUES.map((v) => v.kit.tileSet)).toEqual(['emerald-city', 'mahjitos', 'neon', 'evergreen', 'orbit'])
    expect(VENUES.map((v) => v.kit.tray)).toEqual(['plum', 'bamboo', 'lacquer', 'cedar', 'pearl'])
    for (const v of VENUES) {
      expect(v.blurb).not.toBe('')
      expect(tileSetById(v.kit.tileSet)?.id, v.id).toBe(v.kit.tileSet)
      expect(trayById(v.kit.tray).id, v.id).toBe(v.kit.tray)
    }
  })

  // The mats the kits name (docs/plan-qol.md, Q11), sampled where the walls sit, and the bindings.
  it("draws each venue's kit mat", () => {
    const at = (id: VenueId, x: number, y: number) => {
      const img = venueTable(id)
      const i = (y * img.w + x) * 4
      return (img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2]
    }
    const mid = (id: VenueId) => at(id, SURFACE.x + 60, SURFACE.y + 50)
    expect(mid('home-game')).toBe(0x1ba6c3) // turquoise
    expect(mid('havana-patio')).toBe(0x5a8a32) // palm green
    expect(at('havana-patio', SURFACE.x + 60, SURFACE.y - 1)).toBe(0xb6e33c) // bound in lime
    expect(mid('night-lounge')).toBe(0x4a1a34) // dark velvet
    expect(mid('rainier-lodge')).toBe(0x2e5e42) // forest green
    expect(mid('space-needle')).toBe(0xe8701e) // orange, with cream orbits
    expect(VENUES.map((v) => v.kit.mat)).toEqual(['Turquoise', 'Palm green, bound in lime', 'Dark velvet', 'Forest green', 'Orange and cream'])
  })

  it('holds each ambient frame for a calm, positive time in every venue', () => {
    for (const id of IDS) {
      expect(AMBIENT_FRAME_MS[id]).toBeGreaterThanOrEqual(150)
      expect(AMBIENT_FRAME_MS[id]).toBeLessThanOrEqual(1000)
    }
  })

  it('fills the 1280x720 stage at VENUE_SCALE', () => {
    expect(VENUE_W * VENUE_SCALE).toBe(1280)
    expect(VENUE_H * VENUE_SCALE).toBe(720)
  })

  describe.each(IDS)('%s', (id) => {
    it('has an opaque 320x180 backdrop', () => {
      const img = venueBackdrop(id)
      expectSize(img, VENUE_W, VENUE_H)
      for (let i = 3; i < img.data.length; i += 4) expect(img.data[i]).toBe(255)
    })

    it('has an 8-frame ambient loop of transparent 320x180 overlays that moves', () => {
      const frames = Array.from({ length: AMBIENT_FRAMES }, (_, f) => venueAmbient(id, f))
      for (const img of frames) {
        expectSize(img, VENUE_W, VENUE_H)
        expect(alpha(img, VENUE_W / 2, VENUE_H / 2)).toBe(0)
      }
      expect(frames.some((img) => img.data.some((v, i) => i % 4 === 3 && v > 0))).toBe(true)
      expect(frames[1].data).not.toEqual(frames[0].data)
      expect(venueAmbient(id, AMBIENT_FRAMES).data).toEqual(frames[0].data)
      expect(venueAmbient(id, -1).data).toEqual(frames[AMBIENT_FRAMES - 1].data)
    })

    it('has a 320x180 table that covers the play area, and leaves the room visible', () => {
      const img = venueTable(id)
      expectSize(img, VENUE_W, VENUE_H)
      for (let y = SURFACE.y; y < SURFACE.y + SURFACE.h; y++)
        for (let x = SURFACE.x; x < SURFACE.x + SURFACE.w; x++) expect(alpha(img, x, y)).toBe(255)
      expect(alpha(img, 0, 0)).toBe(0)
      expect(alpha(img, VENUE_W - 1, 0)).toBe(0)
    })

    it('has a hatch that opens from 0 to 1', () => {
      const shut = venueHatch(id, 0)
      const half = venueHatch(id, 0.5)
      const open = venueHatch(id, 1)
      for (const img of [shut, half, open]) expectSize(img, HATCH_SIZE, HATCH_SIZE)
      expect(half.data).not.toEqual(shut.data)
      expect(open.data).not.toEqual(half.data)
      expect(venueHatch(id, 2).data).toEqual(open.data)
      expect(venueHatch(id, -1).data).toEqual(shut.data)
    })

    it('hands out copies, so callers can draw on them', () => {
      const a = venueBackdrop(id)
      a.data.fill(0)
      expect(venueBackdrop(id).data).not.toEqual(a.data)
    })
  })

  it('looks different in every venue, room and table', () => {
    for (const [i, a] of IDS.entries())
      for (const b of IDS.slice(i + 1)) {
        expect(venueBackdrop(a).data, `${a} vs ${b}`).not.toEqual(venueBackdrop(b).data)
        expect(venueTable(a).data, `${a} vs ${b}`).not.toEqual(venueTable(b).data)
      }
  })
})

describe('venueTray', () => {
  it.each(TRAYS.map((t) => [t.id, t] as const))('%s covers the rack ledge in its own colors, and nothing else', (_, tray) => {
    const img = venueTray(tray)
    expectSize(img, VENUE_W, VENUE_H)
    for (let y = LEDGE.y; y < LEDGE.y + LEDGE.h; y++)
      for (let x = LEDGE.x + 2; x < LEDGE.x + LEDGE.w - 2; x++) expect(alpha(img, x, y)).toBe(255)
    expect(alpha(img, SURFACE.x + 60, SURFACE.y + 50)).toBe(0)
    expect(alpha(img, 0, 0)).toBe(0)
  })

  it('has a cedar rack for Rainier Lodge that covers the ledge like the others', () => {
    const cedar = trayById('cedar')
    expect(cedar.id).toBe('cedar')
    expect(cedar.name).toBe('Cedar')
    const img = venueTray(cedar)
    for (let y = LEDGE.y; y < LEDGE.y + LEDGE.h; y++)
      for (let x = LEDGE.x + 2; x < LEDGE.x + LEDGE.w - 2; x++) expect(alpha(img, x, y)).toBe(255)
    expect(venueTray(cedar).data).not.toEqual(venueTray(trayById('walnut')).data)
  })

  it('starts on plum and falls back to it', () => {
    expect(TRAYS[0].id).toBe('plum')
    expect(trayById('nope')).toBe(TRAYS[0])
    expect(new Set(TRAYS.map((t) => t.id)).size).toBe(TRAYS.length)
  })
})

describe('venueLettering', () => {
  it('letters only the Home Game mat, at twice the detail, leaving the middle clear', () => {
    const img = venueLettering('home-game')!
    expectSize(img, VENUE_W * LETTERING_SCALE, VENUE_H * LETTERING_SCALE)
    let lit = 0
    for (let i = 3; i < img.data.length; i += 4) if (img.data[i] > 0) lit++
    expect(lit).toBeGreaterThan(500)
    expect(alpha(img, 160 * LETTERING_SCALE, 85 * LETTERING_SCALE)).toBe(0)
    for (const id of IDS.filter((v) => v !== 'home-game')) expect(venueLettering(id), id).toBeNull()
  })
})
