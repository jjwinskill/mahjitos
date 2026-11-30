import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react'
import { useTick } from '@pixi/react'
import type { Graphics } from 'pixi.js'
import type { ExposureView, SeatView, TileView } from '../engine/game/view'
import type { Seat } from '../engine/seats'
import { backGlowTexture, backTexture, faceTexture, glowTexture } from '../art/textures'
import { GlowPulse, TileGlow } from './Glow'
import { beatEnds, getUi, swapJoker, tableSpeed, useTable, type JokerSwap } from '../game/table'
import { motionMs } from '../game/settings'
import { HumanRack } from './HumanRack'
import { Ritual } from './Ritual'
import { VenueBackdrop, VenueHatch } from './Venue'
import type { VenueId } from '../art/venues'
import type { Tray } from '../art/trays'
import { kitTray } from '../game/kits'
import { Celebration, WinGlasses, useShake } from './Juice'
import { LandingPuff, easeInOut, easeOutBack, easeOutCubic, useGlide, usePrevious, useTween, type Point } from './Motion'
import { DISCARD_POPUP, type HudMode } from '../ui/hudLayout'
import { acrossFrom, leftOf, rightOf } from '../engine/seats'
import { drawnCopy } from '../engine/tiles'
import { applyTileSet, nightWins, seatCharacter } from '../game/table'
import {
  DISCARDS,
  HUMAN_EXPOSURES,
  OPPONENT_EXPOSURES,
  OPPONENT_RACKS,
  TILE_H,
  TILE_W,
  SEAT_ORIGIN,
  discardBox,
  discardSlot,
  wallPoint,
  wallTiles,
} from './layout'

/** The whole table: felt, walls, opponents, discards, exposures and your rack. */
const WINNER_SPOT: Record<number, { x: number; y: number }> = {
  0: { x: 600, y: 600 },
  1: { x: 1180, y: 340 },
  2: { x: 640, y: 60 },
  3: { x: 100, y: 340 },
}

export function TableScene() {
  const { view, jokerSwaps, ritual, night, tutorial, settings } = useTable()
  const venue: VenueId = tutorial ? 'home-game' : (night?.setup.venue ?? 'home-game')
  applyTileSet()
  const winner = view?.result?.winner ?? null
  const shake = useShake(winner !== null && view ? `${view.result?.handId}:${night?.games.length}` : null)
  const mode: HudMode = tutorial ? 'lesson' : 'night'
  const spot = DISCARD_POPUP[mode]
  const pile = view?.discards ?? []
  const before = usePrevious(pile)
  // The newest discard pops up as it's thrown: not on a resumed game, nor when a call uncovers an older one.
  const popId = useRef<number | null>(null)
  /** The discard up in the middle of the table right now, if any (PoppedDiscard keeps it). */
  const upId = useRef<number | null>(null)
  const newest = pile[pile.length - 1]
  if (newest && pile.length > before.length && before[before.length - 1]?.id !== newest.id) popId.current = newest.id
  // A discard that just left the pile was called: it flies from its spot (or the middle) into the exposure.
  const called = new Map<number, Point>()
  if (before.length > pile.length) {
    before.forEach((d, i) => {
      if (!pile.some((x) => x.id === d.id)) called.set(d.id, upId.current === d.id ? { x: spot.x, y: spot.y } : discardSlot(i))
    })
  }
  return (
    <pixiContainer x={shake.x} y={shake.y}>
      <GlowPulse still={settings.stillBackground} />
      <VenueBackdrop venue={venue} still={settings.stillBackground} />
      {!ritual && <VenueHatch venue={venue} open={0} />}
      {view && !tutorial && night?.setup.scoring !== 'money' && (
        <WinGlasses wins={nightWins()} virgin={(seat) => seatCharacter(seat) === 'pip'} />
      )}
      {view && ([1, 2, 3] as const).map((seat) => <RackLedge key={`l${seat}`} seat={seat} tray={kitTray(settings.kits, venue)} />)}
      {view && ritual && <Ritual view={view} sweep={ritual.sweep} venue={venue} />}
      {view && !ritual && (
        <>
          <TableConsole view={view} />
          <Walls view={view} />
          <Discards view={view} popId={popId.current} upId={upId} spot={spot} />
          {([1, 2, 3] as const).map((seat) => (
            <OpponentRack key={seat} seat={seat} count={view.rackSizes[seat]} dead={!!view.dead[seat]} pickFrom={wallPoint(view)} />
          ))}
          {([1, 2, 3] as const).map((seat) => (
            <OpponentExposures key={`e${seat}`} seat={seat} exposures={view.exposures[seat]} swaps={jokerSwaps.filter((s) => s.target === seat)} called={called} />
          ))}
          <HumanExposures exposures={view.exposures[0]} swaps={jokerSwaps.filter((s) => s.target === 0)} called={called} />
          <HumanRack />
          <CharlestonFlights view={view} />
          {winner !== null && <Celebration key={`${view.result?.handId}-${night?.games.length}`} from={WINNER_SPOT[winner]} />}
        </>
      )}
    </pixiContainer>
  )
}

