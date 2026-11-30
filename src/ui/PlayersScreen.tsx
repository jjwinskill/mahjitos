import { loadAccounts } from '../game/accounts'
import { chooseAccount, editAvatar, removeAccount, useTable } from '../game/table'
import { AvatarImg } from './AvatarImg'

/** Who's playing? Everyone on this computer gets their own record, settings and unlocks. */
export function PlayersScreen() {
  const { account } = useTable()
  const accounts = loadAccounts()
  return (
    <div className="ui">
      <div style={{ position: 'absolute', top: 60, width: '100%', textAlign: 'center' }}>
        <h1 style={{ fontSize: 96, color: '#fff6e3', textShadow: '0 6px 0 #1d2b33', letterSpacing: 4 }}>Mahjitos</h1>
        <div style={{ fontSize: 26, color: '#c8f169', marginTop: 10 }}>Who's playing?</div>
      </div>
      <div className="live" style={{ position: 'absolute', left: 100, right: 100, top: 270, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 18 }}>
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
