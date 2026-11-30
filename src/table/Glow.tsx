import { useTick } from '@pixi/react'
import type { Sprite, Texture } from 'pixi.js'
import { useLayoutEffect, useRef } from 'react'
import { activeTileSet } from '../art/textures'
import { glowAlpha } from '../art/tileArt'

/**
 * The slow glow pulse of Neon and Orbit at the table (docs/plan-qol.md, Q10; "Glow" in tileArt.ts).
 * Every glow sprite registers here with the alpha its tile is drawn at, and one shared ticker
 * (GlowPulse, mounted once in TableScene) sets them all each frame, so the whole table breathes
 * together without re-rendering any React component. The textures are cached in textures.ts.
 */
const sprites = new Map<Sprite, number>()

/** The pulse right now (0.2 to 0.8, or 0.5 with the still background), as the last frame set it. */
let pulse = 0.5

/** The one ticker for every glow sprite on the table. Renders nothing. */
export function GlowPulse({ still }: { still: boolean }) {
  useTick(() => {
    if (sprites.size === 0) return
    pulse = glowAlpha(performance.now(), still)
    for (const [s, base] of sprites) s.alpha = pulse * base
  })
  return null
}

interface GlowProps {
  texture: Texture
  x: number
  y: number
  scale?: number
  rotation?: number
  tint?: number
  /** The alpha the tile under it is drawn at (a fading tile fades its glow too). */
  alpha?: number
  zIndex?: number
}

/**
 * One tile's glow layer, laid right over the tile with the same position, scale and rotation (the
 * layer is the tile's size), blended as the active set asks. It never takes a click.
 */
export function TileGlow({ texture, x, y, scale = 1, rotation = 0, tint = 0xffffff, alpha = 1, zIndex }: GlowProps) {
  const ref = useRef<Sprite>(null)
  useLayoutEffect(() => {
    const s = ref.current
    if (!s) return
    sprites.set(s, alpha)
    return () => {
      sprites.delete(s)
    }
  }, [alpha])
  return (
    <pixiSprite
      ref={ref}
      texture={texture}
      x={x}
      y={y}
      anchor={0.5}
      scale={scale}
      rotation={rotation}
      tint={tint}
      alpha={pulse * alpha}
      zIndex={zIndex}
      blendMode={activeTileSet().glow?.blend ?? 'normal'}
      eventMode="none"
    />
  )
}
