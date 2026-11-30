/**
 * Mahjitos audio: everything synthesized live with the Web Audio API (no audio files).
 *
 * Typical wiring:
 *   installAudioUnlock()                       // once, at startup
 *   setVolumes(settings.volumes)               // { music, sfx, voices }, 0 to 1 each
 *   startMusic('menu')                         // starts once the first click unlocks audio
 *   startMusic(chooseTrack(settings.music, venue, gameNumber))   // at the table
 *   playSfx('discard', { pan: -0.4 })
 *   babble(line, character(id).voice)
 *   setTension(nearestToWin)                   // 0..1
 *
 * Every function is a safe no-op where Web Audio isn't available (tests, Node).
 */

export {
  audioSupported,
  getVolumes,
  installAudioUnlock,
  isAudioReady,
  isMuted,
  onAudioReady,
  setMuted,
  setVolumes,
  toggleMute,
  unlockAudio,
  DEFAULT_VOLUMES,
} from './engine'
export type { Channel, Volumes } from './engine'

export { playSfx, SFX_NAMES } from './sfx'
export type { SfxName, SfxOptions } from './sfx'

export { babble, isEmojiLine, syllableCount } from './voices'
export type { VoiceParams } from './voices'

export {
  chooseTrack,
  currentMusic,
  isTrackId,
  MUSIC_CHOICES,
  MUSIC_VENUES,
  setTension,
  startMusic,
  stopMusic,
  TABLE_TRACK,
  TRACK_IDS,
  TRACK_LIST,
  trackSeconds,
  VENUE_TRACKS,
  venueTracks,
} from './music'
export type { MusicChoice, MusicVenue, TrackId, TrackInfo, TrackName } from './music'
