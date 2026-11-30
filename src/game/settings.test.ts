import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_SETTINGS,
  DEFAULT_SPEED,
  DISCARD_BEAT_MS,
  SETTINGS_VERSION,
  SPEEDS,
  discardBeat,
  loadSettings,
  migrateSettings,
  motionMs,
  speedFactor,
  toSpeed,
  type Settings,
} from './settings'

/** A save from before version 4, with the fields it had then. */
function v3(patch: Record<string, unknown> = {}): Settings {
  const { muted: _m, musicTrack: _t, ...rest } = DEFAULT_SETTINGS
  return { ...rest, speed: 'normal', callSeconds: 7, chatter: 'some', version: 3, ...patch } as unknown as Settings
}

describe('table speed', () => {
  it('has five stops, slowest first, with the old Normal in the middle', () => {
    expect(SPEEDS).toHaveLength(5)
    const factors = SPEEDS.map((s) => s.factor)
    expect([...factors].sort((a, b) => b - a)).toEqual(factors)
    expect(factors[2]).toBe(1)
  })

  it('defaults to one stop slower than the old Normal', () => {
    expect(DEFAULT_SETTINGS.speed).toBe(DEFAULT_SPEED)
    expect(speedFactor(DEFAULT_SPEED)).toBeGreaterThan(1)
    expect(SPEEDS[DEFAULT_SPEED + 1].factor).toBe(1)
  })

  it('scales the pause after a discard and the animations with the speed', () => {
    expect(discardBeat(2)).toBe(DISCARD_BEAT_MS)
    expect(discardBeat(0)).toBeGreaterThan(discardBeat(DEFAULT_SPEED))
    expect(discardBeat(DEFAULT_SPEED)).toBeGreaterThan(discardBeat(2))
    expect(discardBeat(4)).toBeLessThan(discardBeat(3))
    expect(discardBeat(4)).toBeGreaterThan(0)
    expect(motionMs(320, 2)).toBe(320)
    expect(motionMs(320, 0)).toBeGreaterThan(motionMs(320, 4))
  })

  it('turns anything into a stop', () => {
    expect(toSpeed(3)).toBe(3)
    expect(toSpeed(2.4)).toBe(2)
    expect(toSpeed(9)).toBe(4)
    expect(toSpeed(-1)).toBe(0)
    expect(toSpeed('fast')).toBe(DEFAULT_SPEED)
    expect(toSpeed(Number.NaN)).toBe(DEFAULT_SPEED)
  })
})

describe('new defaults', () => {
  it('has no call timer, chatty table talk, sound on and venue music', () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ callSeconds: 0, chatter: 'chatty', muted: false, musicTrack: 'auto' })
  })

  it('gives a brand-new player the defaults at the current version', () => {
    expect(migrateSettings({ ...DEFAULT_SETTINGS })).toEqual({ ...DEFAULT_SETTINGS, version: SETTINGS_VERSION })
  })
})

describe('settings version 4', () => {
  it('moves the old three-step speed onto the slider', () => {
    expect(migrateSettings(v3({ speed: 'slow' })).speed).toBe(0)
    expect(migrateSettings(v3({ speed: 'normal' })).speed).toBe(DEFAULT_SPEED)
    expect(migrateSettings(v3({ speed: 'fast' })).speed).toBe(4)
  })

  it('drops the old 7-second call timer, and keeps the other choices', () => {
    expect(migrateSettings(v3({ callSeconds: 7 })).callSeconds).toBe(0)
    expect(migrateSettings(v3({ callSeconds: 15 })).callSeconds).toBe(15)
    expect(migrateSettings(v3({ callSeconds: 0 })).callSeconds).toBe(0)
  })

  it('turns Quiet table talk into Off, and the old default Some into Chatty', () => {
    expect(migrateSettings(v3({ chatter: 'quiet' })).chatter).toBe('off')
    expect(migrateSettings(v3({ chatter: 'some' })).chatter).toBe('chatty')
    expect(migrateSettings(v3({ chatter: 'chatty' })).chatter).toBe('chatty')
  })

  it('adds the mute and the music pick, and stamps the version', () => {
    const s = migrateSettings(v3())
    expect(s).toMatchObject({ muted: false, musicTrack: 'auto', version: SETTINGS_VERSION })
    expect(SETTINGS_VERSION).toBeGreaterThanOrEqual(5)
  })

  it('migrates saves older than version 3 the same way', () => {
    expect(migrateSettings(v3({ version: undefined, speed: 'fast', chatter: 'quiet' }))).toMatchObject({ speed: 4, chatter: 'off', callSeconds: 0 })
  })

  it("leaves a version 4 save's choices alone", () => {
    const mine: Settings = { ...DEFAULT_SETTINGS, speed: 3, callSeconds: 7, chatter: 'some', muted: true, musicTrack: 'night-lounge-2', version: 4 }
    expect(migrateSettings(mine)).toEqual({ ...mine, version: SETTINGS_VERSION })
  })

  it('replaces values this build does not know', () => {
    const junk = { ...DEFAULT_SETTINGS, version: 4, speed: 'warp', chatter: 'quiet', muted: 'yes', musicTrack: 'no-such-track', callSeconds: -3 } as unknown as Settings
    expect(migrateSettings(junk)).toMatchObject({ speed: DEFAULT_SPEED, chatter: 'chatty', muted: false, musicTrack: 'auto', callSeconds: 0 })
  })

  it('keeps a picked track', () => {
    expect(migrateSettings({ ...DEFAULT_SETTINGS, musicTrack: 'rainier-lodge-1' }).musicTrack).toBe('rainier-lodge-1')
  })
})

describe('loading a saved version 3 settings', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('comes back migrated', () => {
    const store = new Map<string, string>()
    const fake = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    }
    vi.stubGlobal('localStorage', fake)
    store.set('mahjitos.settings', JSON.stringify(v3({ speed: 'slow', chatter: 'quiet', tray: 'walnut' })))
    const s = loadSettings()
    expect(s).toMatchObject({ speed: 0, callSeconds: 0, chatter: 'off', muted: false, musicTrack: 'auto', version: SETTINGS_VERSION })
    // The old tray is now the rack at every venue (version 6, venue kits).
    expect(s.kits['night-lounge']).toEqual({ tray: 'walnut' })
  })
})
