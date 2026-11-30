/**
 * Renders player avatar preview sheets into art-preview/ (git-ignored), scaled up 5x:
 * - avatars.png: one row per hair style, one column per accessory (all seven) plus two more mixes,
 *   with skin, hair color, outfit and drink varied; then every drink in a row; then every mood
 *   (MOODS) for four looks; then a few opponents for comparison.
 * - avatars-random.png (with --random): a grid of seeded random looks, each in a random mood.
 * Usage: npx tsx scripts/render-avatars.ts [--scale 5] [--out art-preview/avatars.png] [--random 48]
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import {
  ACCESSORIES,
  DRINKS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  SKIN_TONES,
  avatar,
  randomAvatar,
  type AvatarSpec,
} from '../src/art/avatar'
import { blit, createImage, fillRect, scaleUp, type PixelImage } from '../src/art/pixels'
import { encodePng } from '../src/art/png'
import { MOODS, portrait, type CharacterId } from '../src/art/portraits'

function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : fallback
}

const scale = Number(arg('scale', '5'))
const out = arg('out', 'art-preview/avatars.png')
const randomCount = Number(arg('random', process.argv.includes('--random') ? '48' : '0'))

const SIZE = 40
const GAP = 4
const CELL = SIZE + GAP
const COLS = 9
const BG = 0x5d8a80
const at = <T>(list: readonly T[], i: number) => list[((i % list.length) + list.length) % list.length]

function write(path: string, img: PixelImage): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, encodePng(scaleUp(img, scale)))
  console.log(`Wrote ${path} (${img.w * scale}x${img.h * scale})`)
}

function specFor(row: number, col: number): AvatarSpec {
  return {
    hairStyle: HAIR_STYLES[row].id,
    accessory: at(ACCESSORIES, col).id,
    skin: at(SKIN_TONES, row + col).id,
    hairColor: at(HAIR_COLORS, row * 3 + col).id,
    outfit: at(OUTFIT_COLORS, row * 2 + col * 3).id,
    drink: at(DRINKS, row + col * 5).id,
  }
}

const MOOD_LOOKS: AvatarSpec[] = [
  { skin: 'tan', hairStyle: 'bob', hairColor: 'darkBrown', outfit: 'coral', accessory: 'earrings', drink: 'mojito' },
  { skin: 'light', hairStyle: 'short', hairColor: 'gray', outfit: 'navy', accessory: 'glasses', drink: 'coffee' },
  { skin: 'deep', hairStyle: 'curly', hairColor: 'black', outfit: 'mint', accessory: 'sunglasses', drink: 'wine' },
  { skin: 'porcelain', hairStyle: 'ponytail', hairColor: 'auburn', outfit: 'plum', accessory: 'sunHat', drink: 'lemonade' },
]
const REFERENCE: CharacterId[] = ['gary', 'lin', 'rhonda', 'pearl', 'pip']

const drinkRow = HAIR_STYLES.length
const moodRow = drinkRow + 1
const refRow = moodRow + MOOD_LOOKS.length
const sheet = createImage(GAP + COLS * CELL, GAP + (refRow + 1) * CELL)
fillRect(sheet, 0, 0, sheet.w, sheet.h, BG)
const put = (img: PixelImage, c: number, r: number) => blit(sheet, img, GAP + c * CELL, GAP + r * CELL)

// Seven columns cover every accessory; the last two repeat the mix with other colors.
HAIR_STYLES.forEach((_style, r) => {
  for (let c = 0; c < COLS; c++) put(avatar(specFor(r, c)), c, r)
})
// Every drink, held in the hand.
DRINKS.forEach((d, c) => put(avatar({ ...MOOD_LOOKS[0], accessory: 'none', drink: d.id }), c, drinkRow))
// Every mood, one row per look (eight moods fit in the nine columns).
MOOD_LOOKS.forEach((spec, r) => MOODS.forEach((mood, c) => put(avatar(spec, mood), c, moodRow + r)))
// The opponents, for side-by-side comparison.
REFERENCE.forEach((id, c) => put(portrait(id), c, refRow))
write(out, sheet)

// Random looks, each in a random mood (seeded, so the sheet repeats).
if (randomCount > 0) {
  let a = 2026
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const cols = 8
  const grid = createImage(GAP + cols * CELL, GAP + Math.ceil(randomCount / cols) * CELL)
  fillRect(grid, 0, 0, grid.w, grid.h, BG)
  for (let i = 0; i < randomCount; i++) {
    const spec = randomAvatar(rand)
    const mood = MOODS[Math.floor(rand() * MOODS.length)]
    blit(grid, avatar(spec, mood), GAP + (i % cols) * CELL, GAP + Math.floor(i / cols) * CELL)
  }
  write(out.replace(/\.png$/, '-random.png'), grid)
}
