import { describe, expect, it } from 'vitest'
import { basicDecide } from '../../opponents/basic'
import { applyInPlace, newGame } from './engine'
import { fixtureCard as card, testConfig } from './fixtures'
import type { GameEvent } from './types'
import { eventsFor, viewFor } from './view'

describe('seat views', () => {
  it('show your own rack and only the sizes of the others', () => {
    const s = newGame(testConfig())
    const view = viewFor(s, 1)
    expect(view.rack.map((t) => t.id)).toEqual(s.racks[1])
    const json = JSON.stringify(view)
    for (const seat of [0, 2, 3]) {
      for (const id of s.racks[seat]) expect(view.rack.some((t) => t.id === id)).toBe(false)
    }
    expect(view.rackSizes).toEqual([14, 13, 13, 13])
    expect(json).not.toContain('"wall"')
  })

  it('hide private events from other seats', () => {
    const events: GameEvent[] = [
      { type: 'drew', seat: 2, tile: 5, to: [2] },
      { type: 'picked', seat: 2 },
    ]
    expect(eventsFor(events, 0).map((e) => e.type)).toEqual(['picked'])
    expect(eventsFor(events, 2).map((e) => e.type)).toEqual(['drew', 'picked'])
  })
})

describe('saving a game', () => {
  it('survives a JSON round trip mid-game and plays on to the end', () => {
    let s = newGame(testConfig({ seed: 9 }))
    const events: GameEvent[] = []
    for (let i = 0; i < 40 && s.phase !== 'ended'; i++) {
      for (const seat of [0, 1, 2, 3] as const) {
        const a = basicDecide(card, viewFor(s, seat))
        if (a) {
          applyInPlace(card, s, a, events)
          break
        }
      }
    }
    s = JSON.parse(JSON.stringify(s))
    for (let i = 0; i < 5000 && s.phase !== 'ended'; i++) {
      for (const seat of [0, 1, 2, 3] as const) {
        const a = basicDecide(card, viewFor(s, seat))
        if (a) {
          applyInPlace(card, s, a, events)
          break
        }
      }
    }
    expect(s.phase).toBe('ended')
  })
})
