import type { Card } from '../engine/card/expand'
import type { Action } from '../engine/game/types'
import { viewCounts, viewShapes, type SeatView } from '../engine/game/view'
import { basicDecide, chooseDiscard } from '../opponents/basic'

/**
 * Plays your seat while the others finish the game for "Skip to the result": it never calls a
 * discard, never calls anyone dead, and throws the tile that helps least. It's only used once no
 * line on the card can be made, so it can't win; a dead hand isn't asked at all.
 */
export function standIn(card: Card, view: SeatView): Action | null {
  const seat = view.seat
  if (view.dead[seat]) return null
  if (view.phase === 'charleston') return basicDecide(card, view)
  if (view.phase !== 'play') return null
  if (view.calls?.waitingOnMe) return { type: 'decline', seat }
  const t = view.turn
  if (!t || t.seat !== seat) return null
  if (t.stage === 'pick') return { type: 'pick', seat }
  return { type: 'discard', seat, tile: chooseDiscard(card, view, viewCounts(view), viewShapes(view)) }
}
