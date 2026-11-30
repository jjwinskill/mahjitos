import { useState } from 'react'
import { CARD_FILES, defaultCardId } from '../cards/registry'
import { CAST, type CharacterId } from '../cast/cast'
import { LivePortrait, Portrait } from './Portrait'
import { BIOS } from '../cast/bios'
import { LENGTHS, SCORINGS, straightUpFor, type Scoring, type VenueId } from '../game/gameNight'
import { TWIST_INFO, quirkTags } from '../cast/profile'
import { BLANK_CHOICES, JOKER_CHOICES, TABLE_PRESETS, presetOf, suggestedTable, tableSummary, type TableRules } from '../engine/rules'
import { DEFAULT_OPPONENTS, characterUnlocked, goTo, startGameNight, swapKit, useTable } from '../game/table'
import { TILE_SETS, tileSetById } from '../art/tileSets'
import { TRAYS } from '../art/trays'
import { VENUES } from '../art/venues'
import { TRACK_LIST, venueTracks } from '../audio'
import { kitTileSet, kitTray, venueKit } from '../game/kits'
import { isTileSetUnlocked } from '../game/tileSetUnlocks'
import { TileImg } from './TileImg'
import { TraySwatch } from './TraySwatch'

function Choice<T extends string | number | boolean>({
  value,
  options,
  onChange,
  gap = 8,
}: {
  value: T | null
  options: [T, string][]
  onChange: (v: T) => void
  gap?: number
}) {
  return (
    <div style={{ display: 'flex', gap, flexWrap: 'wrap' }}>
      {options.map(([v, label]) => (
        <button key={String(v)} className={`btn small ${v === value ? 'lime' : ''}`} onClick={() => onChange(v)} aria-pressed={v === value}>
          {label}
        </button>
      ))}
    </div>
  )
}

const cardFile = (id: string) => CARD_FILES.find((f) => f.id === id) ?? CARD_FILES[0]
/** The cards in the picker, the default (the Mahjitos Card) first. */
const pickerCards = () => [...CARD_FILES].sort((a, b) => Number(b.id === defaultCardId()) - Number(a.id === defaultCardId()))

/**
 * The table rules for the night: the two presets a click apart, a line saying what's in play, and
 * every switch under "Change". Picking a card brings back its suggested rules.
 */
