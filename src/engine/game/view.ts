import { emptyCounts, type Counts, type ExposureShape } from '../card/match'
import { SEATS, type Seat } from '../seats'
import { BLANK, JOKER, KIND_COUNT, copiesOf, kindIndex, type Kind } from '../tiles'
import { hotWallNow } from './engine'
import type {
  CharlestonStep,
  GameEvent,
  GameResult,
  GameState,
  PassSubmission,
  PlayerConfig,
  TurnState,
} from './types'

export interface TileView {
  id: number
  kind: Kind
}

export interface ExposureView {
  kind: Kind
  tiles: TileView[]
  calledFrom: Seat
}

/**
 * Everything one seat may see. Controllers (the local human, opponents, later remote players)
 * only ever get this, never the full state (ADR 0001).
 */
export interface SeatView {
  seat: Seat
  phase: GameState['phase']
  east: Seat
  players: PlayerConfig[]
  dice: [number, number]
  wallCount: number
  /** Tiles in the whole set: 152, or more with the extra jokers and blanks of the table rules. */
  tileCount: number
  /** Jokers and blanks in the set (table rules). */
  jokers: number
  blanks: number
  /** The hot wall is on now: a discard can only be called for Mah Jongg. */
  hotWall: boolean
  rack: TileView[]
  rackSizes: number[]
  exposures: ExposureView[][]
  discards: (TileView & { seat: Seat })[]
  dead: (string | null)[]
  charleston: null | {
    step: CharlestonStep
    submitted: boolean[]
    mine: PassSubmission | null
    blindAllowed: boolean
    myVote: boolean | null
    myOffer: number | null
    agreed: number
  }
  turn: TurnState | null
  calls: null | { discard: TileView & { seat: Seat }; waitingOnMe: boolean }
  result: GameResult | null
  turnCount: number
}

export function viewFor(state: GameState, seat: Seat): SeatView {
  const tv = (id: number): TileView => ({ id, kind: state.tiles[id] })
  const c = state.charleston
  return {
    seat,
    phase: state.phase,
    east: state.config.east,
    players: state.config.players,
    dice: state.dice,
    wallCount: state.wall.length,
    tileCount: state.tiles.length,
    jokers: state.config.jokers ?? 8,
    blanks: state.config.blanks ?? 0,
    hotWall: hotWallNow(state),
    rack: state.racks[seat].map(tv),
    rackSizes: state.racks.map((r) => r.length),
    exposures: state.exposures.map((list) =>
      list.map((e) => ({ kind: e.kind, tiles: e.tiles.map(tv), calledFrom: e.calledFrom })),
    ),
    discards: state.discards.map((d) => ({ ...tv(d.tile), seat: d.seat })),
    dead: [...state.dead],
    charleston: c && {
      step: c.step,
      submitted: c.submissions.map(Boolean),
      mine: c.submissions[seat],
      blindAllowed: c.step === 'first-left' || c.step === 'second-right',
      myVote: c.votes[seat],
      myOffer: c.courtesyOffers[seat],
      agreed: c.courtesyAgreed[seat],
    },
    turn: state.turn && { ...state.turn },
    calls: state.calls && {
      discard: { ...tv(state.calls.discard.tile), seat: state.calls.discard.seat },
      waitingOnMe: state.calls.waiting.includes(seat),
    },
    result: state.result,
    turnCount: state.turnCount,
  }
}

/** The events a seat is allowed to see. */
export function eventsFor(events: GameEvent[], seat: Seat): GameEvent[] {
  return events.filter((e) => !e.to || e.to.includes(seat))
}

// ---- helpers for controllers working from a view ----

export function viewCounts(view: SeatView, extra: Kind[] = []): Counts {
  const c = emptyCounts()
  for (const t of view.rack) c[kindIndex(t.kind)]++
  for (const k of extra) c[kindIndex(k)]++
  return c
}

export function viewShapes(view: SeatView, seat: Seat = view.seat): ExposureShape[] {
  return view.exposures[seat].map((e) => ({
    kind: kindIndex(e.kind),
    size: e.tiles.length,
    jokers: e.tiles.filter((t) => t.kind === 'J').length,
  }))
}

/** Per kind: every face-up tile (discards and all exposures), as everyone sees them. */
export function viewVisible(view: SeatView): Counts {
  const c = emptyCounts()
  for (const s of SEATS) for (const e of view.exposures[s]) for (const t of e.tiles) c[kindIndex(t.kind)]++
  for (const d of view.discards) c[kindIndex(d.kind)]++
  return c
}

/** Per kind: tiles this seat hasn't seen anywhere. */
export function viewUnseen(view: SeatView): Counts {
  const seen = viewCounts(view)
  for (const s of SEATS) for (const e of view.exposures[s]) for (const t of e.tiles) seen[kindIndex(t.kind)]++
  for (const d of view.discards) seen[kindIndex(d.kind)]++
  const unseen = emptyCounts()
  const extras = { jokers: view.jokers ?? 8, blanks: view.blanks ?? 0 }
  for (let k = 0; k < KIND_COUNT; k++) unseen[k] = Math.max(0, copiesOf(k, extras) - seen[k])
  return unseen
}

/**
 * The discards a blank on this seat's rack could take right now, by index in `view.discards`: on its
 * own turn once it holds 14, any tile already there except a joker or a dead blank, and not the tile
 * just thrown (engine.ts, blankSwapBlock, says the same for the referee).
 */
export function blankTargets(view: SeatView): number[] {
  const t = view.turn
  if (view.phase !== 'play' || t?.seat !== view.seat || t.stage !== 'discard' || view.dead[view.seat]) return []
  if (!view.rack.some((x) => x.kind === BLANK)) return []
  const live = t.source === 'wall' ? view.discards.length - 1 : -1
  const out: number[] = []
  view.discards.forEach((d, i) => {
    if (i !== live && d.kind !== JOKER && d.kind !== BLANK) out.push(i)
  })
  return out
}
