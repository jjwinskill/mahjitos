import type { Tray } from '../art/trays'

const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`

/** A little picture of a rack in its colors, for the rack buttons in Settings and Game Night setup. */
export function TraySwatch({ tray }: { tray: Tray }) {
  return (
    <span
      aria-hidden
      style={{
        display: 'inline-block',
        width: 18,
        height: 12,
        flex: 'none',
        borderRadius: 3,
        border: `2px solid ${hex(tray.dark)}`,
        background: `linear-gradient(${hex(tray.top)} 45%, ${hex(tray.face)} 45%)`,
      }}
    />
  )
}
