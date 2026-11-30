/**
 * Small helpers for writing tracks. Track files import only types from ../music, so these live
 * apart from it and the modules load without a cycle.
 */

import type { SectionData, Voice } from '../music'
import { noteToMidi } from '../synth'

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const NOTE = /^([A-G][#b]?-?\d)(\*\d+)?$/

/** Moves every note name in some bars by `semitones` (rests, holds and chord degrees stay put). */
export function shift(bars: readonly string[], semitones: number): string[] {
  return bars.map((bar) =>
    bar
      .trim()
      .split(/\s+/)
      .map((token) => {
        const m = NOTE.exec(token)
        if (!m) return token
        const midi = noteToMidi(m[1]) + semitones
        return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}${m[2] ?? ''}`
      })
      .join(' '),
  )
}

/** The same lanes as `base`, with some changed. Every variation needs its own name. */
export function vary(base: SectionData, changes: Partial<SectionData> & { name: string }): SectionData {
  return { ...base, ...changes }
}

/** A line for a voice. */
export function voice(instrument: Voice['instrument'], bars: string[]): Voice {
  return { instrument, bars }
}

/** n copies of a bar. */
export function times(bar: string, n: number): string[] {
  return Array<string>(n).fill(bar)
}
