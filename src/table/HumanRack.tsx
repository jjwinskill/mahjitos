import { useApplication, useTick } from '@pixi/react'
import type { FederatedPointerEvent, Graphics } from 'pixi.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { faceTexture, glowTexture } from '../art/textures'
import { TileGlow } from './Glow'
import { clickTile, getUi, placeTileAt, useTable } from '../game/table'
import { placeTile, rackGaps, rackTiles, type RackState } from '../game/rackOrder'
import { STAGE_HEIGHT, STAGE_WIDTH } from '../stage/stageSize'
import { RACK, TILE_H, TILE_W, rackXs } from './layout'
import { useGlide, usePrevious } from './Motion'
import { wallPoint, type Point } from './layout'
import { drawnCopy, type Kind } from '../engine/tiles'

interface Drag {
  id: number
  startX: number
  startY: number
  pointerX: number
  moved: boolean
  /** When the press began (performance.now()). */
  downAt: number
  /** Where every tile sat when the drag began, and how long your order is without the dragged tile. */
  slots: { id: number; x: number }[]
  orderLength: number
}

const W = TILE_W * RACK.scale
const H = TILE_H * RACK.scale
/** A press that moves this far (stage px, either way) is a drag: it rearranges and never discards. */
const DRAG_PX = 5
/** A press held this long isn't a click: it can select a tile but never throws one. */
const LONG_PRESS_MS = 450
/** Presses this soon after a drop are ignored, so a drag can't run into a click. */
const AFTER_DROP_MS = 250

/** Where a dragged tile lands: past every tile whose middle the pointer has crossed, within your order. */
function dropIndex(d: Drag): number {
  const before = d.slots.filter((s) => s.id !== d.id && s.x < d.pointerX).length
  return Math.max(0, Math.min(d.orderLength, before))
}

/**
 * Your rack: click to select, click again to discard, drag to rearrange. The drawn tile and the
 * tiles just received in the Charleston sit apart on the right until you place them.
 */
export function HumanRack() {
  const { view, rack, selected, focus, fresh, coach, wiggle } = useTable()
  const [phase, setPhase] = useState(0)
  useTick((t) => {
    if (wiggle !== null) setPhase((p) => p + t.deltaMS / 1000)
  })
  const hint = coach?.hint ?? []
  const { app } = useApplication()
  const [drag, setDrag] = useState<Drag | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const lastDrop = useRef(0)

  const kinds = new Map(view?.rack.map((t) => [t.id, t.kind]) ?? [])
  /** Just the tiles really on the rack (a drag can outlive a tile, for one frame). */
  const clean = (r: RackState): RackState => ({
    ...r,
    order: r.order.filter((id) => kinds.has(id)),
    incoming: r.incoming.filter((id) => kinds.has(id)),
    drawn: r.drawn !== null && kinds.has(r.drawn) ? r.drawn : null,
  })
  const ids = rackTiles(clean(rack))
  // Tiles on the rack last time; anything newer flies in (a pick from the wall, a passed tile).
  const before = new Set(usePrevious(ids.join(',')).split(',').filter(Boolean).map(Number))

  // While a tile is dragged the others make room where it would land.
  const shown = clean(drag?.moved ? placeTile(rack, drag.id, dropIndex(drag)) : rack)
  const tiles = rackTiles(shown)
  const xs = rackXs(rackGaps(shown))
  const xOf = new Map(tiles.map((id, i) => [id, xs[i]]))

  /** Converts a window position to stage units. */
  const toStage = useCallback(
    (clientX: number, clientY: number) => {
      const rect = app.canvas.getBoundingClientRect()
      return { x: ((clientX - rect.left) / rect.width) * STAGE_WIDTH, y: ((clientY - rect.top) / rect.height) * STAGE_HEIGHT }
    },
    [app],
  )

  // The window listeners go on with the press itself, so even a very quick click is never missed.
  const stopListening = useRef<(() => void) | null>(null)
  useEffect(() => () => stopListening.current?.(), [])
  const startDrag = (d: Drag) => {
    stopListening.current?.()
    dragRef.current = d
    setDrag(d)
    const move = (e: PointerEvent) => {
      const cur = dragRef.current
      if (!cur) return
      const p = toStage(e.clientX, e.clientY)
      const moved = cur.moved || Math.abs(p.x - cur.startX) > DRAG_PX || Math.abs(p.y - cur.startY) > DRAG_PX
      dragRef.current = { ...cur, pointerX: p.x, moved }
      setDrag(dragRef.current)
    }
    const up = () => {
      stopListening.current?.()
      const cur = dragRef.current
      dragRef.current = null
      setDrag(null)
      if (!cur) return
      if (cur.moved) {
        lastDrop.current = performance.now()
        return placeTileAt(cur.id, dropIndex(cur))
      }
      // A long press only selects: throwing takes a quick click on a tile that's already up.
      if (performance.now() - cur.downAt > LONG_PRESS_MS && !getUi().view?.charleston && getUi().selected.includes(cur.id)) return
      clickTile(cur.id)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    stopListening.current = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      stopListening.current = null
    }
  }

  if (!view) return null

  const origin = wallPoint(view)
  const entry = (id: number): Point | undefined => {
    if (before.has(id)) return undefined
    // Picks come from the wall; Charleston and courtesy tiles slide up from the middle.
    return id === rack.drawn ? origin : { x: 640, y: 420 }
  }
  const draggedId = drag?.moved ? drag.id : null

  return (
    <pixiContainer sortableChildren>
      <Highlights
        tiles={tiles}
        xOf={xOf}
        selected={selected}
        focus={focus}
        fresh={fresh}
        hint={hint}
        drawn={shown.drawn}
        incoming={shown.incoming}
        dragId={draggedId}
      />
      {tiles.map((id) => {
        const isDragged = id === draggedId
        const lifted = selected.includes(id) || isDragged
        const x = isDragged ? drag!.pointerX : xOf.get(id)!
        const y = RACK.y + H / 2 - (lifted ? RACK.lift : hover === id && !drag ? 4 : 0)
        return (
          <RackTile
            key={id}
            id={id}
            kind={kinds.get(id)!}
            x={x}
            y={y}
            from={entry(id)}
            dragged={isDragged}
            rotation={id === wiggle ? Math.sin(phase * 14) * 0.06 * (Math.sin(phase * 1.5) > 0 ? 1 : 0.2) : 0}
            onHover={setHover}
            onDown={(e: FederatedPointerEvent) => {
              if (performance.now() - lastDrop.current < AFTER_DROP_MS) return
              const p = toStage(e.clientX, e.clientY)
              startDrag({
                id,
                startX: p.x,
                startY: p.y,
                pointerX: p.x,
                moved: false,
                downAt: performance.now(),
                slots: ids.map((t) => ({ id: t, x: xOf.get(t) ?? 0 })),
                orderLength: rack.order.filter((t) => t !== id && kinds.has(t)).length,
              })
            }}
          />
        )
      })}
    </pixiContainer>
  )
}

