import type { GameResult, GameState } from '../engine/game/types'
import { BY_THE_BOOK, validTable, type TableRules } from '../engine/rules'
import { rightOf, type Seat } from '../engine/seats'
import { load, remove, save, scoped } from './storage'
import { CAST } from '../cast/cast'
import type { VenueId } from '../art/venues'

export type { VenueId }
/** How a Game Night is won: on wins (mojito glasses), money, or points (rules.ts, PointsRules). */
export type Scoring = 'count' | 'money' | 'points'

/**
 * How long a Game Night runs, in games (0 is endless). A round is 4 games, so everyone deals once
 * (docs/research/table-culture.md section 1).
 */
export const LENGTHS: readonly { games: number; label: string }[] = [
  { games: 1, label: 'Single game' },
  { games: 4, label: 'One round (4)' },
  { games: 8, label: 'Two rounds (8)' },
  { games: 16, label: 'Tournament (16)' },
  { games: 0, label: 'Endless' },
]

export const SCORINGS: readonly { id: Scoring; label: string }[] = [
  { id: 'count', label: 'Wins 🍸' },
  { id: 'money', label: 'Money' },
  { id: 'points', label: 'Points' },
]

export interface GameNightSetup {
  cardId: string
  /** Number of games (LENGTHS); 0 means endless. */
  length: number
  scoring: Scoring
  /** The table rules for every game of the night (older saves have none: see migrateGameNight). */
  table: TableRules
  /**
   * No quirks, no cheating: the inverse of the With a Twist switch (docs/plan-qol.md, Q8). The field
   * keeps its old name and meaning so saved nights load as they were; read it through withATwist.
   * Older saves without it were played with quirks on (see migrateGameNight).
   */
  straightUp: boolean
  /** Who sits right, across and left (cast ids). */
  opponents: [string, string, string]
  /** Where the night is played (older saves have none: Home Game). */
  venue?: VenueId
}

export interface PlayedGame {
  winner: Seat | null
  section?: string
  line?: number
  value?: number
  how?: GameResult['how']
  payments: number[]
  /** Points per seat (older saves have none, and count as 0). */
  points?: number[]
}

export interface GameNight {
  setup: GameNightSetup
  east: Seat
  games: PlayedGame[]
  /** The game in progress, saved after every move so a closed tab resumes. */
  current: GameState | null
}

/** Is the night played With a Twist: the characters' quirks, Web's cheating and false Mah Jonggs? */
export function withATwist(setup: Pick<GameNightSetup, 'straightUp'>): boolean {
  return !setup.straightUp
}

/** The stored field for the With a Twist switch: off (the default) means everyone plays by the book. */
export function straightUpFor(twist: boolean): Pick<GameNightSetup, 'straightUp'> {
  return { straightUp: !twist }
}

export function newGameNight(setup: GameNightSetup): GameNight {
  return { setup, east: 0, games: [], current: null }
}

/** Wins (mojito glasses) per seat. */
export function wins(night: GameNight): number[] {
  return [0, 1, 2, 3].map((s) => night.games.filter((g) => g.winner === s).length)
}

/** Money per seat, in the card's points (cents). */
export function money(night: GameNight): number[] {
  return [0, 1, 2, 3].map((s) => night.games.reduce((sum, g) => sum + g.payments[s], 0))
}

/** Points per seat (points scoring), counted whatever the night is won on. */
export function points(night: GameNight): number[] {
  return [0, 1, 2, 3].map((s) => night.games.reduce((sum, g) => sum + (g.points?.[s] ?? 0), 0))
}

/** Every seat's totals in all three scores, so results can show them side by side. */
export function scores(night: GameNight): Record<Scoring, number[]> {
  return { count: wins(night), money: money(night), points: points(night) }
}

/** Records a finished game and passes East to the right. */
export function recordGame(night: GameNight, result: GameResult): GameNight {
  const played: PlayedGame = {
    winner: result.winner,
    section: result.section,
    line: result.line,
    value: result.value,
    how: result.how,
    payments: result.payments,
    points: result.points,
  }
  return { ...night, games: [...night.games, played], east: rightOf(night.east), current: null }
}

export function isOver(night: GameNight): boolean {
  return night.setup.length > 0 && night.games.length >= night.setup.length
}

/** Is the game being played (the next one, between games) the night's last? It gets the Last Call banner. */
export function isLastCall(night: GameNight): boolean {
  return night.setup.length > 0 && night.games.length === night.setup.length - 1
}

/** Seats ranked by the Game Night's scoring, best first; ties go to wins, then money. */
export function standings(night: GameNight): Seat[] {
  const all = scores(night)
  const order: Scoring[] = [night.setup.scoring, ...(['count', 'money', 'points'] as Scoring[]).filter((x) => x !== night.setup.scoring)]
  return ([0, 1, 2, 3] as Seat[]).sort((a, b) => {
    for (const by of order) if (all[by][b] !== all[by][a]) return all[by][b] - all[by][a]
    return 0
  })
}

/**
 * Brings an older save up to date. Nights from before table rules were played with the standard
 * set (8 jokers, no blanks, no hot wall), so they keep it, with the second Charleston as the old
 * setting had it. Unknown scorings and lengths fall back to Wins and one round. A night saved
 * without `straightUp` predates the switch, when quirks were always on, so it stays With a Twist.
 */
export function migrateGameNight(night: GameNight, secondCharleston = true): GameNight {
  const setup = night.setup as Partial<GameNightSetup> & GameNightSetup
  const table = setup.table ? validTable(setup.table) : { ...BY_THE_BOOK, secondCharleston }
  const scoring: Scoring = setup.scoring === 'money' || setup.scoring === 'points' ? setup.scoring : 'count'
  const length = typeof setup.length === 'number' && setup.length >= 0 ? setup.length : 4
  const straightUp = setup.straightUp === true
  return { ...night, setup: { ...setup, table, scoring, length, straightUp } }
}


/** The saved Game Night, if any; `secondCharleston` is the old setting, for saves from before table rules. */
export function loadGameNight(secondCharleston = true): GameNight | null {
  const night = load<GameNight | null>(scoped('gameNight'), null)
  // Saves from before the cast arrived name stand-ins nobody can sit with now.
  const valid = night?.setup?.opponents?.every((id) => CAST.some((c) => c.id === id))
  return night && valid ? migrateGameNight(night, secondCharleston) : null
}

export function saveGameNight(night: GameNight | null): void {
  if (night) save(scoped('gameNight'), night)
  else remove(scoped('gameNight'))
}
