import type { Card } from '../card/expand'
import { SEATS, type Seat } from '../seats'
import { applyInPlace, newGame } from './engine'
import type { Action, GameConfig, GameEvent, GameState } from './types'
import { viewFor, type SeatView } from './view'

/** Decides the next action for a seat from its view, or null if it has nothing to do now. */
export type Decider = (card: Card, view: SeatView) => Action | null

export interface SimResult {
  state: GameState
  events: GameEvent[]
  actions: number
}

/** Plays a whole game headlessly with one decider per seat. */
export function simulate(card: Card, config: GameConfig, deciders: Decider[], maxActions = 5000): SimResult {
  const state = newGame(config)
  const events: GameEvent[] = []
  let actions = 0
  while (state.phase !== 'ended') {
    if (actions++ > maxActions) throw new Error(`Game did not finish in ${maxActions} actions (seed ${config.seed})`)
    let acted = false
    for (const seat of SEATS) {
      const action = deciders[seat](card, viewFor(state, seat as Seat))
      if (action) {
        applyInPlace(card, state, action, events)
        acted = true
        break
      }
    }
    if (!acted) throw new Error(`No one could act (seed ${config.seed}, phase ${state.phase})`)
  }
  return { state, events, actions }
}

/**
 * Plays an unfinished game to its end, from any state, with one decider per seat (a dead seat's
 * decider is never asked: the engine skips dead hands). Every move goes through the engine, so the
 * finish is as legal as a played one. The given state is left untouched.
 */
export function finishGame(card: Card, from: GameState, deciders: Decider[], maxActions = 5000): SimResult {
  const state = structuredClone(from)
  const events: GameEvent[] = []
  let actions = 0
  while (state.phase !== 'ended') {
    if (actions++ > maxActions) throw new Error(`Game did not finish in ${maxActions} actions`)
    let acted = false
    for (const seat of SEATS) {
      if (state.dead[seat]) continue
      const action = deciders[seat](card, viewFor(state, seat as Seat))
      if (action) {
        applyInPlace(card, state, action, events)
        acted = true
        break
      }
    }
    if (!acted) throw new Error(`No one could act (phase ${state.phase})`)
  }
  return { state, events, actions }
}
