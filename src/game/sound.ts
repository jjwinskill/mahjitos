import { chooseTrack, playSfx, type SfxName, type TrackId } from '../audio'
import type { GameEvent } from '../engine/game/types'
import type { Seat } from '../engine/seats'
import type { GameNight } from './gameNight'
import type { TableUi } from './table'

/** Stereo position of each seat: you in the middle, right on the right, left on the left. */
const PAN: Record<Seat, number> = { 0: 0, 1: 0.55, 2: 0, 3: -0.55 }

/** The sound for a table event, if it has one. */
export function soundFor(e: GameEvent): [SfxName, number] | null {
  switch (e.type) {
    case 'discarded':
      return ['discard', PAN[e.seat]]
    case 'drew':
      return ['pick', 0]
    case 'charlestonPassed':
      return ['pass', 0]
    case 'received':
      return e.tiles.length ? ['receive', 0] : null
    case 'called':
      return e.claim === 'expose' ? ['call', PAN[e.seat]] : null
    case 'exposed':
      return ['expose', PAN[e.seat]]
    case 'jokerExchanged':
      return ['jokerSwap', PAN[e.seat]]
    case 'ended':
      return e.result.winner === null ? ['wallGame', 0] : ['mahjongg', PAN[e.result.winner]]
    case 'deadHand':
      return ['deadHand', PAN[e.seat]]
    case 'swapped':
      return ['whine', PAN[e.by]]
    default:
      return null
  }
}

export function playEvents(events: GameEvent[]) {
  for (const e of events) {
    const s = soundFor(e)
    if (s) playSfx(s[0], { pan: s[1] })
  }
}

/** Which game of the night this is, from 0. A finished game keeps its number until the next one starts. */
export function gameNumberInNight(night: GameNight): number {
  return night.current?.phase === 'ended' ? Math.max(0, night.games.length - 1) : night.games.length
}

/**
 * The music for where you are. Happy Hour and its lessons play the lessons track. A Game Night plays
 * the music setting's track, or with 'auto' the venue's two tracks, alternating game by game.
 * Settings plays a picked track so you can hear it; everywhere else plays the menu track.
 */
export function musicFor(ui: Pick<TableUi, 'screen' | 'tutorial' | 'night' | 'settings'>): TrackId {
  const choice = ui.settings.musicTrack
  if (ui.screen === 'happyHour' || ui.screen === 'lesson' || (ui.screen === 'table' && ui.tutorial)) return 'lessons'
  if (ui.screen === 'table') return chooseTrack(choice, ui.night?.setup.venue ?? 'home-game', ui.night ? gameNumberInNight(ui.night) : 0)
  if (ui.screen === 'settings' && choice !== 'auto') return chooseTrack(choice, 'home-game')
  return 'menu'
}
