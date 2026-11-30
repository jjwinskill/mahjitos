import { useRef, useState } from 'react'
import { exportAccount, importAccount } from '../game/accounts'
import { goTo, swapEverywhere, toast, updateSettings, useTable } from '../game/table'
import { TILE_SETS, tileSetById } from '../art/tileSets'
import { TRAYS } from '../art/trays'
import { isTileSetUnlocked, unlockHint } from '../game/tileSetUnlocks'
import { everywhereChoice } from '../game/kits'
import { TileImg } from './TileImg'
import { TileSetPreview } from './TileSetPreview'
import { TraySwatch } from './TraySwatch'
import { CALL_SECONDS, DEFAULT_SPEED, SPEEDS, toSpeed } from '../game/settings'
import { CHATTINESS } from '../game/chatterPicker'
import { MUSIC_CHOICES, TRACK_LIST } from '../audio'
import { VENUES } from '../art/venues'

/** Where a track comes from, for the music picker. */
function trackSource(id: string): string {
  const info = TRACK_LIST.find((t) => t.id === id)
  if (!info) return ''
  if (info.venue) return VENUES.find((v) => v.id === info.venue)?.name ?? ''
  return id === 'menu' ? 'Menu' : 'Lessons'
}

const TALK_LABEL = { chatty: 'Chatty', some: 'Some', off: 'Off' } as const

