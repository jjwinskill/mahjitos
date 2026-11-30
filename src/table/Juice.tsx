import { useTick } from '@pixi/react'
import { Texture } from 'pixi.js'
import { useMemo, useRef, useState } from 'react'
import { limeWedge, mintLeaf, mojitoGlass } from '../art/props'
import { toCanvas } from '../art/pixels'
import type { Seat } from '../engine/seats'

function tex(img: ReturnType<typeof mintLeaf>): Texture {
  const t = Texture.from(toCanvas(img))
  t.source.scaleMode = 'nearest'
  return t
}

let textures: { leaf: Texture; lime: Texture; glass: Texture; nojito: Texture } | null = null
export function props() {
  if (!textures) textures = { leaf: tex(mintLeaf()), lime: tex(limeWedge()), glass: tex(mojitoGlass()), nojito: tex(mojitoGlass(true)) }
  return textures
}

/** Where each seat's win glasses stand on the table. */
const GLASS_SPOTS: Record<Seat, { x: number; y: number; dx: number; dy: number }> = {
  0: { x: 1000, y: 540, dx: 26, dy: 0 },
  1: { x: 1136, y: 120, dx: 0, dy: 34 },
  2: { x: 860, y: 112, dx: 26, dy: 0 },
  3: { x: 128, y: 470, dx: 0, dy: -34 },
}

/** Mojito glasses on the table: one per win this Game Night. */
export function WinGlasses({ wins, virgin }: { wins: number[]; virgin: (seat: Seat) => boolean }) {
  const t = props()
  const out = []
  for (const seat of [0, 1, 2, 3] as Seat[]) {
    const spot = GLASS_SPOTS[seat]
    for (let i = 0; i < Math.min(wins[seat], 8); i++)
      out.push(<pixiSprite key={`${seat}-${i}`} texture={virgin(seat) ? t.nojito : t.glass} x={spot.x + i * spot.dx} y={spot.y + i * spot.dy} scale={2} anchor={0.5} />)
  }
  return <pixiContainer>{out}</pixiContainer>
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  spin: number
  r: number
  lime: boolean
}

/** Mint leaves and lime wedges bursting out of the winner's seat. */
export function Celebration({ from }: { from: { x: number; y: number } }) {
  const t = props()
  const bits = useRef<Bit[]>(
    Array.from({ length: 46 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4
      const v = 6 + Math.random() * 9
      return { x: from.x, y: from.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: (Math.random() - 0.5) * 0.4, r: 0, lime: i % 3 === 0 }
    }),
  )
  const [, setFrame] = useState(0)
  const age = useRef(0)
  useTick((ticker) => {
    const dt = Math.min(3, ticker.deltaTime)
    age.current += dt
    if (age.current > 160) return
    for (const b of bits.current) {
      b.vy += 0.32 * dt
      b.vx *= 0.99
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.r += b.spin * dt
    }
    setFrame((f) => f + 1)
  })
  if (age.current > 160) return null
  return (
    <pixiContainer alpha={Math.max(0, 1 - Math.max(0, age.current - 110) / 50)}>
      {bits.current.map((b, i) => (
        <pixiSprite key={i} texture={b.lime ? t.lime : t.leaf} x={b.x} y={b.y} rotation={b.r} scale={3} anchor={0.5} />
      ))}
    </pixiContainer>
  )
}

/** A short screen shake: returns an offset to apply to the scene while it lasts. */
export function useShake(trigger: string | null) {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const start = useRef(0)
  const last = useRef<string | null>(null)
  useTick(() => {
    if (trigger && trigger !== last.current) {
      last.current = trigger
      start.current = performance.now()
    }
    const t = (performance.now() - start.current) / 1000
    if (!last.current || t > 0.5) {
      if (offset.x || offset.y) setOffset({ x: 0, y: 0 })
      return
    }
    const k = (1 - t / 0.5) * 7
    setOffset({ x: Math.round((Math.random() - 0.5) * k), y: Math.round((Math.random() - 0.5) * k) })
  })
  return useMemo(() => offset, [offset])
}
