import { useEffect } from 'react'
import { playSfx } from '../audio'
import { ACHIEVEMENTS } from '../game/achievements'
import { nextAchievement, setOverlay, useTable } from '../game/table'

/** The banner that drops in when you earn an achievement; one at a time, click to skip. */
export function AchievementBanner() {
  const { achievementBanner } = useTable()
  const a = achievementBanner[0]
  useEffect(() => {
    if (!a) return
    playSfx('unlock')
    const t = setTimeout(nextAchievement, 4200)
    return () => clearTimeout(t)
  }, [a?.id, achievementBanner.length])
  if (!a) return null
  return (
    <div className="ui" style={{ zIndex: 60 }}>
      <button key={a.id} className="achievement-banner live" onClick={nextAchievement}>
        <span className="achievement-icon">{a.icon}</span>
        <span>
          <span className="achievement-kicker">Achievement unlocked</span>
          <span className="achievement-name">{a.name}</span>
          <span className="achievement-how">{a.how}</span>
        </span>
        <span className="achievement-sparkles" aria-hidden>
          {Array.from({ length: 10 }, (_, i) => (
            <i key={i} style={{ left: `${8 + i * 9}%`, animationDelay: `${(i % 5) * 70}ms` }} />
          ))}
        </span>
      </button>
    </div>
  )
}

/** Every achievement: earned ones in color, the rest grayed (secret ones stay a mystery). */
export function AchievementsOverlay() {
  const { progress } = useTable()
  const held = progress.achievements ?? []
  return (
    <div className="ui live" style={{ background: 'rgba(16,24,29,0.55)', zIndex: 20 }} onClick={() => setOverlay(null)}>
      <div className="panel" style={{ position: 'absolute', left: 140, top: 40, width: 1000, height: 640, overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 style={{ fontSize: 30 }}>Achievements</h2>
          <span style={{ fontSize: 18 }}>
            {held.length} of {ACHIEVEMENTS.length} 🏆
          </span>
          <button className="btn small" onClick={() => setOverlay(null)}>
            Close <span className="key">Esc</span>
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 12 }}>
          {ACHIEVEMENTS.map((a) => {
            const got = held.includes(a.id)
            const hidden = a.secret && !got
            return (
              <div key={a.id} className={`achievement-card ${got ? 'got' : ''}`}>
                <span className="achievement-icon small">{hidden ? '❔' : a.icon}</span>
                <span>
                  <b style={{ fontSize: 17 }}>{hidden ? '???' : a.name}</b>
                  <span style={{ display: 'block', fontSize: 14, lineHeight: 1.25 }}>{hidden ? 'A secret. Keep playing.' : a.how}</span>
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
