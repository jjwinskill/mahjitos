import { describe, expect, it } from 'vitest'
import { basicDecide } from '../../opponents/basic'
import { BIG_CARD_RULES, LEAGUE_RULES, payments } from '../rules'
import { SEATS } from '../seats'
import { TILE_COUNT } from '../tiles'
import { RuleError, apply, newGame } from './engine'
import { fixtureCard as card, playState, testConfig, tileOn } from './fixtures'
import { simulate } from './simulate'
import type { GameState } from './types'
import { viewFor } from './view'

function allTiles(s: GameState): number[] {
  return [
    ...s.wall,
    ...s.racks.flat(),
    ...s.exposures.flat().flatMap((e) => e.tiles),
    ...s.discards.map((d) => d.tile),
  ].sort((a, b) => a - b)
}

const winds13 = ['N', 'N', 'N', 'E', 'E', 'E', 'W', 'W', 'W', 'S', 'S', 'DR', 'DR']

describe('the Charleston', () => {
  it('passes right, across and left, keeping every rack the same size', () => {
    let s = newGame(testConfig())
    for (const step of ['first-right', 'first-across', 'first-left']) {
      expect(s.charleston!.step).toBe(step)
      for (const seat of SEATS) {
        const tiles = s.racks[seat].filter((id) => s.tiles[id] !== 'J').slice(0, 3)
        s = apply(card, s, { type: 'charlestonPass', seat, tiles }).state
      }
    }
    expect(s.charleston!.step).toBe('vote')
    expect(s.racks.map((r) => r.length)).toEqual([14, 13, 13, 13])
    expect(allTiles(s)).toHaveLength(TILE_COUNT)
  })

  it('sends a passed tile to the player on the right on a right pass', () => {
    let s = newGame(testConfig())
    const passed = s.racks[0].filter((id) => s.tiles[id] !== 'J').slice(0, 3)
    for (const seat of SEATS) {
      const tiles = seat === 0 ? passed : s.racks[seat].filter((id) => s.tiles[id] !== 'J').slice(0, 3)
      s = apply(card, s, { type: 'charlestonPass', seat, tiles }).state
    }
    for (const id of passed) expect(s.racks[1]).toContain(id)
  })

  it('lets a blind passer forward incoming tiles unseen on the last pass', () => {
    let s = newGame(testConfig())
    const pass3 = (seat: 0 | 1 | 2 | 3) => s.racks[seat].filter((id) => s.tiles[id] !== 'J').slice(0, 3)
    for (const step of [0, 1]) {
      void step
      for (const seat of SEATS) s = apply(card, s, { type: 'charlestonPass', seat, tiles: pass3(seat) }).state
    }
    const fromRight = pass3(1)
    const before0 = [...s.racks[0]]
    s = apply(card, s, { type: 'charlestonPass', seat: 0, tiles: [], blind: 3 }).state
    s = apply(card, s, { type: 'charlestonPass', seat: 1, tiles: fromRight }).state
    s = apply(card, s, { type: 'charlestonPass', seat: 2, tiles: pass3(2) }).state
    s = apply(card, s, { type: 'charlestonPass', seat: 3, tiles: pass3(3) }).state
    // Seat 0 kept its own tiles and forwarded seat 1's tiles straight on to seat 3.
    expect([...s.racks[0]].sort()).toEqual(before0.sort())
    for (const id of fromRight) expect(s.racks[3]).toContain(id)
  })

  it('refuses to pass jokers, and blind passes before the last pass', () => {
    const s = playState([['J', 'J', 'b1', 'b2'], [], [], []])
    const c = newGame(testConfig())
    c.racks[0] = s.racks[0]
    c.tiles = s.tiles
    expect(() => apply(card, c, { type: 'charlestonPass', seat: 0, tiles: c.racks[0].slice(0, 3) })).toThrow(/Jokers/)
    expect(() => apply(card, c, { type: 'charlestonPass', seat: 0, tiles: [c.racks[0][2]], blind: 2 })).toThrow(RuleError)
  })

  it('skips the second Charleston when anyone stops it', () => {
    let s = newGame(testConfig())
    s.charleston!.step = 'vote'
    s = apply(card, s, { type: 'vote', seat: 0, stop: false }).state
    s = apply(card, s, { type: 'vote', seat: 1, stop: true }).state
    s = apply(card, s, { type: 'vote', seat: 2, stop: false }).state
    s = apply(card, s, { type: 'vote', seat: 3, stop: false }).state
    expect(s.charleston!.step).toBe('courtesy-offer')
  })

  it('agrees courtesy passes on the smaller offer across the table', () => {
    let s = newGame(testConfig())
    s.charleston!.step = 'courtesy-offer'
    for (const [seat, count] of [[0, 3], [1, 0], [2, 1], [3, 2]] as const)
      s = apply(card, s, { type: 'courtesyOffer', seat, count }).state
    expect(s.charleston!.step).toBe('courtesy-pass')
    expect(s.charleston!.courtesyAgreed).toEqual([1, 0, 1, 0])
  })
})

