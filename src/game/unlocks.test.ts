import family from 'virtual:family'
import { describe, expect, it } from 'vitest'
import { CLASSIC, EMERALD_CITY, EVERGREEN, MAHJITOS, NEON, ORBIT, TILE_SETS, tileSetById } from '../art/tileSets'
import { CAST } from '../cast/cast'
import type { Progress } from './progress'
import { soundFor } from './sound'
import { DEFAULT_SETTINGS, migrateSettings, SETTINGS_VERSION, type Settings } from './settings'
import { isTileSetUnlocked, newTileSets, PREVIEW_KINDS, tileSetFor, tileSetPreview } from './tileSetUnlocks'

const fresh: Progress = { unlocked: [], mahjonggs: 0, jokerlessWins: 0, beaten: [], lessonsDone: [], skippedTutorial: false }

describe('tile set unlocks', () => {
  it("starts with the six style sets, plus the family's own in the family build", () => {
    expect(TILE_SETS.filter((s) => isTileSetUnlocked(s, fresh)).map((s) => s.id).sort()).toEqual(
      [...family.tileSets.map((s) => s.id), 'classic', 'emerald-city', 'evergreen', 'mahjitos', 'neon', 'orbit'].sort(),
    )
  })

  it("earns an opponent's set by finishing a night ahead of them", () => {
    const after = { ...fresh, beaten: ['jimothy' as const] }
    expect(newTileSets(fresh, after).map((s) => s.id)).toEqual(['jimothy'])
  })

  it('earns the milestone sets', () => {
    const p = { ...fresh, jokerlessWins: 1, mahjonggs: 10, beaten: CAST.map((c) => c.id) }
    for (const id of ['first-jokerless', 'ten-mahjongs', 'gold']) {
      expect(isTileSetUnlocked(tileSetById(id)!, p), id).toBe(true)
    }
  })

  it("falls back to the venue's kit set when the chosen one is locked", () => {
    expect(tileSetFor('gold', 'night-lounge', fresh)).toBe(NEON)
    expect(tileSetFor(undefined, 'havana-patio', fresh)).toBe(MAHJITOS)
  })

  it('starts each venue on its kit set (docs/plan-qol.md, Q11)', () => {
    expect(tileSetFor(undefined, 'home-game', fresh)).toBe(EMERALD_CITY)
    expect(tileSetFor(undefined, 'havana-patio', fresh)).toBe(MAHJITOS)
    expect(tileSetFor(undefined, 'night-lounge', fresh)).toBe(NEON)
    expect(tileSetFor(undefined, 'rainier-lodge', fresh)).toBe(EVERGREEN)
    expect(tileSetFor(undefined, 'space-needle', fresh)).toBe(ORBIT)
    // 'match' is the old word for no pick.
    expect(tileSetFor('match', 'space-needle', fresh)).toBe(ORBIT)
  })

  it("falls back to the venue's kit set for a set this build doesn't have", () => {
    expect(tileSetFor('no-such-set', 'havana-patio', fresh)).toBe(MAHJITOS)
  })
})

