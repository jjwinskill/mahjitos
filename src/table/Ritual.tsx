import { useTick } from '@pixi/react'
import type { Graphics } from 'pixi.js'
import { useRef, useState } from 'react'
import { playSfx } from '../audio'
import type { SeatView } from '../engine/game/view'
import type { Seat } from '../engine/seats'
import { getUi } from '../game/table'
import { rackTiles } from '../game/rackOrder'
import { OPPONENT_RACKS, RACK, TILE_H, TILE_W, WALLS, coveredInWall, wallLines, wallOfSeat, wallOrder, wallPointAt } from './layout'
import { GlideTile, Tile } from './TableScene'
import { easeOutBack } from './Motion'
import { VenueHatch } from './Venue'
import type { VenueId } from '../art/venues'

/** Phase boundaries in seconds at full speed. */
export const RITUAL = { sweep: 1.2, hum: 2.2, walls: 3.8, dice: 5.0, deal: 7.0 }

const CX = 640
const CY = 340

const ease = (p: number) => 1 - (1 - Math.min(1, Math.max(0, p))) ** 3
const phase = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)))

/**
 * The automatic table at the start of a game: the tiles sweep into the center hatch, the table
 * hums, the walls rise, East's dice tumble under the dome, and the tiles deal out in batches.
 */
export function Ritual({ view, sweep, venue }: { view: SeatView; sweep: boolean; venue: VenueId }) {
  const [t, setT] = useState(0)
  useTick(() => {
    const r = getUi().ritual
    if (r) setT((performance.now() - r.startedAt) / 1000 / r.speed)
  })
  const sweepT = sweep ? t : t + RITUAL.sweep
  // Sound cues as each phase begins.
  const cued = useRef(new Set<string>())
  const cue = (name: string, at: number, sfx: Parameters<typeof playSfx>[0]) => {
    if (sweepT >= at && !cued.current.has(name)) {
      cued.current.add(name)
      playSfx(sfx)
    }
  }
  if (sweep) cue('sweep', 0, 'shuffle')
  cue('hum', RITUAL.sweep, 'shuffle')
  cue('walls', RITUAL.hum, 'wallRise')
  cue('dice', RITUAL.walls, 'dice')
  for (let b = 0; b < 4; b++) cue(`deal${b}`, RITUAL.dice + ((RITUAL.deal - RITUAL.dice) * b) / 4, 'pick')
  return (
    <pixiContainer>
      <Hatch t={sweepT} venue={venue} />
      {sweepT < RITUAL.sweep && <Sweep p={phase(sweepT, 0, RITUAL.sweep)} />}
      <RisingWalls view={view} t={sweepT} />
      {sweepT >= RITUAL.walls && sweepT < RITUAL.deal + 0.3 && <Dice view={view} p={phase(sweepT, RITUAL.walls, RITUAL.dice)} />}
      {sweepT >= RITUAL.dice && <Dealing view={view} p={phase(sweepT, RITUAL.dice, RITUAL.deal)} />}
    </pixiContainer>
  )
}

function Hatch({ t, venue }: { t: number; venue: VenueId }) {
  const open = t < RITUAL.sweep ? ease(t / 0.4) * (1 - phase(t, RITUAL.sweep - 0.3, RITUAL.sweep)) : 0
  const hum = t >= RITUAL.sweep && t < RITUAL.hum ? Math.sin(t * 30) * 0.5 + 0.5 : 0
  return (
    <pixiContainer>
      <VenueHatch venue={venue} open={open} />
      {hum > 0 && (
        <pixiGraphics
          draw={(g: Graphics) => {
            g.clear()
            const p = phase(t, RITUAL.sweep, RITUAL.hum)
            g.circle(CX, CY, 58 + hum * 6).stroke({ color: 0xc8f169, width: 3, alpha: 0.35 + hum * 0.4 })
            g.circle(CX, CY, 74 + p * 30).stroke({ color: 0x9ee6c4, width: 2, alpha: 0.5 * (1 - p) })
            // Mint-leaf sparkles whirling round the hatch while the table shuffles underneath.
            for (let i = 0; i < 10; i++) {
              const a = (i / 10) * Math.PI * 2 + t * 5
              const r = 66 + Math.sin(t * 9 + i) * 6
              const x = CX + Math.cos(a) * r
              const y = CY + Math.sin(a) * r * 0.62
              const s = 3 + (i % 3)
              g.moveTo(x, y - s).lineTo(x + s * 0.7, y).lineTo(x, y + s).lineTo(x - s * 0.7, y).closePath().fill({ color: i % 2 ? 0xc8f169 : 0x6fd39f, alpha: 0.85 })
            }
          }}
        />
      )}
    </pixiContainer>
  )
}

/** Last game's tiles spiraling into the hatch. */
function Sweep({ p }: { p: number }) {
  const tiles = []
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + p * 4
    const r = (1 - ease(p)) * (180 + (i % 6) * 40)
    tiles.push(<Tile key={i} x={CX + Math.cos(a) * r} y={CY + Math.sin(a) * r * 0.7} scale={1 - p * 0.7} rotation={a} alpha={1 - p * 0.6} />)
  }
  return <pixiContainer>{tiles}</pixiContainer>
}

