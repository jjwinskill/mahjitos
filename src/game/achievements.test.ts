import { describe, expect, it } from 'vitest'
import { ACHIEVEMENTS, EMPTY_TALLY, achievement, fromGame, fromNight, fromProfile, newlyEarned, type GameFacts } from './achievements'
import type { CharacterId } from '../cast/cast'
import { VENUE_IDS } from '../art/venues'
import { FIRST_CAST, isUnlocked, migrateProgress, type Progress } from './progress'

const win = (over: Partial<GameFacts> = {}): GameFacts => ({
  result: { winner: 0, how: 'discard', value: 25, jokerless: false, payments: [75, -25, -25, -25] },
  opponents: ['gary', 'rhonda', 'biscuit'],
  wallLeft: 40,
  concealed: false,
  coachOn: true,
  privateCard: false,
  tally: { ...EMPTY_TALLY },
  mahjonggs: 1,
  streak: 1,
  ...over,
})

describe('achievements', () => {
  it('have unique ids and say how to earn them', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const a of ACHIEVEMENTS) expect(a.how.length).toBeGreaterThan(5)
  })

  it('a plain win earns First Sip only', () => {
    expect(fromGame(win())).toEqual(['first-sip'])
  })

  it('a self-picked, jokerless, concealed 50-point win at the last tiles earns them all', () => {
    const got = fromGame(
      win({ result: { winner: 0, how: 'self', value: 50, jokerless: true, payments: [] }, concealed: true, wallLeft: 3, coachOn: false }),
    )
    expect(got).toEqual(expect.arrayContaining(['shaken', 'neat', 'top-secret', 'top-shelf', 'last-call', 'no-training-wheels']))
  })

  it('counts table moments even when you lose', () => {
    const got = fromGame(
      win({
        result: { winner: 2, how: 'discard', value: 25, payments: [] },
        opponents: ['biscuit', 'jimothy', 'archie'],
        tally: { barks: 12, distractions: 0, swappedByWeb: 0, jokersTaken: 1, deadCalls: 1 },
      }),
    )
    expect(got).toEqual(expect.arrayContaining(['praise-jimothy', 'bark-bark', 'jokers-wild', 'busted']))
    expect(got).not.toContain('first-sip')
  })

  it('all three dogs at the table', () => {
    expect(fromGame(win({ opponents: ['biscuit', 'archie', 'leo'] }))).toContain('good-dogs')
  })

  it('a wall game', () => {
    expect(fromGame(win({ result: { winner: null, reason: 'wall', payments: [0, 0, 0, 0] } }))).toEqual(['nobodys-mojito'])
  })

  it('Game Night achievements', () => {
    expect(fromNight({ won: true, length: 16, venue: 'home-game', straightUp: false, ahead: ['lin'], venuesWon: ['home-game'], month: 5, hour: 20 })).toEqual([
      'night-winner',
      'marathon',
      'straight-up',
      'slayer',
    ])
  })

  it('With a Twist: a Game Night won with quirks on, under the old id so earned ones are kept', () => {
    const night = { won: true, length: 4, venue: 'home-game', ahead: [], venuesWon: ['home-game'], month: 5, hour: 20 }
    expect(achievement('straight-up')?.name).toBe('With a Twist')
    expect(fromNight({ ...night, straightUp: false })).toContain('straight-up')
    expect(fromNight({ ...night, straightUp: true })).not.toContain('straight-up')
    expect(fromNight({ ...night, won: false, straightUp: false })).not.toContain('straight-up')
    // Someone who earned it under its old name still holds it.
    expect(newlyEarned(['straight-up'], ['straight-up'])).toEqual([])
    expect(ACHIEVEMENTS.some((a) => a.name === 'Straight Up')).toBe(false)
  })

  describe('Bar Crawl (tour)', () => {
    const night = { won: true, length: 4, venue: 'space-needle', straightUp: true, ahead: [], month: 5, hour: 20 }
    const FIVE = ['home-game', 'havana-patio', 'night-lounge', 'rainier-lodge', 'space-needle']

    it('takes a Game Night won at all five venues', () => {
      expect(FIVE).toEqual([...VENUE_IDS])
      expect(fromNight({ ...night, venuesWon: FIVE })).toContain('tour')
      expect(fromNight({ ...night, venuesWon: [...FIVE].reverse() })).toContain('tour')
      expect(achievement('tour')?.how).toContain('five')
    })

    it('is not earned on the first three venues any more, nor on any four', () => {
      expect(fromNight({ ...night, venuesWon: ['home-game', 'havana-patio', 'night-lounge'] })).not.toContain('tour')
      for (const skip of FIVE) expect(fromNight({ ...night, venuesWon: FIVE.filter((v) => v !== skip) }), skip).not.toContain('tour')
    })

    it('stays with anyone who earned it on three venues', () => {
      const p: Progress = {
        unlocked: [],
        mahjonggs: 3,
        jokerlessWins: 0,
        beaten: [],
        lessonsDone: [],
        skippedTutorial: false,
        achievements: ['night-winner', 'tour'],
        venuesWon: ['home-game', 'havana-patio', 'night-lounge'],
      }
      const after = migrateProgress(p, 12)
      expect(after.achievements).toContain('tour')
      // A later night that doesn't complete the five neither takes it away nor awards it twice.
      const ids = fromNight({ ...night, venue: 'home-game', venuesWon: after.venuesWon! })
      expect(newlyEarned(after.achievements!, ids).map((a) => a.id)).not.toContain('tour')
      expect(newlyEarned(after.achievements!, [...ids, 'tour'])).toEqual([])
    })
  })

  it('the tile-set achievements', () => {
    expect(fromGame(win({ streak: 3 }))).toContain('high-score')
    expect(fromGame(win({ result: { winner: 0, how: 'discard', value: 25, payments: [], winningTiles: ['b1', 'b1', 'b1', 'DG', 'DG', 'N', 'N', 'N', 'b5', 'b5', 'b5', 'J', 'F', 'F'] } }))).toContain('green-thumb')
    expect(fromGame(win({ result: { winner: 0, how: 'discard', value: 25, payments: [], winningTiles: ['b1', 'c1', 'd1'] } }))).not.toContain('green-thumb')
    const night = { won: false, length: 4, venue: 'night-lounge', straightUp: false, ahead: [], venuesWon: [] }
    expect(fromNight({ ...night, month: 11, hour: 1 })).toEqual(['winter-night', 'night-owl'])
    expect(fromNight({ ...night, month: 6, hour: 21 })).toEqual([])
  })

  it('profile achievements', () => {
    expect(fromProfile({ unlocked: () => true, lessonsDone: 8, lessonsTotal: 8 })).toEqual(['graduate', 'whole-gang'])
    expect(fromProfile({ unlocked: (id: CharacterId) => id !== 'leo', lessonsDone: 2, lessonsTotal: 8 })).toEqual([])
  })

  it('The Whole Gang takes all twenty-one characters, and nobody who earned it with fourteen loses it', () => {
    const p: Progress = { unlocked: [], mahjonggs: 0, jokerlessWins: 0, beaten: [], lessonsDone: [], skippedTutorial: false }
    // The first fourteen unlocked, none of the newcomers' games yet: not the whole gang any more.
    const fourteen = (id: CharacterId) => isUnlocked({ ...p, unlocked: [...FIRST_CAST] }, id)
    expect(fromProfile({ unlocked: fourteen, lessonsDone: 0, lessonsTotal: 8 })).not.toContain('whole-gang')
    // Sixteen finished games bring the newcomers in.
    const all = (id: CharacterId) => isUnlocked({ ...p, unlocked: [...FIRST_CAST], gamesFinished: 16 }, id)
    expect(fromProfile({ unlocked: all, lessonsDone: 0, lessonsTotal: 8 })).toContain('whole-gang')
    // Held is held: newlyEarned never takes one back, it only skips it.
    expect(newlyEarned(['whole-gang'], fromProfile({ unlocked: fourteen, lessonsDone: 0, lessonsTotal: 8 }))).toEqual([])
    expect(achievement('whole-gang')!.how).toMatch(/twenty-one/)
  })

  it('only reports what is new', () => {
    expect(newlyEarned(['first-sip'], ['first-sip', 'neat']).map((a) => a.id)).toEqual(['neat'])
  })
})
