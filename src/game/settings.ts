import { currentTileSetId } from '../art/tileSets'
import { load, save, scoped } from './storage'
import { everywhere, validSwaps, type KitSwaps } from './kits'
import { CHATTINESS, type Chattiness } from './chatterPicker'
import { isTrackId, type MusicChoice } from '../audio/music'

/**
 * Table speed: a stop on a five-stop slider, 0 (slowest) to 4 (fastest). It sets how long
 * opponents take, how quickly thrown and passed tiles fly, and the pause after each discard.
 */
export type Speed = 0 | 1 | 2 | 3 | 4

/** The five stops, slowest first. `factor` multiplies every delay and animation. */
export const SPEEDS: readonly { label: string; factor: number }[] = [
  { label: 'Leisurely', factor: 1.9 },
  { label: 'Relaxed', factor: 1.4 },
  { label: 'Lively', factor: 1 },
  { label: 'Brisk', factor: 0.7 },
  { label: 'Fast', factor: 0.45 },
]

/** One stop slower than the old Normal (which is now Lively). */
export const DEFAULT_SPEED: Speed = 1

export interface Settings {
  /** How fast the table plays: opponents, animations and the pause after each discard. */
  speed: Speed
  /** Seconds to answer a call prompt; 0 waits for you. */
  callSeconds: number
  /**
   * The old "skip the second Charleston" setting. It's a table rule now, chosen in Game Night setup
   * (rules.ts, TableRules); this is only read to bring a Game Night saved before that up to date.
   */
  secondCharleston: boolean
  /** Only offer calls that keep a hand possible, and only allow a valid Mah Jongg. */
  forgiving: boolean
  /** Show the Coach panel and suggestions; also enables undo. */
  coach: boolean
  /** Table talk: how often opponents talk, or 'off' for no bubbles and no voices. */
  chatter: Chattiness
  /** Speeds up the automatic-table animation at the start of each game. */
  fastTable: boolean
  /** Freezes the venue's background motion. */
  stillBackground: boolean
  /**
   * Each venue's kit swaps: a tile set or rack picked over the venue's own (src/game/kits.ts).
   * Game Night setup swaps one venue; Settings sets every venue at once. Version 6 folded the old
   * single `tileSet` ('match' or a set id) and `tray` into this.
   */
  kits: KitSwaps
  /** Which one-time setting moves this save has had (see migrateSettings). */
  version?: number
  /** Volumes, 0 to 1. */
  music: number
  sfx: number
  voices: number
  /** Master mute: silences music, effects and voices without touching the volumes. */
  muted: boolean
  /** The table's music: 'auto' follows the venue, or a track id plays that track every game. */
  musicTrack: MusicChoice
}

export const DEFAULT_SETTINGS: Settings = {
  speed: DEFAULT_SPEED,
  callSeconds: 0,
  secondCharleston: true,
  forgiving: true,
  coach: true,
  chatter: 'chatty',
  fastTable: false,
  stillBackground: false,
  kits: {},
  music: 0.5,
  sfx: 0.8,
  voices: 0.6,
  muted: false,
  musicTrack: 'auto',
}

/** The call timer choices Settings offers, in seconds (0 waits for you). */
export const CALL_SECONDS: readonly number[] = [0, 7, 15]

/** The settings version this build writes; migrateSettings brings older saves up to it. */
export const SETTINGS_VERSION = 6

export function loadSettings(): Settings {
  return migrateSettings(load(scoped('settings'), DEFAULT_SETTINGS))
}

/** The old three-step speed setting, before version 4. */
type OldSpeed = 'slow' | 'normal' | 'fast'
const FROM_OLD_SPEED: Record<OldSpeed, Speed> = { slow: 0, normal: DEFAULT_SPEED, fast: 4 }

/**
 * One-time moves for older saves, then a check that every value is one this build knows.
 *
 * - Version 3 dropped version 2's move onto the family's own tile set. Older saves keep "Match the
 *   venue", and a saved family set stays: where that set isn't in the build, the game draws the venue's
 *   set (tileSetFor) and Settings shows no pick for it, so the pick comes back wherever the set is
 *   present.
 * - Version 4 (pace, mute and talk): the three-step speed becomes a five-stop slider ('slow' to
 *   Leisurely, 'normal' to Relaxed, 'fast' to Fast); the old 7-second call timer becomes "Wait for
 *   me"; table talk loses Quiet ('quiet' to Off) and the old default Some moves up to Chatty. A save
 *   holds every setting, so the old defaults mostly mean nobody chose; they move to the new ones.
 * - Version 5 (tile sets): a pick of an old venue set moves onto the style set that replaced it
 *   (Home Game to Classic, Havana Patio to Mahjitos, Night Lounge to Neon; RENAMED_TILE_SETS in
 *   tileSets.ts).
 * - Version 6 (venue kits): the single tile set and tray fold into per-venue swaps (foldKits).
 */
