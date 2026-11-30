import { CLASSIC, tileSetById, type TileSet } from '../art/tileSets'
import { TRAYS, type Tray } from '../art/trays'
import { VENUE_IDS, VENUES, type VenueId, type VenueKit } from '../art/venues'
import type { Progress } from './progress'
import { tileSetFor } from './tileSetUnlocks'

/**
 * Venue kits (docs/plan-qol.md, Q11). Each venue starts on its own tile set, rack, mat and music
 * (VENUES in art/venues.ts). A player can swap the set or the rack for one venue in Game Night
 * setup, or for every venue at once in Settings; the swaps are saved in their settings, so they're
 * per venue and per player. The mat always stays with the venue, and the music follows the venue
 * unless a track is picked in Settings (audio/music.ts, chooseTrack).
 */

/** The parts of a kit a player can swap. */
export type KitPart = 'tileSet' | 'tray'

/** One venue's swaps: a set or rack picked over the kit's own. A missing part is the kit's. */
export type KitSwap = Partial<Record<KitPart, string>>

/** Every venue's swaps, by venue id. A missing venue has no swaps. */
export type KitSwaps = Partial<Record<VenueId, KitSwap>>

/** Happy Hour lessons draw Classic whatever the swaps: their words describe the traditional tiles. */
export const LESSON_TILE_SET: TileSet = CLASSIC

export function isVenueId(v: unknown): v is VenueId {
  return typeof v === 'string' && (VENUE_IDS as readonly string[]).includes(v)
}

/** A venue's own kit; an unknown venue gets the Home Game's. */
export function venueKit(venue: string): VenueKit {
  return (VENUES.find((v) => v.id === venue) ?? VENUES[0]).kit
}

/** The swap saved for one part of a venue's kit, if any. */
export function swapOf(swaps: KitSwaps | undefined, venue: string, part: KitPart): string | undefined {
  return isVenueId(venue) ? swaps?.[venue]?.[part] : undefined
}

/**
 * The tile set a venue's table draws for this player: their swap if they've earned it and this
 * build has it (the family's own set isn't on the website), otherwise the kit's.
 */
export function kitTileSet(swaps: KitSwaps | undefined, venue: string, p: Progress): TileSet {
  return tileSetFor(swapOf(swaps, venue, 'tileSet'), venue, p)
}

/** The rack a venue's table shows: the player's swap, or the kit's. */
export function kitTray(swaps: KitSwaps | undefined, venue: string): Tray {
  const id = swapOf(swaps, venue, 'tray')
  return TRAYS.find((t) => t.id === id) ?? TRAYS.find((t) => t.id === venueKit(venue).tray) ?? TRAYS[0]
}

/** Is this the part the venue's kit starts on? Old set ids count as the sets that replaced them. */
function isKitPart(venue: VenueId, part: KitPart, id: string): boolean {
  const own = venueKit(venue)[part]
  return part === 'tileSet' ? (tileSetById(id)?.id ?? id) === own : id === own
}

/**
 * The swaps with one part of one venue's kit changed. Picking the kit's own part (or undefined)
 * clears the swap, so a venue with nothing swapped keeps no entry.
 */
export function withSwap(swaps: KitSwaps | undefined, venue: VenueId, part: KitPart, id: string | undefined): KitSwaps {
  const mine: KitSwap = { ...swaps?.[venue] }
  if (id === undefined || isKitPart(venue, part, id)) delete mine[part]
  else mine[part] = id
  const out: KitSwaps = { ...swaps }
  if (Object.keys(mine).length) out[venue] = mine
  else delete out[venue]
  return out
}

/** The same part at every venue (Settings' picks), or undefined to put every venue back on its kit's. */
export function everywhere(swaps: KitSwaps | undefined, part: KitPart, id: string | undefined): KitSwaps {
  return VENUE_IDS.reduce((out, v) => withSwap(out, v, part, id), swaps ?? {})
}

/** A swap Settings and setup can show: one naming a set this build lacks counts as none. */
function shownSwap(swaps: KitSwaps | undefined, venue: VenueId, part: KitPart): string | undefined {
  const id = swaps?.[venue]?.[part]
  if (id === undefined) return undefined
  if (part === 'tileSet') return tileSetById(id)?.id
  return TRAYS.some((t) => t.id === id) ? id : undefined
}

/**
 * What a part looks like across the venues, for Settings: 'kit' when no venue swaps it, an id when
 * every venue ends up with that one, or null when they differ.
 */
export function everywhereChoice(swaps: KitSwaps | undefined, part: KitPart): string | null {
  const shown = VENUE_IDS.map((v) => shownSwap(swaps, v, part))
  if (shown.every((id) => id === undefined)) return 'kit'
  const each = VENUE_IDS.map((v, i) => shown[i] ?? venueKit(v)[part])
  return each.every((id) => id === each[0]) ? each[0] : null
}

/** Keeps only well-formed swaps (a hand-edited save, a newer build's venue). */
export function validSwaps(v: unknown): KitSwaps {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: KitSwaps = {}
  for (const venue of VENUE_IDS) {
    const swap = (v as Record<string, unknown>)[venue]
    if (!swap || typeof swap !== 'object') continue
    const keep: KitSwap = {}
    for (const part of ['tileSet', 'tray'] as const) {
      const id = (swap as Record<string, unknown>)[part]
      if (typeof id === 'string' && id) keep[part] = id
    }
    if (Object.keys(keep).length) out[venue] = keep
  }
  return out
}
