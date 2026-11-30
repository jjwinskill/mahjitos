import type { CSSProperties } from 'react'
import { toggleMute, useTable } from '../game/table'

/** A small pixel speaker: sound waves when on, a cross when muted. */
function Speaker({ muted }: { muted: boolean }) {
  return (
    <svg width="22" height="20" viewBox="0 0 11 10" shapeRendering="crispEdges" aria-hidden style={{ display: 'block' }}>
      <path fill="currentColor" d="M0 3h2v4H0zM2 3h1v4H2zM3 2h1v6H3zM4 1h1v8H4zM5 0h1v10H5z" />
      {muted ? (
        <path fill="currentColor" d="M7 3h1v1H7zM10 3h1v1h-1zM8 4h1v1H8zM9 4h1v1H9zM8 5h1v1H8zM9 5h1v1H9zM7 6h1v1H7zM10 6h1v1h-1z" />
      ) : (
        <path fill="currentColor" d="M7 4h1v2H7zM8 2h1v1H8zM9 3h1v4H9zM8 7h1v1H8z" />
      )}
    </svg>
  )
}

/** The master mute: one click (or V) silences music, effects and voices. Volumes stay in Settings. */
export function MuteButton({ style }: { style: CSSProperties }) {
  const { settings } = useTable()
  const muted = settings.muted
  const label = muted ? 'Sound is off. Turn it on (V)' : 'Mute all sound (V)'
  return (
    <button
      className={`btn small live mute-button${muted ? ' muted' : ''}`}
      style={{ position: 'absolute', ...style }}
      onClick={toggleMute}
      aria-label={label}
      aria-pressed={muted}
      title={label}
    >
      <Speaker muted={muted} />
    </button>
  )
}
