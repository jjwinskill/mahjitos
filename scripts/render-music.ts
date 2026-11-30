/**
 * Renders music tracks offline to WAV files in art-preview/music/ (git-ignored), so they can be
 * heard without the game. Each file is one pass through the track's form, plus a short ring-out.
 * Prints each track's length, peak and loudness.
 *
 * Usage: npx tsx scripts/render-music.ts [--tracks menu,home-game-1] [--tension 0.8]
 *        [--passes 1] [--rate 44100] [--out art-preview/music]
 *
 * Levels: the files are written at the level the music channel would get with the Music slider
 * at full and the master gain applied (MASTER_GAIN below), so tracks compare fairly with each
 * other and with the game. --tension holds the tension layer at a fixed level for the whole file.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { compileTrack, isTrackId, TRACK_IDS, TRACKS, type TrackId } from '../src/audio/music'
import { encodeWav, peakOf, renderTrack, rmsOf } from '../src/audio/render'

/** The engine's master gain (engine.ts, MASTER.gain); the compressor and trim roughly cancel. */
const MASTER_GAIN = 0.8

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}

const wanted = arg('tracks', TRACK_IDS.join(','))
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
const unknown = wanted.filter((id) => !isTrackId(id))
if (unknown.length) {
  console.error(`Unknown track${unknown.length > 1 ? 's' : ''}: ${unknown.join(', ')}. Tracks: ${TRACK_IDS.join(', ')}`)
  process.exit(1)
}
const tension = Number(arg('tension', '0'))
const passes = Math.max(1, Number(arg('passes', '1')))
const sampleRate = Number(arg('rate', '44100'))
const out = arg('out', 'art-preview/music')
mkdirSync(out, { recursive: true })

const db = (v: number) => (v > 0 ? `${(20 * Math.log10(v)).toFixed(1)} dB` : '-inf')
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

for (const id of wanted as TrackId[]) {
  const started = Date.now()
  const track = compileTrack(id)
  const steps = track.loopSteps + (passes - 1) * (track.loopSteps - track.loopStart)
  const r = renderTrack(track, { sampleRate, tension, steps })
  const file = join(out, `${id}${tension > 0 ? `-tension${tension}` : ''}.wav`)
  writeFileSync(file, encodeWav(r, MASTER_GAIN))
  const seconds = steps * track.stepDur
  const peak = peakOf(r) * MASTER_GAIN
  console.log(
    `${id.padEnd(16)} ${TRACKS[id].title.padEnd(26)} ${clock(seconds)}  peak ${db(peak).padStart(8)}  rms ${db(rmsOf(r) * MASTER_GAIN).padStart(8)}  (${((Date.now() - started) / 1000).toFixed(1)} s) → ${file}`,
  )
}
