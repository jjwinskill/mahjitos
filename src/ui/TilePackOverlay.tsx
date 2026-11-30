import { backDataUrl } from '../art/textures'
import { closeTilePack, useTable } from '../game/table'
import { TileImg } from './TileImg'

const SAMPLE = ['b1', 'c5', 'd9', 'N', 'DR', 'DW', 'F', 'J']

/** The tile-pack fanfare: a new set (or two) earned. */
export function TilePackOverlay() {
  const { tilePack } = useTable()
  if (!tilePack.length) return null
  return (
    <div className="modal-backdrop live" onClick={closeTilePack} style={{ zIndex: 40 }}>
      <div className="panel modal" style={{ width: 620, textAlign: 'center', color: 'var(--ink)', fontFamily: 'var(--font-ui)' }}>
        <div style={{ fontSize: 14, opacity: 0.6 }}>🎁 Tile pack opened</div>
        {tilePack.map((set) => (
          <div key={set.id} style={{ margin: '10px 0' }}>
            <h2 style={{ fontSize: 30 }}>{set.name}</h2>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginTop: 8, animation: 'pop-bubble 300ms ease-out' }}>
              {SAMPLE.map((k) => (
                <TileImg key={k} kind={k} scale={2} set={set} />
              ))}
              <img className="tile-img" src={backDataUrl(set, 2)} width={48} height={64} alt="" />
            </div>
          </div>
        ))}
        <div style={{ fontSize: 14, margin: '6px 0 10px' }}>Swap it in for a venue at Game Night setup, or use it everywhere from Settings.</div>
        <button className="btn primary" onClick={closeTilePack} autoFocus>
          Cheers!
        </button>
      </div>
    </div>
  )
}