interface TileProps {
  tile?: TileView
  /** Face-down if no tile is given. */
  x: number
  y: number
  scale?: number
  rotation?: number
  tint?: number
  alpha?: number
  /** Makes the tile glow and clickable (a joker you can take). */
  onTap?: () => void
  /** A face-down side-wall tile with its near end under the next stack. */
  covered?: boolean
}

/** One tile, positioned by its center so rotation stays tidy. Neon and Orbit tiles carry their pulsing glow layer. */
export function Tile({ tile, x, y, scale = 1, rotation = 0, tint = 0xffffff, alpha = 1, onTap, covered = false }: TileProps) {
  const glow = tile ? glowTexture(tile.kind, drawnCopy(tile.id)) : backGlowTexture(covered)
  const face = (
    <pixiSprite
      texture={tile ? faceTexture(tile.kind, drawnCopy(tile.id)) : backTexture(covered)}
      x={x}
      y={y}
      anchor={0.5}
      scale={scale}
      rotation={rotation}
      tint={tint}
      alpha={alpha}
      eventMode={onTap ? 'static' : 'auto'}
      cursor={onTap ? 'pointer' : undefined}
      onPointerTap={onTap}
    />
  )
  const sprite = glow ? (
    <>
      {face}
      <TileGlow texture={glow} x={x} y={y} scale={scale} rotation={rotation} tint={tint} alpha={alpha} />
    </>
  ) : (
    face
  )
  if (!onTap) return sprite
  return (
    <pixiContainer>
      <pixiGraphics
        draw={(g: Graphics) => {
          g.clear()
          g.roundRect(x - (TILE_W * scale) / 2 - 3, y - (TILE_H * scale) / 2 - 3, TILE_W * scale + 6, TILE_H * scale + 6, 5).fill({ color: 0xc8f169, alpha: 0.95 })
        }}
      />
      {sprite}
    </pixiContainer>
  )
}

/** A tile that slides to its place instead of snapping, appearing first at `from`. */
export function GlideTile({ from, ms, ...props }: TileProps & { from?: Point; ms?: number }) {
  const p = useGlide(props.x, props.y, from, ms)
  return <Tile {...props} x={p.x} y={p.y} />
}

/** The tap handler for a joker tile in an exposure, if it can be taken. */
function swapFor(t: TileView, gi: number, swaps: JokerSwap[]) {
  if (t.kind !== 'J') return undefined
  const swap = swaps.find((s) => s.exposure === gi)
  return swap ? () => swapJoker(swap) : undefined
}

/**
 * Each opponent's tray, in the venue's kit rack color (or the player's swap): a back rail behind their tiles and the
 * ledge they stand on, on the table side, so their racks match yours.
 */