describe('calling discards', () => {
  it('gives the discard to Mah Jongg over a nearer exposure', () => {
    // Only four Souths exist: one discarded, two on seat 2's rack, one with a joker on seat 1's.
    let s = playState([['S', 'b1'], ['S', 'J', 'b2'], winds13, ['c1']], { turn: 0 })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    const southAndJoker = [tileOn(s, 1, 'S'), tileOn(s, 1, 'J')]
    s = apply(card, s, { type: 'call', seat: 1, claim: 'expose', tiles: southAndJoker }).state
    s = apply(card, s, { type: 'call', seat: 2, claim: 'mahjongg' }).state
    s = apply(card, s, { type: 'decline', seat: 3 }).state
    expect(s.result?.winner).toBe(2)
    expect(s.result?.how).toBe('discard')
    expect(s.result?.discarder).toBe(0)
  })

  it('between two exposures, the player next in turn wins', () => {
    let s = playState([['b5', 'c1'], ['b5', 'b5'], ['c2'], ['b5', 'J']], { turn: 0 })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'b5') }).state
    s = apply(card, s, { type: 'call', seat: 3, claim: 'expose', tiles: s.racks[3] }).state
    s = apply(card, s, { type: 'decline', seat: 2 }).state
    s = apply(card, s, { type: 'call', seat: 1, claim: 'expose', tiles: s.racks[1] }).state
    expect(s.exposures[1]).toHaveLength(1)
    expect(s.turn).toMatchObject({ seat: 1, stage: 'discard', source: 'call' })
  })

  it('never lets a pair be called for an exposure', () => {
    let s = playState([['b5', 'c1'], ['b5'], [], []], { turn: 0 })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'b5') }).state
    expect(() => apply(card, s, { type: 'call', seat: 1, claim: 'expose', tiles: s.racks[1] })).toThrow(/pung/)
  })

  it('kills a hand that declares Mah Jongg in error and moves on', () => {
    let s = playState([['b5', 'c1'], ['b1'], ['c2'], ['c3']], { turn: 0 })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'b5') }).state
    s = apply(card, s, { type: 'call', seat: 1, claim: 'mahjongg' }).state
    s = apply(card, s, { type: 'decline', seat: 2 }).state
    s = apply(card, s, { type: 'decline', seat: 3 }).state
    expect(s.dead[1]).toMatch(/in error/)
    expect(s.turn?.seat).toBe(2)
  })
})

describe('jokers', () => {
  it('exchanges a matching tile for a joker in any exposure', () => {
    const s = playState([['S', 'b1'], [], [], []], { turn: 0 })
    const jokers = s.wall.filter((id) => s.tiles[id] === 'J').slice(0, 2)
    const south = s.wall.find((id) => s.tiles[id] === 'S')!
    s.wall = s.wall.filter((id) => !jokers.includes(id) && id !== south)
    s.exposures[1].push({ kind: 'S', tiles: [south, ...jokers], calledTile: south, calledFrom: 2 })
    const next = apply(card, s, { type: 'exchangeJoker', seat: 0, tile: tileOn(s, 0, 'S'), target: 1, exposure: 0 }).state
    expect(next.racks[0].some((id) => next.tiles[id] === 'J')).toBe(true)
    expect(next.exposures[1][0].tiles.filter((id) => next.tiles[id] === 'S')).toHaveLength(2)
  })
})

describe('dead hands', () => {
  it('lets another player call dead a hand whose exposure fits nothing on the card', () => {
    const s = playState([['b1'], [], [], []], { turn: 0 })
    const norths = s.wall.filter((id) => s.tiles[id] === 'N')
    s.wall = s.wall.filter((id) => !norths.includes(id))
    s.exposures[1].push({ kind: 'N', tiles: norths, calledTile: norths[0], calledFrom: 0 })
    const next = apply(card, s, { type: 'callDead', seat: 2, target: 1 }).state
    expect(next.dead[1]).toBeTruthy()
    expect(() => apply(card, s, { type: 'callDead', seat: 1, target: 1 })).toThrow(/own hand/)
  })

  it('calls dead a hand whose only fitting hands need a pair that is used up', () => {
    const s = playState([['b1'], [], [], []], { turn: 0 })
    const take = (kind: string, n: number) => {
      const ids = s.wall.filter((id) => s.tiles[id] === kind).slice(0, n)
      s.wall = s.wall.filter((id) => !ids.includes(id))
      return ids
    }
    const norths = take('N', 3)
    s.exposures[1].push({ kind: 'N', tiles: norths, calledTile: norths[0], calledFrom: 0 })
    // The Winds hand needs a pair of dragons; three of every dragon are already discarded.
    for (const kind of ['DR', 'DG', 'DW']) for (const tile of take(kind, 3)) s.discards.push({ tile, seat: 2 })
    expect(apply(card, s, { type: 'callDead', seat: 3, target: 1 }).state.dead[1]).toMatch(/used up/)
  })

  it('refuses to call a live hand dead', () => {
    const s = playState([['b1'], [], [], []], { turn: 0 })
    expect(() => apply(card, s, { type: 'callDead', seat: 2, target: 1 })).toThrow(/can still win/)
  })
})

