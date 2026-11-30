import { describe, expect, it } from 'vitest'
import { basicDecide } from '../../opponents/basic'
import { callOptions, canDeclare } from '../../game/callOptions'
import { BIG_CARD_RULES, BLANK_CHOICES, BY_THE_BOOK, JOKER_CHOICES, LEAGUE_RULES, OUR_TABLE, hotWallFrom, presetOf, setSize, suggestedTable, validTable, wallGamePoints, winPoints, type WinContext } from '../rules'
import type { Seat } from '../seats'
import { BLANK, TILE_COUNT, fullSet } from '../tiles'
import { RuleError, apply, blankSwapBlock, hotWallNow, newGame } from './engine'
import { fixtureCard as card, playState, testConfig, tileOn } from './fixtures'
import { simulate } from './simulate'
import type { GameState } from './types'
import { blankTargets, viewFor } from './view'

const winds13 = ['N', 'N', 'N', 'E', 'E', 'E', 'W', 'W', 'W', 'S', 'S', 'DR', 'DR']
const BLANKS = { jokers: 10, blanks: 4 }

/** Moves a tile of `kind` from the wall to the discards, as if `seat` had thrown it. Returns its id. */
function thrown(s: GameState, kind: string, seat: Seat): number {
  const id = s.wall.find((x) => s.tiles[x] === kind)
  if (id === undefined) throw new Error(`No ${kind} in the wall`)
  s.wall = s.wall.filter((x) => x !== id)
  s.discards.push({ tile: id, seat })
  return id
}

const combos = JOKER_CHOICES.flatMap((jokers) => BLANK_CHOICES.map((blanks) => [jokers, blanks] as const))

describe('the set and the wall under the table rules', () => {
  it.each(combos)('%i jokers and %i blanks: the set grows, and the wall keeps every extra tile', (jokers, blanks) => {
    const s = newGame(testConfig({ jokers, blanks, seed: 5 }))
    const total = TILE_COUNT + (jokers - 8) + blanks
    expect(s.tiles).toHaveLength(total)
    expect(setSize({ jokers, blanks })).toBe(total)
    expect(s.tiles.filter((k) => k === 'J')).toHaveLength(jokers)
    expect(s.tiles.filter((k) => k === BLANK)).toHaveLength(blanks)
    // The standard tiles keep their ids; the extras come after them.
    expect(s.tiles.slice(0, TILE_COUNT)).toEqual(fullSet())
    // The deal is the same 53 tiles; the rest is the wall.
    expect(s.racks.map((r) => r.length).reduce((a, b) => a + b)).toBe(53)
    expect(s.wall).toHaveLength(total - 53)
    expect([...s.wall, ...s.racks.flat()].sort((a, b) => a - b)).toEqual(Array.from({ length: total }, (_, i) => i))
    expect(viewFor(s, 0).tileCount).toBe(total)
  })

  it('deals the standard 152 exactly as before when no table rules are given', () => {
    const s = newGame(testConfig({ seed: 42, east: 2 }))
    expect(s.tiles).toEqual(fullSet())
    expect(s.wall).toHaveLength(99)
    expect(newGame(testConfig({ seed: 42, east: 2, jokers: 8, blanks: 0 }))).toEqual({ ...s, config: { ...s.config, jokers: 8, blanks: 0 } })
  })
})

describe('the presets', () => {
  it('makes "By the book" every card\'s default, with "Our table" one click away (Josh, 2026-11-30)', () => {
    expect(OUR_TABLE).toMatchObject({ jokers: 10, blanks: 4 })
    expect(BY_THE_BOOK).toMatchObject({ jokers: 8, blanks: 0 })
    expect(suggestedTable(card.file)).toEqual(BY_THE_BOOK)
    expect(suggestedTable({ tableRules: { blanks: 2 } })).toEqual({ ...BY_THE_BOOK, blanks: 2 })
    expect(presetOf(OUR_TABLE)).toBe('our-table')
    expect(presetOf(BY_THE_BOOK)).toBe('by-the-book')
    expect(presetOf({ ...OUR_TABLE, hotWall: true })).toBeNull()
  })

  it('puts anything unknown back to the standard', () => {
    expect(validTable({ jokers: 9 as never, blanks: 5 as never })).toEqual(BY_THE_BOOK)
    expect(validTable(undefined)).toEqual(BY_THE_BOOK)
  })
})

