import { ACHIEVEMENTS } from '../game/achievements'
import { answerFirstNight, openFromMore, setOverlay, useTable } from '../game/table'
import { Portrait } from './Portrait'

/**
 * Settings & More, over the title screen: everything that isn't playing, learning or meeting the cast,
 * so the title screen keeps to four buttons. Closing any of these comes back here.
 */
export function MorePanel({ onAbout }: { onAbout: () => void }) {
  const { progress } = useTable()
  const earned = (progress.achievements ?? []).length
  const items: { icon: string; title: string; sub: string; go: () => void }[] = [
    { icon: '⚙️', title: 'Settings', sub: 'Speed, sound, tile sets and players', go: () => openFromMore('settings') },
    { icon: '📊', title: 'Your record', sub: 'Your wins, against everyone', go: () => openFromMore('record') },
    { icon: '🏆', title: 'Achievements', sub: `${earned} of ${ACHIEVEMENTS.length} earned`, go: () => openFromMore('achievements') },
    { icon: '🀄', title: 'The card', sub: 'Every hand, line by line', go: () => openFromMore('card') },
    { icon: '📖', title: 'Rules', sub: 'Short, searchable, plain English', go: () => openFromMore('rules') },
    { icon: 'ℹ️', title: 'About', sub: 'What this is, and the credits', go: onAbout },
  ]
  return (
    <div className="modal-backdrop live" onClick={() => setOverlay(null)}>
      <div className="panel modal" style={{ width: 640, padding: '18px 22px' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 28 }}>Settings &amp; More</h2>
          <button className="btn small" onClick={() => setOverlay(null)}>
            Close <span className="key">Esc</span>
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {items.map((it, i) => (
            <button key={it.title} className="btn mint" style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left', padding: '12px 14px' }} onClick={it.go} autoFocus={i === 0}>
              <span style={{ fontSize: 26 }} aria-hidden>
                {it.icon}
              </span>
              <span>
                <span style={{ display: 'block', fontSize: 19 }}>{it.title}</span>
                <span className="menu-sub" style={{ display: 'block' }}>
                  {it.sub}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * A first-timer's first New Game Night: Gary offers the lessons. Dismissing it (Esc, the backdrop or
 * "I know how to play") goes on to setup with a reminder that the lessons are under Learn to Play.
 */
export function FirstNightQuestion() {
  return (
    <div className="modal-backdrop live" onClick={() => answerFirstNight(false)}>
      <div className="panel modal" style={{ width: 560, padding: '20px 24px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <Portrait id="gary" mood="happy" scale={2.5} />
        </div>
        <h2 style={{ fontSize: 26, marginBottom: 6 }}>Have you played American Mah Jongg before?</h2>
        <p style={{ fontSize: 17, margin: '0 0 16px' }}>If not, I'll teach you first, one short lesson at a time. The others can wait. Mostly.</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button className="btn primary" onClick={() => answerFirstNight(true)} autoFocus>
            Teach me first
          </button>
          <button className="btn" onClick={() => answerFirstNight(false)}>
            I know how to play
          </button>
        </div>
      </div>
    </div>
  )
}
