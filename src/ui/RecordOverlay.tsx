import { CAST } from '../cast/cast'
import { characterUnlocked, setOverlay, useTable } from '../game/table'
import { Portrait } from './Portrait'
import { ACHIEVEMENTS } from '../game/achievements'

/** Your lifetime record, overall and against each opponent. */
export function RecordOverlay() {
  const { stats, account, progress } = useTable()
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '–')
  return (
    <div className="modal-backdrop live" onClick={() => setOverlay(null)}>
      <div className="panel modal scroll" style={{ width: 900, maxHeight: 640 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 28 }}>{account ? `${account.name}'s` : 'Your'} record</h2>
          <span style={{ display: 'flex', gap: 8 }}>
            <button className="btn small mint" onClick={() => setOverlay('achievements')}>
              🏆 {(progress.achievements ?? []).length} of {ACHIEVEMENTS.length}
            </button>
            <button className="btn small" onClick={() => setOverlay(null)}>
              Close
            </button>
          </span>
        </div>
        <div style={{ display: 'flex', gap: 24, fontSize: 17, margin: '10px 0 16px', flexWrap: 'wrap' }}>
          <span>
            <b>{stats.games}</b> games
          </span>
          <span>
            <b>{stats.wins}</b> Mah Jonggs ({pct(stats.wins, stats.games)})
          </span>
          <span>
            <b>{stats.selfPicks}</b> self-picked
          </span>
          <span>
            <b>{stats.jokerless}</b> jokerless
          </span>
          <span>
            <b>{stats.nightsWon}</b> of <b>{stats.nights}</b> Game Nights won
          </span>
          {stats.best && (
            <span>
              Best hand: <b>{stats.best.section} #{stats.best.line}</b> for {stats.best.value}
            </span>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          {CAST.map((c) => {
            const r = stats.byOpponent[c.id]
            const open = characterUnlocked(c.id)
            return (
              <div key={c.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 8, border: '2px solid rgba(29,43,51,0.2)', borderRadius: 8 }}>
                <Portrait id={c.id} locked={!open} mood={r && r.yourWins > r.theirWins ? 'sad' : 'idle'} />
                <div style={{ fontSize: 14 }}>
                  <b>{open ? c.name : '???'}</b>
                  {r ? (
                    <div>
                      {r.games} games · you won {r.yourWins}, they won {r.theirWins}
                      <br />
                      ahead in {r.nightsAhead} of {r.nights} nights
                    </div>
                  ) : (
                    <div style={{ opacity: 0.6 }}>Haven't played yet</div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
