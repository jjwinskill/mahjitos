import { useCallback, useLayoutEffect, useState } from 'react'
import { goTo, openHappyHour, resumeGameNight, setOverlay, skipTutorial, useTable } from '../game/table'
import { AvatarImg } from './AvatarImg'
import { RecordOverlay } from './RecordOverlay'
import { RulesOverlay } from './RulesOverlay'
import { AchievementsOverlay } from './Achievements'
import { wins } from '../game/gameNight'
import { beginIntro, useIntro } from '../game/intro'
import { Intro, Tagline, introTimingVars } from './Intro'
import { CharacterGallery } from './CharacterGallery'
import { AboutScreen } from './AboutScreen'
import { defaultCardId } from '../cards/registry'

/**
 * The title screen. The first time it appears in a visit it plays the intro (src/game/intro.ts):
 * "Press start" if sound is still locked, then a four-second boot-up that animates this screen's own
 * title into place, so the menu simply pops in when it ends.
 */
export function MenuScreen() {
  const { night, account, overlay, progress, stats, settings } = useTable()
  const firstTime = !progress.skippedTutorial && progress.lessonsDone.length === 0 && stats.games === 0
  const { phase, pressed } = useIntro()
  useLayoutEffect(() => beginIntro(settings.stillBackground), [])
  const menuShown = phase === 'off' || phase === 'handoff'
  const popIn = phase === 'handoff'
  const running = phase === 'playing' || phase === 'handoff'
  // The Character Gallery and About open over the menu, like its other panels.
  const [page, setPage] = useState<null | 'characters' | 'about'>(null)
  const closePage = useCallback(() => setPage(null), [])
  return (
    <div className={`ui${running ? ' intro-run' : ''}`} style={phase === 'off' ? undefined : introTimingVars()}>
      <Intro phase={phase} pressed={pressed} />
      <div style={{ position: 'absolute', top: 80, width: '100%', textAlign: 'center', visibility: phase === 'press' ? 'hidden' : 'visible' }}>
        <h1 className="menu-title" style={{ fontSize: 104, color: '#fff6e3', textShadow: '0 6px 0 #1d2b33', letterSpacing: 4 }}>
          Mahjitos{phase === 'playing' && <span className="intro-glint" aria-hidden>Mahjitos</span>}
        </h1>
        <div className="menu-tagline" aria-label="Mah Jongg with a twist" style={{ fontSize: 26, color: '#c8f169', marginTop: 8 }}><Tagline /></div>
        {menuShown && <div className={popIn ? 'menu-pop' : undefined} style={{ fontSize: 16, color: '#fff6e3', opacity: 0.75, marginTop: 6 }}>Twenty-one opponents, one table, and {defaultCardId() === 'practice-card' ? 'the Mahjitos Card' : "your family's card"}.</div>}
      </div>
      <div className={`live${popIn ? ' menu-pop-col' : ''}`} key={menuShown ? 'menu' : 'waiting'} style={{ position: 'absolute', left: 0, right: 0, top: 296, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, visibility: menuShown ? 'visible' : 'hidden' }}>
        {night && (
          <button className="btn primary" style={{ fontSize: 24, width: 340 }} onClick={resumeGameNight} autoFocus>
            Resume Game Night
            <div style={{ fontSize: 15, fontWeight: 400 }}>
              {night.games.length} game{night.games.length === 1 ? '' : 's'} played · you have {wins(night)[0]} 🍸
            </div>
          </button>
        )}
        <button className={`btn ${night ? 'lime' : 'primary'}`} style={{ fontSize: 22, width: 340 }} onClick={() => goTo('setup')} autoFocus={!night}>
          New Game Night
        </button>
        {firstTime && (
          <div className="panel" style={{ width: 520, textAlign: 'center', padding: '10px 14px' }}>
            <div style={{ fontSize: 17, marginBottom: 8 }}>First time? Gary will teach you, one short lesson at a time.</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <button className="btn primary small" onClick={openHappyHour}>
                Start the lessons
              </button>
              <button className="btn small" onClick={skipTutorial}>
                I know how to play
              </button>
            </div>
          </div>
        )}
        <div style={{ display: 'flex', gap: 12, whiteSpace: 'nowrap' }}>
          <button className="btn mint" style={{ width: 230 }} onClick={openHappyHour}>
            Learn to Play
            <div className="menu-sub">Gary's Happy Hour lessons</div>
          </button>
          <button className="btn mint" style={{ width: 170 }} onClick={() => setPage('characters')}>
            Characters
          </button>
          <button className="btn mint" style={{ width: 130 }} onClick={() => goTo('card')}>
            Card
          </button>
        </div>
        <div style={{ display: 'flex', gap: 12, whiteSpace: 'nowrap' }}>
          <button className="btn mint" style={{ width: 160 }} onClick={() => setOverlay('record')}>
            Your record
          </button>
          <button className="btn mint" style={{ width: 164 }} onClick={() => setOverlay('achievements')}>
            Achievements
          </button>
          <button className="btn" style={{ width: 130 }} onClick={() => goTo('settings')}>
            Settings
          </button>
          <button className="btn" style={{ width: 96 }} onClick={() => setOverlay('rules')}>
            Rules
          </button>
          <button className="btn" style={{ width: 100 }} onClick={() => setPage('about')}>
            About
          </button>
        </div>
      </div>
      {account && menuShown && (
        <div className={`panel live${popIn ? ' menu-pop menu-pop-late' : ''}`} style={{ position: 'absolute', right: 20, top: 20, display: 'flex', alignItems: 'center', gap: 10, padding: '6px 12px' }}>
          <AvatarImg spec={account.avatar} scale={1.25} />
          <div>
            <div style={{ fontSize: 14, opacity: 0.75 }}>Playing as</div>
            <b style={{ fontSize: 18 }}>{account.name}</b>
          </div>
          <button className="btn small" onClick={() => goTo('players')}>
            Switch
          </button>
        </div>
      )}
      {overlay === 'record' && <RecordOverlay />}
      {overlay === 'rules' && <RulesOverlay />}
      {overlay === 'achievements' && <AchievementsOverlay />}
      {page === 'characters' && <CharacterGallery onClose={closePage} />}
      {page === 'about' && <AboutScreen onClose={closePage} />}
    </div>
  )
}