export function migrateSettings(saved: Settings): Settings {
  let s = saved
  if ((s.version ?? 0) < 4) {
    const old = s as unknown as { speed: unknown; callSeconds: unknown; chatter: unknown }
    s = {
      ...s,
      speed: typeof old.speed === 'string' && old.speed in FROM_OLD_SPEED ? FROM_OLD_SPEED[old.speed as OldSpeed] : s.speed,
      callSeconds: old.callSeconds === 7 ? 0 : s.callSeconds,
      chatter: old.chatter === 'quiet' ? 'off' : old.chatter === 'some' ? 'chatty' : s.chatter,
    }
  }
  if ((s.version ?? 0) < 5) {
    const old = s as Settings & { tileSet?: unknown }
    if (typeof old.tileSet === 'string') s = { ...s, tileSet: currentTileSetId(old.tileSet) } as Settings
  }
  if ((s.version ?? 0) < 6) s = foldKits(s)
  return validSettings({ ...s, version: Math.max(s.version ?? 0, SETTINGS_VERSION) })
}

/** The old tray default: most saves hold it because nobody chose, like the version 4 defaults. */
const OLD_DEFAULT_TRAY = 'plum'

/**
 * Version 6: the one tile set and tray that applied everywhere become per-venue swaps. "Match the
 * venue" ('match') becomes "use the venue's kit": no swaps. A picked set becomes the swap at every
 * venue (where it isn't already the kit's), so the tables look as they did. The old default tray,
 * Plum, means nobody chose, so every venue starts on its kit's rack; another tray becomes the swap at
 * every venue. A set this build lacks (the family's own, on the website) is kept, like version 3.
 */
function foldKits(saved: Settings): Settings {
  const { tileSet, tray, ...rest } = saved as Settings & { tileSet?: unknown; tray?: unknown }
  let kits = validSwaps(rest.kits)
  if (typeof tileSet === 'string' && tileSet && tileSet !== 'match') kits = everywhere(kits, 'tileSet', tileSet)
  if (typeof tray === 'string' && tray && tray !== OLD_DEFAULT_TRAY) kits = everywhere(kits, 'tray', tray)
  return { ...rest, kits }
}

/** Replaces anything unknown or out of range (a hand-edited save, a newer build's value) with the default. */
function validSettings(s: Settings): Settings {
  return {
    ...s,
    speed: toSpeed(s.speed),
    callSeconds: typeof s.callSeconds === 'number' && s.callSeconds >= 0 ? s.callSeconds : DEFAULT_SETTINGS.callSeconds,
    chatter: CHATTINESS.includes(s.chatter) ? s.chatter : DEFAULT_SETTINGS.chatter,
    muted: typeof s.muted === 'boolean' ? s.muted : DEFAULT_SETTINGS.muted,
    musicTrack: s.musicTrack === 'auto' || isTrackId(s.musicTrack) ? s.musicTrack : 'auto',
    kits: validSwaps(s.kits),
  }
}

/** A speed stop from anything: whole numbers 0 to 4 pass, others round and clamp, junk is the default. */
export function toSpeed(v: unknown): Speed {
  if (typeof v !== 'number' || !Number.isFinite(v)) return DEFAULT_SPEED
  return Math.min(4, Math.max(0, Math.round(v))) as Speed
}

export function saveSettings(s: Settings): void {
  save(scoped('settings'), s)
}

/** Multiplier on opponents' thinking time and on the table's animations. */
export function speedFactor(speed: Speed): number {
  return SPEEDS[toSpeed(speed)].factor
}

/** The pause after each discard at the old Normal speed, in ms, so everyone can see what was thrown. */
export const DISCARD_BEAT_MS = 700

/** How long the table holds after a discard before the call window can close. */
export function discardBeat(speed: Speed): number {
  return Math.round(DISCARD_BEAT_MS * speedFactor(speed))
}

/** An animation's length at this speed. */
export function motionMs(ms: number, speed: Speed): number {
  return Math.round(ms * speedFactor(speed))
}
