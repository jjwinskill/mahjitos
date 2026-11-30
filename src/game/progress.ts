import { CAST, type CharacterId } from '../cast/cast'
import { load, save, scoped } from './storage'

/** What you've earned, per account. */
export interface Progress {
  unlocked: CharacterId[]
  mahjonggs: number
  jokerlessWins: number
  /** Opponents you've finished a Game Night ahead of (for signature tile sets, M7). */
  beaten: CharacterId[]
  /** Happy Hour lessons finished. */
  lessonsDone: string[]
  /** Said "I know how to play" to the first-run invitation. */
  skippedTutorial: boolean
  /** Achievement ids earned (older saves have none). */
  achievements?: string[]
  /** Venues where you've won a Game Night (for the Bar Crawl achievement). */
  venuesWon?: string[]
  /**
   * Games finished in Game Nights, won or not (wall games and dead-hand endings too); lessons don't
   * count. Unlocks go by this (docs/plan-qol.md, Q6 and Q9). Older saves have none: migrateProgress.
   */
  gamesFinished?: number
  /**
   * The cast size this save was brought up to date with. Saves from before the seven newcomers have
   * none (see migrateProgress), which is how a save that had beaten the first fourteen keeps Solid Gold.
   */
  castSize?: number
  /** Beat all fourteen of the first cast before the newcomers arrived: Solid Gold stays theirs. */
  beatFirstCast?: boolean
}

/** The cast before the QoL newcomers (docs/plan-qol.md, Q9): the original twelve, Archie and Leo. */
export const FIRST_CAST: readonly CharacterId[] = [
  'biscuit',
  'bubbles',
  'hoot',
  'web',
  'gary',
  'rhonda',
  'jimothy',
  'lin',
  'cloudy',
  'shell',
  'pearl',
  'pip',
  'archie',
  'leo',
]

const EMPTY: Progress = { unlocked: [], mahjonggs: 0, jokerlessWins: 0, beaten: [], lessonsDone: [], skippedTutorial: false }

export function loadProgress(): Progress {
  return load(scoped('progress'), EMPTY)
}

/**
 * Brings an older save up to date: one from before the games-finished count starts from the games
 * in your record (stats.ts counts the same games: every finished Game Night game, none of the lessons).
 */
export function migrateProgress(p: Progress, gamesInRecord: number): Progress {
  let out = typeof p.gamesFinished === 'number' ? p : { ...p, gamesFinished: Math.max(0, gamesInRecord | 0) }
  // From before the cast grew to twenty-one: anyone who had beaten all fourteen keeps Solid Gold.
  if (out.castSize === undefined) {
    const beat = FIRST_CAST.every((id) => out.beaten.includes(id))
    out = { ...out, castSize: CAST.length, ...(beat ? { beatFirstCast: true } : {}) }
  }
  return out
}

/**
 * Has the player finished a Game Night ahead of everyone in the cast (Solid Gold)? A save that had
 * beaten the whole cast of fourteen before the newcomers came keeps it.
 */
export function beatEveryone(p: Progress): boolean {
  return !!p.beatFirstCast || CAST.every((c) => p.beaten.includes(c.id))
}

/** Games finished so far (for unlocks). */
export function gamesFinished(p: Progress): number {
  return p.gamesFinished ?? 0
}

/** Counts one more finished game; returns the new count. */
export function countFinishedGame(p: Progress): number {
  p.gamesFinished = gamesFinished(p) + 1
  return p.gamesFinished
}

export function saveProgress(p: Progress) {
  save(scoped('progress'), p)
}

/**
 * Is this character open to play? The newcomers open once you've finished enough games, and Lin once
 * you've won enough Mah Jonggs.
 */
export function isUnlocked(p: Progress, id: CharacterId): boolean {
  const c = CAST.find((x) => x.id === id)!
  return (
    !c.unlock ||
    p.unlocked.includes(id) ||
    (c.unlockAfterGames !== undefined && gamesFinished(p) >= c.unlockAfterGames) ||
    (c.unlockAfterMahjonggs !== undefined && p.mahjonggs >= c.unlockAfterMahjonggs)
  )
}

/**
 * Newcomers whose games-finished count is reached but who haven't been announced yet: each is added
 * to `unlocked` (so the fanfare plays once) and returned, in cast order.
 */
export function unlockByGames(p: Progress): CharacterId[] {
  const n = gamesFinished(p)
  return CAST.filter((c) => c.unlockAfterGames !== undefined && n >= c.unlockAfterGames && unlock(p, c.id)).map((c) => c.id)
}

/**
 * Characters whose Mah Jongg count is reached but who haven't been announced yet (Lin): like
 * unlockByGames, each is added to `unlocked` and returned, in cast order.
 */
export function unlockByMahjonggs(p: Progress): CharacterId[] {
  return CAST.filter((c) => c.unlockAfterMahjonggs !== undefined && p.mahjonggs >= c.unlockAfterMahjonggs && unlock(p, c.id)).map((c) => c.id)
}

/**
 * Characters a finished game opens by how it went: Rhonda Rush for one played at the fastest speed,
 * Captain Shell for a wall game. Each is added to `unlocked` (so the fanfare plays once) and returned.
 */
export function unlockByGame(p: Progress, game: { fastest: boolean; wallGame: boolean }): CharacterId[] {
  const out: CharacterId[] = []
  if (game.fastest && unlock(p, 'rhonda')) out.push('rhonda')
  if (game.wallGame && unlock(p, 'shell')) out.push('shell')
  return out
}

/** Unlocks a character; returns true if it was newly unlocked. */
export function unlock(p: Progress, id: CharacterId): boolean {
  if (p.unlocked.includes(id)) return false
  p.unlocked.push(id)
  return true
}

/** The secret code typed on the menu or setup screen unlocks everyone (useSecretCode in App.tsx). */
export const SECRET_CODE = 'mojito'
