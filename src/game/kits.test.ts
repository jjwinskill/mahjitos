import family from 'virtual:family'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CLASSIC, EMERALD_CITY, EVERGREEN, MAHJITOS, NEON, ORBIT, TILE_SETS, tileSetById } from '../art/tileSets'
import { TRAYS } from '../art/trays'
import { VENUE_IDS, VENUES, type VenueId } from '../art/venues'
import { everywhere, everywhereChoice, isVenueId, kitTileSet, kitTray, LESSON_TILE_SET, validSwaps, venueKit, withSwap, type KitSwaps } from './kits'
import type { Progress } from './progress'
import { DEFAULT_SETTINGS, loadSettings, migrateSettings, saveSettings, SETTINGS_VERSION, type Settings } from './settings'
import { setScope } from './storage'

const fresh: Progress = { unlocked: [], mahjonggs: 0, jokerlessWins: 0, beaten: [], lessonsDone: [], skippedTutorial: false }
const beatGary: Progress = { ...fresh, beaten: ['gary'] }

/** The kits in docs/plan-qol.md, Q11. */
const KITS: Record<VenueId, { set: string; tray: string; mat: string }> = {
  'home-game': { set: 'emerald-city', tray: 'plum', mat: 'Turquoise' },
  'havana-patio': { set: 'mahjitos', tray: 'bamboo', mat: 'Palm green, bound in lime' },
  'night-lounge': { set: 'neon', tray: 'lacquer', mat: 'Dark velvet' },
  'rainier-lodge': { set: 'evergreen', tray: 'cedar', mat: 'Forest green' },
  'space-needle': { set: 'orbit', tray: 'pearl', mat: 'Orange and cream' },
}

describe('venue kits', () => {
  it('gives each venue the set, rack and mat from the plan', () => {
    for (const v of VENUES) expect(v.kit, v.id).toEqual({ tileSet: KITS[v.id].set, tray: KITS[v.id].tray, mat: KITS[v.id].mat })
  })

  it('resolves every kit to a real set, a real rack and a named mat', () => {
    for (const v of VENUES) {
      const set = tileSetById(v.kit.tileSet)
      expect(set?.id, v.id).toBe(v.kit.tileSet)
      expect(TILE_SETS, v.id).toContain(set)
      expect(TRAYS.map((t) => t.id), v.id).toContain(v.kit.tray)
      expect(v.kit.mat.length, v.id).toBeGreaterThan(3)
    }
  })

  it('starts a fresh player on each venue\'s own set and rack', () => {
    const want = { 'home-game': EMERALD_CITY, 'havana-patio': MAHJITOS, 'night-lounge': NEON, 'rainier-lodge': EVERGREEN, 'space-needle': ORBIT }
    for (const id of VENUE_IDS) {
      expect(kitTileSet({}, id, fresh), id).toBe(want[id])
      expect(kitTray({}, id).id, id).toBe(KITS[id].tray)
    }
  })

  it("makes no venue start on a set of the family's own (they stay selectable, nobody's default)", () => {
    const familyIds = family.tileSets.map((s) => s.id)
    for (const v of VENUES) expect(familyIds, v.id).not.toContain(v.kit.tileSet)
    expect(VENUES.map((v) => v.kit.tileSet)).not.toContain('family-tiles')
  })

  it('draws Classic in the lessons, whose words describe the traditional tiles', () => {
    expect(LESSON_TILE_SET).toBe(CLASSIC)
  })

  it('treats an unknown venue as the Home Game', () => {
    expect(venueKit('no-such-venue')).toEqual(VENUES[0].kit)
    expect(isVenueId('home-game')).toBe(true)
    expect(isVenueId('toString')).toBe(false)
  })
})

