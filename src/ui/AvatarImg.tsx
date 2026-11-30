import type { AvatarMood } from '../art/avatar'
import { avatar, type AvatarSpec } from '../art/avatar'
import { scaleUp, toCanvas } from '../art/pixels'

const cache = new Map<string, string>()

/** A player's avatar (40 x 40 art) at a display scale; drawn at twice that so it stays crisp. */
export function AvatarImg({ spec, mood = 'idle', scale = 1 }: { spec: AvatarSpec; mood?: AvatarMood; scale?: number }) {
  const src = Math.max(1, Math.round(scale * 2))
  const key = `${JSON.stringify(spec)}:${mood}:${src}`
  let url = cache.get(key)
  if (!url) {
    url = toCanvas(scaleUp(avatar(spec, mood), src)).toDataURL()
    cache.set(key, url)
  }
  return <img className="tile-img" src={url} width={40 * scale} height={40 * scale} alt="" draggable={false} />
}
