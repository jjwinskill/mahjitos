/**
 * Renders a contact sheet per tile set: every face at 2x (as on your rack) and the back, then the
 * set in play at 1x on each venue's table (a corner of the real layout: an opponent's face-down
 * rack, their exposure, the wall and the discards), shown 2x the way a Retina screen shows it.
 * Writes art-preview/sets/<id>.png, and the whole table per venue with --table.
 * Usage: npx tsx scripts/render-tiles.ts [--set classic|all] [--table] [--out art-preview/sets]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { blit, createImage, fillRect, scaleUp, type PixelImage } from '../src/art/pixels'
import { encodePng } from '../src/art/png'
import { tileBack, tileBackCovered, tileFace, TILE_ART_H, TILE_ART_W } from '../src/art/tileArt'
import { TILE_SETS, type TileSet } from '../src/art/tileSets'
import { HATCH_CENTER, HATCH_SIZE, VENUES, venueAmbient, venueBackdrop, venueHatch, venueTable, type VenueId } from '../src/art/venues'
import { KINDS, type Kind } from '../src/engine/tiles'
import type { Seat } from '../src/engine/seats'
import {
  DISCARDS,
  HUMAN_EXPOSURES,
  OPPONENT_EXPOSURES,
  OPPONENT_RACKS,
  RACK,
  TILE_H,
  TILE_W,
  wallTiles,
} from '../src/table/layout'

/** Lays `src` over `dst` at (x, y) with alpha blending, the way the stage composites layers. */
export function layer(dst: PixelImage, src: PixelImage, x = 0, y = 0): void {
  for (let sy = 0; sy < src.h; sy++)
    for (let sx = 0; sx < src.w; sx++) {
      const dx = x + sx
      const dy = y + sy
      if (dx < 0 || dy < 0 || dx >= dst.w || dy >= dst.h) continue
      const si = (sy * src.w + sx) * 4
      const a = src.data[si + 3] / 255
      if (!a) continue
      const di = (dy * dst.w + dx) * 4
      const da = dst.data[di + 3] / 255
      const oa = a + da * (1 - a)
      for (let c = 0; c < 3; c++) dst.data[di + c] = Math.round((src.data[si + c] * a + dst.data[di + c] * da * (1 - a)) / oa)
      dst.data[di + 3] = Math.round(oa * 255)
    }
}

/** The image turned a quarter turn clockwise (or counter-clockwise with `ccw`). */
export function quarterTurn(img: PixelImage, ccw = false): PixelImage {
  const out = createImage(img.h, img.w)
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const [nx, ny] = ccw ? [y, img.w - 1 - x] : [img.h - 1 - y, x]
      const si = (y * img.w + x) * 4
      const di = (ny * out.w + nx) * 4
      for (let c = 0; c < 4; c++) out.data[di + c] = img.data[si + c]
    }
  return out
}

export function crop(img: PixelImage, x: number, y: number, w: number, h: number): PixelImage {
  const out = createImage(w, h)
  for (let yy = 0; yy < h; yy++)
    for (let xx = 0; xx < w; xx++) {
      const si = ((y + yy) * img.w + (x + xx)) * 4
      const di = (yy * w + xx) * 4
      for (let c = 0; c < 4; c++) out.data[di + c] = img.data[si + c]
    }
  return out
}

/** Places a sprite by its center, turned like Pixi's `rotation` (only quarter turns are used). */
function place(dst: PixelImage, img: PixelImage, cx: number, cy: number, rotation = 0, scale = 1): void {
  let t = scale === 1 ? img : scaleUp(img, scale)
  if (rotation > 0.1) t = quarterTurn(t)
  else if (rotation < -0.1) t = quarterTurn(t, true)
  blit(dst, t, Math.round(cx - t.w / 2), Math.round(cy - t.h / 2))
}

/** A fixed mid-game hand of tiles to show, so every set is judged on the same table. */
const DISCARD_KINDS: Kind[] = [
  'b3', 'N', 'c7', 'd2', 'DG', 'F', 'b9', 'd6', 'S', 'c1', 'DW', 'b5', 'd9', 'c4', 'E', 'b1', 'DR', 'd1', 'c9', 'W',
  'b7', 'd4', 'c2', 'J', 'b2', 'd8', 'c6', 'F', 'd5', 'c3', 'b6', 'N',
]
const EXPOSURES: Record<1 | 2 | 3, Kind[][]> = {
  2: [['c5', 'c5', 'J'], ['F', 'F', 'F', 'F']],
  1: [['DR', 'DR', 'DR'], ['b4', 'J', 'b4', 'b4']],
  3: [['N', 'N', 'N'], ['d7', 'd7', 'J']],
}
const HUMAN_EXPOSED: Kind[][] = [['DG', 'DG', 'J']]
const HUMAN_RACK: Kind[] = ['b1', 'b2', 'b3', 'c4', 'c5', 'c6', 'd7', 'd8', 'd9', 'E', 'DR', 'DW', 'F', 'J']

const tables = new Map<VenueId, PixelImage>()

/** The venue with no tiles yet, at stage size (a fresh copy). */
function emptyTable(venue: VenueId): PixelImage {
  let t = tables.get(venue)
  if (!t) {
    const room = venueBackdrop(venue)
    layer(room, venueAmbient(venue, 0))
    layer(room, venueTable(venue))
    layer(room, venueHatch(venue, 0), HATCH_CENTER.x - HATCH_SIZE / 2, HATCH_CENTER.y - HATCH_SIZE / 2)
    tables.set(venue, (t = scaleUp(room, 4)))
  }
  return { w: t.w, h: t.h, data: new Uint8ClampedArray(t.data) }
}

