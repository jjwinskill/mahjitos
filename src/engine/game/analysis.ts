import type { Card, ConcreteHand } from '../card/expand'
import { analyze, emptyCounts, exposuresFit, isMahjongg, type Counts, type ExposureShape } from '../card/match'
import { baseValue, type RuleSet } from '../rules'
import { SEATS, type Seat } from '../seats'
import { KIND_COUNT, copiesOf, kindIndex, type Extras } from '../tiles'
import type { Exposure, GameState } from './types'

/** The jokers and blanks in this game's set (table rules). */
export function extrasOf(state: Pick<GameState, 'config'>): Extras {
  return { jokers: state.config.jokers ?? 8, blanks: state.config.blanks ?? 0 }
}

/** Concealed tiles of a seat as counts per kind, optionally with extra tiles added. */
export function rackCounts(state: GameState, seat: Seat, extra: number[] = []): Counts {
  const c = emptyCounts()
  for (const id of state.racks[seat]) c[kindIndex(state.tiles[id])]++
  for (const id of extra) c[kindIndex(state.tiles[id])]++
  return c
}

export function shapeOf(state: GameState, e: Exposure): ExposureShape {
  return {
    kind: kindIndex(e.kind),
    size: e.tiles.length,
    jokers: e.tiles.filter((id) => state.tiles[id] === 'J').length,
  }
}

export function exposureShapes(state: GameState, seat: Seat): ExposureShape[] {
  return state.exposures[seat].map((e) => shapeOf(state, e))
}

/** Every hand on the card that these tiles make. */
export function winningHands(card: Card, counts: Counts, shapes: ExposureShape[]): ConcreteHand[] {
  return card.hands.filter((h) => isMahjongg(h, counts, shapes))
}

/** The best-paying hand these tiles make, or null. */
export function bestWin(
  card: Card,
  rules: RuleSet,
  counts: Counts,
  shapes: ExposureShape[],
): ConcreteHand | null {
  let best: ConcreteHand | null = null
  let bestValue = -1
  for (const h of winningHands(card, counts, shapes)) {
    const v = baseValue(rules, {
      hand: h,
      winner: 0,
      how: 'self',
      exposureCount: shapes.length,
      jokerless: false,
    })
    if (v > bestValue) {
      best = h
      bestValue = v
    }
  }
  return best
}

/** Per kind: tiles this seat hasn't seen (not in its rack, any exposure, or the discards). */
export function unseenCounts(state: GameState, seat: Seat): Counts {
  const seen = rackCounts(state, seat)
  for (const s of SEATS) for (const e of state.exposures[s]) for (const id of e.tiles) seen[kindIndex(state.tiles[id])]++
  for (const d of state.discards) seen[kindIndex(state.tiles[d.tile])]++
  const unseen = emptyCounts()
  const extras = extrasOf(state)
  for (let k = 0; k < KIND_COUNT; k++) unseen[k] = Math.max(0, copiesOf(k, extras) - seen[k])
  return unseen
}

/** Per kind: natural tiles visible to everyone (discards and every exposure). */
function visibleToAll(state: GameState): Counts {
  const c = emptyCounts()
  for (const s of SEATS) for (const e of state.exposures[s]) for (const id of e.tiles) c[kindIndex(state.tiles[id])]++
  for (const d of state.discards) c[kindIndex(state.tiles[d.tile])]++
  return c
}

/**
 * Why another player could call a hand dead, judged only from what everyone can see, or null if
 * they can't: its exposures fit no hand on the card, or every hand they fit needs a single or
 * pair tile that is already used up. `visible` counts every face-up tile (discards, all exposures).
 */
export function deadReasonFrom(card: Card, shapes: ExposureShape[], visible: Counts, extras?: Extras): string | null {
  if (shapes.length === 0) return null
  const fitting = card.hands.filter((h) => exposuresFit(h, shapes))
  if (fitting.length === 0) return 'Those exposures match no hand on the card.'
  const winnable = fitting.some((h) => {
    for (let k = 0; k < KIND_COUNT; k++) if (h.fixed[k] > 0 && h.fixed[k] > copiesOf(k, extras) - visible[k]) return false
    return true
  })
  return winnable ? null : 'Every hand those exposures fit needs a tile that is already used up.'
}

export function deadReason(state: GameState, card: Card, seat: Seat): string | null {
  return deadReasonFrom(card, exposureShapes(state, seat), visibleToAll(state), extrasOf(state))
}

/** Smallest tiles-away over the given hands (or the whole card). */
export function closestDistance(
  hands: readonly ConcreteHand[],
  counts: Counts,
  shapes: ExposureShape[],
  unseen?: Counts,
): number {
  let best = Infinity
  for (const h of hands) {
    const a = analyze(h, counts, shapes, unseen).away
    if (a < best) best = a
  }
  return best
}

/** Rack tiles that could join a called discard of `kind`: naturals first, then jokers. */
export function exposeCandidates(state: GameState, seat: Seat, kind: string): { naturals: number[]; jokers: number[] } {
  const naturals = state.racks[seat].filter((id) => state.tiles[id] === kind)
  const jokers = state.racks[seat].filter((id) => state.tiles[id] === 'J')
  return { naturals, jokers }
}