/** The four walls rising out of the table, then shrinking as the tiles are dealt. */
function RisingWalls({ view, t }: { view: SeatView; t: number }) {
  if (t < RITUAL.hum) return null
  const rise = ease(phase(t, RITUAL.hum, RITUAL.walls))
  // During the deal, the wall shrinks from the whole set (152, or more with table rules) to what's left after dealing.
  const total = view.tileCount
  const dealt = Math.round(ease(phase(t, RITUAL.dice, RITUAL.deal)) * (total - view.wallCount))
  const gone = dealt
  const out = []
  let index = 0
  const lines = wallLines(total)
  for (const seat of wallOrder(view.east)) {
    const wall = lines[wallOfSeat(seat as Seat)]
    for (let stack = 0; stack < wall.stacks; stack++) {
      const topPresent = index >= gone
      const bottomPresent = index + 1 >= gone
      const last = stack === wall.stacks - 1
      const next = { top: !last && index + 2 >= gone, bottom: !last && index + 3 >= gone }
      index += 2
      // Stacks pop up one after another along each wall.
      const local = Math.min(1, Math.max(0, rise * 1.6 - (stack / wall.stacks) * 0.6))
      const x = wall.x + stack * wall.dx + (wall.rotation ? TILE_H / 2 : TILE_W / 2)
      const y = wall.y + stack * wall.dy + (wall.rotation ? TILE_W / 2 : TILE_H / 2) + (1 - easeOutBack(local)) * 16
      const alpha = Math.min(1, local * 2.5)
      if (bottomPresent) out.push(<Tile key={`${seat}-${stack}-b`} x={x} y={y} rotation={wall.rotation} alpha={alpha} covered={coveredInWall(wall.rotation, 'bottom', next)} />)
      if (topPresent)
        out.push(
          <Tile
            key={`${seat}-${stack}-t`}
            x={x}
            y={y - WALLS.layerOffset * Math.min(1, local * 1.4)}
            rotation={wall.rotation}
            alpha={alpha}
            covered={coveredInWall(wall.rotation, 'top', next)}
          />,
        )
    }
  }
  return <pixiContainer>{out}</pixiContainer>
}

function Dice({ view, p }: { view: SeatView; p: number }) {
  const rolling = p < 1
  return (
    <pixiGraphics
      draw={(g: Graphics) => {
        g.clear()
        // The clear dome over the dice.
        g.circle(CX, CY, 40).fill({ color: 0xffffff, alpha: 0.12 }).stroke({ color: 0xffffff, width: 2, alpha: 0.35 })
        view.dice.forEach((face, i) => {
          const wobble = rolling ? Math.sin(p * 40 + i * 2) * 10 * (1 - p) : 0
          const x = CX - 16 + i * 32 + wobble
          const y = CY + (rolling ? Math.cos(p * 33 + i) * 8 * (1 - p) : 0)
          const shown = rolling ? 1 + Math.floor((p * 23 + i * 3) % 6) : face
          g.roundRect(x - 11, y - 11, 22, 22, 5).fill(0xfff6e3).stroke({ color: 0x1d2b33, width: 2 })
          for (const [dx, dy] of PIPS[shown]) g.circle(x + dx * 6, y + dy * 6, 2.2).fill(shown === 1 ? 0xd8433a : 0x1d2b33)
        })
      }}
    />
  )
}

const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
}

/** Racks filling up four tiles at a time. */
function Dealing({ view, p }: { view: SeatView; p: number }) {
  const batches = Math.floor(ease(p) * 4) // 0-4 rounds dealt
  const share = (full: number) => Math.min(full, batches >= 4 ? full : batches * 4)
  // Each batch flies from where the wall is being served right now.
  const from = wallPointAt(view.east, Math.round(ease(p) * (view.tileCount - view.wallCount)), view.tileCount)
  const out = []
  for (const seat of [1, 2, 3] as const) {
    const r = OPPONENT_RACKS[seat]
    const n = share(view.rackSizes[seat])
    for (let i = 0; i < n; i++) {
      const offset = (i - (n - 1) / 2) * (r.dx || r.dy)
      out.push(<GlideTile key={`${seat}-${i}`} from={from} ms={80} x={r.dx ? 640 + offset : r.x} y={r.dy ? 340 + offset : r.y + TILE_H / 2} rotation={r.rotation} />)
    }
  }
  const mine = rackTiles(getUi().rack).slice(0, share(view.rack.length))
  const kinds = new Map(view.rack.map((x) => [x.id, x]))
  const left = RACK.centerX - (mine.length * RACK.step) / 2
  mine.forEach((id, i) =>
    out.push(<GlideTile key={`me-${id}`} from={from} ms={80} tile={kinds.get(id)} x={left + i * RACK.step + (TILE_W * RACK.scale) / 2} y={RACK.y + (TILE_H * RACK.scale) / 2} scale={RACK.scale} />),
  )
  return <pixiContainer>{out}</pixiContainer>
}
