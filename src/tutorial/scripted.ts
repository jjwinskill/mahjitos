import type { Card } from '../engine/card/expand'
import type { Action } from '../engine/game/types'
import type { SeatView } from '../engine/game/view'
import type { Opponent } from '../opponents/brain'

/** A lesson opponent: plays normally, except its first discards follow the lesson's script. */
export class ScriptedOpponent {
  constructor(
    private inner: Opponent,
    private script: string[],
  ) {}

  get id() {
    return this.inner.id
  }
  get quirks() {
    return this.inner.quirks
  }
  get hearingAidOff() {
    return false
  }

  decide(card: Card, view: SeatView): Action | null {
    const a = this.inner.decide(card, view)
    // Lessons never want an opponent to win or call over the student.
    if (a?.type === 'declareMahjongg' || a?.type === 'call' || a?.type === 'callDead') {
      if (a.type === 'call') return { type: 'decline', seat: view.seat }
      if (a.type === 'declareMahjongg') return { type: 'discard', seat: view.seat, tile: view.rack[view.rack.length - 1].id }
      return null
    }
    if (a?.type === 'discard' && this.script.length) {
      const t = view.rack.find((x) => x.kind === this.script[0])
      if (t) {
        this.script.shift()
        return { ...a, tile: t.id }
      }
    }
    return a
  }
}
