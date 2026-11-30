import { faceDataUrl } from '../art/textures'
import type { TileSet } from '../art/tileSets'
import type { Kind } from '../engine/tiles'
import { tileName } from '../engine/tiles'

/** A tile face as a DOM image (for overlays), at an integer pixel scale; `copy` as in faceTexture. */
export function TileImg({ kind, scale = 1, title, set, copy = 0 }: { kind: Kind; scale?: number; title?: string; set?: TileSet; copy?: number }) {
  return (
    <img
      className="tile-img"
      src={faceDataUrl(kind, Math.max(1, Math.round(scale)), set, copy)}
      width={24 * scale}
      height={32 * scale}
      alt={tileName(kind)}
      title={title ?? tileName(kind)}
      draggable={false}
    />
  )
}
