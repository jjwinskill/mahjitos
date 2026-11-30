import { useTick } from '@pixi/react'
import { Texture } from 'pixi.js'
import { useEffect, useRef, useState } from 'react'
import { toCanvas, type PixelImage } from '../art/pixels'
import { whenIdle } from './idle'
import {
  AMBIENT_FRAMES,
  AMBIENT_FRAME_MS,
  HATCH_CENTER,
  HATCH_SIZE,
  VENUE_SCALE,
  venueAmbient,
  venueBackdrop,
  venueHatch,
  venueHasLettering,
  venueLettering,
  venueTable,
  venueTray,
  LETTERING_SCALE,
  type VenueId,
} from '../art/venues'
import { kitTray } from '../game/kits'
import { useTable } from '../game/table'

const cache = new Map<string, Texture>()
function texture(key: string, draw: () => PixelImage): Texture {
  let t = cache.get(key)
  if (!t) {
    t = Texture.from(toCanvas(draw()))
    t.source.scaleMode = 'nearest'
    cache.set(key, t)
  }
  return t
}

/** Builds a venue's whole ambient loop while the browser is idle, so no frame is drawn the first time it comes round. */
function useWarmAmbient(venue: VenueId, still: boolean): void {
  useEffect(() => {
    if (still) return
    let f = 0
    return whenIdle(() => {
      texture(`amb:${venue}:${f}`, () => venueAmbient(venue, f))
      return ++f < AMBIENT_FRAMES
    })
  }, [venue, still])
}

/** The room behind the table, with its slow ambient loop (rain, string lights, neon), and your tray (the venue's kit rack, or your swap). */
export function VenueBackdrop({ venue, still }: { venue: VenueId; still: boolean }) {
  const tray = kitTray(useTable().settings.kits, venue)
  useWarmAmbient(venue, still)
  const [frame, setFrame] = useState(0)
  const last = useRef(performance.now())
  useTick(() => {
    if (still) return
    const now = performance.now()
    if (now - last.current >= AMBIENT_FRAME_MS[venue]) {
      last.current = now
      setFrame((f) => (f + 1) % AMBIENT_FRAMES)
    }
  })
  const f = still ? 0 : frame
  return (
    <pixiContainer>
      <pixiSprite texture={texture(`bg:${venue}`, () => venueBackdrop(venue))} scale={VENUE_SCALE} />
      <pixiSprite texture={texture(`amb:${venue}:${f}`, () => venueAmbient(venue, f))} scale={VENUE_SCALE} />
      <pixiSprite texture={texture(`table:${venue}`, () => venueTable(venue))} scale={VENUE_SCALE} />
      {venueHasLettering(venue) && (
        <pixiSprite texture={texture(`letters:${venue}`, () => venueLettering(venue)!)} scale={VENUE_SCALE / LETTERING_SCALE} />
      )}
      <pixiSprite texture={texture(`tray:${tray.id}`, () => venueTray(tray))} scale={VENUE_SCALE} />
    </pixiContainer>
  )
}

/** The automatic table's center hatch: 0 closed, 1 open. */
export function VenueHatch({ venue, open }: { venue: VenueId; open: number }) {
  const step = Math.round(Math.min(1, Math.max(0, open)) * 8) / 8
  return (
    <pixiSprite
      texture={texture(`hatch:${venue}:${step}`, () => venueHatch(venue, step))}
      x={(HATCH_CENTER.x - HATCH_SIZE / 2) * VENUE_SCALE}
      y={(HATCH_CENTER.y - HATCH_SIZE / 2) * VENUE_SCALE}
      scale={VENUE_SCALE}
    />
  )
}