function RackLedge({ seat, tray }: { seat: 1 | 2 | 3; tray: Tray }) {
  const draw = useCallback(
    (g: Graphics) => {
      g.clear()
      const len = 14 * 26 + 16
      const thick = 8
      // Horizontal for the seat across, vertical for the sides; `back` is the rail behind the tiles.
      const r =
        seat === 2
          ? { x: 640 - len / 2, y: 38, w: len, h: thick }
          : seat === 3
            ? { x: 58, y: 340 - len / 2, w: thick, h: len }
            : { x: 1236 - 16 - 6, y: 340 - len / 2, w: thick, h: len }
      const back =
        seat === 2
          ? { x: r.x + 4, y: 3, w: len - 8, h: 6 }
          : seat === 3
            ? { x: 3, y: r.y + 4, w: 6, h: len - 8 }
            : { x: 1271, y: r.y + 4, w: 6, h: len - 8 }
      g.roundRect(back.x, back.y, back.w, back.h, 2).fill(tray.dark)
      g.roundRect(back.x + 1, back.y + 1, back.w - 2, back.h - 2, 1).fill(tray.face)
      g.roundRect(r.x + 2, r.y + 3, r.w, r.h, 3).fill({ color: 0x000000, alpha: 0.3 })
      g.roundRect(r.x, r.y, r.w, r.h, 3).fill(tray.dark)
      g.roundRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 2).fill(tray.face)
      if (seat === 2) {
        g.rect(r.x + 3, r.y + 1, r.w - 6, 2).fill(tray.top)
        g.rect(r.x + 3, r.y + 1, r.w - 6, 1).fill(tray.lit)
      } else {
        g.rect(seat === 3 ? r.x + 1 : r.x + r.w - 3, r.y + 3, 2, r.h - 6).fill(tray.top)
        g.rect(seat === 3 ? r.x + 1 : r.x + r.w - 2, r.y + 3, 1, r.h - 6).fill(tray.lit)
      }
    },
    [seat, tray],
  )
  return <pixiGraphics draw={draw} />
}

function OpponentRack({ seat, count, dead, pickFrom }: { seat: 1 | 2 | 3; count: number; dead: boolean; pickFrom: Point }) {
  const r = OPPONENT_RACKS[seat]
  const before = usePrevious(count)
  const tiles: ReactElement[] = []
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * (r.dx || r.dy)
    const x = r.dx ? 640 + offset : r.x
    const y = r.dy ? 340 + offset : r.y + TILE_H / 2
    // Tiles keep their index, so a new one (a pick) slides in from the wall and the rest re-center.
    tiles.push(<GlideTile key={i} x={x} y={y} from={i >= before ? pickFrom : undefined} ms={90} rotation={r.rotation} tint={dead ? 0x8a8a8a : 0xffffff} />)
  }
  return <pixiContainer>{tiles}</pixiContainer>
}

function exposureWidth(e: ExposureView, step: number) {
  return e.tiles.length * step
}

/** Tile ids already shown last time, so only newly laid-down tiles slide in. */
function useShownIds(exposures: ExposureView[]): (id: number) => boolean {
  const ids = exposures.flatMap((e) => e.tiles.map((t) => t.id)).join(',')
  // On the first render this is the current set, so a resumed game doesn't replay old moves.
  const before = new Set(usePrevious(ids).split(',').filter(Boolean).map(Number))
  return (id) => before.has(id)
}

function OpponentExposures({ seat, exposures, swaps, called }: { seat: 1 | 2 | 3; exposures: ExposureView[]; swaps: JokerSwap[]; called: Map<number, Point> }) {
  const layout = OPPONENT_EXPOSURES[seat]
  const shown = useShownIds(exposures)
  const from = (id: number) => (shown(id) ? undefined : (called.get(id) ?? SEAT_ORIGIN[seat]))
  const step = 25
  const gap = 10
  const out: ReactElement[] = []
  if (layout.rowStep === 0) {
    const total = exposures.reduce((w, e) => w + exposureWidth(e, step) + gap, -gap)
    let x = layout.x - total / 2
    exposures.forEach((e, gi) =>
      e.tiles.forEach((t, ti) => {
        out.push(<GlideTile key={t.id} from={from(t.id)} tile={t} x={x + ti * step + TILE_W / 2} y={layout.y + TILE_H / 2} onTap={swapFor(t, gi, swaps)} />)
        if (ti === e.tiles.length - 1) x += exposureWidth(e, step) + gap
      }),
    )
  } else {
    exposures.forEach((e, gi) => {
      const w = exposureWidth(e, step)
      const x0 = layout.align === 'left' ? layout.x : layout.x - w
      e.tiles.forEach((t, ti) =>
        out.push(
          <GlideTile
            key={t.id}
            from={from(t.id)}
            tile={t}
            x={x0 + ti * step + TILE_W / 2}
            y={layout.y + gi * layout.rowStep + TILE_H / 2}
            onTap={swapFor(t, gi, swaps)}
          />,
        ),
      )
    })
  }
  return <pixiContainer>{out}</pixiContainer>
}

