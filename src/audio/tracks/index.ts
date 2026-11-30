/**
 * The track catalog: every track's id, its data, and which venue it belongs to. Venue ids are
 * plain strings here, so the music doesn't depend on the venue art.
 */

import type { TrackData } from '../music'
import { CHA_CHA_COURTYARD, GOLDEN_HOUR_SON } from './havanaPatio'
import { KETTLES_ON, RAIN_ON_THE_WINDOW } from './homeGame'
import { LESSONS } from './lessons'
import { MENU } from './menu'
import { NEON_AFTER_MIDNIGHT, VELVET_BOOTH } from './nightLounge'
import { CAMPFIRE_WALTZ, LANTERN_TRAIL } from './rainierLodge'
import { MONORAIL_SWING, SATELLITE_BEGUINE } from './spaceNeedle'

/** Every track, in picker order. */
export const TRACK_IDS = [
  'menu',
  'lessons',
  'home-game-1',
  'home-game-2',
  'havana-patio-1',
  'havana-patio-2',
  'night-lounge-1',
  'night-lounge-2',
  'rainier-lodge-1',
  'rainier-lodge-2',
  'space-needle-1',
  'space-needle-2',
] as const

export type TrackId = (typeof TRACK_IDS)[number]

export const MUSIC_VENUES = ['home-game', 'havana-patio', 'night-lounge', 'rainier-lodge', 'space-needle'] as const

export type MusicVenue = (typeof MUSIC_VENUES)[number]

export const TRACKS: Record<TrackId, TrackData> = {
  menu: MENU,
  lessons: LESSONS,
  'home-game-1': RAIN_ON_THE_WINDOW,
  'home-game-2': KETTLES_ON,
  'havana-patio-1': GOLDEN_HOUR_SON,
  'havana-patio-2': CHA_CHA_COURTYARD,
  'night-lounge-1': VELVET_BOOTH,
  'night-lounge-2': NEON_AFTER_MIDNIGHT,
  'rainier-lodge-1': CAMPFIRE_WALTZ,
  'rainier-lodge-2': LANTERN_TRAIL,
  'space-needle-1': SATELLITE_BEGUINE,
  'space-needle-2': MONORAIL_SWING,
}

/** Each venue's two tracks, in the order they alternate. */
export const VENUE_TRACKS: Record<MusicVenue, readonly [TrackId, TrackId]> = {
  'home-game': ['home-game-1', 'home-game-2'],
  'havana-patio': ['havana-patio-1', 'havana-patio-2'],
  'night-lounge': ['night-lounge-1', 'night-lounge-2'],
  'rainier-lodge': ['rainier-lodge-1', 'rainier-lodge-2'],
  'space-needle': ['space-needle-1', 'space-needle-2'],
}

export interface TrackInfo {
  id: TrackId
  /** Display name for the picker. */
  title: string
  blurb: string
  /** The venue it belongs to, or null for the menu and lessons. */
  venue: MusicVenue | null
}

const venueOf = (id: TrackId): MusicVenue | null => MUSIC_VENUES.find((v) => VENUE_TRACKS[v].includes(id)) ?? null

/** Every track with its display name, in picker order. */
export const TRACK_LIST: readonly TrackInfo[] = TRACK_IDS.map((id) => ({ id, title: TRACKS[id].title, blurb: TRACKS[id].blurb, venue: venueOf(id) }))
