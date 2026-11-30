import { describe, expect, it } from 'vitest'
import { CAST } from '../cast/cast'
import { isTileSetUnlocked } from './tileSetUnlocks'
import { tileSetById } from '../art/tileSets'
import { FIRST_CAST, beatEveryone, countFinishedGame, gamesFinished, isUnlocked, migrateProgress, unlockByGame, unlockByGames, unlockByMahjonggs, type Progress } from './progress'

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

describe('the starting roster (Josh, 2026-11-30)', () => {
  it('opens twelve from the start, Archie, Leo, the Troll and the Bigfoot among them', () => {
    const open = CAST.filter((c) => isUnlocked(fresh, c.id)).map((c) => c.id)
    expect(open).toEqual(['biscuit', 'bubbles', 'hoot', 'web', 'gary', 'jimothy', 'cloudy', 'archie', 'leo', 'vizige', 'troll', 'bigfoot'])
  })

  it('locks nine, Rhonda, Shell and Lin among them, each with a hint', () => {
    const locked = CAST.filter((c) => !isUnlocked(fresh, c.id))
    expect(locked.map((c) => c.id)).toEqual(['rhonda', 'lin', 'shell', 'pearl', 'pip', 'frazzle', 'ike', 'kapow', 'lenin'])
    for (const c of locked) expect(c.unlock?.hint, c.id).toBeTruthy()
  })

  it('opens Rhonda on a game at the fastest speed and Captain Shell on a wall game, once each', () => {
    const p: Progress = { ...fresh, unlocked: [] }
    expect(unlockByGame(p, { fastest: false, wallGame: false })).toEqual([])
    expect(unlockByGame(p, { fastest: true, wallGame: false })).toEqual(['rhonda'])
    expect(unlockByGame(p, { fastest: true, wallGame: true })).toEqual(['shell'])
    expect(unlockByGame(p, { fastest: true, wallGame: true })).toEqual([])
    expect(isUnlocked(p, 'rhonda') && isUnlocked(p, 'shell')).toBe(true)
  })

  it('opens Lin at three Mah Jonggs, announced once', () => {
    expect(isUnlocked({ ...fresh, mahjonggs: 2 }, 'lin')).toBe(false)
    expect(isUnlocked({ ...fresh, mahjonggs: 3 }, 'lin')).toBe(true)
    const p: Progress = { ...fresh, unlocked: [], mahjonggs: 2 }
    expect(unlockByMahjonggs(p)).toEqual([])
    p.mahjonggs++
    expect(unlockByMahjonggs(p)).toEqual(['lin'])
    expect(unlockByMahjonggs(p)).toEqual([])
  })
})

describe('the newcomers unlock by games finished', () => {
  const NEWCOMERS = ['frazzle', 'ike', 'kapow', 'lenin'] as const

  it('opens each one at its count; Vizige, the Troll and the Bigfoot from the start', () => {
    const at = (n: number) => NEWCOMERS.filter((id) => isUnlocked({ ...fresh, gamesFinished: n }, id))
    for (const id of ['vizige', 'troll', 'bigfoot'] as const) expect(isUnlocked(fresh, id), id).toBe(true)
    expect(at(3)).toEqual([])
    expect(at(4)).toEqual(['frazzle'])
    expect(at(11)).toEqual(['frazzle', 'ike'])
    expect(at(12)).toEqual(['frazzle', 'ike', 'kapow'])
    expect(at(16)).toEqual([...NEWCOMERS])
    // The others still unlock their own way.
    expect(isUnlocked({ ...fresh, gamesFinished: 99 }, 'pearl')).toBe(false)
    expect(isUnlocked({ ...fresh, gamesFinished: 99 }, 'lin')).toBe(false)
  })

  it('announces each one once, as its count is reached', () => {
    const p: Progress = { ...fresh, unlocked: [], gamesFinished: 3 }
    expect(unlockByGames(p)).toEqual([])
    countFinishedGame(p)
    expect(unlockByGames(p)).toEqual(['frazzle'])
    expect(unlockByGames(p)).toEqual([])
    expect(p.unlocked).toEqual(['frazzle'])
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