function HumanExposures({ exposures, swaps, called }: { exposures: ExposureView[]; swaps: JokerSwap[]; called: Map<number, Point> }) {
  const shown = useShownIds(exposures)
  const out: ReactElement[] = []
  let x = HUMAN_EXPOSURES.x
  exposures.forEach((e, gi) => {
    e.tiles.forEach((t, ti) =>
      out.push(
        <GlideTile
          key={t.id}
          from={shown(t.id) ? undefined : (called.get(t.id) ?? SEAT_ORIGIN[0])}
          tile={t}
          x={x + ti * HUMAN_EXPOSURES.step + TILE_W / 2}
          y={HUMAN_EXPOSURES.y + TILE_H / 2}
          onTap={swapFor(t, gi, swaps)}
        />,
      ),
    )
    x += e.tiles.length * HUMAN_EXPOSURES.step + HUMAN_EXPOSURES.groupGap
  })
  return <pixiContainer>{out}</pixiContainer>
}

/** The discard pile: tiles 40% bigger than the walls', with the newest lit. The newest one thrown pops up first. */
function Discards({ view, popId, upId, spot }: { view: SeatView; popId: number | null; upId: { current: number | null }; spot: Spot }) {
  const last = view.discards.length - 1
  const popping = last >= 0 && view.discards[last].id === popId
  const glow = useCallback(
    (g: Graphics) => {
      g.clear()
      if (last < 0 || popping) return
      litSlot(g, discardSlot(last))
    },
    [last, popping],
  )
  return (
    <pixiContainer>
      <pixiGraphics draw={glow} />
      {view.discards.map((d, i) => {
        const p = discardSlot(i)
        return popping && i === last ? (
          <PoppedDiscard key={d.id} tile={d} from={SEAT_ORIGIN[d.seat]} slot={p} spot={spot} upId={upId} />
        ) : (
          <Tile key={d.id} tile={d} x={p.x} y={p.y} scale={DISCARDS.scale} />
        )
      })}
    </pixiContainer>
  )
}

type Spot = { x: number; y: number; scale: number }

/** The lime glow behind the newest discard in the pile. */
function litSlot(g: Graphics, p: Point) {
  const b = discardBox(p)
  g.roundRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6, 5).fill({ color: 0xc8f169, alpha: 0.9 })
}

/**
 * The tile just thrown: it flies from the thrower's rack to the middle of the table and pops up
 * large, stays there for the pause after the discard (or the whole call window, while a call is
 * possible), then drops into its place in the pile with a puff. The table speed sets the flight
 * and the drop; with the still-background setting it simply appears in the middle, then in the pile.
 */
