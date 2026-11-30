import { useTick } from '@pixi/react'
import { Texture, type Graphics } from 'pixi.js'
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import { portrait, seasonOn } from '../art/portraits'
import { toCanvas } from '../art/pixels'
import type { CharacterId } from '../cast/cast'
import { whenIdle } from './idle'
import { VenueBackdrop } from './Venue'
import { props } from './Juice'

const faces = new Map<string, Texture>()
/** A parading face, dressed for today's season (the Lenin statue's holiday wear). */
function face(id: CharacterId, mood: 'idle' | 'happy'): Texture {
  const season = seasonOn(new Date())
  const key = `${id}:${mood}:${season}`
  let t = faces.get(key)
  if (!t) {
    t = Texture.from(toCanvas(portrait(id, mood, season)))
    t.source.scaleMode = 'nearest'
    faces.set(key, t)
  }
  return t
}

/**
 * Builds every parading face, in both moods, while the browser is idle (during Press start and the
 * intro), so a face is never drawn in the middle of a stride the first time its owner walks on or smiles.
 */
function useWarmFaces(cast: CharacterId[]): void {
  const key = cast.join(',')
  useEffect(() => {
    const queue = cast.flatMap((id) => [{ id, mood: 'idle' as const }, { id, mood: 'happy' as const }])
    return whenIdle(() => {
      const next = queue.shift()
      if (next) face(next.id, next.mood)
      return queue.length > 0
    })
    // Keyed on the ids, so a new array with the same people starts no new pass.
  }, [key])
}

/** A clock in seconds that ticks while the scene is showing. */
function useClock(still: boolean): number {
  const born = useRef(performance.now())
  const [t, setT] = useState(0)
  useTick(() => {
    if (!still) setT((performance.now() - born.current) / 1000)
  })
  return t
}

/**
 * Behind the title and player screens: the Home Game room, dimmed; mint leaves and lime wedges
 * drifting down; a mojito on each side of the title; and the cast strolling past along the bottom.
 * `glasses` is false while the title intro's own mojitos drop in; when they come back, they hold
 * still for a moment under the intro's (so the handoff can't show) and then ease into their bob.
 */
export function MenuScene({ cast, still, glasses = true }: { cast: CharacterId[]; still: boolean; glasses?: boolean }) {
  const t = useClock(still)
  useWarmFaces(cast)
  const shownAt = useRef<number | null>(null)
  if (!glasses) shownAt.current = null
  else if (shownAt.current === null) shownAt.current = t
  const wake = still ? Infinity : t - (shownAt.current ?? t)
  const dim = useCallback((g: Graphics) => {
    g.clear()
    g.rect(0, 0, 1280, 720).fill({ color: 0x0c2f2b, alpha: 0.66 })
    // A soft pool of light behind the title.
    for (let i = 0; i < 6; i++) g.ellipse(640, 170, 420 - i * 50, 130 - i * 15).fill({ color: 0x9ee6c4, alpha: 0.035 })
  }, [])
  return (
    <pixiContainer>
      <VenueBackdrop venue="home-game" still={still} />
      <pixiGraphics draw={dim} />
      <Drift t={t} />
      {glasses && <Glass x={300} y={160} t={t} wake={wake} />}
      {glasses && <Glass x={980} y={160} t={t + 1.3} wake={wake} />}
      <Parade cast={cast} t={t} />
    </pixiContainer>
  )
}

/** Leaves and lime wedges falling slowly, swaying, wrapping back to the top. */
function Drift({ t }: { t: number }) {
  const p = props()
  const out = []
  for (let i = 0; i < 16; i++) {
    const speed = 18 + (i * 7) % 20
    const y = ((i * 97 + t * speed) % 820) - 60
    const x = (i * 173) % 1280 + Math.sin(t * 0.8 + i) * 24
    out.push(
      <pixiSprite
        key={i}
        texture={i % 4 === 0 ? p.lime : p.leaf}
        x={x}
        y={y}
        anchor={0.5}
        scale={2 + (i % 3)}
        rotation={Math.sin(t * 1.1 + i * 2) * 0.8}
        alpha={0.55}
      />,
    )
  }
  return <pixiContainer>{out}</pixiContainer>
}

/** Seconds a returning glass holds still, then how long its bob and bubbles take to ease in. */
const GLASS_REST = 0.6
const GLASS_EASE = 1.2

/** A big mojito with bubbles rising through it. `wake` is seconds since it appeared. */
function Glass({ x, y, t, wake }: { x: number; y: number; t: number; wake: number }) {
  const p = props()
  const ease = Math.min(1, Math.max(0, (wake - GLASS_REST) / GLASS_EASE))
  const bubbles = useCallback(
    (g: Graphics) => {
      g.clear()
      for (let i = 0; i < 7; i++) {
        const k = (t * 0.45 + i / 7) % 1
        const bx = x - 18 + ((i * 13) % 34) + Math.sin(t * 3 + i) * 2
        const by = y + 34 - k * 64
        g.circle(Math.round(bx), Math.round(by), 2 + (i % 2)).fill({ color: 0xffffff, alpha: 0.7 * (1 - k) * ease })
      }
    },
    [x, y, t, ease],
  )
  return (
    <pixiContainer>
      <pixiSprite texture={p.glass} x={x} y={y + Math.sin(t * 1.4) * 3 * ease} anchor={0.5} scale={6} />
      <pixiGraphics draw={bubbles} />
    </pixiContainer>
  )
}

/** The cast walking left to right along the bottom with a little hop in their step. */
function Parade({ cast, t }: { cast: CharacterId[]; t: number }) {
  const gap = 132
  const span = Math.max(1280 + gap, cast.length * gap)
  const out: ReactElement[] = []
  cast.forEach((id, i) => {
    const x = ((i * gap + t * 34) % span) - gap / 2
    if (x < -60 || x > 1340) return
    const hop = Math.abs(Math.sin(t * 5 + i * 1.7)) * 7
    const happy = Math.sin(t * 0.5 + i * 2.3) > 0.85
    out.push(
      <pixiContainer key={id}>
        <pixiGraphics
          draw={(g: Graphics) => {
            g.clear()
            g.ellipse(x, 700, 30 - hop, 6).fill({ color: 0x000000, alpha: 0.25 })
          }}
        />
        <pixiSprite texture={face(id, happy ? 'happy' : 'idle')} x={x} y={660 - hop} anchor={0.5} scale={2} />
      </pixiContainer>,
    )
  })
  return <pixiContainer>{out}</pixiContainer>
}
