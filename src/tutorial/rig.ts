import { newGame } from '../engine/game/engine'
import type { Exposure, GameConfig, GameState } from '../engine/game/types'
import type { Seat } from '../engine/seats'
import { shuffle } from '../engine/rng'

export interface RigSpec {
  config: Omit<GameConfig, 'seed'> & { seed?: number }
  /**
   * Each seat's concealed tiles: exact tile kinds, a number to deal that many at random, or
   * some chosen kinds topped up at random to a total.
   */
  racks: (string[] | number | { with: string[]; total: number })[]
  /** Tiles picked next from the wall, in order (the rest of the wall is shuffled leftovers). */
  wallTop?: string[]
  /** Exposures already on the table: [seat, kind, number of naturals, number of jokers]. */
  exposures?: [Seat, string, number, number][]
  /** Start in play (the Charleston already done) with this seat to act. */
  play?: { seat: Seat; stage: 'pick' | 'discard' }
}

/**
 * Builds a pre-arranged game for a lesson: chosen racks, chosen next wall tiles, optional
 * exposures, and either a fresh Charleston or play already under way.
 */
export function rig(spec: RigSpec): GameState {
  const s = newGame({ ...spec.config, seed: spec.config.seed ?? 7 })
  const free = s.tiles.map((_, id) => id)
  const used = new Set<number>()
  const take = (kind: string): number => {
    const id = free.find((i) => !used.has(i) && s.tiles[i] === kind)
    if (id === undefined) throw new Error(`Lesson needs more ${kind} tiles than exist`)
    used.add(id)
    return id
  }
  s.racks = spec.racks.map((r) => (typeof r === 'number' ? [] : Array.isArray(r) ? r.map(take) : r.with.map(take)))
  const exposures: Exposure[][] = [[], [], [], []]
  for (const [seat, kind, naturals, jokers] of spec.exposures ?? []) {
    const tiles = [...Array.from({ length: naturals }, () => take(kind)), ...Array.from({ length: jokers }, () => take('J'))]
    exposures[seat].push({ kind, tiles, calledTile: tiles[0], calledFrom: ((seat + 3) % 4) as Seat })
  }
  s.exposures = exposures
  const top = (spec.wallTop ?? []).map(take)
  // The leftovers are shuffled so the rest of the lesson game still varies.
  const holder = { rng: s.rng }
  const rest = shuffle(holder, free.filter((i) => !used.has(i)))
  s.rng = holder.rng
  // Random racks come from the leftovers (after the chosen wall tiles are set aside).
  spec.racks.forEach((r, seat) => {
    if (typeof r === 'number') s.racks[seat] = rest.splice(0, r)
    else if (!Array.isArray(r)) s.racks[seat].push(...rest.splice(0, r.total - r.with.length))
  })
  s.wall = [...top, ...rest]
  if (spec.play) {
    s.phase = 'play'
    s.charleston = null
    s.turn = { seat: spec.play.seat, stage: spec.play.stage, source: spec.play.stage === 'pick' ? 'wall' : 'deal', exchanged: false, swapped: false }
  }
  return s
}
