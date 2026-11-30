/**
 * Character voices: gibberish speech blips, the way cozy games give characters a voice without words.
 *
 * Each line becomes a run of syllables (about one per three letters, fewer for emoji-only lines).
 * One oscillator sings them all: every syllable gets its own pitch step, a small bend, and a vowel
 * colour from two formant filters, so a whole line costs six audio nodes however long it is.
 *
 * The same line always babbles the same way (the randomness is seeded by the text), and each
 * character's `voice: { pitch, rate }` from src/cast/cast.ts sets how high and how quick they sound.
 */

import { getOutput } from './engine'
import { clamp, hashString, pick, seededRandom, semis, setWave, type Wave } from './synth'

export interface VoiceParams {
  /** 1 is a middling voice; the cast runs from 0.6 (Captain Shell) to 2 (Little Pip). */
  pitch: number
  /** Syllables-per-second multiplier; the cast runs from 0.6 to 1.6. */
  rate: number
}

/** Every number behind the babble. */
export const VOICE = {
  wave: 'pulse25' as Wave,
  /** Pitch (Hz) of a voice with pitch 1. */
  baseHz: 250,
  /** Seconds per syllable at rate 1. */
  syllable: 0.09,
  /** Shortest syllable allowed (s), however fast the speaker. */
  minSyllable: 0.045,
  /** Share of each syllable that sounds; the rest is a breath between blips. */
  blip: 0.7,
  /** Seconds for a blip to reach its peak. */
  attack: 0.01,
  /** Letters per syllable. Han characters count double, emoji one and a half. */
  charsPerSyllable: 3,
  maxSyllables: 14,
  /** Emoji-only lines are short: at most this many blips... */
  emojiMaxSyllables: 3,
  /** ...and a bit bouncier. */
  emojiRate: 1.25,
  /** Semitone steps a syllable can land on (pentatonic, so it always sounds friendly)... */
  scale: [-5, -3, 0, 2, 4, 7, 9],
  /** ...starting here (index into `scale`)... */
  startDegree: 2,
  /** ...and wandering by one of these each syllable. */
  walk: [-2, -1, -1, 0, 1, 1, 2],
  /** Random bend within a syllable (± semitones). */
  bend: 0.6,
  /** The last syllable falls this much at a full stop, rises this much on a question. */
  endBend: -3,
  askBend: 5,
  /** A line ending in "!" sits this many semitones higher and a little louder. */
  shoutLift: 2,
  shoutGain: 1.15,
  /** Formant pairs (F1, F2 in Hz) for a, e, i, o, u; raised for high voices by sqrt(pitch). */
  vowels: [
    [730, 1090],
    [530, 1840],
    [270, 2290],
    [570, 840],
    [300, 870],
  ] as const,
  formantQ: [4, 5] as const,
  /** Unfiltered share (through a gentle low-pass) so the pitch stays clear. */
  dry: 0.35,
  dryLowpass: 1500,
  /** Peak level of a blip. */
  gain: 0.28,
  /** More overlapping lines than this are skipped. */
  maxConcurrent: 3,
}

const EMOJI = /\p{Extended_Pictographic}/u
const HAN = /\p{Script=Han}/u
const LETTER = /[\p{L}\p{N}]/u

function graphemes(text: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter
  if (Seg) return Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment)
  return Array.from(text)
}

interface Census {
  letters: number
  emoji: number
  weight: number
}

function census(text: string): Census {
  const c: Census = { letters: 0, emoji: 0, weight: 0 }
  for (const g of graphemes(text)) {
    if (EMOJI.test(g)) {
      c.emoji++
      c.weight += 1.5
    } else if (HAN.test(g)) {
      c.letters++
      c.weight += 2
    } else if (LETTER.test(g)) {
      c.letters++
      c.weight += 1
    }
  }
  return c
}

/** True for lines made only of emoji and symbols, no letters. */
export function isEmojiLine(text: string): boolean {
  const c = census(text)
  return c.letters === 0 && c.emoji > 0
}

/** How many blips a line gets. 0 for an empty line; at least 1 for anything else. */
export function syllableCount(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  const c = census(trimmed)
  if (c.letters === 0) return clamp(c.emoji, 1, VOICE.emojiMaxSyllables)
  return clamp(Math.ceil(c.weight / VOICE.charsPerSyllable), 1, VOICE.maxSyllables)
}

