/**
 * The title intro: a 16-bit style boot-up, about four seconds, played once per visit as the title
 * screen first appears. Light beams drop in and turn into the two mojitos, ribbons spin into the
 * logo, the logo slams down with a shake and a glint, the room fades up in steps, the tagline types
 * on, and the menu pops in. Its last frame is the title screen itself, so there's no seam.
 *
 * Phases:
 * - **off**: no intro on screen (not wanted, already played, or finished).
 * - **press**: a "Press start" screen. Browsers block sound until a click or key press, and a
 *   returning player lands straight on the title screen, so one press unlocks the sound first.
 * - **playing**: the animation (src/ui/Intro.tsx, src/ui/intro.css) and its sting (src/audio/intro.ts).
 * - **handoff**: the menu pops in over the finished title, and the backdrop's own mojitos take over
 *   from the intro's.
 *
 * The timing table drives both the CSS (as custom properties) and the sting, so they can't drift.
 * `?intro` in the address forces the intro, for testing.
 */

import { useSyncExternalStore } from 'react'
import { isAudioReady, unlockAudio } from '../audio/engine'
import { playIntroSting, playPressStart } from '../audio/intro'

export type IntroPhase = 'off' | 'press' | 'playing' | 'handoff'

export const TAGLINE = 'Mah Jongg with a twist'

/** When each beat starts, in seconds from the start of the animation. */
export const INTRO = {
  /** The two beams drop, at the left mojito and then the right. */
  beams: [0.15, 0.25],
  /** A beam's fall, until it lands and the glass starts to build up. */
  fall: 0.133,
  /** The glass building up in slices, then its squash and stretch. */
  materialize: 0.2,
  settle: 0.2,
  /** Three ribbons twist in from the sides, then squeeze into one bright bar. */
  ribbons: 0.8,
  bar: 1.68,
  /** Flash, logo slam, screen shake and a burst of leaves. */
  slam: 1.85,
  glint: 2.15,
  /** The room fades up through the dark in six steps. */
  reveal: 2.15,
  revealLength: 0.7,
  /** The tagline types on, one letter per frame, then "twist" wobbles. */
  tagline: 2.75,
  letter: 0.03,
  twist: 3.46,
  /** The menu pops in; the intro's layers leave at the end. */
  handoff: 3.6,
  end: 4.2,
  /** How long "Press start" flashes after the press. */
  pressFlash: 0.3,
} as const

/** When each tagline blip sounds: every other letter, skipping spaces. */
export const BLIPS: readonly number[] = [...TAGLINE]
  .map((ch, i) => (ch === ' ' ? -1 : i))
  .filter((i) => i >= 0)
  .filter((_, n) => n % 2 === 0)
  .map((i) => INTRO.tagline + i * INTRO.letter)

export interface IntroState {
  phase: IntroPhase
  /** "Press start" was pressed and is flashing. */
  pressed: boolean
}

let state: IntroState = { phase: 'off', pressed: false }
let decided = false
let timers: ReturnType<typeof setTimeout>[] = []
let stopSting: (() => void) | null = null
const listeners = new Set<() => void>()

function set(next: IntroState): void {
  state = next
  for (const cb of [...listeners]) cb()
}

function clearTimers(): void {
  for (const t of timers) clearTimeout(t)
  timers = []
}

export function introState(): IntroState {
  return state
}

export function subscribeIntro(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useIntro(): IntroState {
  return useSyncExternalStore(subscribeIntro, introState, introState)
}

/** While "Press start" or the animation is up, the sting owns the sound, so the music waits. */
export function introHoldsMusic(phase: IntroPhase): boolean {
  return phase === 'press' || phase === 'playing'
}

/** The backdrop draws its own mojitos except while the intro's are dropping in. */
export function sceneGlassesShown(phase: IntroPhase): boolean {
  return phase === 'off' || phase === 'handoff'
}

export interface IntroEnv {
  /** `?intro` in the address. */
  forced: boolean
  /** Already played in this browser tab. */
  seen: boolean
  /** Settings has the still background on. */
  still: boolean
  /** The computer asks for reduced motion. */
  reducedMotion: boolean
}

export function introWanted(env: IntroEnv): boolean {
  return env.forced || (!env.seen && !env.still && !env.reducedMotion)
}

const SEEN_KEY = 'mahjitos:intro-seen'

function readSeen(): boolean {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

function markSeen(): void {
  try {
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    // Private mode or no storage: the intro may play again next load, which is fine.
  }
}

function currentEnv(still: boolean): IntroEnv {
  const w = typeof window === 'undefined' ? undefined : window
  return {
    forced: !!w && new URLSearchParams(w.location.search).has('intro'),
    seen: readSeen(),
    still,
    reducedMotion: !!w?.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  }
}

/** The title screen calls this as it appears. The intro plays at most once per page load. */
export function beginIntro(still: boolean): void {
  beginIntroWith(currentEnv(still), isAudioReady())
}

export function beginIntroWith(env: IntroEnv, audioReady: boolean): void {
  if (decided) return
  decided = true
  if (!introWanted(env)) return
  markSeen()
  if (audioReady) start()
  else set({ phase: 'press', pressed: false })
}

/** "Press start" was pressed. Call it inside the click or key press, so the sound can unlock. */
export function pressStart(): void {
  if (state.phase !== 'press' || state.pressed) return
  set({ phase: 'press', pressed: true })
  void unlockAudio().then((ok) => {
    if (ok) playPressStart()
  })
  timers.push(setTimeout(start, INTRO.pressFlash * 1000))
}

function start(): void {
  clearTimers()
  set({ phase: 'playing', pressed: false })
  stopSting = playIntroSting({ ...INTRO, blips: BLIPS })
  timers.push(setTimeout(() => set({ phase: 'handoff', pressed: false }), INTRO.handoff * 1000))
  timers.push(setTimeout(finish, INTRO.end * 1000))
}

function finish(): void {
  clearTimers()
  stopSting = null
  set({ phase: 'off', pressed: false })
}

/** A click or key press during the animation jumps straight to the finished title screen. */
export function skipIntro(): void {
  if (state.phase !== 'playing') return
  stopSting?.()
  finish()
}

export function resetIntroForTests(): void {
  clearTimers()
  stopSting = null
  decided = false
  state = { phase: 'off', pressed: false }
}
