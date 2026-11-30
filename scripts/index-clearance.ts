/**
 * Lists every face whose picture reaches into the corner index's clear corner (INDEX_CLEAR: the
 * 4x5 number plus two pixels of bare face round it), per set, with how many pixels intrude and how
 * much room the picture has to move down (dn) or right (rt). With --render, also draws those faces
 * at 4x with the intruding pixels in magenta.
 * Usage: npx tsx scripts/index-clearance.ts [ids, comma-separated] [--render art-preview/clear.png]
 */
import { writeFileSync } from 'node:fs'
import { blit, createImage, fillRect, scaleUp, setPixel, type PixelImage } from '../src/art/pixels'
import { encodePng } from '../src/art/png'
import { indexPlacement, pictureLayer, tileFace } from '../src/art/tileArt'
import { TILE_SETS } from '../src/art/tileSets'
import { KINDS } from '../src/engine/tiles'

const args = process.argv.slice(2)
const renderAt = args.indexOf('--render')
const out = renderAt >= 0 ? (args[renderAt + 1] ?? 'art-preview/clear.png') : null
const ids = args.find((a, i) => !a.startsWith('--') && (renderAt < 0 || i !== renderAt + 1))?.split(',')
const sets = ids ? TILE_SETS.filter((s) => ids.includes(s.id)) : TILE_SETS

const opaque = (img: PixelImage, x: number, y: number) => img.data[(y * img.w + x) * 4 + 3] > 0
let total = 0
const rows: PixelImage[][] = []
for (const set of sets) {
  const notes: string[] = []
  const tiles: PixelImage[] = []
  for (const kind of KINDS) {
    const place = indexPlacement(kind, set)
    if (!place) continue
    const { x0, y0, x1, y1 } = place.clear
    const copies = kind === 'F' ? (set.flowerVariants ?? 1) : 1
    for (let copy = 0; copy < copies; copy++) {
      const pic = pictureLayer(kind, set, copy)
      let hits = 0
      let maxX = -1
      let maxY = -1
      for (let y = 0; y < pic.h; y++)
        for (let x = 0; x < pic.w; x++)
          if (opaque(pic, x, y)) {
            if (x >= x0 && x <= x1 && y >= y0 && y <= y1) hits++
            maxX = Math.max(maxX, x)
            maxY = Math.max(maxY, y)
          }
      if (!hits) continue
      total++
      notes.push(`${kind}${copies > 1 ? `#${copy}` : ''}(${hits}, dn${25 - maxY}, rt${21 - maxX})`)
      if (out) {
        const t = createImage(24, 32)
        blit(t, tileFace(kind, set, copy), 0, 0)
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (opaque(pic, x, y)) setPixel(t, x, y, 0xff00ff)
        tiles.push(t)
      }
    }
  }
  console.log(`${set.id.padEnd(16)} ${String(notes.length).padStart(2)} ${notes.join(' ')}`)
  if (tiles.length) rows.push(tiles)
}
console.log(`${total} faces reach into the clear corner`)
if (out && rows.length) {
  const cols = Math.max(...rows.map((r) => r.length))
  const sheet = createImage(cols * 26 + 2, rows.length * 34 + 2)
  fillRect(sheet, 0, 0, sheet.w, sheet.h, 0xf4f1ea)
  rows.forEach((r, ri) => r.forEach((t, ti) => blit(sheet, t, 2 + ti * 26, 2 + ri * 34)))
  writeFileSync(out, encodePng(scaleUp(sheet, 4)))
  console.log(`Wrote ${out}`)
}