describe('swapping part of a kit', () => {
  it('swaps one venue only, and only the part picked', () => {
    const swaps = withSwap({}, 'night-lounge', 'tileSet', 'classic')
    expect(swaps).toEqual({ 'night-lounge': { tileSet: 'classic' } })
    expect(kitTileSet(swaps, 'night-lounge', fresh)).toBe(CLASSIC)
    expect(kitTileSet(swaps, 'havana-patio', fresh)).toBe(MAHJITOS)
    expect(kitTray(swaps, 'night-lounge').id).toBe('lacquer')
    const both = withSwap(swaps, 'night-lounge', 'tray', 'coral')
    expect(both).toEqual({ 'night-lounge': { tileSet: 'classic', tray: 'coral' } })
    expect(kitTray(both, 'night-lounge').id).toBe('coral')
    expect(kitTray(both, 'home-game').id).toBe('plum')
  })

  it("clears a swap when the kit's own part is picked again, keeping no empty entries", () => {
    const swaps = withSwap(withSwap({}, 'space-needle', 'tray', 'navy'), 'space-needle', 'tileSet', 'neon')
    expect(withSwap(swaps, 'space-needle', 'tray', 'pearl')).toEqual({ 'space-needle': { tileSet: 'neon' } })
    expect(withSwap(withSwap(swaps, 'space-needle', 'tray', undefined), 'space-needle', 'tileSet', 'orbit')).toEqual({})
    expect(withSwap({}, 'havana-patio', 'tileSet', 'mahjitos')).toEqual({})
    // An old set id counts as the set that replaced it.
    expect(withSwap({}, 'night-lounge', 'tileSet', 'night-lounge')).toEqual({})
  })

  it("draws the kit's set while a swapped-in set is locked, or missing from this build", () => {
    const swaps = withSwap(withSwap({}, 'home-game', 'tileSet', 'gary'), 'havana-patio', 'tileSet', 'no-such-set')
    expect(kitTileSet(swaps, 'home-game', fresh)).toBe(EMERALD_CITY)
    expect(kitTileSet(swaps, 'home-game', beatGary)).toBe(tileSetById('gary'))
    expect(kitTileSet(swaps, 'havana-patio', beatGary)).toBe(MAHJITOS)
    expect(kitTray({ 'home-game': { tray: 'no-such-rack' } }, 'home-game').id).toBe('plum')
  })

  it('sets one part at every venue from Settings, and puts them all back', () => {
    const neon = everywhere({}, 'tileSet', 'neon')
    expect(Object.keys(neon).sort()).toEqual(VENUE_IDS.filter((v) => v !== 'night-lounge').sort())
    for (const id of VENUE_IDS) expect(kitTileSet(neon, id, fresh), id).toBe(NEON)
    expect(everywhereChoice(neon, 'tileSet')).toBe('neon')
    expect(everywhereChoice(neon, 'tray')).toBe('kit')
    const mixed = withSwap(neon, 'home-game', 'tileSet', 'classic')
    expect(everywhereChoice(mixed, 'tileSet')).toBeNull()
    const back = everywhere(mixed, 'tileSet', undefined)
    expect(back).toEqual({})
    expect(everywhereChoice(back, 'tileSet')).toBe('kit')
    // Racks are kept apart from sets.
    const racks = everywhere(withSwap({}, 'home-game', 'tileSet', 'classic'), 'tray', 'walnut')
    expect(racks['home-game']).toEqual({ tileSet: 'classic', tray: 'walnut' })
    expect(everywhereChoice(racks, 'tray')).toBe('walnut')
  })

  it("shows no pick in Settings for a swap naming a set this build doesn't have", () => {
    const swaps = everywhere({}, 'tileSet', 'not-in-this-build')
    expect(everywhereChoice(swaps, 'tileSet')).toBe('kit')
  })

  it('keeps only well-formed swaps', () => {
    expect(validSwaps(undefined)).toEqual({})
    expect(validSwaps([1, 2])).toEqual({})
    expect(validSwaps({ 'home-game': { tileSet: 'gold', tray: 3 }, 'moon-base': { tray: 'plum' }, 'night-lounge': 'neon', 'space-needle': {} })).toEqual({
      'home-game': { tileSet: 'gold' },
    })
  })
})