function TableRulesPicker({ value, onChange }: { value: TableRules; onChange: (t: TableRules) => void }) {
  const [open, setOpen] = useState(false)
  const preset = presetOf(value)
  const row: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 14, marginTop: 6 }
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <Choice value={preset} onChange={(id) => onChange(TABLE_PRESETS.find((p) => p.id === id)!.rules)} options={TABLE_PRESETS.map((p) => [p.id, p.name])} />
        <button className={`btn small ${open ? 'mint' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open}>
          Change
        </button>
      </div>
      <div style={{ fontSize: 13, opacity: 0.8, marginTop: 4 }}>
        {preset ? '' : 'Your own: '}
        {tableSummary(value)}.
      </div>
      {open && (
        <div style={{ marginTop: 2 }}>
          <div style={row}>
            <span>Jokers</span>
            <Choice gap={6} value={value.jokers} onChange={(jokers) => onChange({ ...value, jokers })} options={JOKER_CHOICES.map((n) => [n, String(n)])} />
          </div>
          <div style={row} title="On your turn, after you pick, swap a blank for any tile already in the discards except a joker. A thrown blank is dead.">
            <span>Blanks</span>
            <Choice gap={6} value={value.blanks} onChange={(blanks) => onChange({ ...value, blanks })} options={BLANK_CHOICES.map((n) => [n, String(n)])} />
          </div>
          <div style={row} title="In the last wall, a discard can only be called for Mah Jongg.">
            <span>Hot wall</span>
            <Choice
              gap={6}
              value={value.hotWall}
              onChange={(hotWall) => onChange({ ...value, hotWall })}
              options={[
                [false, 'Off'],
                [true, 'On'],
              ]}
            />
          </div>
          <div style={row}>
            <span>Second Charleston</span>
            <Choice
              gap={6}
              value={value.secondCharleston}
              onChange={(secondCharleston) => onChange({ ...value, secondCharleston })}
              options={[
                [true, 'On'],
                [false, 'Skip'],
              ]}
            />
          </div>
        </div>
      )}
    </div>
  )
}

const trackTitle = (id: string) => TRACK_LIST.find((t) => t.id === id)?.title ?? id

/**
 * The venue's kit (docs/plan-qol.md, Q11): its tile set and rack, each a click away from any set
 * you've earned or any rack, remembered for this venue; its mat, which stays with it; and its music,
 * which follows it unless a track is picked in Settings.
 */
function KitPicker({ venue }: { venue: VenueId }) {
  const { settings, progress } = useTable()
  const kit = venueKit(venue)
  const set = kitTileSet(settings.kits, venue, progress)
  const tray = kitTray(settings.kits, venue)
  const kitSetName = tileSetById(kit.tileSet)?.name ?? kit.tileSet
  const kitTrayName = TRAYS.find((t) => t.id === kit.tray)?.name ?? kit.tray
  const pair = venueTracks(venue)
  const name = VENUES.find((v) => v.id === venue)?.name ?? ''
  return (
    <div className="kit" aria-label={`${name}'s kit`}>
      <div className="kit-row">
        <span className="kit-label">Tiles</span>
        <b>{set.name}</b>
        {set.id !== kit.tileSet && (
          <button className="kit-reset" onClick={() => swapKit(venue, 'tileSet', undefined)}>
            Back to {kitSetName}
          </button>
        )}
      </div>
      <div className="kit-choices" role="group" aria-label="Swap the tile set">
        {TILE_SETS.filter((s) => isTileSetUnlocked(s, progress)).map((s) => (
          <button
            key={s.id}
            className={`kit-chip ${s.id === set.id ? 'on' : ''}`}
            title={s.id === kit.tileSet ? `${s.name} (${name}'s own)` : s.name}
            aria-label={s.name}
            aria-pressed={s.id === set.id}
            onClick={() => swapKit(venue, 'tileSet', s.id)}
          >
            <TileImg kind="J" set={s} title={s.name} />
          </button>
        ))}
      </div>
      <div className="kit-row">
        <span className="kit-label">Rack</span>
        <b>{tray.name}</b>
        {tray.id !== kit.tray && (
          <button className="kit-reset" onClick={() => swapKit(venue, 'tray', undefined)}>
            Back to {kitTrayName}
          </button>
        )}
      </div>
      <div className="kit-choices" role="group" aria-label="Swap the rack">
        {TRAYS.map((t) => (
          <button
            key={t.id}
            className={`kit-chip ${t.id === tray.id ? 'on' : ''}`}
            title={t.id === kit.tray ? `${t.name} (${name}'s own)` : t.name}
            aria-label={t.name}
            aria-pressed={t.id === tray.id}
            onClick={() => swapKit(venue, 'tray', t.id)}
          >
            <TraySwatch tray={t} />
          </button>
        ))}
      </div>
      <div className="kit-row">
        <span className="kit-label">Mat</span>
        <span>{kit.mat}</span>
        <span className="kit-note">stays with the venue</span>
      </div>
      <div className="kit-row">
        <span className="kit-label">Music</span>
        <span className="kit-value">
          {settings.musicTrack === 'auto'
            ? `${trackTitle(pair[0])} and ${trackTitle(pair[1])}`
            : `${trackTitle(settings.musicTrack)}, picked in Settings`}
        </span>
      </div>
    </div>
  )
}

/** A small (i) that shows its text on hover or keyboard focus, above itself. */
function InfoTip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="info-tip" tabIndex={0} role="button" aria-label={label}>
      i
      <span className="info-pop" role="tooltip">
        {children}
      </span>
    </span>
  )
}

/**
 * The With a Twist switch (docs/plan-qol.md, Q8), off by default. Off, everyone plays by the book;
 * on, the characters' quirks, Web's cheating and false Mah Jonggs come out. It sits under the
 * scrolling choices, beside Start, so it's always in view.
 */
