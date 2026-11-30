import { Texture } from 'pixi.js'
import type { Kind } from '../engine/tiles'
import { scaleUp, toCanvas, type PixelImage } from './pixels'
import { faceVariant, tileBack, tileBackCovered, tileBackGlow, tileFace, tileGlow } from './tileArt'
import { CLASSIC, type TileSet } from './tileSets'

/** The tile set in use (the table sets it for each game: the player's pick, or the venue's). */
let activeSet: TileSet = CLASSIC

const faceTextures = new Map<string, Texture>()
const backTextures = new Map<string, Texture>()
const glowTextures = new Map<string, Texture | null>()
const dataUrls = new Map<string, string>()

export function setActiveTileSet(set: TileSet) {
  activeSet = set
}

export function activeTileSet(): TileSet {
  return activeSet
}

/** A data URL of a set's tile back, for previews. */
export function backDataUrl(set: TileSet, scale = 2): string {
  const key = `${set.id}:back:${scale}`
  let url = dataUrls.get(key)
  if (!url) {
    url = toCanvas(scaleUp(tileBack(set), scale)).toDataURL()
    dataUrls.set(key, url)
  }
  return url
}

/** A crisp texture of a pixel image, kept in `cache` under `key`. */
function textureOf(cache: Map<string, Texture>, key: string, img: () => PixelImage): Texture {
  let t = cache.get(key)
  if (!t) {
    t = Texture.from(toCanvas(img()))
    t.source.scaleMode = 'nearest'
    cache.set(key, t)
  }
  return t
}

/** A face-up tile; `copy` (copyOf the tile id) picks the picture on sets whose flowers vary. */
export function faceTexture(kind: Kind, copy = 0): Texture {
  const v = faceVariant(kind, activeSet, copy)
  return textureOf(faceTextures, `${activeSet.id}:${kind}${v ? `#${v}` : ''}`, () => tileFace(kind, activeSet, v))
}

/** A face-down tile; `covered` for a side-wall stack under the next one (see tileBackCovered). */
export function backTexture(covered = false): Texture {
  const key = covered ? `${activeSet.id}:covered` : activeSet.id
  return textureOf(backTextures, key, () => (covered ? tileBackCovered(activeSet) : tileBack(activeSet)))
}

/** A cached glow texture, or null (cached too) when the active set doesn't glow. */
function glowTextureOf(key: string, img: () => PixelImage | null): Texture | null {
  if (!glowTextures.has(key)) {
    const pixels = img()
    const t = pixels ? Texture.from(toCanvas(pixels)) : null
    if (t) t.source.scaleMode = 'nearest'
    glowTextures.set(key, t)
  }
  return glowTextures.get(key)!
}

/**
 * The glow layer over a face-up tile, for sets whose lines glow (TileSet.glow), or null. The table
 * pulses it: see "Glow" in tileArt.ts for how it's laid over the tile, blended and breathed.
 */
export function glowTexture(kind: Kind, copy = 0): Texture | null {
  const v = faceVariant(kind, activeSet, copy)
  return glowTextureOf(`${activeSet.id}:${kind}${v ? `#${v}` : ''}`, () => tileGlow(kind, activeSet, v))
}

/** The glow layer over a face-down tile (`covered` as in backTexture), or null. */
export function backGlowTexture(covered = false): Texture | null {
  return glowTextureOf(`${activeSet.id}:${covered ? 'back-covered' : 'back'}`, () => tileBackGlow(activeSet, covered))
}

/** A PNG data URL of a tile face for React overlays, pre-scaled so CSS needn't smooth it. */
export function faceDataUrl(kind: Kind, scale = 2, set: TileSet = activeSet, copy = 0): string {
  const v = faceVariant(kind, set, copy)
  const key = `${set.id}:${kind}${v ? `#${v}` : ''}:${scale}`
  let url = dataUrls.get(key)
  if (!url) {
    url = toCanvas(scaleUp(tileFace(kind, set, v), scale)).toDataURL()
    dataUrls.set(key, url)
  }
  return url
}
