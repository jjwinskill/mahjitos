import { describe, expect, it } from 'vitest'
import { apply } from '../engine/game/engine'
import { fixtureCard as card, playState, tileOn } from '../engine/game/fixtures'
import { viewFor } from '../engine/game/view'
import { callOptions, canDeclare } from './callOptions'

describe('call options', () => {
  const winds13 = ['N', 'N', 'N', 'E', 'E', 'E', 'W', 'W', 'W', 'S', 'S', 'DR', 'DR']

  it('offers Mah Jongg when the discard wins', () => {
    let s = playState([['S', 'b1'], winds13, ['c1'], ['c2']], { turn: 0 })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    expect(callOptions(card, viewFor(s, 1)).map((o) => o.kind)).toContain('mahjongg')
  })

  it('offers only exposures that still fit a hand on the card', () => {
    // A pung of Souths fits the Winds hand; a kong of Souths fits nothing on this card.
    let s = playState([['S', 'b1'], ['S', 'S', 'J', 'b2'], ['c1'], ['c2']], { turn: 0 })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    const options = callOptions(card, viewFor(s, 1))
    expect(options.map((o) => (o.kind === 'expose' ? o.size : 0))).toEqual([3])
    // Naturals are used before jokers.
    const pung = options[0]
    expect(pung.kind === 'expose' && pung.tiles.every((id) => s.tiles[id] === 'S')).toBe(true)
  })

  it('knows when your own rack is Mah Jongg', () => {
    const s = playState([[...winds13, 'S'], [], [], []], { turn: 0 })
    expect(canDeclare(card, viewFor(s, 0))).toBe(true)
  })
})
