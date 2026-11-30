import { backDataUrl } from '../art/textures'
import type { TileSet } from '../art/tileSets'
import type { Progress } from '../game/progress'
import { tileSetPreview } from '../game/tileSetUnlocks'
import { TileImg } from './TileImg'

/**
 * A set's sample row (Settings, on hover): the 1 Bam, a 5 of each suit, the dragons, the flower,
 * the joker and the back. A locked set shows it too, next to what unlocks it.
 */
export function TileSetPreview({ set, progress }: { set: TileSet; progress: Progress }) {
  const { kinds, open, hint } = tileSetPreview(set, progress)
  return (
    <div className="tileset-preview" aria-live="polite">
      <div className="tileset-preview-row">
        {kinds.map((k) => (
          <TileImg key={k} kind={k} scale={2} set={set} />
        ))}
        <img className="tile-img" src={backDataUrl(set, 2)} width={48} height={64} alt="Back" title="Back" draggable={false} />
      </div>
      <div className="tileset-preview-name">
        <b>{set.name}</b>
        {!open && <span className="tileset-preview-lock">🔒 {hint}</span>}
      </div>
    </div>
  )
}