describe('the blank swap', () => {
  /** Seat 0's turn after a wall pick, with a blank; the discards hold a 5 Bam, a joker, a dead blank and a just-thrown North. */
  function table() {
    const s = playState([['X', 'b1', 'b2', 'c1'], ['c9'], ['c8'], ['c7']], { turn: 0, config: BLANKS })
    const b5 = thrown(s, 'b5', 2)
    const joker = thrown(s, 'J', 1)
    const deadBlank = thrown(s, 'X', 2)
    const north = thrown(s, 'N', 3)
    return { s, b5, joker, deadBlank, north, blank: tileOn(s, 0, 'X') }
  }

  it('puts the blank where a discard was and gives you the tile, without using your turn', () => {
    const { s, b5, blank } = table()
    const { state, events } = apply(card, s, { type: 'swapBlank', seat: 0, blank, take: b5 })
    expect(state.racks[0]).toContain(b5)
    expect(state.racks[0]).not.toContain(blank)
    expect(state.discards[0]).toEqual({ tile: blank, seat: 2 })
    expect(state.discards).toHaveLength(s.discards.length)
    // Everyone sees a blank arrive; only the swapper learns what it took.
    expect(events.find((e) => e.type === 'blankSwapped')).toMatchObject({ seat: 0, index: 0 })
    expect(events.find((e) => e.type === 'blankTaken')).toMatchObject({ seat: 0, tile: b5, to: [0] })
    // Still your turn: you discard as usual.
    expect(state.turn).toMatchObject({ seat: 0, stage: 'discard' })
    expect(() => apply(card, state, { type: 'discard', seat: 0, tile: tileOn(state, 0, 'b1') })).not.toThrow()
  })

  it('only on your own turn, once you hold your 14th tile', () => {
    const { s, b5 } = table()
    // Seat 1 has a blank too, but it isn't their turn.
    const theirs = s.wall.find((x) => s.tiles[x] === 'X')!
    s.wall = s.wall.filter((x) => x !== theirs)
    s.racks[1].push(theirs)
    expect(() => apply(card, s, { type: 'swapBlank', seat: 1, blank: theirs, take: b5 })).toThrow(RuleError)
    const before = { ...s, turn: { ...s.turn!, stage: 'pick' as const } }
    expect(() => apply(card, before, { type: 'swapBlank', seat: 0, blank: tileOn(s, 0, 'X'), take: b5 })).toThrow(RuleError)
  })

  it('never takes a joker, a dead blank or the tile just thrown', () => {
    const { s, joker, deadBlank, north, blank } = table()
    expect(() => apply(card, s, { type: 'swapBlank', seat: 0, blank, take: joker })).toThrow(/joker/)
    expect(() => apply(card, s, { type: 'swapBlank', seat: 0, blank, take: deadBlank })).toThrow(/dead/)
    expect(() => apply(card, s, { type: 'swapBlank', seat: 0, blank, take: north })).toThrow(/just thrown/)
    expect(blankTargets(viewFor(s, 0))).toEqual([0])
    expect(blankSwapBlock(s, 0, 3)).toMatch(/just thrown/)
  })

  it('takes the newest discard after a call, since nothing was just thrown', () => {
    const { s, north, blank } = table()
    s.turn = { ...s.turn!, source: 'call', calledFrom: 3 }
    expect(() => apply(card, s, { type: 'swapBlank', seat: 0, blank, take: north })).not.toThrow()
  })

  it('needs a blank of your own', () => {
    const { s, b5 } = table()
    expect(() => apply(card, s, { type: 'swapBlank', seat: 0, blank: tileOn(s, 0, 'b1'), take: b5 })).toThrow(RuleError)
  })

  it('makes a discarded blank dead: nobody can call it', () => {
    const { s, blank } = table()
    const { state } = apply(card, s, { type: 'discard', seat: 0, tile: blank })
    expect(state.calls).toBeNull()
    expect(state.turn).toMatchObject({ seat: 1, stage: 'pick' })
  })

  it('keeps blanks out of exposures and out of Mah Jongg', () => {
    // A blank can't fill in for a South in a pung.
    let s = playState([['S', 'b1'], ['S', 'X', 'b2'], ['c1'], ['c2']], { turn: 0, config: BLANKS })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    expect(() => apply(card, s, { type: 'call', seat: 1, claim: 'expose', tiles: [tileOn(s, 1, 'S'), tileOn(s, 1, 'X')] })).toThrow(RuleError)
    // Thirteen tiles of the Winds hand and a blank: not Mah Jongg, so declaring it kills the hand.
    const held = playState([[...winds13, 'X'], [], [], []], { turn: 0, config: BLANKS })
    expect(canDeclare(card, viewFor(held, 0))).toBe(false)
    const { state, events } = apply(card, held, { type: 'declareMahjongg', seat: 0 })
    expect(events.some((e) => e.type === 'mahjonggInError')).toBe(true)
    expect(state.dead[0]).toBeTruthy()
  })

  it('pays a Mah Jongg the swap completes as self-picked', () => {
    const s = playState([[...winds13, 'X'], ['c9'], ['c8'], ['c7']], { turn: 0, config: BLANKS })
    const south = thrown(s, 'S', 2)
    thrown(s, 'b9', 3)
    const swapped = apply(card, s, { type: 'swapBlank', seat: 0, blank: tileOn(s, 0, 'X'), take: south }).state
    expect(canDeclare(card, viewFor(swapped, 0))).toBe(true)
    const won = apply(card, swapped, { type: 'declareMahjongg', seat: 0 }).state
    expect(won.result).toMatchObject({ winner: 0, how: 'self', section: 'Winds' })
  })
})