function PoppedDiscard({ tile, from, slot, spot, upId }: { tile: TileView; from: Point; slot: Point; spot: Spot; upId: { current: number | null } }) {
  const { view } = useTable()
  const [plan] = useState(() => {
    const s = getUi().settings
    const speed = tableSpeed()
    return { still: s.stillBackground, fly: s.stillBackground ? 0 : motionMs(320, speed), drop: s.stillBackground ? 0 : motionMs(260, speed) }
  })
  const born = useRef(performance.now())
  const dropAt = useRef<number | null>(null)
  const [now, setNow] = useState(born.current)
  // Up until the pause is over and nobody is still deciding whether to call it.
  const open = useRef(false)
  open.current = view?.calls?.discard.id === tile.id
  useEffect(() => {
    upId.current = tile.id
    return () => {
      if (upId.current === tile.id) upId.current = null
    }
  }, [])
  useTick(() => {
    const t = performance.now()
    if (dropAt.current === null) {
      if (t - born.current >= plan.fly && t >= beatEnds() && !open.current) {
        dropAt.current = t
        if (upId.current === tile.id) upId.current = null
      } else if (t - born.current >= plan.fly + 50) return // holding still: nothing to redraw
    } else if (t - dropAt.current > plan.drop + 300) return // settled in the pile
    setNow(t)
  })
  const t = now - born.current
  const dropped = dropAt.current === null ? -1 : now - dropAt.current
  let x = spot.x
  let y = spot.y
  let scale = spot.scale
  let rotation = 0
  let landed = -1
  if (dropped >= plan.drop) {
    // In the pile, with a quick squash and a puff of felt.
    landed = plan.still ? 1 : Math.min(1, (dropped - plan.drop) / 240)
    x = slot.x
    y = slot.y
    scale = DISCARDS.scale * (1 + 0.12 * Math.sin(Math.PI * landed) * (1 - landed))
  } else if (dropped >= 0) {
    const q = easeInOut(dropped / plan.drop)
    x = spot.x + (slot.x - spot.x) * q
    y = spot.y + (slot.y - spot.y) * q
    scale = spot.scale + (DISCARDS.scale - spot.scale) * q
  } else if (t < plan.fly) {
    const p = t / plan.fly
    const e = easeOutCubic(p)
    x = from.x + (spot.x - from.x) * e
    y = from.y + (spot.y - from.y) * e - 40 * 4 * p * (1 - p)
    scale = 1 + (spot.scale - 1) * easeOutBack(p)
    rotation = (from.x < spot.x ? -0.9 : 0.9) * (1 - e)
  }
  const up = landed < 0
  const shadow = useCallback(
    (g: Graphics) => {
      g.clear()
      if (landed >= 0) return litSlot(g, slot)
      // A soft shadow under the tile while it's up, so it reads as lifted off the table.
      const w = TILE_W * scale
      const h = TILE_H * scale
      g.roundRect(x - w / 2 + scale * 2, y - h / 2 + scale * 3, w, h, 3 * scale).fill({ color: 0x000000, alpha: 0.28 })
    },
    [x, y, scale, landed >= 0, slot],
  )
  return (
    <pixiContainer zIndex={up ? 20 : 0}>
      <pixiGraphics draw={shadow} />
      {landed >= 0 && !plan.still && <LandingPuff x={slot.x} y={slot.y} progress={landed} />}
      <Tile tile={tile} x={x} y={y} scale={scale} rotation={rotation} />
    </pixiContainer>
  )
}

/** The walls, shrinking as tiles are dealt and picked (served clockwise from East). */
function Walls({ view }: { view: SeatView }) {
  return (
    <pixiContainer>
      {wallTiles(view.east, view.tileCount - view.wallCount, view.tileCount).map((t) => (
        <Tile key={t.key} x={t.x} y={t.y} rotation={t.rotation} covered={t.covered} />
      ))}
    </pixiContainer>
  )
}

const PASS_TARGET: Partial<Record<string, (s: Seat) => Seat>> = {
  'first-right': rightOf,
  'first-across': acrossFrom,
  'first-left': leftOf,
  'second-left': leftOf,
  'second-across': acrossFrom,
  'second-right': rightOf,
  'courtesy-pass': acrossFrom,
}

/** When a Charleston pass completes, everyone's three tiles visibly cross the table. */
function CharlestonFlights({ view }: { view: SeatView }) {
  const step = view.charleston?.step ?? null
  const [volley, setVolley] = useState<{ key: string; target: (s: Seat) => Seat } | null>(null)
  const prev = useRef(step)
  useEffect(() => {
    const before = prev.current
    prev.current = step
    const target = before && before !== step ? PASS_TARGET[before] : undefined
    if (target) setVolley({ key: `${before}>${step}`, target })
  }, [step])
  if (!volley) return null
  return <PassVolley key={volley.key} target={volley.target} onDone={() => setVolley(null)} />
}

