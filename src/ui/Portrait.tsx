import { useEffect, useState } from 'react'
import { MOODS, portrait, seasonOn, silhouette, type Mood, type PortraitId, type Season } from '../art/portraits'
import { scaleUp, toCanvas, type PixelImage } from '../art/pixels'

const cache = new Map<string, string>()

/** The season a portrait dresses for: the one asked for, or today's (the Lenin statue's holiday wear). */
export function seasonFor(season: Season | undefined, now: Date = new Date()): Season {
  return season ?? seasonOn(now)
}

/** The cache key for a drawn portrait: who, which face (or the silhouette), the scale and the season. */
export function portraitKey(id: PortraitId, mood: Mood | 'locked', scale: number, season: Season): string {
  return `${id}:${mood}:${scale}:${season}`
}

/** The pixels: the silhouette while locked (it gives nothing away, the season included), else the face in its season's dress. */
export function portraitArt(id: PortraitId, mood: Mood | 'locked', season: Season): PixelImage {
  return mood === 'locked' ? silhouette(id) : portrait(id, mood, season)
}

function url(id: PortraitId, mood: Mood | 'locked', scale: number, season: Season): string {
  const key = portraitKey(id, mood, scale, season)
  let u = cache.get(key)
  if (!u) {
    u = toCanvas(scaleUp(portraitArt(id, mood, season), scale)).toDataURL()
    cache.set(key, u)
  }
  return u
}

/**
 * A character's pixel portrait (40 x 40 art) at an integer scale; `locked` shows the silhouette.
 * Anyone in PORTRAIT_IDS (src/art/portraits.ts) can sit for one. It dresses for today's season
 * unless `season` says otherwise.
 */
export function Portrait({
  id,
  mood = 'idle',
  scale = 1,
  locked = false,
  season,
}: {
  id: PortraitId
  mood?: Mood
  scale?: number
  locked?: boolean
  season?: Season
}) {
  return (
    <img
      className="tile-img"
      // Drawn at twice the display size so the browser only ever halves it (stays crisp).
      src={url(id, locked ? 'locked' : mood, Math.max(1, Math.round(scale * 2)), seasonFor(season))}
      width={40 * scale}
      height={40 * scale}
      alt=""
      draggable={false}
    />
  )
}

/** True for a moment every few seconds: when a face should have its eyes shut. */
export function useBlink(on = true): boolean {
  const [blink, setBlink] = useState(false)
  useEffect(() => {
    if (!on) return
    let timer = 0
    const next = () => {
      timer = window.setTimeout(() => {
        setBlink(true)
        timer = window.setTimeout(() => {
          setBlink(false)
          next()
        }, 140)
      }, 2200 + Math.random() * 4200)
    }
    next()
    return () => window.clearTimeout(timer)
  }, [on])
  return blink
}

// The talking and blinking frames arrive with the portrait polish; until a build has them, the
// live portrait simply holds still.
const LIVE = (MOODS as readonly string[]).includes('blink') && (MOODS as readonly string[]).includes('talk')

/**
 * A portrait that feels alive: it blinks every few seconds, and while `talking` its mouth
 * flaps between the talk and idle frames. Only the idle and think faces blink or talk; a big
 * expression (happy, sad, shocked, annoyed) holds.
 */
export function LivePortrait({
  id,
  mood = 'idle',
  talking = false,
  asleep = false,
  scale = 2,
  season,
}: {
  id: PortraitId
  mood?: Mood
  talking?: boolean
  /** Eyes closed (Pearl's naps). */
  asleep?: boolean
  scale?: number
  season?: Season
}) {
  const blink = useBlink(LIVE)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!LIVE || !talking) return
    const iv = window.setInterval(() => setOpen((o) => !o), 140)
    return () => {
      window.clearInterval(iv)
      setOpen(false)
    }
  }, [talking])
  const calm = mood === 'idle' || mood === 'think'
  let shown: Mood = mood
  if (LIVE && asleep) shown = 'blink' as Mood
  else if (LIVE && calm && talking && open) shown = 'talk' as Mood
  else if (LIVE && calm && blink) shown = 'blink' as Mood
  return <Portrait id={id} mood={shown} scale={scale} season={season} />
}