describe('the hot wall', () => {
  function atWall(left: number, hotWall = true) {
    // Seat 1 could make a pung of Souths with a joker; seat 2 wins on a South.
    let s = playState([['S', 'b1'], ['S', 'J', 'b2'], winds13, ['c2']], { turn: 0, config: { hotWall } })
    s.wall = s.wall.slice(0, left)
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    return s
  }

  it('starts with the last wall: one wall of the set', () => {
    expect(hotWallFrom(152)).toBe(38)
    expect(hotWallFrom(160)).toBe(40)
    expect(hotWallNow(atWall(38))).toBe(true)
    expect(hotWallNow(atWall(39))).toBe(false)
    expect(hotWallNow(atWall(10, false))).toBe(false)
  })

  it('refuses an exposure off a discard, but takes a Mah Jongg', () => {
    const s = atWall(38)
    expect(() => apply(card, s, { type: 'call', seat: 1, claim: 'expose', tiles: [tileOn(s, 1, 'S'), tileOn(s, 1, 'J')] })).toThrow(/Hot wall/)
    let t = apply(card, s, { type: 'decline', seat: 1 }).state
    t = apply(card, t, { type: 'call', seat: 2, claim: 'mahjongg' }).state
    t = apply(card, t, { type: 'decline', seat: 3 }).state
    expect(t.result).toMatchObject({ winner: 2, how: 'discard', discarder: 0 })
  })

  it('allows exposures before the last wall, and offers only Mah Jongg once it starts', () => {
    const early = atWall(60)
    expect(() => apply(card, early, { type: 'call', seat: 1, claim: 'expose', tiles: [tileOn(early, 1, 'S'), tileOn(early, 1, 'J')] })).not.toThrow()
    const late = atWall(38)
    expect(viewFor(late, 1).hotWall).toBe(true)
    expect(callOptions(card, viewFor(late, 1), false)).toEqual([])
    expect(callOptions(card, viewFor(late, 2)).map((o) => o.kind)).toEqual(['mahjongg'])
    expect(basicDecide(card, viewFor(late, 1))).toEqual({ type: 'decline', seat: 1 })
  })
})

