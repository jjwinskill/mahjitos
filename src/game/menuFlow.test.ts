import { describe, expect, it } from 'vitest'
import { answerFirstNight, getUi, goTo, isFirstTime, openFromMore, openNewGameNight, setOverlay } from './table'

describe('Settings & More', () => {
  it('opens its panels, and closing one comes back to it', () => {
    goTo('menu')
    setOverlay('more')
    openFromMore('record')
    expect(getUi().overlay).toBe('record')
    // The record's own button opens the achievements; closing those still comes back.
    setOverlay('achievements')
    setOverlay(null)
    expect(getUi().overlay).toBe('more')
    setOverlay(null)
    expect(getUi().overlay).toBe(null)
  })

  it('comes back to it from Settings and the card, and only when it opened them', () => {
    goTo('menu')
    openFromMore('settings')
    expect(getUi().screen).toBe('settings')
    goTo('menu')
    expect(getUi().overlay).toBe('more')
    setOverlay(null)
    openFromMore('card')
    goTo('menu')
    expect(getUi().overlay).toBe('more')
    setOverlay(null)
    goTo('card')
    goTo('menu')
    expect(getUi().overlay).toBe(null)
  })
})

describe("a first-timer's New Game Night", () => {
  it('offers the lessons, and taking them leaves the question for next time', () => {
    goTo('menu')
    expect(isFirstTime()).toBe(true)
    openNewGameNight()
    expect(getUi().overlay).toBe('firstNight')
    expect(getUi().screen).toBe('menu')
    answerFirstNight(true)
    expect(getUi().screen).toBe('happyHour')
    expect(getUi().progress.skippedTutorial).toBe(false)
  })

  it('goes on to setup when dismissed, says where the lessons are, and asks only once', () => {
    goTo('menu')
    openNewGameNight()
    answerFirstNight(false)
    expect(getUi().screen).toBe('setup')
    expect(getUi().toast?.text).toMatch(/Learn to Play/)
    expect(getUi().progress.skippedTutorial).toBe(true)
    goTo('menu')
    openNewGameNight()
    expect(getUi().screen).toBe('setup')
    expect(getUi().overlay).toBe(null)
  })
})
