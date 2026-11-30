import { useLayoutEffect } from 'react'
import { loadAccounts } from '../game/accounts'
import { beginIntro, useIntro } from '../game/intro'
import { chooseAccount, editAvatar, removeAccount, useTable } from '../game/table'
import { AvatarImg } from './AvatarImg'
import { Intro, IntroTitle, introTimingVars } from './Intro'

/**
 * Who's playing? Everyone on this computer gets their own record, settings and unlocks. A first visit
 * starts here (there's no player yet), so it opens like the title screen: Press start, then the intro,
 * and the players pop in at the handoff. The intro plays once a page load, on whichever screen comes first.
 */
export function PlayersScreen() {
  const { account, settings } = useTable()
  const accounts = loadAccounts()
  const { phase, pressed } = useIntro()
  useLayoutEffect(() => beginIntro(settings.stillBackground), [])
  const shown = phase === 'off' || phase === 'handoff'
  const running = phase === 'playing' || phase === 'handoff'
  return (
    <div className={`ui${running ? ' intro-run' : ''}`} style={phase === 'off' ? undefined : introTimingVars()}>
      <Intro phase={phase} pressed={pressed} />
      <IntroTitle phase={phase} line="Who's playing?" lineStyle={{ fontSize: 24, opacity: 1, marginTop: 10 }} />
      <div
        className={`live${phase === 'handoff' ? ' menu-pop-col' : ''}`}
        key={shown ? 'players' : 'waiting'}
        style={{ position: 'absolute', left: 100, right: 100, top: 300, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 18, visibility: shown ? 'visible' : 'hidden' }}
      >
        {accounts.map((a) => (
          <div key={a.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <button
              className={`btn player-card ${account?.id === a.id ? 'lime' : ''}`}
              style={{ width: 170, padding: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}
              onClick={() => chooseAccount(a)}
            >
              <AvatarImg spec={a.avatar} scale={2.5} mood="happy" />
              <span style={{ fontSize: 20 }}>{a.name}</span>
            </button>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn small" onClick={() => editAvatar(a)}>
                Edit
              </button>
              <button
                className="btn small"
                onClick={() => {
                  if (confirm(`Remove ${a.name} and all of their games, unlocks and settings? This can't be undone.`)) removeAccount(a)
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        <button
          className="btn primary"
          style={{ width: 170, height: 162, fontSize: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          onClick={() => editAvatar(null)}
        >
          <span style={{ fontSize: 48 }}>+</span>
          New player
        </button>
      </div>
    </div>
  )
}
