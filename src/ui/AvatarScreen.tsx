import { useState } from 'react'
import {
  ACCESSORIES,
  DEFAULT_AVATAR,
  DRINKS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  SKIN_TONES,
  randomAvatar,
  type AvatarSpec,
} from '../art/avatar'
import { goTo, saveAvatar, useTable } from '../game/table'
import { AvatarImg } from './AvatarImg'

type Field = keyof AvatarSpec
const ROWS: [Field, string, readonly { id: string; label: string }[]][] = [
  ['skin', 'Skin', SKIN_TONES],
  ['hairStyle', 'Hair', HAIR_STYLES],
  ['hairColor', 'Hair color', HAIR_COLORS],
  ['outfit', 'Outfit', OUTFIT_COLORS],
  ['accessory', 'Extra', ACCESSORIES],
  ['drink', 'Drink', DRINKS],
]

/** Build (or edit) your player: a name and a pixel avatar. */
export function AvatarScreen() {
  const { editing, account } = useTable()
  const [name, setName] = useState(editing?.name ?? '')
  const [spec, setSpec] = useState<AvatarSpec>(editing?.avatar ?? DEFAULT_AVATAR)
  const cycle = (field: Field, options: readonly { id: string }[], delta: number) => {
    const i = options.findIndex((o) => o.id === spec[field])
    setSpec({ ...spec, [field]: options[(i + delta + options.length) % options.length].id })
  }
  return (
    <div className="ui">
      <div className="panel live" style={{ position: 'absolute', left: 190, top: 50, width: 900, height: 620, display: 'flex', gap: 30 }}>
        <div style={{ width: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <h2 style={{ fontSize: 28, alignSelf: 'flex-start' }}>{editing ? `Edit ${editing.name}` : 'New player'}</h2>
          <div style={{ background: '#9ee6c4', borderRadius: 16, padding: 20, border: '3px solid #1d2b33' }}>
            <AvatarImg spec={spec} scale={5} mood="happy" />
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['idle', 'think', 'sad'] as const).map((m) => (
              <div key={m} style={{ background: '#e8f7ef', borderRadius: 8, padding: 4 }}>
                <AvatarImg spec={spec} scale={1.5} mood={m} />
              </div>
            ))}
          </div>
          <button className="btn mint" onClick={() => setSpec(randomAvatar(Math.random))}>
            🎲 Surprise me
          </button>
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ display: 'block', fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={16}
            placeholder="Your name"
            autoFocus
            style={{ fontFamily: 'inherit', fontSize: 22, padding: '6px 10px', border: '3px solid #1d2b33', borderRadius: 8, width: '100%', marginBottom: 16, background: '#fff' }}
          />
          {ROWS.map(([field, label, options]) => (
            <div key={field} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <b style={{ width: 100, fontSize: 17 }}>{label}</b>
              <button className="btn small" onClick={() => cycle(field, options, -1)}>
                ◀
              </button>
              <span style={{ width: 160, textAlign: 'center', fontSize: 17 }}>{options.find((o) => o.id === spec[field])?.label}</span>
              <button className="btn small" onClick={() => cycle(field, options, 1)}>
                ▶
              </button>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn primary" disabled={!name.trim()} onClick={() => saveAvatar(name, spec)}>
              {editing ? 'Save' : 'Join the table'}
            </button>
            <button className="btn" onClick={() => goTo(account ? 'menu' : 'players')}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