describe('a false Mah Jongg', () => {
  it('kills the hand at once, leaves its exposures up with their jokers, and costs nothing', () => {
    // Seat 1 has a pung of Norths with a joker exposed, and declares Mah Jongg without one.
    const s = playState([['b1'], ['E', 'E', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'b9', 'c1', 'c2'], ['N', 'c5'], ['c6']], { turn: 1 })
    const ids = [...s.wall.filter((x) => s.tiles[x] === 'N').slice(0, 2), s.wall.find((x) => s.tiles[x] === 'J')!]
    s.wall = s.wall.filter((x) => !ids.includes(x))
    s.exposures[1].push({ kind: 'N', tiles: ids, calledTile: ids[0], calledFrom: 0 })
    const { state, events } = apply(card, s, { type: 'declareMahjongg', seat: 1 })
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['mahjonggInError', 'deadHand']))
    expect(state.dead[1]).toMatch(/error/)
    expect(state.result).toBeNull()
    expect(state.phase).toBe('play')
    // Play moves on, and the dead hand's exposure stays up.
    expect(state.turn).toMatchObject({ seat: 2, stage: 'pick' })
    expect(state.exposures[1]).toHaveLength(1)
    // Its joker can still be taken.
    let t = apply(card, state, { type: 'pick', seat: 2 }).state
    t = apply(card, t, { type: 'exchangeJoker', seat: 2, tile: tileOn(t, 2, 'N'), target: 1, exposure: 0 }).state
    expect(t.racks[2].some((x) => t.tiles[x] === 'J')).toBe(true)
  })

  it('kills a hand that calls a discard for Mah Jongg without one, and the discard plays on', () => {
    let s = playState([['S', 'b1'], ['S', 'S', 'b2', 'b3'], ['c1'], ['c2']], { turn: 0 })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    s = apply(card, s, { type: 'call', seat: 1, claim: 'mahjongg' }).state
    s = apply(card, s, { type: 'decline', seat: 2 }).state
    s = apply(card, s, { type: 'decline', seat: 3 }).state
    expect(s.dead[1]).toBeTruthy()
    expect(s.result).toBeNull()
    expect(s.turn?.seat).toBe(2)
  })
})

