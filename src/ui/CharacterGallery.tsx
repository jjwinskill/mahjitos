import { useEffect, useState } from 'react'
import { CAST, character, type CharacterId } from '../cast/cast'
import { BIOS } from '../cast/bios'
import { NO_QUIRKS, galleryEntry, quirkLines, recordLine, sampleLines, talksLabel, type GalleryEntry } from '../cast/profile'
import { characterUnlocked, useTable } from '../game/table'
import { gamesFinished } from '../game/progress'
import type { Mood } from '../art/portraits'
import { LivePortrait, Portrait } from './Portrait'

/** The faces the gallery shows (the blink and talk frames only animate idle). */
const GALLERY_MOODS: readonly [Mood, string][] = [
  ['idle', 'Calm'],
  ['happy', 'Happy'],
  ['sad', 'Sad'],
  ['think', 'Thinking'],
  ['annoyed', 'Annoyed'],
  ['shock', 'Shocked'],
]

/** Closes on Escape (the menu's own overlays close through the table's key handler). */
export function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
}

function Stars({ n }: { n: number }) {
  return (
    <span className="bio-stars">
      {'★'.repeat(n)}
      <span>{'★'.repeat(5 - n)}</span>
    </span>
  )
}

/**
 * The Character Gallery (docs/plan-qol.md, Q8), from Characters on the main menu: all twenty-one
 * in a grid, and the one you pick up close with their moods, stars, bio, quirks, how they talk, a
 * few of their lines and your record against them. Locked characters stay a secret: a silhouette,
 * "???" and what unlocks them.
 */
export function CharacterGallery({ onClose }: { onClose: () => void }) {
  const { progress } = useTable()
  const games = gamesFinished(progress)
  const entries = CAST.map((c) => galleryEntry(c, characterUnlocked(c.id), games, progress.mahjonggs))
  const [pick, setPick] = useState<CharacterId>(entries.find((e) => e.state === 'open')?.id ?? CAST[0].id)
  useEscape(onClose)
  const open = entries.filter((e) => e.state === 'open').length
  const picked = entries.find((e) => e.id === pick)!
  return (
    <div className="ui live" style={{ background: 'rgba(16,24,29,0.55)', zIndex: 20 }} onClick={onClose}>
      <div className="panel gallery" onClick={(e) => e.stopPropagation()}>
        <div className="gallery-head">
          <h2 style={{ fontSize: 30 }}>Characters</h2>
          <span style={{ fontSize: 17 }}>
            {open} of {entries.length} at the table
          </span>
          <button className="btn small" onClick={onClose}>
            Close <span className="key">Esc</span>
          </button>
        </div>
        <div className="gallery-body">
          <div>
            <div className="gallery-grid" role="listbox" aria-label="Characters">
              {entries.map((e) => (
                <button
                  key={e.id}
                  className={`gallery-tile ${e.state} ${e.id === pick ? 'on' : ''}`}
                  role="option"
                  aria-selected={e.id === pick}
                  onClick={() => setPick(e.id)}
                >
                  <Portrait id={e.id} scale={1.5} locked={e.state !== 'open'} />
                  <span className="gallery-tile-name">{e.name}</span>
                  <span className="pick-stars">{'★'.repeat(e.stars)}</span>
                </button>
              ))}
            </div>
            <div style={{ fontSize: 14, opacity: 0.75, marginTop: 10 }}>
              More characters join as you finish games ({games} so far). Lessons don't count.
            </div>
          </div>
          {picked.state === 'open' ? <OpenDetail id={pick} key={pick} /> : <LockedDetail entry={picked} key={pick} />}
        </div>
      </div>
    </div>
  )
}

/** Someone you've met: everything about them. */
function OpenDetail({ id }: { id: CharacterId }) {
  const { stats } = useTable()
  const c = character(id)
  const bio = BIOS[id]
  const [mood, setMood] = useState<Mood>('idle')
  const quirks = quirkLines(c)
  // Lin's labels are in Chinese, like her bio card on the picker; her lines are never translated.
  const zh = c.speaks === 'mandarin'
  return (
    <div className="gallery-detail scroll">
      <div style={{ display: 'flex', gap: 16 }}>
        <div className="bio-portrait">
          <LivePortrait id={id} mood={mood} scale={3} />
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="bio-name">{c.name}</div>
          <div className="bio-tagline">{bio.tagline}</div>
          <Stars n={c.stars} />
          <div className="gallery-fact">
            <b>Talks</b> {talksLabel(c)}
          </div>
        </div>
      </div>
      <div className="gallery-moods" role="group" aria-label="Moods">
        {GALLERY_MOODS.map(([m, label]) => (
          <button key={m} className={`gallery-mood ${m === mood ? 'on' : ''}`} title={label} aria-label={label} aria-pressed={m === mood} onClick={() => setMood(m)}>
            <Portrait id={id} mood={m} scale={1} />
          </button>
        ))}
      </div>
      <div className="gallery-section">Quirks</div>
      {quirks.length ? (
        <>
          <ul className="gallery-quirks">
            {quirks.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <div className="gallery-note">They come out on a Game Night With a Twist.</div>
        </>
      ) : (
        <div className="gallery-quirks none">{NO_QUIRKS}</div>
      )}
      <div className="gallery-section">Bio</div>
      <div className="bio-text" style={{ fontSize: 15 }}>
        {bio.bio}
      </div>
      <div className="bio-row small">
        <span>
          <b>{zh ? '喜欢' : 'Likes'}</b> {bio.likes}
        </span>
        <span>
          <b>{zh ? '讨厌' : 'Dislikes'}</b> {bio.dislikes}
        </span>
      </div>
      <div className="gallery-section">At the table</div>
      <div className="gallery-lines">
        {sampleLines(id).map((line) => (
          <span key={line} className="gallery-line">
            {line}
          </span>
        ))}
      </div>
      <div className="gallery-section">Your record</div>
      <div style={{ fontSize: 15 }}>{recordLine(c, stats.byOpponent?.[id])}</div>
    </div>
  )
}

/** Someone you haven't met: a silhouette, "???", their stars and what unlocks them. */
function LockedDetail({ entry }: { entry: GalleryEntry }) {
  return (
    <div className="gallery-detail locked">
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <div className="bio-portrait locked">
          <Portrait id={entry.id} scale={3} locked />
        </div>
        <div>
          <div className="bio-name">{entry.name}</div>
          <Stars n={entry.stars} />
          <div className="gallery-fact">Locked</div>
        </div>
      </div>
      <div className="gallery-section">How to unlock</div>
      <div style={{ fontSize: 17 }}>{entry.hint}</div>
      {entry.progress && <div className="gallery-progress">{entry.progress}</div>}
    </div>
  )
}
