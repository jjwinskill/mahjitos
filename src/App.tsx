import { useEffect } from 'react'
import { installAudioUnlock, playSfx, setMuted, setVolumes, startMusic, stopMusic } from './audio'
import { introHoldsMusic, sceneGlassesShown, useIntro } from './game/intro'
import { getUi, useTable, type TableUi } from './game/table'
import { musicFor } from './game/sound'
import { useKeys } from './game/useKeys'
import { Stage } from './stage/Stage'
import { TableScene } from './table/TableScene'
import { MenuScene } from './table/MenuScene'
import { characterUnlocked, unlockEveryone } from './game/table'
import { typeKey } from './game/secretCode'
import { CAST } from './cast/cast'
import { CardScreen } from './ui/CardScreen'
import { MenuScreen } from './ui/MenuScreen'
import { AvatarScreen } from './ui/AvatarScreen'
import { PlayersScreen } from './ui/PlayersScreen'
import { HappyHourScreen } from './ui/HappyHourScreen'
import { LessonScreen } from './ui/LessonScreen'
import { SettingsScreen } from './ui/SettingsScreen'
import { SetupScreen } from './ui/SetupScreen'
import { TableHud } from './ui/TableHud'
import { Toast } from './ui/Toast'
import { AchievementBanner } from './ui/Achievements'
import { Finale } from './ui/Finale'
import { useState } from 'react'
import type { CharacterId } from './cast/cast'
import { TilePackOverlay } from './ui/TilePackOverlay'
import { MuteButton } from './ui/MuteButton'
import './ui/ui.css'

/** Sound that follows the app: unlock on first click, music per screen, taps on buttons. */
function useAppSound(ui: TableUi) {
  useEffect(() => {
    const s = getUi().settings
    setVolumes({ music: s.music, sfx: s.sfx, voices: s.voices })
    setMuted(s.muted)
    const stop = installAudioUnlock()
    const tap = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest?.('.btn')) playSfx('uiTap')
    }
    document.addEventListener('click', tap)
    return () => {
      stop()
      document.removeEventListener('click', tap)
    }
  }, [])
  // The title intro's sting owns the sound while it plays; the menu music fades in at its handoff.
  const hold = introHoldsMusic(useIntro().phase)
  const track = musicFor(ui)
  useEffect(() => {
    if (hold) stopMusic(250)
    else startMusic(track)
  }, [track, hold])
}

/**
 * The secret code: typing "mojito" on the menu (the Characters gallery included) or on Game Night
 * setup unlocks everyone. Keys typed into a text box, such as a player's name, don't count.
 */
function useSecretCode(active: boolean) {
  useEffect(() => {
    if (!active) return
    let typed = ''
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      const next = typeKey(typed, e.key)
      typed = next.typed
      if (next.done) unlockEveryone()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])
}

export function App() {
  const ui = useTable()
  const { screen, settings } = ui
  const { phase } = useIntro()
  const backdrop = screen === 'menu' || screen === 'players' || screen === 'avatar'
  useKeys()
  useAppSound(ui)
  useSecretCode(screen === 'menu' || screen === 'setup')
  return (
    <Stage
      scene={
        screen === 'table' ? (
          <TableScene />
        ) : backdrop ? (
          <MenuScene cast={CAST.filter((c) => characterUnlocked(c.id)).map((c) => c.id)} still={settings.stillBackground} glasses={sceneGlassesShown(phase)} />
        ) : null
      }
      overlay={
        <>
        {screen === 'players' ? (
          <PlayersScreen />
        ) : screen === 'avatar' ? (
          <AvatarScreen />
        ) : screen === 'menu' ? (
          <MenuScreen />
        ) : screen === 'happyHour' ? (
          <HappyHourScreen />
        ) : screen === 'lesson' ? (
          <LessonScreen />
        ) : screen === 'setup' ? (
          <SetupScreen />
        ) : screen === 'settings' ? (
          <SettingsScreen />
        ) : screen === 'card' ? (
          <CardScreen />
        ) : (
          <TableHud />
        )}
        {MENU_MUTE_SCREENS.includes(screen) && phase === 'off' && (
          <div className="ui">
            <MuteButton style={MENU_MUTE} />
          </div>
        )}
        <TilePackOverlay />
        <Toast />
        <AchievementBanner />
        {import.meta.env.DEV && <FinalePreview />}
        </>
      }
    />
  )
}

/**
 * The master mute on the menus, in a corner of its own (the table draws its own, in TableHud). The
 * other screens fill the stage edge to edge, so they rely on V. It waits for the title intro to end.
 */
const MENU_MUTE_SCREENS: readonly string[] = ['menu', 'players', 'settings']
const MENU_MUTE = { left: 20, top: 20 }

/** Development only: `?finale=win|lose|wall[&who=jimothy]` plays a finale over any screen. */
function FinalePreview() {
  const params = new URLSearchParams(window.location.search)
  const kind = params.get('finale')
  const [open, setOpen] = useState(!!kind)
  const { account } = useTable()
  if (!open || !kind) return null
  const who = (params.get('who') ?? 'gary') as CharacterId
  const winner = kind === 'win' ? 0 : kind === 'lose' ? 1 : null
  return (
    <Finale
      result={{ winner, reason: winner === null ? 'wall' : undefined, payments: [0, 0, 0, 0] }}
      avatar={account?.avatar ?? null}
      winner={kind === 'lose' ? who : null}
      winnerName={CAST.find((c) => c.id === who)?.name ?? who}
      onDone={() => setOpen(false)}
    />
  )
}
