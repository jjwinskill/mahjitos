import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { introStingLayers } from '../audio/intro'
import type { Layer } from '../audio/synth'
import {
  BLIPS,
  INTRO,
  TAGLINE,
  beginIntroWith,
  introHoldsMusic,
  introState,
  introWanted,
  pressStart,
  resetIntroForTests,
  sceneGlassesShown,
  skipIntro,
  type IntroEnv,
} from './intro'

const fresh: IntroEnv = { forced: false, seen: false, still: false, reducedMotion: false }

describe('when the intro plays', () => {
  it('plays on a fresh visit', () => {
    expect(introWanted(fresh)).toBe(true)
  })

  it('skips when already seen this visit, with the still background, or with reduced motion', () => {
    expect(introWanted({ ...fresh, seen: true })).toBe(false)
    expect(introWanted({ ...fresh, still: true })).toBe(false)
    expect(introWanted({ ...fresh, reducedMotion: true })).toBe(false)
  })

  it('always plays with ?intro', () => {
    expect(introWanted({ forced: true, seen: true, still: true, reducedMotion: true })).toBe(true)
  })
})

describe('intro phases', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    resetIntroForTests()
  })
  afterEach(() => {
    resetIntroForTests()
    vi.useRealTimers()
  })

  it('asks for "Press start" while sound is locked, then plays, hands off and ends', () => {
    beginIntroWith(fresh, false)
    expect(introState()).toEqual({ phase: 'press', pressed: false })
    pressStart()
    expect(introState()).toEqual({ phase: 'press', pressed: true })
    vi.advanceTimersByTime(INTRO.pressFlash * 1000)
    expect(introState().phase).toBe('playing')
    vi.advanceTimersByTime(INTRO.handoff * 1000)
    expect(introState().phase).toBe('handoff')
    vi.advanceTimersByTime((INTRO.end - INTRO.handoff) * 1000)
    expect(introState().phase).toBe('off')
  })

  it('plays straight away when sound is already on', () => {
    beginIntroWith(fresh, true)
    expect(introState().phase).toBe('playing')
  })

  it('plays at most once per page load', () => {
    beginIntroWith(fresh, true)
    skipIntro()
    beginIntroWith(fresh, true)
    expect(introState().phase).toBe('off')
  })

  it('stays off when not wanted', () => {
    beginIntroWith({ ...fresh, seen: true }, false)
    expect(introState().phase).toBe('off')
  })

  it('skips to the finished title on a click or key during the animation', () => {
    beginIntroWith(fresh, true)
    skipIntro()
    expect(introState().phase).toBe('off')
    vi.advanceTimersByTime(INTRO.end * 1000)
    expect(introState().phase).toBe('off')
  })

  it('holds the music and hides the backdrop mojitos until the handoff', () => {
    expect(introHoldsMusic('press')).toBe(true)
    expect(introHoldsMusic('playing')).toBe(true)
    expect(introHoldsMusic('handoff')).toBe(false)
    expect(sceneGlassesShown('playing')).toBe(false)
    expect(sceneGlassesShown('handoff')).toBe(true)
    expect(sceneGlassesShown('off')).toBe(true)
  })
})

describe('intro timing', () => {
  it('is no longer than five seconds', () => {
    expect(INTRO.end).toBeLessThanOrEqual(5)
  })

  it('runs its beats in order', () => {
    const glassDone = INTRO.beams[1] + INTRO.fall + INTRO.materialize + INTRO.settle
    const typed = INTRO.tagline + TAGLINE.length * INTRO.letter
    const order = [INTRO.beams[0], INTRO.beams[1], glassDone, INTRO.ribbons, INTRO.bar, INTRO.slam, INTRO.reveal, INTRO.tagline, typed, INTRO.twist, INTRO.handoff, INTRO.end]
    expect(glassDone).toBeLessThanOrEqual(INTRO.ribbons)
    expect(typed).toBeLessThanOrEqual(INTRO.twist)
    expect(INTRO.reveal + INTRO.revealLength).toBeLessThanOrEqual(INTRO.twist)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  it('blips on every other letter of the tagline, never on a space', () => {
    expect(BLIPS.length).toBe(9)
    for (const at of BLIPS) expect(TAGLINE[Math.round((at - INTRO.tagline) / INTRO.letter)]).not.toBe(' ')
  })
})

describe('intro sting', () => {
  const end = (l: Layer) => (l.at ?? 0) + (l.attack ?? 0) + l.decay + (l.hold ?? 0) + (l.release ?? 0)
  const { sfx, music } = introStingLayers({ ...INTRO, blips: BLIPS })

  it('has effects and a riff', () => {
    expect(sfx.length).toBeGreaterThan(20)
    expect(music.length).toBeGreaterThan(20)
  })

  it('starts on the beams and stays quiet enough', () => {
    const all = [...sfx, ...music]
    expect(Math.min(...all.map((l) => l.at ?? 0))).toBe(INTRO.beams[0])
    for (const l of all) expect(l.gain).toBeLessThanOrEqual(0.45)
  })

  it('rings out within five seconds', () => {
    for (const l of [...sfx, ...music]) expect(end(l)).toBeLessThanOrEqual(5)
  })
})
