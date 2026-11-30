/**
 * Renders the art for the public README into publish/media/: a sampler of tile sets, every set's
 * joker, and character portraits. Screenshots of the game itself are taken from the website build
 * separately and saved there too.
 * Usage: npx tsx scripts/readme-art.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { blit, createImage, fillRect, scaleUp, type PixelImage } from '../src/art/pixels'
import { encodePng } from '../src/art/png'
import { portrait } from '../src/art/portraits'
import { tileFace, TILE_ART_H, TILE_ART_W } from '../src/art/tileArt'
import { TILE_SETS, tileSetById } from '../src/art/tileSets'
import type { CharacterId } from '../src/cast/cast'

const OUT = join(import.meta.dirname, '..', 'publish', 'media')
mkdirSync(OUT, { recursive: true })
const BG = 0x1d2b33
const GAP = 3

function sheet(cols: number, rows: number): PixelImage {
  const img = createImage(GAP + cols * (TILE_ART_W + GAP), GAP + rows * (TILE_ART_H + GAP))
  fillRect(img, 0, 0, img.w, img.h, BG)
  return img
}

function save(name: string, img: PixelImage, scale: number): void {
  writeFileSync(join(OUT, name), encodePng(scaleUp(img, scale)))
  console.log(`Wrote publish/media/${name}`)
}

// Six sets, one row each: a 1 Bam, a Crak, a Dot, a wind, the three dragons, a flower and the joker.
const SAMPLER_SETS = ['classic', 'neon', 'orbit', 'mahjitos', 'troll', 'starry-night']
const SAMPLER_KINDS = ['b1', 'c5', 'd5', 'N', 'DR', 'DG', 'DW', 'F', 'J']
const sampler = sheet(SAMPLER_KINDS.length, SAMPLER_SETS.length)
SAMPLER_SETS.forEach((id, r) =>
  SAMPLER_KINDS.forEach((k, c) => blit(sampler, tileFace(k, tileSetById(id)!), GAP + c * (TILE_ART_W + GAP), GAP + r * (TILE_ART_H + GAP))),
)
save('tile-sets.png', sampler, 3)

// Every built-in set's joker (a family's own sets aren't built in, so they're left out).
const sets = TILE_SETS.filter((s) => !s.ownGlyphs)
const cols = Math.ceil(sets.length / 2)
const jokers = sheet(cols, 2)
sets.forEach((s, i) => blit(jokers, tileFace('J', s), GAP + (i % cols) * (TILE_ART_W + GAP), GAP + Math.floor(i / cols) * (TILE_ART_H + GAP)))
save('jokers.png', jokers, 3)

// Portraits for the README, happy, on transparent ground.
const FACES: CharacterId[] = ['gary', 'lin', 'biscuit', 'pip', 'pearl', 'troll', 'hoot', 'rhonda', 'kapow', 'cloudy', 'archie', 'shell', 'web', 'bubbles', 'jimothy', 'bigfoot']
for (const id of FACES) save(`face-${id}.png`, portrait(id, 'happy'), 3)
