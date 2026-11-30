import { describe, expect, it } from 'vitest'
import { venueTracks } from '../audio'
import type { GameState } from '../engine/game/types'
import { BY_THE_BOOK } from '../engine/rules'
import { newGameNight, type GameNight, type PlayedGame } from './gameNight'
import { DEFAULT_SETTINGS } from './settings'
import { gameNumberInNight, musicFor } from './sound'
import type { TableUi } from './table'

const played: PlayedGame = { winner: null, payments: [0, 0, 0, 0] }

function night(venue: GameNight['setup']['venue'], games: number, current: 'play' | 'ended' | null = 'play'): GameNight {
  const n = newGameNight({ cardId: 'practice-card', length: 4, scoring: 'count', table: BY_THE_BOOK, straightUp: true, opponents: ['gary', 'rhonda', 'biscuit'], venue })
  return { ...n, games: Array(games).fill(played), current: current ? ({ phase: current } as GameState) : null }
}

function at(screen: TableUi['screen'], patch: Partial<Pick<TableUi, 'tutorial' | 'night' | 'settings'>> = {}) {
  return { screen, tutorial: null, night: null, settings: DEFAULT_SETTINGS, ...patch }
}

describe('music for each screen', () => {
  it('plays the menu track on the menus', () => {
    for (const screen of ['menu', 'players', 'avatar', 'setup', 'card', 'settings'] as const) expect(musicFor(at(screen))).toBe('menu')
  })

  it('plays the lessons track in Happy Hour and its lessons', () => {
    expect(musicFor(at('happyHour'))).toBe('lessons')
    expect(musicFor(at('lesson'))).toBe('lessons')
    expect(musicFor(at('table', { tutorial: { lessonId: 'x', step: 0, complete: false } }))).toBe('lessons')
  })

  it("follows the venue at a Game Night, alternating its two tracks game by game", () => {
    const [first, second] = venueTracks('night-lounge')
    expect(musicFor(at('table', { night: night('night-lounge', 0) }))).toBe(first)
    expect(musicFor(at('table', { night: night('night-lounge', 1) }))).toBe(second)
    expect(musicFor(at('table', { night: night('night-lounge', 2) }))).toBe(first)
  })

  it('treats an older night without a venue as the Home Game', () => {
    expect(musicFor(at('table', { night: night(undefined, 0) }))).toBe(venueTracks('home-game')[0])
  })

  it('plays a picked track every game, and lets Settings preview it', () => {
    const settings = { ...DEFAULT_SETTINGS, musicTrack: 'space-needle-2' as const }
    expect(musicFor(at('table', { settings, night: night('havana-patio', 0) }))).toBe('space-needle-2')
    expect(musicFor(at('table', { settings, night: night('havana-patio', 3) }))).toBe('space-needle-2')
    expect(musicFor(at('settings', { settings }))).toBe('space-needle-2')
    expect(musicFor(at('menu', { settings }))).toBe('menu')
    expect(musicFor(at('table', { settings, tutorial: { lessonId: 'x', step: 0, complete: false } }))).toBe('lessons')
  })
})

describe('the game number in a night', () => {
  it('counts games played, and keeps a finished game on its own number until the next starts', () => {
    expect(gameNumberInNight(night('home-game', 0))).toBe(0)
    expect(gameNumberInNight(night('home-game', 1, 'ended'))).toBe(0)
    expect(gameNumberInNight(night('home-game', 1))).toBe(1)
    expect(gameNumberInNight(night('home-game', 1, null))).toBe(1)
  })
})
