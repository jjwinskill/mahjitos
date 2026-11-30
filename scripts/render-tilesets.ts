/**
 * Renders every tile set side by side to judge variety: one row per set with its name, then the
 * joker, flower, back, both dragons and Soap at 2x (as on your rack), then the set in play at 1x
 * on each venue's table (a corner of the wall, the discards and an exposure), shown 2x.
 * Usage: npx tsx scripts/render-tilesets.ts [--out art-preview/tilesets.png] [--only pip,gold]
 *        [--kinds J,F,DR|all]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { blit, createImage, fillRect, scaleUp, stamp, type PixelImage, type Rgb } from '../src/art/pixels'
import { encodePng } from '../src/art/png'
import { tileBack, tileFace, TILE_ART_H, TILE_ART_W } from '../src/art/tileArt'
import { TILE_SETS } from '../src/art/tileSets'
import { VENUES } from '../src/art/venues'
import { KINDS } from '../src/engine/tiles'
import { crop, tableScene } from './render-tiles'

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}

const out = arg('out', 'art-preview/tilesets.png')
const only = arg('only', '')
const kindsArg = arg('kinds', 'J,F,DR,DG,DW')
const kinds = kindsArg === 'all' ? [...KINDS] : kindsArg.split(',')
const sets = only ? only.split(',').map((id) => TILE_SETS.find((s) => s.id === id) ?? fail(id)) : TILE_SETS

function fail(id: string): never {
  throw new Error(`Unknown set ${id}; known: ${TILE_SETS.map((s) => s.id).join(', ')}`)
}

/** A 3x5 pixel font for the labels. */
const LABEL_FONT: Record<string, readonly string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#.#', '###', '###', '#.#', '#.#'],
  N: ['##.', '#.#', '#.#', '#.#', '#.#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '##.', '.##'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  W: ['#.#', '#.#', '###', '###', '#.#'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
  '0': ['.#.', '#.#', '#.#', '#.#', '.#.'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '3': ['##.', '..#', '.#.', '..#', '##.'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '9': ['.#.', '#.#', '.##', '..#', '##.'],
  '-': ['...', '...', '###', '...', '...'],
  "'": ['.#.', '.#.', '...', '...', '...'],
  '.': ['...', '...', '...', '...', '.#.'],
  ' ': ['...', '...', '...', '...', '...'],
}

function label(img: PixelImage, x: number, y: number, text: string, color: Rgb): void {
  ;[...text.toUpperCase()].forEach((ch, i) => stamp(img, x + i * 4, y, LABEL_FONT[ch] ?? LABEL_FONT[' '], { '#': color }))
}

/** A corner of the table at 1x: the left end of the top wall. */
const MAT_CROP = { x: 408, y: 94, w: 100, h: 46 } as const

const GAP = 6
const T2W = TILE_ART_W * 2
const T2H = TILE_ART_H * 2
const LABEL_W = 2 * 4 * Math.max(...sets.map((s) => s.name.length)) + GAP
const tileCols = kinds.length + 1
const ROW_H = Math.max(T2H, MAT_CROP.h * 2) + GAP
const width = GAP + LABEL_W + tileCols * (T2W + GAP) + VENUES.length * (MAT_CROP.w * 2 + GAP)
const sheet = createImage(width, GAP + sets.length * ROW_H)
fillRect(sheet, 0, 0, sheet.w, sheet.h, 0x30343a)

sets.forEach((set, r) => {
  const y = GAP + r * ROW_H
  if (r % 2 === 1) fillRect(sheet, 0, y - GAP / 2, sheet.w, ROW_H, 0x3a3f46)
  const name = createImage(LABEL_W, 8)
  label(name, 0, 1, set.name, 0xfdf6e3)
  blit(sheet, scaleUp(name, 2), GAP, y + 20)
  let x = GAP + LABEL_W
  for (const k of kinds) {
    blit(sheet, scaleUp(tileFace(k, set), 2), x, y)
    x += T2W + GAP
  }
  blit(sheet, scaleUp(tileBack(set), 2), x, y)
  x += T2W + GAP
  for (const v of VENUES) {
    blit(sheet, scaleUp(crop(tableScene(set, v.id), MAT_CROP.x, MAT_CROP.y, MAT_CROP.w, MAT_CROP.h), 2), x, y)
    x += MAT_CROP.w * 2 + GAP
  }
})

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, encodePng(sheet))
console.log(`Wrote ${out} (${sheet.w}x${sheet.h})`)