describe("Web's swap", () => {
  it('swaps one tile each way and keeps every tile accounted for', () => {
    const s = playState([['b1', 'b2'], ['c1', 'c2', 'c3'], ['d1', 'd2'], ['N', 'E']], {
      turn: 1,
      config: { players: [{ name: 'You' }, { name: 'Web', cheats: true }, { name: 'A' }, { name: 'L' }] },
    })
    const { state, events } = apply(card, s, { type: 'cheatSwap', seat: 1 })
    expect(state.racks.map((r) => r.length)).toEqual([2, 3, 2, 2])
    expect(allTiles(state)).toEqual(allTiles(s))
    const detail = events.find((e) => e.type === 'swapDetail')!
    expect(viewFor(state, 0).seat).toBe(0)
    expect(detail.to).toContain(1)
    expect(() => apply(card, state, { type: 'cheatSwap', seat: 1 })).toThrow()
  })

  it('is refused for anyone without the quirk', () => {
    const s = playState([['b1'], ['c1'], ['d1'], ['N']], { turn: 1 })
    expect(() => apply(card, s, { type: 'cheatSwap', seat: 1 })).toThrow(/Web/)
  })
})

describe('endings', () => {
  it('ends in a wall game when the next player has nothing to pick', () => {
    let s = playState([['b1', 'c1'], ['c2'], ['d1'], ['N']], { turn: 0 })
    s.wall = []
    s = apply(card, s, { type: 'discard', seat: 0, tile: s.racks[0][0] }).state
    for (const seat of [1, 2, 3] as const) s = apply(card, s, { type: 'decline', seat }).state
    expect(s.result).toMatchObject({ winner: null, reason: 'wall' })
  })

  it('pays a Heavenly Hand double from everyone', () => {
    const s = newGame(testConfig())
    const pick = playState([[...winds13, 'S'], [], [], []])
    s.tiles = pick.tiles
    s.racks[0] = pick.racks[0]
    const { state } = apply(card, s, { type: 'declareMahjongg', seat: 0 })
    expect(state.result).toMatchObject({ winner: 0, how: 'heavenly' })
    // Winds 30 + 10 concealed bonus = 40, doubled for Heavenly, doubled again for jokerless.
    expect(state.result!.payments).toEqual([480, -160, -160, -160])
  })
})

describe('Jumbo Card payments', () => {
  const hand = card.hands.find((h) => h.section === 'Winds')!
  const pairs = card.hands.find((h) => h.section === 'Pairs')!

  it('adds the concealed bonus and doubles self-picked wins', () => {
    expect(payments(BIG_CARD_RULES, { hand, winner: 0, how: 'self', exposureCount: 0, jokerless: false })).toEqual([
      240, -80, -80, -80,
    ])
  })

  it('makes the discarder pay for the table at three exposures', () => {
    expect(
      payments(BIG_CARD_RULES, { hand, winner: 1, how: 'discard', discarder: 3, exposureCount: 3, jokerless: false }),
    ).toEqual([0, 120, 0, -120])
  })

  it('doubles jokerless, but not for a concealed (C) hand', () => {
    expect(
      payments(BIG_CARD_RULES, { hand, winner: 0, how: 'discard', discarder: 1, exposureCount: 1, jokerless: true }),
    ).toEqual([240, -120, -60, -60])
    expect(
      payments(BIG_CARD_RULES, { hand: pairs, winner: 0, how: 'discard', discarder: 1, exposureCount: 0, jokerless: true }),
    ).toEqual([200, -100, -50, -50])
  })

  it('uses plain Guild Card payments under Guild Card rules', () => {
    expect(
      payments(LEAGUE_RULES, { hand, winner: 0, how: 'discard', discarder: 2, exposureCount: 0, jokerless: false }),
    ).toEqual([120, -30, -60, -30])
  })
})

describe('headless games', () => {
  it('plays many full games with the basic opponents without breaking a rule', () => {
    let wins = 0
    for (let seed = 1; seed <= 25; seed++) {
      const { state } = simulate(card, testConfig({ seed, east: (seed % 4) as 0 }), [
        basicDecide,
        basicDecide,
        basicDecide,
        basicDecide,
      ])
      expect(state.phase).toBe('ended')
      expect(allTiles(state)).toHaveLength(TILE_COUNT)
      expect(state.result!.payments.reduce((a, b) => a + b, 0)).toBe(0)
      if (state.result!.winner !== null) wins++
    }
    expect(wins).toBeGreaterThan(0)
  }, 60_000)
})
