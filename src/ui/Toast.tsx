import { useTable } from '../game/table'

/** The one-line message that pops up on any screen. */
export function Toast() {
  const { toast, screen, call } = useTable()
  if (!toast) return null
  return (
    <div className="ui" style={{ zIndex: 50 }}>
      {/* At the table it sits in the middle of the mat, clear of the discards (and below the call box when one is up). */}
      <div key={toast.id} className="toast" style={screen === 'table' ? { top: call ? 492 : 404 } : undefined}>
        {toast.text}
      </div>
    </div>
  )
}