/** The 1280x720 stage at one moment of play, laid out as the game lays it out. */
export function tableScene(set: TileSet, venue: VenueId, wallGone = 46): PixelImage {
  const stage = emptyTable(venue)
  const back = tileBack(set)
  const face = (k: Kind) => tileFace(k, set)

  // Walls, served clockwise from East (seat 0 here), as the table draws them.
  const covered = tileBackCovered(set)
  for (const t of wallTiles(0 as Seat, wallGone)) place(stage, t.covered ? covered : back, t.x, t.y, t.rotation)
  // Discards.
  DISCARD_KINDS.forEach((k, i) => {
    const x = DISCARDS.x + (i % DISCARDS.cols) * DISCARDS.step + TILE_W / 2
    const y = DISCARDS.y + Math.floor(i / DISCARDS.cols) * DISCARDS.rowStep + TILE_H / 2
    place(stage, face(k), x, y)
  })
  // Opponents' face-down racks.
  for (const seat of [1, 2, 3] as const) {
    const r = OPPONENT_RACKS[seat]
    const count = 13 - EXPOSURES[seat].flat().length
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * (r.dx || r.dy)
      const x = r.dx ? 640 + offset : r.x
      const y = r.dy ? 340 + offset : r.y + TILE_H / 2
      place(stage, back, x, y, r.rotation)
    }
  }
  // Opponents' exposures, upright.
  const step = 25
  const gap = 10
  for (const seat of [1, 2, 3] as const) {
    const layout = OPPONENT_EXPOSURES[seat]
    const groups = EXPOSURES[seat]
    if (layout.rowStep === 0) {
      const total = groups.reduce((w, g) => w + g.length * step + gap, -gap)
      let x = layout.x - total / 2
      for (const g of groups) {
        g.forEach((k, ti) => place(stage, face(k), x + ti * step + TILE_W / 2, layout.y + TILE_H / 2))
        x += g.length * step + gap
      }
    } else
      groups.forEach((g, gi) => {
        const x0 = layout.align === 'left' ? layout.x : layout.x - g.length * step
        g.forEach((k, ti) => place(stage, face(k), x0 + ti * step + TILE_W / 2, layout.y + gi * layout.rowStep + TILE_H / 2))
      })
  }
  // Your exposure and your rack at 2x.
  let hx = HUMAN_EXPOSURES.x
  for (const g of HUMAN_EXPOSED) {
    g.forEach((k, ti) => place(stage, face(k), hx + ti * HUMAN_EXPOSURES.step + TILE_W / 2, HUMAN_EXPOSURES.y + TILE_H / 2))
    hx += g.length * HUMAN_EXPOSURES.step + HUMAN_EXPOSURES.groupGap
  }
  const W2 = TILE_W * RACK.scale
  const H2 = TILE_H * RACK.scale
  const left = RACK.centerX - (HUMAN_RACK.length * RACK.step) / 2
  HUMAN_RACK.forEach((k, i) => place(stage, face(k), left + i * RACK.step + W2 / 2, RACK.y + H2 / 2, 0, RACK.scale))
  return stage
}

/** The corner of the table that shows a set best at 1x: a rack, an exposure, the wall, discards. */
export const PLAY_CROP = { x: 400, y: 0, w: 500, h: 222 } as const

function contactSheet(set: TileSet): PixelImage {
  const GAP = 6
  const T2W = TILE_ART_W * 2
  const T2H = TILE_ART_H * 2
  const rows: PixelImage[][] = [
    KINDS.filter((k) => k[0] === 'b' || k[0] === 'c').map((k) => tileFace(k, set)),
    [...KINDS.filter((k) => k[0] === 'd'), 'N', 'E', 'W', 'S', 'DR', 'DG', 'DW', 'F', 'J'].map((k) => tileFace(k, set)),
  ]
  rows[1].push(tileBack(set))
  const cropScale = 2
  const cropW = PLAY_CROP.w * cropScale
  const cropH = PLAY_CROP.h * cropScale
  const w = Math.max(GAP + 19 * (T2W + GAP), cropW + 2 * GAP)
  const facesH = GAP + rows.length * (T2H + GAP)
  const sheet = createImage(w, facesH + VENUES.length * (cropH + GAP) + GAP)
  fillRect(sheet, 0, 0, sheet.w, sheet.h, 0x30343a)
  rows.forEach((row, r) =>
    row.forEach((tile, c) => blit(sheet, scaleUp(tile, 2), GAP + c * (T2W + GAP), GAP + r * (T2H + GAP))),
  )
  VENUES.forEach((v, i) => {
    const scene = crop(tableScene(set, v.id), PLAY_CROP.x, PLAY_CROP.y, PLAY_CROP.w, PLAY_CROP.h)
    blit(sheet, scaleUp(scene, cropScale), GAP, facesH + i * (cropH + GAP))
  })
  return sheet
}

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const which = arg('set', 'all')
  const sets = which === 'all' ? TILE_SETS : which.split(',').map((id) => TILE_SETS.find((s) => s.id === id) ?? fail(id))
  const out = arg('out', 'art-preview/sets')
  mkdirSync(out, { recursive: true })
  for (const set of sets) {
    const file = join(out, `${set.id}.png`)
    writeFileSync(file, encodePng(contactSheet(set)))
    console.log(`Wrote ${file}`)
    if (process.argv.includes('--table'))
      for (const v of VENUES) {
        const tf = join(out, `${set.id}-table-${v.id}.png`)
        writeFileSync(tf, encodePng(tableScene(set, v.id)))
        console.log(`Wrote ${tf}`)
      }
  }
}

function fail(id: string): never {
  throw new Error(`Unknown set ${id}; known: ${TILE_SETS.map((s) => s.id).join(', ')}`)
}