describe('points scoring', () => {
  const winds = card.hands.find((h) => h.section === 'Winds')!
  const pairs = card.hands.find((h) => h.section === 'Pairs')!
  const singles = { ...pairs, concealed: false, section: 'Singles and Pairs' }
  const win = (o: Partial<WinContext>): WinContext => ({ hand: winds, winner: 1, how: 'discard', discarder: 2, exposureCount: 1, jokerless: false, ...o })

  it('Jumbo Card: the value, +10 self-picked, +20 jokerless except concealed lines', () => {
    expect(winPoints(BIG_CARD_RULES, win({ how: 'self', discarder: undefined }))).toEqual([0, 40, 0, 0])
    expect(winPoints(BIG_CARD_RULES, win({ how: 'self', discarder: undefined, jokerless: true }))).toEqual([0, 60, 0, 0])
    // The concealed bonus is part of the hand's value: a hand not marked C won with nothing exposed adds 10.
    expect(winPoints(BIG_CARD_RULES, win({ exposureCount: 0 }))[1]).toBe(40)
    // A C hand gets no jokerless bonus.
    expect(winPoints(BIG_CARD_RULES, win({ hand: pairs, how: 'self', discarder: undefined, exposureCount: 0, jokerless: true }))).toEqual([0, 60, 0, 0])
    expect(winPoints(BIG_CARD_RULES, win({ how: 'heavenly', discarder: undefined, exposureCount: 0 }))[1]).toBe(50)
  })

  it('Jumbo Card: the thrower of the winning tile loses 10, 20 into two exposures, 25 into three', () => {
    expect(winPoints(BIG_CARD_RULES, win({ exposureCount: 0 }))).toEqual([0, 40, -10, 0])
    expect(winPoints(BIG_CARD_RULES, win({ exposureCount: 1 }))).toEqual([0, 30, -10, 0])
    expect(winPoints(BIG_CARD_RULES, win({ exposureCount: 2 }))).toEqual([0, 30, -20, 0])
    expect(winPoints(BIG_CARD_RULES, win({ exposureCount: 3 }))).toEqual([0, 30, -25, 0])
    expect(winPoints(BIG_CARD_RULES, win({ exposureCount: 4 }))[2]).toBe(-25)
  })

  it('Guild Card: the value, +10 self-picked, +10 jokerless (not Singles and Pairs), and the thrower loses 10 into two, 25 into three', () => {
    expect(winPoints(LEAGUE_RULES, win({ exposureCount: 0 }))).toEqual([0, 30, 0, 0])
    expect(winPoints(LEAGUE_RULES, win({ exposureCount: 1 }))).toEqual([0, 30, 0, 0])
    expect(winPoints(LEAGUE_RULES, win({ exposureCount: 2 }))).toEqual([0, 30, -10, 0])
    expect(winPoints(LEAGUE_RULES, win({ exposureCount: 3 }))).toEqual([0, 30, -25, 0])
    expect(winPoints(LEAGUE_RULES, win({ how: 'self', discarder: undefined, jokerless: true }))).toEqual([0, 50, 0, 0])
    expect(winPoints(LEAGUE_RULES, win({ hand: singles, how: 'self', discarder: undefined, exposureCount: 0, jokerless: true }))).toEqual([0, 60, 0, 0])
  })

  it('gives every live hand 10 on a wall game, and a dead hand nothing', () => {
    expect(wallGamePoints(BIG_CARD_RULES, [null, 'dead', null, null])).toEqual([10, 0, 10, 10])
    expect(wallGamePoints(LEAGUE_RULES, [null, null, null, null])).toEqual([10, 10, 10, 10])
  })

  it('records points with every result', () => {
    let s = playState([['S', 'b1'], winds13, ['c1'], ['c2']], { turn: 0 })
    s = apply(card, s, { type: 'discard', seat: 0, tile: tileOn(s, 0, 'S') }).state
    for (const seat of [1, 2, 3] as const) s = apply(card, s, seat === 1 ? { type: 'call', seat, claim: 'mahjongg' } : { type: 'decline', seat }).state
    // Winds for 30, +10 concealed and +20 jokerless; seat 0 threw it into no exposures (-10).
    expect(s.result!.points).toEqual([-10, 60, 0, 0])
    const wall = playState([['b1'], ['b2'], ['b3'], ['b4']], { turn: 0 })
    wall.wall = []
    wall.dead[3] = 'Declared Mah Jongg in error.'
    const ended = apply(card, wall, { type: 'discard', seat: 0, tile: tileOn(wall, 0, 'b1') })
    let w = ended.state
    for (const seat of [1, 2] as const) w = apply(card, w, { type: 'decline', seat }).state
    expect(w.result).toMatchObject({ winner: null, reason: 'wall', points: [10, 10, 10, 0] })
  })
})

describe('whole games under the table rules', () => {
  it('plays to the end with every joker and blank count, every tile accounted for', () => {
    for (const [jokers, blanks] of combos) {
      const { state } = simulate(card, testConfig({ seed: 11 + jokers + blanks, jokers, blanks, hotWall: blanks === 6 }), [basicDecide, basicDecide, basicDecide, basicDecide])
      expect(state.phase).toBe('ended')
      const all = [...state.wall, ...state.racks.flat(), ...state.exposures.flat().flatMap((e) => e.tiles), ...state.discards.map((d) => d.tile)]
      expect(new Set(all).size).toBe(setSize({ jokers, blanks }))
      if (state.result!.winner !== null) expect(state.result!.winningTiles).not.toContain(BLANK)
    }
  })
})