describe('tile set settings', () => {
  const v3 = { ...DEFAULT_SETTINGS, version: 3 } as Settings

  it('still finds the replaced sets by their old ids', () => {
    expect(tileSetById('home-game')).toBe(CLASSIC)
    expect(tileSetById('havana-patio')).toBe(MAHJITOS)
    expect(tileSetById('night-lounge')).toBe(NEON)
    expect(tileSetById('toString')).toBeUndefined()
    expect(tileSetFor('home-game', 'night-lounge', fresh)).toBe(CLASSIC)
  })

  it('moves a pick of an old venue set onto the style set that replaced it (version 5), then onto every venue (version 6)', () => {
    const s = migrateSettings({ ...v3, tileSet: 'night-lounge' } as Settings)
    expect(s.version).toBe(SETTINGS_VERSION)
    expect(s.kits['home-game']).toEqual({ tileSet: 'neon' })
    expect(s.kits['night-lounge']).toBeUndefined()
  })

  it("uses the venue's kit by default", () => {
    expect(DEFAULT_SETTINGS.kits).toEqual({})
    expect(migrateSettings({ ...DEFAULT_SETTINGS, tileSet: 'match', version: 1 } as Settings).kits).toEqual({})
    expect(migrateSettings({ ...DEFAULT_SETTINGS, version: undefined }).kits).toEqual({})
  })

  // The family's own tiles, the old default, live in private/: present in the family build, absent on the website.
  it("keeps the family's own tiles selectable in the family build, and absent on the website", () => {
    const own = tileSetById('family-tiles')
    if (own) {
      expect(TILE_SETS).toContain(own)
      expect(isTileSetUnlocked(own, fresh)).toBe(true)
      expect(tileSetFor('family-tiles', 'havana-patio', fresh)).toBe(own)
    } else {
      expect(TILE_SETS.map((t) => t.id)).not.toContain('family-tiles')
      expect(tileSetFor('family-tiles', 'havana-patio', fresh)).toBe(MAHJITOS)
    }
  })
})

describe('tile set previews', () => {
  it('show the 1 Bam, a 5 of each suit, the dragons, the flower, the joker and the back', () => {
    expect(PREVIEW_KINDS).toEqual(['b1', 'b5', 'c5', 'd5', 'DR', 'DG', 'DW', 'F', 'J'])
    const p = tileSetPreview(NEON, fresh)
    expect(p.kinds).toEqual(PREVIEW_KINDS)
    expect(p.back).toBe(true)
    expect(p).toMatchObject({ open: true, hint: null })
  })

  it('show locked sets too, next to what unlocks them', () => {
    expect(tileSetPreview(tileSetById('biscuit')!, fresh)).toMatchObject({ open: false, hint: 'Finish a Game Night ahead of Biscuit.' })
    expect(tileSetPreview(tileSetById('biscuit')!, { ...fresh, beaten: ['biscuit'] })).toMatchObject({ open: true, hint: null })
    expect(tileSetPreview(tileSetById('gold')!, fresh).hint).toBe('Finish a Game Night ahead of every opponent in the cast.')
    expect(tileSetPreview(tileSetById('arcade')!, fresh).hint).toBe('Win three games in a row in one Game Night.')
  })

  it("name the newcomers in their hints before their cast entries land", () => {
    const names: Record<string, string> = { vizige: 'Vizige', troll: 'The Troll', bigfoot: 'The Bigfoot', frazzle: 'Dr. Frazzle Heron', ike: 'Ike', kapow: 'Captain Kapow', lenin: 'Lenin' }
    for (const [id, name] of Object.entries(names)) {
      const hint = tileSetPreview(tileSetById(id)!, fresh).hint!
      expect(hint, id).toMatch(/^Finish a Game Night ahead of /)
      expect(hint, id).toContain(name)
      expect(hint, id).not.toContain(`ahead of ${id}.`)
    }
  })
})

describe('sounds for table events', () => {
  it('pans toward the seat that acted', () => {
    expect(soundFor({ type: 'discarded', seat: 1, tile: 3 })).toEqual(['discard', 0.55])
    expect(soundFor({ type: 'discarded', seat: 3, tile: 3 })).toEqual(['discard', -0.55])
  })

  it('celebrates a win and sighs at a wall game', () => {
    expect(soundFor({ type: 'ended', result: { winner: 2, payments: [0, 0, 0, 0] } })?.[0]).toBe('mahjongg')
    expect(soundFor({ type: 'ended', result: { winner: null, reason: 'wall', payments: [0, 0, 0, 0] } })?.[0]).toBe('wallGame')
  })

  it("whines when Web swaps", () => {
    expect(soundFor({ type: 'swapped', by: 1, victim: 0 })?.[0]).toBe('whine')
  })
})
