/**
 * Renders the opponent portraits into preview PNGs in art-preview/ (git-ignored):
 * - the main sheet: one row per character, every mood in order (MOODS) and then its silhouette on
 *   the lighter card a locked seat uses, scaled up (6x by default);
 * - with --small, a second sheet at true size: every character at 1x and at 2x, in a few moods, to
 *   check that faces still read at the sizes the game shows them;
 * - with --seasons, a third sheet: the characters who dress for the calendar (the Lenin statue), in
 *   every season, idle.
 * --season picks the dress for the main and small sheets (plain by default).
 * Usage: npx tsx scripts/render-portraits.ts [--scale 6] [--out art-preview/portraits.png]
 *          [--only gary,lin] [--moods idle,blink,talk] [--small] [--season christmas] [--seasons]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { blit, createImage, fillRect, scaleUp, type PixelImage } from '../src/art/pixels'
import { encodePng } from '../src/art/png'
import { MOODS, PORTRAIT_IDS, PORTRAIT_SIZE, SEASONS, portrait, silhouette, type Mood, type PortraitId, type Season } from '../src/art/portraits'

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : fallback
}
const flag = (name: string) => process.argv.includes(`--${name}`)

const scale = Number(arg('scale', '6'))
const out = arg('out', 'art-preview/portraits.png')
const only = arg('only', '')
const ids: PortraitId[] = only ? (only.split(',') as PortraitId[]) : [...PORTRAIT_IDS]
for (const id of ids) if (!PORTRAIT_IDS.includes(id)) throw new Error(`Unknown character ${id}; known: ${PORTRAIT_IDS.join(', ')}`)
const moodArg = arg('moods', '')
const moods: Mood[] = moodArg ? (moodArg.split(',') as Mood[]) : [...MOODS]
for (const m of moods) if (!MOODS.includes(m)) throw new Error(`Unknown mood ${m}; known: ${MOODS.join(', ')}`)
const season = arg('season', 'plain') as Season
if (!SEASONS.includes(season)) throw new Error(`Unknown season ${season}; known: ${SEASONS.join(', ')}`)
const face = (id: PortraitId, mood: Mood) => portrait(id, mood, season)

const BG = 0x5d8a80
const CARD = 0x8fb8ad

function write(path: string, img: PixelImage): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, encodePng(img))
  console.log(`Wrote ${path} (${img.w}x${img.h})`)
}

// The main sheet.
const GAP = 4
const CELL = PORTRAIT_SIZE + GAP
const cols = moods.length + 1
const sheet = createImage(GAP + cols * CELL, GAP + ids.length * CELL)
fillRect(sheet, 0, 0, sheet.w, sheet.h, BG)
ids.forEach((id, r) => {
  const y = GAP + r * CELL
  moods.forEach((mood, c) => blit(sheet, face(id, mood), GAP + c * CELL, y))
  const x = GAP + moods.length * CELL
  fillRect(sheet, x, y, PORTRAIT_SIZE, PORTRAIT_SIZE, CARD)
  blit(sheet, silhouette(id), x, y)
})
write(out, scaleUp(sheet, scale))

// True-size check: each character at 1x (top block) and 2x (bottom block), one column per mood.
if (flag('small')) {
  const small: Mood[] = moodArg ? moods : ['idle', 'happy', 'sad', 'annoyed', 'shock']
  const g = 6
  const w1 = PORTRAIT_SIZE + g
  const w2 = PORTRAIT_SIZE * 2 + g
  const img = createImage(g + Math.max(ids.length * w1, Math.ceil(ids.length / 2) * w2), g + small.length * w1 + small.length * 2 * w2)
  fillRect(img, 0, 0, img.w, img.h, BG)
  small.forEach((mood, r) => ids.forEach((id, c) => blit(img, face(id, mood), g + c * w1, g + r * w1)))
  const top = g + small.length * w1
  small.forEach((mood, r) =>
    ids.forEach((id, i) => {
      const c = i % Math.ceil(ids.length / 2)
      const half = Math.floor(i / Math.ceil(ids.length / 2))
      blit(img, scaleUp(face(id, mood), 2), g + c * w2, top + (r * 2 + half) * w2)
    }),
  )
  write(out.replace(/\.png$/, '-small.png'), img)
}

// Seasonal dress: one row per character whose look changes with the season, one column per
// season, idle.
if (flag('seasons')) {
  const plain = (id: PortraitId) => portrait(id, 'idle', 'plain').data.join(',')
  const dressed = ids.filter((id) => SEASONS.some((s) => portrait(id, 'idle', s).data.join(',') !== plain(id)))
  const img = createImage(GAP + SEASONS.length * CELL, GAP + Math.max(1, dressed.length) * CELL)
  fillRect(img, 0, 0, img.w, img.h, BG)
  dressed.forEach((id, r) => SEASONS.forEach((s, c) => blit(img, portrait(id, 'idle', s), GAP + c * CELL, GAP + r * CELL)))
  write(out.replace(/\.png$/, '-seasons.png'), scaleUp(img, scale))
}
