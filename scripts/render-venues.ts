/**
 * Renders a preview of each venue: backdrop, ambient frame 0, table, and the hatch half open,
 * scaled up 2x to art-preview/venue-<id>.png. Also writes the 8-frame ambient loop as a strip
 * (each frame over the backdrop, at 1x) to art-preview/venue-<id>-ambient.png.
 * Usage: npx tsx scripts/render-venues.ts [--scale 2] [--out art-preview] [--only home-game] [--open 0.5]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createImage, scaleUp, type PixelImage } from '../src/art/pixels'
import { encodePng } from '../src/art/png'
import {
  AMBIENT_FRAMES,
  HATCH_CENTER,
  HATCH_SIZE,
  VENUES,
  venueAmbient,
  venueBackdrop,
  venueHatch,
  venueTable,
  type VenueId,
} from '../src/art/venues'

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}

/** Lays `src` over `dst` at (x, y) with proper alpha blending, the way the stage composites layers. */
function layer(dst: PixelImage, src: PixelImage, x = 0, y = 0): void {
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

const scale = Number(arg('scale', '2'))
const outDir = arg('out', 'art-preview')
const open = Number(arg('open', '0.5'))
const only = arg('only', '')
const ids: VenueId[] = only ? (only.split(',') as VenueId[]) : VENUES.map((v) => v.id)
for (const id of ids) if (!VENUES.some((v) => v.id === id)) throw new Error(`Unknown venue ${id}; known: ${VENUES.map((v) => v.id).join(', ')}`)

mkdirSync(outDir, { recursive: true })
for (const id of ids) {
  const scene = venueBackdrop(id)
  layer(scene, venueAmbient(id, 0))
  layer(scene, venueTable(id))
  layer(scene, venueHatch(id, open), HATCH_CENTER.x - HATCH_SIZE / 2, HATCH_CENTER.y - HATCH_SIZE / 2)
  const file = join(outDir, `venue-${id}.png`)
  writeFileSync(file, encodePng(scaleUp(scene, scale)))
  console.log(`Wrote ${file} (${scene.w * scale}x${scene.h * scale})`)

  const GAP = 4
  const backdrop = venueBackdrop(id)
  const strip = createImage(AMBIENT_FRAMES * (backdrop.w + GAP) - GAP, backdrop.h)
  for (let f = 0; f < AMBIENT_FRAMES; f++) {
    const frame = venueBackdrop(id)
    layer(frame, venueAmbient(id, f))
    layer(strip, frame, f * (backdrop.w + GAP), 0)
  }
  const stripFile = join(outDir, `venue-${id}-ambient.png`)
  writeFileSync(stripFile, encodePng(strip))
  console.log(`Wrote ${stripFile} (${strip.w}x${strip.h})`)
}