function TwistSwitch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="twist-row">
      <button className={`twist-switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} onClick={() => onChange(!on)}>
        <span className="twist-track" aria-hidden>
          <span className="twist-knob" />
        </span>
        <span>
          <b>🍋 With a Twist</b>
          <span className="twist-sub">{on ? 'On: quirks, cheating and all' : 'Off: everyone plays by the book'}</span>
        </span>
      </button>
      <InfoTip label="What With a Twist does">{TWIST_INFO}</InfoTip>
    </div>
  )
}

const SEAT_NAMES = ['on your right', 'across', 'on your left']

/** Set up a Game Night: who's playing, the card, how long, how to keep score. */
export function SetupScreen() {
  const { cardId } = useTable()
  const [card, setCard] = useState(cardId)
  const [table, setTable] = useState<TableRules>(() => suggestedTable(cardFile(cardId)))
  const [length, setLength] = useState(4)
  const [scoring, setScoring] = useState<Scoring>('count')
  const pickCard = (id: string) => {
    setCard(id)
    setTable(suggestedTable(cardFile(id)))
  }
  // With a Twist starts off: quirks are opt-in (docs/plan-qol.md, Q8).
  const [twist, setTwist] = useState(false)
  const [venue, setVenue] = useState<VenueId>('home-game')
  const [picked, setPicked] = useState<CharacterId[]>([...DEFAULT_OPPONENTS])
  const [focus, setFocus] = useState<CharacterId>(DEFAULT_OPPONENTS[0])
  const [hover, setHover] = useState<CharacterId | null>(null)

  const toggle = (id: CharacterId) => {
    setFocus(id)
    if (!characterUnlocked(id)) return
    if (picked.includes(id)) setPicked(picked.filter((x) => x !== id))
    else setPicked([...picked, id].slice(-3))
  }
  const surprise = () => {
    const pool = CAST.filter((c) => characterUnlocked(c.id)).map((c) => c.id)
    const out: CharacterId[] = []
    while (out.length < 3) {
      const id = pool[Math.floor(Math.random() * pool.length)]
      if (!out.includes(id)) out.push(id)
    }
    setPicked(out)
  }
  const label: React.CSSProperties = { fontSize: 17, fontWeight: 700, marginBottom: 6 }
  return (
    <div className="ui" style={{ background: 'linear-gradient(#1b8f84, #147062)' }}>
      <div className="panel live" style={{ position: 'absolute', left: 24, top: 14, width: 1232, height: 692, display: 'flex', gap: 22 }}>
        {/* A column: the 21 tiles in three rows, then the focused bio card in whatever height is left. */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: 28 }}>Who's playing tonight?</h2>
            <button className="btn small mint" onClick={surprise}>
              🎲 Surprise me
            </button>
          </div>
          <div style={{ fontSize: 14, opacity: 0.75, margin: '2px 0 8px' }}>
            Pick three: {picked.map((id, i) => `${CAST.find((c) => c.id === id)!.name} ${SEAT_NAMES[i]}`).join(', ') || 'nobody yet'}.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5 }} onMouseLeave={() => setHover(null)}>
            {CAST.map((c) => {
              const open = characterUnlocked(c.id)
              const seat = picked.indexOf(c.id)
              return (
                <button
                  key={c.id}
                  className={`btn pick-tile ${seat >= 0 ? 'picked' : ''} ${open ? '' : 'locked'} ${(hover ?? focus) === c.id ? 'focused' : ''}`}
                  onClick={() => toggle(c.id)}
                  onMouseEnter={() => setHover(c.id)}
                >
                  {seat >= 0 && <span className="pick-seat">{['Right', 'Across', 'Left'][seat]}</span>}
                  <Portrait id={c.id} scale={1.5} locked={!open} mood={seat >= 0 ? 'happy' : 'idle'} />
                  <div className={`pick-name ${c.name.length > 14 ? 'long' : ''}`}>{open ? c.name : '???'}</div>
                  <div className="pick-stars">{'★'.repeat(c.stars)}</div>
                </button>
              )
            })}
          </div>
          <BioCard id={hover ?? focus} twist={twist} />
        </div>
        {/* The choices scroll when "Change" opens every table rule; Start stays in view below them. */}
        <div style={{ width: 320, borderLeft: '2px solid rgba(29,43,51,0.15)', paddingLeft: 20, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="scroll" style={{ flex: 1, minHeight: 0, paddingRight: 6 }}>
            <h2 style={{ fontSize: 24, marginBottom: 10 }}>The rules of the night</h2>
            <div style={{ marginBottom: 12 }}>
              <div style={label}>Card</div>
              {pickerCards().map((f) => (
                <label key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, padding: '2px 0', cursor: 'pointer' }}>
                  <input type="radio" name="card" checked={card === f.id} onChange={() => pickCard(f.id)} />
                  <span>{f.name}</span>
                </label>
              ))}
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={label}>Table rules</div>
              <TableRulesPicker value={table} onChange={setTable} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={label}>Where?</div>
              <Choice
                value={venue}
                onChange={setVenue}
                options={[
                  ['home-game', '🌲 Home Game'],
                  ['havana-patio', '🍹 Havana Patio'],
                  ['night-lounge', '🌙 Night Lounge'],
                  ['rainier-lodge', '🏔️ Rainier Lodge'],
                  ['space-needle', '🌃 Space Needle'],
                ]}
              />
              <KitPicker venue={venue} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={label}>How long?</div>
              <Choice gap={6} value={length} onChange={setLength} options={LENGTHS.map((l) => [l.games, l.label])} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={label}>Keep score by</div>
              <Choice value={scoring} onChange={setScoring} options={SCORINGS.map((x) => [x.id, x.label])} />
            </div>
          </div>
          <TwistSwitch on={twist} onChange={setTwist} />
          <div style={{ display: 'flex', gap: 10, paddingTop: 10 }}>
            <button
              className="btn primary"
              disabled={picked.length !== 3}
              onClick={() =>
                startGameNight({ cardId: card, length, scoring, table, ...straightUpFor(twist), venue, opponents: picked as [CharacterId, CharacterId, CharacterId] })
              }
            >
              Start the night
            </button>
            <button className="btn" onClick={() => goTo('menu')}>
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * The focused opponent up close: portrait, stars, how they play, their bio and a catch phrase.
 * Their quirk tags gray out while With a Twist is off.
 */
function BioCard({ id, twist }: { id: CharacterId; twist: boolean }) {
  const { stats } = useTable()
  const c = CAST.find((x) => x.id === id)!
  const open = characterUnlocked(id)
  const bio = BIOS[id]
  const rec = stats.byOpponent?.[id]
  // Lin's card is all Chinese, labels included.
  const zh = c.speaks === 'mandarin'
  const tags = quirkTags(c)
  if (!open) {
    return (
      <div className="bio-card locked">
        <Portrait id={id} scale={2.5} locked />
        <div>
          <div className="bio-name">???</div>
          <div className="bio-text">Locked. {c.unlock?.hint ?? ''}</div>
        </div>
      </div>
    )
  }
  return (
    <div className="bio-card" key={id}>
      <div className="bio-portrait">
        <LivePortrait id={id} mood="happy" scale={2.5} />
      </div>
      <div className="bio-body">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
          <span className="bio-name">{c.name}</span>
          <span className="bio-stars">
            {'★'.repeat(c.stars)}
            <span>{'★'.repeat(5 - c.stars)}</span>
          </span>
          {tags.map((t) => (
            <span key={t} className={`bio-tag ${twist ? '' : 'off'}`} title={twist ? undefined : 'Quirks are off unless the night is With a Twist.'}>
              {t}
            </span>
          ))}
        </div>
        <div className="bio-tagline">{bio.tagline}</div>
        <div className="bio-text">{bio.bio}</div>
        <div className="bio-row" style={{ alignItems: 'center' }}>
          <span className="bio-quote">“{bio.catchPhrase}”</span>
          {rec && rec.games > 0 && (
            <span style={{ fontSize: 14, opacity: 0.75 }}>
              You vs {c.name}: {rec.yourWins}–{rec.theirWins} in {rec.games} game{rec.games === 1 ? '' : 's'}
            </span>
          )}
        </div>
        <div className="bio-row small">
          <span>
            <b>{zh ? '喜欢' : 'Likes'}</b> {bio.likes}
          </span>
          <span>
            <b>{zh ? '讨厌' : 'Dislikes'}</b> {bio.dislikes}
          </span>
        </div>
      </div>
    </div>
  )
}
