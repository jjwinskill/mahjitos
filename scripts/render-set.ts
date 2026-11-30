/**
 * Renders one set's 42 kinds plus its back in a 9-wide grid, big, for close work on its art.
 * Usage: npx tsx scripts/render-set.ts [set id, default classic] [out.png] [scale, default 6]
 */
import { writeFileSync } from 'node:fs'
import { blit, createImage, fillRect, scaleUp } from '../src/art/pixels'
import { encodePng } from '../src/art/png'
import { tileBack, tileFace } from '../src/art/tileArt'
import { tileSetById } from '../src/art/tileSets'
import { KINDS } from '../src/engine/tiles'

const id = process.argv[2] ?? 'classic'
const out = process.argv[3] ?? 'art-preview/set.png'
const scale = Number(process.argv[4] ?? 6)
const set = tileSetById(id) ?? fail(id)
const tiles = [...KINDS.map((k) => tileFace(k, set)), tileBack(set)]
const cols = 9
const rows = Math.ceil(tiles.length / cols)
const sheet = createImage(cols * 26 + 2, rows * 34 + 2)
fillRect(sheet, 0, 0, sheet.w, sheet.h, 0xf4f1ea)
tiles.forEach((t, i) => blit(sheet, t, 2 + (i % cols) * 26, 2 + Math.floor(i / cols) * 34))
writeFileSync(out, encodePng(scaleUp(sheet, scale)))
console.log(`Wrote ${out}`)

function fail(id: string): never {
  throw new Error(`Unknown set ${id}; the family's own tiles need private/ (see README.md, "Builds")`)
}