/** Settings that stick between visits. */
export function SettingsScreen() {
  const { settings, account, progress } = useTable()
  const fileRef = useRef<HTMLInputElement>(null)
  /** The set whose sample row is showing: the one under the pointer or keyboard focus. */
  const [peek, setPeek] = useState<string | null>(null)
  const setChoice = everywhereChoice(settings.kits, 'tileSet')
  const trayChoice = everywhereChoice(settings.kits, 'tray')
  const peeked = tileSetById(peek ?? (setChoice && setChoice !== 'kit' ? setChoice : '')) ?? null
  const download = () => {
    if (!account) return
    const blob = new Blob([exportAccount(account)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `mahjitos-${account.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const upload = async (file: File) => {
    try {
      const added = importAccount(await file.text())
      toast(`Added ${added.name}. Pick them from Switch player.`)
    } catch (e) {
      toast((e as Error).message)
    }
  }
  const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(29,43,51,0.15)' }
  const pick = <T,>(value: T, current: T, label: string, onClick: () => void) => (
    <button key={label} className={`btn small ${value === current ? 'lime' : ''}`} onClick={onClick}>
      {label}
    </button>
  )
  return (
    <div className="ui" style={{ background: 'linear-gradient(#1b8f84, #147062)' }}>
      <div className="panel live scroll" style={{ position: 'absolute', left: 290, top: 30, width: 700, maxHeight: 660 }}>
        <h2 style={{ fontSize: 30, marginBottom: 8 }}>Settings</h2>
        <div style={row}>
          <div style={{ maxWidth: 300 }}>
            <label htmlFor="table-speed">
              <b>Table speed</b>
            </label>
            <div style={{ fontSize: 15, opacity: 0.78 }}>
              How fast opponents play and tiles fly, and how long each discard stays in view. {SPEEDS[DEFAULT_SPEED].label} is the default.
            </div>
          </div>
          <div className="speed-slider">
            <input
              id="table-speed"
              type="range"
              min={0}
              max={SPEEDS.length - 1}
              step={1}
              value={settings.speed}
              aria-valuetext={SPEEDS[settings.speed].label}
              onChange={(e) => updateSettings({ speed: toSpeed(Number(e.target.value)) })}
            />
            <div className="speed-stops" aria-hidden>
              {SPEEDS.map((stop, i) => (
                <span
                  key={stop.label}
                  className={i === settings.speed ? 'on' : undefined}
                  style={{ left: `${(i * 100) / (SPEEDS.length - 1)}%`, transform: `translateX(-${(i * 100) / (SPEEDS.length - 1)}%)` }}
                >
                  {stop.label}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div style={row}>
          <div>
            <b>Time to call a discard</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>Wait for me never rushes you.</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {CALL_SECONDS.map((n) => pick(n, settings.callSeconds, n ? `${n} seconds` : 'Wait for me', () => updateSettings({ callSeconds: n })))}
          </div>
        </div>
        <div style={row}>
          <div>
            <b>Forgiving mode</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>Only offers calls that keep a hand possible, and Mah Jongg only when it's real.</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {pick(true, settings.forgiving, 'On', () => updateSettings({ forgiving: true }))}
            {pick(false, settings.forgiving, 'Off', () => updateSettings({ forgiving: false }))}
          </div>
        </div>
        <div style={row}>
          <div>
            <b>Coach</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>Shows your closest hands and suggestions, and lets you undo a discard.</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {pick(true, settings.coach, 'On', () => updateSettings({ coach: true }))}
            {pick(false, settings.coach, 'Off', () => updateSettings({ coach: false }))}
          </div>
        </div>
        <div style={{ ...row, flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ marginBottom: 6 }}>
            <b>Tile sets</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>
              Each venue brings its own set. Use the venue's kit, or pick a set you've earned for every venue; Game Night setup swaps one venue's set.
              {setChoice === null && ' Your venues use different sets right now.'}
            </div>
          </div>
          {peeked ? (
            <TileSetPreview set={peeked} progress={progress} />
          ) : (
            <div className="tileset-preview tileset-preview-empty">Hover over a set to see its tiles.</div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} onMouseLeave={() => setPeek(null)}>
            <button className={`btn small ${setChoice === 'kit' ? 'lime' : ''}`} onClick={() => swapEverywhere('tileSet', undefined)} onMouseEnter={() => setPeek(null)}>
              Use the venue's kit
            </button>
            {TILE_SETS.map((set) => {
              const open = isTileSetUnlocked(set, progress)
              return (
                <button
                  key={set.id}
                  className={`btn small ${setChoice === set.id ? 'lime' : ''}`}
                  aria-disabled={!open}
                  aria-label={open ? set.name : `Locked: ${unlockHint(set)}`}
                  title={open ? set.name : unlockHint(set)}
                  onClick={() => (open ? swapEverywhere('tileSet', set.id) : setPeek(set.id))}
                  onMouseEnter={() => setPeek(set.id)}
                  onFocus={() => setPeek(set.id)}
                  onBlur={() => setPeek(null)}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, opacity: open ? 1 : 0.4, cursor: open ? 'pointer' : 'help' }}
                >
                  <TileImg kind="J" set={set} title={open ? set.name : unlockHint(set)} />
                  {open ? set.name : '???'}
                </button>
              )
            })}
          </div>
        </div>
        <div style={row}>
          <div style={{ maxWidth: 170 }}>
            <b>Racks</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>
              The racks everyone's tiles stand in. Each venue has its own{trayChoice === null ? '; yours differ by venue right now' : ''}.
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end', maxWidth: 500 }}>
            <button className={`btn small ${trayChoice === 'kit' ? 'lime' : ''}`} onClick={() => swapEverywhere('tray', undefined)}>
              Use the venue's kit
            </button>
            {TRAYS.map((t) => (
              <button
                key={t.id}
                className={`btn small ${trayChoice === t.id ? 'lime' : ''}`}
                onClick={() => swapEverywhere('tray', t.id)}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <TraySwatch tray={t} />
                {t.name}
              </button>
            ))}
          </div>
        </div>
        <div style={row}>
          <div>
            <b>Background motion</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>Rain, string lights and neon move gently; turn it off for a still room.</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {pick(false, settings.stillBackground, 'Gentle', () => updateSettings({ stillBackground: false }))}
            {pick(true, settings.stillBackground, 'Still', () => updateSettings({ stillBackground: true }))}
          </div>
        </div>
        <div style={row}>
          <div>
            <b>Volume</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>
              {settings.muted ? 'All sound is muted. ' : ''}The speaker button or V mutes everything.
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14 }}>
            {(['music', 'sfx', 'voices'] as const).map((k) => (
              <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 70 }}>{k === 'sfx' ? 'Effects' : k === 'music' ? 'Music' : 'Voices'}</span>
                <input type="range" min={0} max={1} step={0.05} value={settings[k]} onChange={(e) => updateSettings({ [k]: Number(e.target.value) })} />
              </label>
            ))}
          </div>
        </div>
        <div style={{ ...row, flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ marginBottom: 6 }}>
            <b>Music at the table</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>Follow the venue plays its two tracks in turn, or pick one to hear every game. Lessons and menus keep their own.</div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {MUSIC_CHOICES.map((m) => (
              <button
                key={m.id}
                className={`btn small ${settings.musicTrack === m.id ? 'lime' : ''}`}
                title={m.id === 'auto' ? 'Each venue has two tracks; they take turns game by game.' : TRACK_LIST.find((t) => t.id === m.id)?.blurb}
                onClick={() => updateSettings({ musicTrack: m.id })}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.15 }}
              >
                {m.title}
                <span style={{ fontSize: 11, fontWeight: 400, opacity: 0.75 }}>{m.id === 'auto' ? 'Default' : trackSource(m.id)}</span>
              </button>
            ))}
          </div>
        </div>
        <div style={row}>
          <div>
            <b>Table animation</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>The automatic table's shuffle at the start of each game (click to skip it anytime).</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {pick(false, settings.fastTable, 'Full', () => updateSettings({ fastTable: false }))}
            {pick(true, settings.fastTable, 'Fast', () => updateSettings({ fastTable: true }))}
          </div>
        </div>
        <div style={row}>
          <div>
            <b>Table talk</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>How often the opponents talk. Off means no speech bubbles and no voices.</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {CHATTINESS.map((c) => pick(c, settings.chatter, TALK_LABEL[c], () => updateSettings({ chatter: c })))}
          </div>
        </div>
        <div style={row}>
          <div>
            <b>Your profile</b>
            <div style={{ fontSize: 15, opacity: 0.78 }}>Move a player to another browser as a JSON file: record, unlocks, settings and any Game Night in progress.</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn small" onClick={download} disabled={!account}>
              Export
            </button>
            <button className="btn small" onClick={() => fileRef.current?.click()}>
              Import
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          </div>
        </div>
        <button className="btn primary" style={{ marginTop: 16 }} onClick={() => goTo('menu')}>
          Done
        </button>
      </div>
    </div>
  )
}