describe('kit swaps in saved settings', () => {
  afterEach(() => {
    setScope(null)
    vi.unstubAllGlobals()
  })

  function fakeStorage() {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    })
    return store
  }

  it('remembers swaps per venue, per player', () => {
    fakeStorage()
    setScope('ann')
    saveSettings({ ...DEFAULT_SETTINGS, kits: withSwap({}, 'rainier-lodge', 'tray', 'walnut') })
    setScope('bo')
    saveSettings({ ...DEFAULT_SETTINGS, kits: withSwap({}, 'rainier-lodge', 'tileSet', 'classic') })
    setScope('ann')
    const ann = loadSettings()
    expect(ann.kits).toEqual({ 'rainier-lodge': { tray: 'walnut' } })
    expect(kitTray(ann.kits, 'rainier-lodge').id).toBe('walnut')
    expect(kitTileSet(ann.kits, 'rainier-lodge', fresh)).toBe(EVERGREEN)
    setScope('bo')
    const bo = loadSettings()
    expect(bo.kits).toEqual({ 'rainier-lodge': { tileSet: 'classic' } })
    expect(kitTray(bo.kits, 'rainier-lodge').id).toBe('cedar')
  })

  it('keeps swaps through a reload at the current version', () => {
    fakeStorage()
    const kits: KitSwaps = { 'home-game': { tileSet: 'classic', tray: 'navy' }, 'space-needle': { tray: 'mint' } }
    saveSettings(migrateSettings({ ...DEFAULT_SETTINGS, kits }))
    expect(loadSettings()).toMatchObject({ kits, version: SETTINGS_VERSION })
    expect(migrateSettings(loadSettings()).kits).toEqual(kits)
  })

  /** A version 5 save: one tile set and one tray for every venue. */
  const v5 = (tileSet: string, tray: string): Settings => {
    const { kits: _k, ...rest } = DEFAULT_SETTINGS
    return { ...rest, tileSet, tray, version: 5 } as unknown as Settings
  }

  it('folds version 5\'s one tile set and tray into per-venue swaps', () => {
    expect(SETTINGS_VERSION).toBe(6)
    // "Match the venue" and the old default tray: every venue on its own kit.
    const kit = migrateSettings(v5('match', 'plum'))
    expect(kit.kits).toEqual({})
    expect(kit).not.toHaveProperty('tileSet')
    expect(kit).not.toHaveProperty('tray')
    expect(kit.version).toBe(6)
    // A picked set and tray: the same tables as before, at every venue.
    const mine = migrateSettings(v5('gold', 'walnut'))
    for (const id of VENUE_IDS) expect(mine.kits[id], id).toEqual({ tileSet: 'gold', tray: 'walnut' })
    // Where the pick is the kit's own, nothing is stored.
    const neon = migrateSettings(v5('neon', 'lacquer'))
    expect(neon.kits['night-lounge']).toBeUndefined()
    expect(neon.kits['home-game']).toEqual({ tileSet: 'neon', tray: 'lacquer' })
  })

  it('migrates older saves through the renamed sets on the way', () => {
    const v3 = { ...v5('havana-patio', 'coral'), version: 3 } as Settings
    const s = migrateSettings(v3)
    expect(s.kits['home-game']).toEqual({ tileSet: 'mahjitos', tray: 'coral' })
    expect(s.kits['havana-patio']).toEqual({ tray: 'coral' })
    expect(s.version).toBe(SETTINGS_VERSION)
  })

  it("keeps a saved family set at every venue: drawn where the set exists, the kit's set where it doesn't", () => {
    const s = migrateSettings(v5('family-tiles', 'plum'))
    for (const id of VENUE_IDS) expect(s.kits[id], id).toEqual({ tileSet: 'family-tiles' })
    const own = tileSetById('family-tiles')
    expect(kitTileSet(s.kits, 'havana-patio', fresh)).toBe(own ?? MAHJITOS)
    expect(everywhereChoice(s.kits, 'tileSet')).toBe(own ? 'family-tiles' : 'kit')
  })

  it('loads a saved version 5 save from storage, migrated, and leaves a version 6 save alone', () => {
    const store = fakeStorage()
    store.set('mahjitos.settings', JSON.stringify(v5('classic', 'pearl')))
    const s = loadSettings()
    expect(s.kits['home-game']).toEqual({ tileSet: 'classic', tray: 'pearl' })
    expect(s.kits['space-needle']).toEqual({ tileSet: 'classic' })
    expect(migrateSettings(s)).toEqual(s)
  })
})
