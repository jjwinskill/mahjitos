import { useTick } from '@pixi/react'
import type { Graphics } from 'pixi.js'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Small motion helpers for the table. Everything is time-based and re-renders only while
 * something is moving, so a still table costs nothing.
 */

export type { Point } from './layout'
import type { Point } from './layout'

/**
 * Eases a displayed point toward a target, so tiles slide to new places instead of snapping.
 * `from` is where it appears the first time (defaults to the target). `ms` is the time
 * constant: about two thirds of the way there after `ms` milliseconds.
 */
export function useGlide(tx: number, ty: number, from?: Point, ms = 70): Point {
  const pos = useRef<Point>(from ? { ...from } : { x: tx, y: ty })
  const [, force] = useState(0)
  useTick((t) => {
    const p = pos.current
    const dx = tx - p.x
    const dy = ty - p.y
    if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
      if (dx !== 0 || dy !== 0) {
        p.x = tx
        p.y = ty
        force((n) => n + 1)
      }
      return
    }
    const k = 1 - Math.exp(-t.deltaMS / ms)
    p.x += dx * k
    p.y += dy * k
    force((n) => n + 1)
  })
  return pos.current
}

/**
 * The value from the previous committed render (on the first render, the value itself), so a
 * component can tell what just arrived without mutating anything while rendering.
 */
export function usePrevious<T>(value: T): T {
  const ref = useRef(value)
  useEffect(() => {
    ref.current = value
  })
  return ref.current
}

/** Progress from 0 to 1 over `ms` after an optional delay; stops re-rendering at 1. */
export function useTween(ms: number, delay = 0): number {
  const born = useRef(performance.now())
  const [p, setP] = useState(0)
  useTick(() => {
    if (p >= 1) return
    const next = Math.max(0, Math.min(1, (performance.now() - born.current - delay) / ms))
    if (next !== p) setP(next)
  })
  return p
}

export const easeOutCubic = (p: number) => 1 - (1 - p) ** 3
export const easeInOut = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2)
/** Overshoots a little, then settles: for landings and pops. */
export const easeOutBack = (p: number) => {
  const c = 1.7
  return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2
}

export interface Flight {
  x: number
  y: number
  rotation: number
  scale: number
  /** True once the tile has landed. */
  landed: boolean
  /** 0..1 for the short time after landing (for a pop or a puff), then 1. */
  after: number
}

/**
 * A thrown tile: flies from `from` to `to` on a low arc, spinning down to flat, then lands with
 * a small squash. Used for discards.
 */
export function useFlight(from: Point, to: Point, ms = 300, arc = 60, spin = 0.9): Flight {
  const p = useTween(ms + 240)
  const t = Math.min(1, (p * (ms + 240)) / ms)
  const after = Math.max(0, Math.min(1, (p * (ms + 240) - ms) / 240))
  const e = easeOutCubic(t)
  const x = from.x + (to.x - from.x) * e
  const y = from.y + (to.y - from.y) * e - arc * 4 * t * (1 - t)
  const rotation = spin * (1 - e)
  // In the air it's lifted toward you (bigger); on landing a quick squash and settle.
  const scale = t < 1 ? 1 + 0.35 * Math.sin(Math.PI * t) : 1 + 0.12 * Math.sin(Math.PI * after) * (1 - after)
  return { x, y, rotation, scale, landed: t >= 1, after }
}

/** A puff of felt dust where a tile lands: four little rings that drift out and fade. */
export function LandingPuff({ x, y, progress, color = 0xffffff }: { x: number; y: number; progress: number; color?: number }) {
  const draw = useCallback(
    (g: Graphics) => {
      g.clear()
      if (progress <= 0 || progress >= 1) return
      const r = 14 + progress * 16
      const a = 0.5 * (1 - progress)
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.4
        g.circle(x + Math.cos(ang) * r, y + Math.sin(ang) * r * 0.6 + 10, 2.5 * (1 - progress) + 1).fill({ color, alpha: a })
      }
    },
    [x, y, progress, color],
  )
  return <pixiGraphics draw={draw} />
}