/** One tile on your rack: glides to its slot, follows the pointer exactly while dragged. */
function RackTile({
  id,
  kind,
  x,
  y,
  from,
  dragged,
  rotation,
  onHover,
  onDown,
}: {
  id: number
  kind: Kind
  x: number
  y: number
  from?: Point
  dragged: boolean
  rotation: number
  onHover: (id: number | null) => void
  onDown: (e: FederatedPointerEvent) => void
}) {
  const p = useGlide(x, y, from, 55)
  const glow = glowTexture(kind, drawnCopy(id))
  const at = { x: dragged ? x : p.x, y: dragged ? y : p.y, rotation, scale: RACK.scale, zIndex: dragged ? 10 : 0 }
  return (
    <>
      <pixiSprite
        texture={faceTexture(kind, drawnCopy(id))}
        {...at}
        anchor={0.5}
        eventMode="static"
        cursor={dragged ? 'grabbing' : 'pointer'}
        onPointerOver={() => onHover(id)}
        onPointerOut={() => onHover(null)}
        onPointerDown={onDown}
      />
      {glow && <TileGlow texture={glow} {...at} />}
    </>
  )
}

function Highlights({
  tiles,
  xOf,
  selected,
  focus,
  fresh,
  hint,
  drawn,
  incoming,
  dragId,
}: {
  tiles: number[]
  xOf: Map<number, number>
  selected: number[]
  focus: number | null
  fresh: number[]
  hint: number[]
  drawn: number | null
  incoming: number[]
  dragId: number | null
}) {
  const draw = useCallback(
    (g: Graphics) => {
      g.clear()
      // The Charleston group sits on a little mat of its own.
      if (incoming.length) {
        const xs = incoming.map((id) => xOf.get(id) ?? 0)
        const x0 = Math.min(...xs) - W / 2 - 7
        const x1 = Math.max(...xs) + W / 2 + 7
        g.roundRect(x0, RACK.y - RACK.lift - 9, x1 - x0, H + RACK.lift + 18, 9).fill({ color: 0xfff6e3, alpha: 0.16 })
        g.roundRect(x0, RACK.y - RACK.lift - 9, x1 - x0, H + RACK.lift + 18, 9).stroke({ color: 0xfff6e3, alpha: 0.45, width: 2 })
      }
      tiles.forEach((id) => {
        if (id === dragId) return
        const cx = xOf.get(id) ?? 0
        const lifted = selected.includes(id)
        const top = RACK.y - (lifted ? RACK.lift : 0)
        if (fresh.includes(id)) g.roundRect(cx - W / 2 - 4, top - 4, W + 8, H + 8, 6).fill({ color: 0xc8f169, alpha: 0.85 })
        if (lifted) g.roundRect(cx - W / 2 - 3, top - 3, W + 6, H + 6, 6).fill({ color: 0xffffff, alpha: 0.7 })
        // The drawn tile wears a lime outline while it sits apart.
        if (id === drawn) g.roundRect(cx - W / 2 - 5, top - 5, W + 10, H + 10, 7).stroke({ color: 0xc8f169, width: 3 })
        if (hint.includes(id) && !lifted) g.roundRect(cx - W / 2 - 2, top + H + 3, W + 4, 5, 2).fill({ color: 0x7a3a8c, alpha: 0.9 })
        if (id === focus) g.roundRect(cx - W / 2 - 7, top - 7, W + 14, H + 14, 8).stroke({ color: 0xff7a6b, width: 3 })
      })
    },
    [tiles.join(','), [...xOf.values()].join(','), selected.join(','), focus, fresh.join(','), hint.join(','), drawn, incoming.join(','), dragId],
  )
  return <pixiGraphics draw={draw} />
}