/** End times of the lines still babbling, for the overlap cap. */
let speaking: number[] = []

/**
 * Babbles a line of chatter in a character's voice on the voices channel. Returns how long it
 * lasts in seconds (handy for a talking animation), or 0 when nothing played.
 */
export function babble(text: string, voice: VoiceParams = { pitch: 1, rate: 1 }): number {
  const count = syllableCount(text)
  const out = getOutput('voices')
  if (!out || count === 0) return 0
  const { ctx, dest } = out
  speaking = speaking.filter((end) => end > ctx.currentTime)
  if (speaking.length >= VOICE.maxConcurrent) return 0
  const V = VOICE
  const trimmed = text.trim()
  const ask = trimmed.endsWith('?')
  const shout = trimmed.endsWith('!')
  const pitch = clamp(voice.pitch || 1, 0.3, 3)
  const rate = clamp(voice.rate || 1, 0.3, 3) * (isEmojiLine(trimmed) ? V.emojiRate : 1)
  const syl = Math.max(V.minSyllable, V.syllable / rate)
  const blip = syl * V.blip
  const breath = Math.min(0.015, (syl - blip) * 0.8)
  const base = V.baseHz * pitch * (shout ? semis(V.shoutLift) : 1)
  const peak = V.gain * (shout ? V.shoutGain : 1)
  const formant = Math.sqrt(pitch)
  const nyquist = ctx.sampleRate * 0.45
  const rnd = seededRandom(hashString(trimmed))

  // osc ─┬─ F1 band-pass ──────────┐
  //      ├─ F2 band-pass ──────────┼─ envelope → voices channel
  //      └─ low-pass → dry level ──┘
  const osc = ctx.createOscillator()
  setWave(ctx, osc, V.wave)
  const f1 = ctx.createBiquadFilter()
  const f2 = ctx.createBiquadFilter()
  f1.type = f2.type = 'bandpass'
  f1.Q.value = V.formantQ[0]
  f2.Q.value = V.formantQ[1]
  const lowpass = ctx.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = V.dryLowpass
  const dry = ctx.createGain()
  dry.gain.value = V.dry
  const env = ctx.createGain()
  env.gain.value = 0
  osc.connect(f1).connect(env)
  osc.connect(f2).connect(env)
  osc.connect(lowpass).connect(dry).connect(env)
  env.connect(dest)

  const t0 = ctx.currentTime + 0.01
  let degree = V.startDegree
  for (let i = 0; i < count; i++) {
    const s = t0 + i * syl
    degree = clamp(degree + pick(V.walk, rnd), 0, V.scale.length - 1)
    const last = i === count - 1
    const bend = last ? (ask ? V.askBend : V.endBend) : (rnd() * 2 - 1) * V.bend
    const f = clamp(base * semis(V.scale[degree]), 40, nyquist)
    osc.frequency.setValueAtTime(f, s)
    osc.frequency.linearRampToValueAtTime(clamp(f * semis(bend), 40, nyquist), s + blip)

    const [v1, v2] = pick(V.vowels, rnd)
    const fr1 = Math.min(v1 * formant, nyquist)
    const fr2 = Math.min(v2 * formant, nyquist)
    if (i === 0) {
      f1.frequency.setValueAtTime(fr1, s)
      f2.frequency.setValueAtTime(fr2, s)
    } else {
      f1.frequency.setTargetAtTime(fr1, s, 0.01)
      f2.frequency.setTargetAtTime(fr2, s, 0.01)
    }

    const g = peak * (0.8 + rnd() * 0.2)
    env.gain.setValueAtTime(0, s)
    env.gain.linearRampToValueAtTime(g, s + V.attack)
    env.gain.exponentialRampToValueAtTime(g * 0.35, s + blip)
    env.gain.linearRampToValueAtTime(0, s + blip + breath)
  }
  const end = t0 + count * syl
  osc.start(t0)
  osc.stop(end + 0.05)
  speaking.push(end)
  osc.onended = () => {
    for (const n of [osc, f1, f2, lowpass, dry, env]) n.disconnect()
  }
  return end - ctx.currentTime
}
