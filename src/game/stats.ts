import type { CharacterId } from '../cast/cast'
import type { GameResult } from '../engine/game/types'
import type { Seat } from '../engine/seats'
import { load, save, scoped } from './storage'

export interface OpponentRecord {
  games: number
  yourWins: number
  theirWins: number
  nights: number
  /** Game Nights you finished ahead of them. */
  nightsAhead: number
}

/** Your lifetime record, per account. */
export interface Stats {
  games: number
  wins: number
  wallGames: number
  selfPicks: number
  jokerless: number
  nights: number
  nightsWon: number
  best: { section: string; line: number; value: number } | null
  byOpponent: Partial<Record<CharacterId, OpponentRecord>>
}

export const EMPTY_STATS: Stats = {
  games: 0,
  wins: 0,
  wallGames: 0,
  selfPicks: 0,
  jokerless: 0,
  nights: 0,
  nightsWon: 0,
  best: null,
  byOpponent: {},
}

export function loadStats(): Stats {
  return load(scoped('stats'), EMPTY_STATS)
}

export function saveStats(s: Stats) {
  save(scoped('stats'), s)
}

const blankRecord = (): OpponentRecord => ({ games: 0, yourWins: 0, theirWins: 0, nights: 0, nightsAhead: 0 })

/** Adds one finished game to the record. `opponents[seat - 1]` sits at each seat. */
export function recordGameStats(stats: Stats, result: GameResult, opponents: CharacterId[]): Stats {
  const s: Stats = { ...stats, byOpponent: { ...stats.byOpponent } }
  s.games++
  if (result.winner === null) s.wallGames++
  if (result.winner === 0) {
    s.wins++
    if (result.how === 'self') s.selfPicks++
    if (result.jokerless) s.jokerless++
    if (!s.best || (result.value ?? 0) > s.best.value)
      s.best = { section: result.section!, line: result.line!, value: result.value! }
  }
  opponents.forEach((id, i) => {
    const r = { ...(s.byOpponent[id] ?? blankRecord()) }
    r.games++
    if (result.winner === 0) r.yourWins++
    if (result.winner === ((i + 1) as Seat)) r.theirWins++
    s.byOpponent[id] = r
  })
  return s
}

/** Adds a finished Game Night: `ahead` lists the opponents you finished in front of. */
export function recordNightStats(stats: Stats, opponents: CharacterId[], won: boolean, ahead: CharacterId[]): Stats {
  const s: Stats = { ...stats, byOpponent: { ...stats.byOpponent } }
  s.nights++
  if (won) s.nightsWon++
  for (const id of opponents) {
    const r = { ...(s.byOpponent[id] ?? blankRecord()) }
    r.nights++
    if (ahead.includes(id)) r.nightsAhead++
    s.byOpponent[id] = r
  }
  return s
}