function PassVolley({ target, onDone }: { target: (s: Seat) => Seat; onDone: () => void }) {
  // The whole volley stretches or shrinks with the table speed; the timings below are on its 900 ms base.
  const [stretch] = useState(() => motionMs(1000, tableSpeed()) / 1000)
  const p = useTween(900 * stretch)
  useEffect(() => {
    if (p >= 1) onDone()
  }, [p >= 1])
  const out: ReactElement[] = []
  for (const s of [0, 1, 2, 3] as Seat[]) {
    const from = SEAT_ORIGIN[s]
    const to = SEAT_ORIGIN[target(s)]
    for (let i = 0; i < 3; i++) {
      const local = Math.min(1, Math.max(0, (p * 900 - i * 70) / 620))
      if (local <= 0 || local >= 1) continue
      const e = easeInOut(local)
      const x = from.x + (to.x - from.x) * e + (i - 1) * 14
      const y = from.y + (to.y - from.y) * e - Math.sin(Math.PI * local) * 40
      out.push(<Tile key={`${s}-${i}`} x={x} y={y} rotation={local * Math.PI * 2 * (i % 2 ? 1 : -1)} scale={1.1} />)
    }
  }
  return <pixiContainer>{out}</pixiContainer>
}

/** 3 x 5 pixel digits for the console's LED readout. */
const DIGITS: Record<string, string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '.##', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
}

/**
 * The automatic table's center console, sitting on the hatch: an arrow light toward whoever's
 * turn it is (pulsing), a red dot on East's side, and the tiles left in the wall in green LEDs.
 */
function TableConsole({ view }: { view: SeatView }) {
  const [t, setT] = useState(0)
  const active = view.turn?.seat ?? null
  useTick((tk) => {
    if (active !== null) setT((x) => x + tk.deltaMS / 1000)
  })
  const draw = useCallback(
    (g: Graphics) => {
      g.clear()
      const cx = 640
      const cy = 340
      g.roundRect(cx - 40, cy - 40, 80, 80, 12).fill({ color: 0x000000, alpha: 0.25 })
      g.roundRect(cx - 42, cy - 44, 84, 84, 12).fill(0x172423).stroke({ color: 0x324644, width: 3 })
      g.roundRect(cx - 36, cy - 38, 72, 4, 2).fill({ color: 0xffffff, alpha: 0.06 })
      // Arrows: down to you, right, up across, left.
      const dirs: [number, number][] = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ]
      dirs.forEach(([dx, dy], s) => {
        const on = s === active
        const glow = on ? 0.65 + 0.35 * Math.sin(t * 6) : 0
        const ax = cx + dx * 28
        const ay = cy - 2 + dy * 28
        const px = -dy
        const py = dx
        const tip = { x: ax + dx * 8, y: ay + dy * 8 }
        const a = { x: ax + px * 8, y: ay + py * 8 }
        const b = { x: ax - px * 8, y: ay - py * 8 }
        if (on) g.circle(tip.x - dx * 4, tip.y - dy * 4, 12).fill({ color: 0xc8f169, alpha: 0.25 * glow })
        g.poly([tip.x, tip.y, a.x, a.y, b.x, b.y]).fill(on ? { color: 0xc8f169, alpha: glow } : { color: 0x3c5250, alpha: 1 })
        if (s === view.east) g.circle(ax - dx * 6 + px * 13, ay - dy * 6 + py * 13, 2.5).fill(0xff7a6b)
      })
      // The wall count.
      const text = String(Math.max(0, view.wallCount)).padStart(3, ' ')
      const px = 3
      const x0 = cx - (3 * 4 * px - px) / 2
      const y0 = cy - 2 - (5 * px) / 2
      ;[...text].forEach((ch, i) => {
        const rows = DIGITS[ch]
        if (!rows) return
        rows.forEach((row, ry) =>
          [...row].forEach((c, rx) => {
            g.rect(x0 + i * 4 * px + rx * px, y0 + ry * px, px, px).fill(c === '#' ? 0x9cf06a : { color: 0x9cf06a, alpha: 0.08 })
          }),
        )
      })
    },
    [active, Math.round(t * 20), view.east, view.wallCount],
  )
  return <pixiGraphics draw={draw} />
}
