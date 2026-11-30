import { describe, expect, it } from 'vitest'
import { CAST } from '../cast/cast'
import { isTileSetUnlocked } from './tileSetUnlocks'
import { tileSetById } from '../art/tileSets'
import { FIRST_CAST, beatEveryone, countFinishedGame, gamesFinished, isUnlocked, migrateProgress, unlockByGames, type Progress } from './progress'

const fresh: Progress = { unlocked: [], mahjonggs: 0, jokerlessWins: 0, beaten: [], lessonsDone: [], skippedTutorial: false }

describe('games finished', () => {
  it('starts at none, and counts each finished game', () => {
    const p = { ...fresh }
    expect(gamesFinished(p)).toBe(0)
    expect(countFinishedGame(p)).toBe(1)
    expect(countFinishedGame(p)).toBe(2)
    expect(gamesFinished(p)).toBe(2)
  })

  it('starts an older save from the games in its record', () => {
    expect(gamesFinished(migrateProgress(fresh, 9))).toBe(9)
    // Once there's a count, the record doesn't move it.
    expect(gamesFinished(migrateProgress({ ...fresh, gamesFinished: 3 }, 9))).toBe(3)
    expect(gamesFinished(migrateProgress(fresh, Number.NaN))).toBe(0)
  })
})

describe('the newcomers unlock by games finished', () => {
  const NEWCOMERS = ['troll', 'bigfoot', 'frazzle', 'ike', 'kapow', 'lenin'] as const

  it('opens each one at its count, and Vizige from the start', () => {
    const at = (n: number) => NEWCOMERS.filter((id) => isUnlocked({ ...fresh, gamesFinished: n }, id))
    expect(isUnlocked(fresh, 'vizige')).toBe(true)
    expect(at(0)).toEqual([])
    expect(at(1)).toEqual(['troll'])
    expect(at(3)).toEqual(['troll', 'bigfoot'])
    expect(at(4)).toEqual(['troll', 'bigfoot', 'frazzle'])
    expect(at(11)).toEqual(['troll', 'bigfoot', 'frazzle', 'ike'])
    expect(at(12)).toEqual(['troll', 'bigfoot', 'frazzle', 'ike', 'kapow'])
    expect(at(16)).toEqual([...NEWCOMERS])
    // The others still unlock their own way.
    expect(isUnlocked({ ...fresh, gamesFinished: 99 }, 'pearl')).toBe(false)
  })

  it('announces each one once, as its count is reached', () => {
    const p: Progress = { ...fresh, unlocked: [] }
    expect(unlockByGames(p)).toEqual([])
    countFinishedGame(p)
    expect(unlockByGames(p)).toEqual(['troll'])
    expect(unlockByGames(p)).toEqual([])
    countFinishedGame(p)
    expect(unlockByGames(p)).toEqual(['bigfoot'])
    expect(p.unlocked).toEqual(['troll', 'bigfoot'])
  })

  it('brings an older save that already has the games in all at once', () => {
    const old = migrateProgress({ ...fresh, unlocked: ['pip'] }, 30)
    expect(unlockByGames(old)).toEqual([...NEWCOMERS])
    expect(unlockByGames(old)).toEqual([])
  })
})

describe('Solid Gold (beat everyone) with the cast of twenty-one', () => {
  const gold = (p: Progress) => isTileSetUnlocked(tileSetById('gold')!, p)

  it('takes all twenty-one now', () => {
    const p = migrateProgress({ ...fresh }, 0)
    expect(gold({ ...p, beaten: [...FIRST_CAST] })).toBe(false)
    expect(gold({ ...p, beaten: CAST.map((c) => c.id) })).toBe(true)
  })

  it('stays with a save that had beaten all fourteen before the newcomers came', () => {
    const before = migrateProgress({ ...fresh, beaten: [...FIRST_CAST], gamesFinished: 40 }, 40)
    expect(before.beatFirstCast).toBe(true)
    expect(beatEveryone(before)).toBe(true)
    expect(gold(before)).toBe(true)
    // Once a save is brought up to date, beating the first fourteen later doesn't count as the whole cast.
    const now = migrateProgress({ ...fresh }, 0)
    expect(now.castSize).toBe(CAST.length)
    const later = migrateProgress({ ...now, beaten: [...FIRST_CAST] }, 0)
    expect(later.beatFirstCast).toBeUndefined()
    expect(gold(later)).toBe(false)
  })
})
