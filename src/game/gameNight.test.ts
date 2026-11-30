import { describe, expect, it } from 'vitest'
import { BY_THE_BOOK, OUR_TABLE } from '../engine/rules'
import { LENGTHS, isLastCall, isOver, migrateGameNight, money, newGameNight, points, recordGame, scores, standings, straightUpFor, wins, withATwist, type GameNight } from './gameNight'

const setup = { cardId: 'practice-card', length: 2, scoring: 'count' as const, table: OUR_TABLE, straightUp: false, opponents: ['a', 'b', 'c'] as [string, string, string] }

describe('Game Night', () => {
  it('tallies wins and money, rotates East, and ends after its length', () => {
    let night = newGameNight(setup)
    night = recordGame(night, { winner: 2, payments: [-25, -25, 75, -25] })
    expect(night.east).toBe(1)
    expect(isOver(night)).toBe(false)
    night = recordGame(night, { winner: null, reason: 'wall', payments: [0, 0, 0, 0] })
    expect(wins(night)).toEqual([0, 0, 1, 0])
    expect(money(night)).toEqual([-25, -25, 75, -25])
    expect(isOver(night)).toBe(true)
    expect(standings(night)[0]).toBe(2)
  })

  it('never ends when endless', () => {
    let night = newGameNight({ ...setup, length: 0 })
    for (let i = 0; i < 20; i++) night = recordGame(night, { winner: 0, payments: [3, -1, -1, -1] })
    expect(isOver(night)).toBe(false)
  })
})

describe('how long a Game Night runs', () => {
  it('offers a single game, one round, two rounds, a tournament and endless', () => {
    expect(LENGTHS.map((l) => l.games)).toEqual([1, 4, 8, 16, 0])
    expect(LENGTHS.map((l) => l.label)).toEqual(['Single game', 'One round (4)', 'Two rounds (8)', 'Tournament (16)', 'Endless'])
  })

  it.each(LENGTHS.filter((l) => l.games > 0))('$label: Last Call on the final game only', ({ games }) => {
    let night = newGameNight({ ...setup, length: games })
    for (let played = 0; played < games; played++) {
      expect(isLastCall(night), `before game ${played + 1}`).toBe(played === games - 1)
      expect(isOver(night)).toBe(false)
      night = recordGame(night, { winner: null, reason: 'wall', payments: [0, 0, 0, 0] })
    }
    expect(isOver(night)).toBe(true)
    expect(isLastCall(night)).toBe(false)
  })

  it('never calls Last Call on an endless night', () => {
    let night = newGameNight({ ...setup, length: 0 })
    for (let i = 0; i < 30; i++) {
      expect(isLastCall(night)).toBe(false)
      night = recordGame(night, { winner: null, reason: 'wall', payments: [0, 0, 0, 0] })
    }
  })
})

describe('three scores', () => {
  const night = (scoring: 'count' | 'money' | 'points') => {
    let n = newGameNight({ ...setup, length: 3, scoring })
    // Seat 1 wins once big on money; seat 2 wins twice small; points favor seat 3's wall-game tens and a big win.
    n = recordGame(n, { winner: 1, payments: [-100, 300, -100, -100], points: [0, 50, -25, 0] })
    n = recordGame(n, { winner: 2, payments: [-10, -10, 30, -10], points: [0, 0, 20, 0] })
    n = recordGame(n, { winner: 2, payments: [-10, -10, 30, -10], points: [0, -10, 20, 70] })
    return n
  }

  it('counts every score whatever the night is won on', () => {
    expect(scores(night('count'))).toEqual({ count: [0, 1, 2, 0], money: [-120, 280, -40, -120], points: [0, 40, 15, 70] })
    expect(points(night('money'))).toEqual([0, 40, 15, 70])
  })

  it('lets the chosen score decide the winner', () => {
    expect(standings(night('count'))[0]).toBe(2)
    expect(standings(night('money'))[0]).toBe(1)
    expect(standings(night('points'))[0]).toBe(3)
  })

  it('counts games saved without points as 0 points', () => {
    let n = newGameNight({ ...setup, scoring: 'points' })
    n = recordGame(n, { winner: 0, payments: [75, -25, -25, -25] })
    expect(points(n)).toEqual([0, 0, 0, 0])
    // Points tie, so wins break it.
    expect(standings(n)[0]).toBe(0)
  })
})

describe('saved Game Nights from before table rules', () => {
  const old = { setup: { cardId: 'practice-card', length: 8, scoring: 'money', straightUp: false, opponents: ['gary', 'rhonda', 'biscuit'] }, east: 1, games: [], current: null } as unknown as GameNight

  it('keep the standard set they were played with, and the old second Charleston setting', () => {
    expect(migrateGameNight(old).setup.table).toEqual(BY_THE_BOOK)
    expect(migrateGameNight(old, false).setup.table).toEqual({ ...BY_THE_BOOK, secondCharleston: false })
    expect(migrateGameNight(old).setup).toMatchObject({ length: 8, scoring: 'money', cardId: 'practice-card' })
  })

  it('keep table rules already saved, and fix anything unknown', () => {
    const now = newGameNight({ ...setup, table: { ...OUR_TABLE, hotWall: true } })
    expect(migrateGameNight(now)).toEqual(now)
    const odd = { ...old, setup: { ...old.setup, scoring: 'beans', length: -2, table: { jokers: 12, blanks: 2 } } } as unknown as GameNight
    expect(migrateGameNight(odd).setup).toMatchObject({ scoring: 'count', length: 4, table: { ...BY_THE_BOOK, blanks: 2 } })
  })
})

describe('With a Twist', () => {
  it('is the inverse of the stored straightUp, and starts off', () => {
    expect(straightUpFor(false)).toEqual({ straightUp: true })
    expect(straightUpFor(true)).toEqual({ straightUp: false })
    for (const twist of [true, false]) expect(withATwist(straightUpFor(twist))).toBe(twist)
    const night = newGameNight({ ...setup, ...straightUpFor(false) })
    expect(withATwist(night.setup)).toBe(false)
  })

  it('keeps saved nights as they were played: quirks on stay on, by the book stays by the book', () => {
    const saved = (straightUp: unknown) => ({ ...newGameNight(setup), setup: { ...setup, straightUp } }) as unknown as GameNight
    expect(withATwist(migrateGameNight(saved(false)).setup)).toBe(true)
    expect(withATwist(migrateGameNight(saved(true)).setup)).toBe(false)
    // Before the switch existed, quirks were always on.
    const { straightUp: _, ...noField } = setup
    const older = { ...newGameNight(setup), setup: noField } as unknown as GameNight
    expect(migrateGameNight(older).setup.straightUp).toBe(false)
    expect(withATwist(migrateGameNight(older).setup)).toBe(true)
  })
})
