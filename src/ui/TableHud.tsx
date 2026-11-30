import { useEffect, useRef, useState } from 'react'
import { playSfx } from '../audio'
import type { Seat } from '../engine/seats'
import { tileName } from '../engine/tiles'
import {
  HUMAN,
  declareMahjongg,
  discardSelected,
  endRitual,
  goTo,
  nextGame,
  nightWins,
  offerCourtesy,
  passSelected,
  quitGameNight,
  respondToCall,
  seatCharacter,
  seatName,
  selectLimit,
  setOverlay,
  sortChoices,
  sortRackByHand,
  sortRackBySuit,
  toggleSortMenu,
  callDead,
  cancelCall,
  skipToResult,
  swapBlank,
  swapJoker,
  toggleBlankMenu,
  useTable,
  voteSecondCharleston,
  watchTheRest,
} from '../game/table'
import { currentCard } from '../game/table'
import { isLastCall, isOver, scores, standings, withATwist, SCORINGS, type Scoring } from '../game/gameNight'
import { seatProfile } from '../cast/profile'
import { PrintedVariant } from './CardView'
import { LivePortrait, Portrait, useBlink } from './Portrait'
import type { AvatarMood } from '../art/avatar'
import { CAST } from '../cast/cast'
import { GaryPanel } from './GaryPanel'
import { RulesOverlay } from './RulesOverlay'
import { AvatarImg } from './AvatarImg'
import { KINDS, type Kind } from '../engine/tiles'
import type { ConcreteHand } from '../engine/card/expand'
import { CoachStrip } from './CoachStrip'
import { CardDrawer } from './CardDrawer'
import { lineName } from '../game/coach'
import { Finale } from './Finale'
import { TileImg } from './TileImg'
import { BUBBLE, BUBBLES, CALL_W, CARD, CENTER_TOP, GARY_PANEL, LAST_CALL, MUTE_TABLE, MY_CARD, PROFILE_CARDS, TWIST_TAG, SEAT_CARDS, bubbleStyle, seatNameSize, type HudMode, type Opponent } from './hudLayout'
import { MuteButton } from './MuteButton'

const STEP_TEXT: Record<string, { title: string; arrow: string }> = {
  'first-right': { title: 'First Charleston: pass 3 tiles to the right', arrow: '→' },
  'first-across': { title: 'First Charleston: pass 3 tiles across', arrow: '↑' },
  'first-left': { title: 'First Charleston: pass 3 tiles to the left', arrow: '←' },
  'second-left': { title: 'Second Charleston: pass 3 tiles to the left', arrow: '←' },
  'second-across': { title: 'Second Charleston: pass 3 tiles across', arrow: '↑' },
  'second-right': { title: 'Second Charleston: pass 3 tiles to the right', arrow: '→' },
  'courtesy-pass': { title: 'Courtesy pass across', arrow: '↑' },
}

/** Everything drawn over the table: names, status, buttons, prompts and panels. */
export function TableHud() {
  const ui = useTable()
  const { view, overlay } = ui
  // The opponent whose seat card the mouse is over (Game Nights show their hover card).
  const [hovered, setHovered] = useState<Opponent | null>(null)
  // The shuffle hides the seat cards' hover, so a card can't stay up after it.
  const shuffling = !!ui.ritual
  useEffect(() => {
    if (shuffling) setHovered(null)
  }, [shuffling])
  if (!view) return null
  const twist = !!ui.night && withATwist(ui.night.setup)
  const profiles = !!ui.night && !ui.tutorial
  if (ui.ritual)
    return (
      <div className="ui">
        <div className="live" style={{ position: 'absolute', inset: 0, cursor: 'pointer' }} onClick={endRitual} />
        <div style={{ position: 'absolute', bottom: 18, width: '100%', textAlign: 'center', color: '#fff6e3', fontSize: 14, opacity: 0.8 }}>
          The table is shuffling… click to skip
        </div>
        {([0, 1, 2, 3] as Seat[]).map((seat) => (
          <SeatLabel key={seat} seat={seat} />
        ))}
        {ui.bubbles.map((b) => (
          <SpeechBubble key={b.id} seat={b.seat} text={b.text} />
        ))}
        <MuteButton style={{ left: MUTE_TABLE.x, top: MUTE_TABLE.y }} />
      </div>
    )
  return (
    <div className="ui">
      {([0, 1, 2, 3] as Seat[]).map((seat) => (
        <SeatLabel key={seat} seat={seat} onHover={profiles ? setHovered : undefined} />
      ))}
      {ui.bubbles.map((b) => (
        <SpeechBubble key={b.id} seat={b.seat} text={b.text} />
      ))}
      {twist && !ui.tutorial && (
        <div
          className="seat-label twist-tag live"
          style={{ left: TWIST_TAG.x, top: TWIST_TAG.y, width: TWIST_TAG.w, height: TWIST_TAG.h }}
          title="Quirks on: Web cheats, Biscuit chews jokers, and Pip might call a false Mah Jongg. Hover over a seat to see its quirks."
        >
          🍋 With a Twist
        </div>
      )}
      {profiles && hovered && seatCharacter(hovered) && <SeatProfileCard seat={hovered} twist={twist} />}
      {ui.night && !ui.tutorial && view.phase !== 'ended' && isLastCall(ui.night) && (
        <div className="last-call" style={{ left: LAST_CALL.x, top: LAST_CALL.y, width: LAST_CALL.w, height: LAST_CALL.h }} title="The final game of the night.">
          🍸 Last Call
        </div>
      )}
      {/* Under the bottom wall (the discard pile fills the space inside the walls); the coach strip covers this spot, so it moves into the status box then. */}
      {!stripShown(ui) && (
        <div style={{ position: 'absolute', left: 640, top: 512, transform: 'translateX(-50%)', fontSize: 15, color: '#fff6e3', opacity: 0.9, textShadow: '0 2px 0 rgba(0,0,0,0.35)', whiteSpace: 'nowrap' }}>
          {view.phase === 'play' ? `${view.wallCount} tiles left in the wall${view.hotWall ? ' · hot wall: calls for Mah Jongg only' : ''}` : ''}
        </div>
      )}
      <StatusBox />
      <CoachStrip />
      {overlay === 'sort' && view.phase !== 'ended' && <div className="live" style={{ position: 'absolute', inset: 0 }} onClick={toggleSortMenu} />}
      <ActionBar />
      {view.charleston && <CharlestonPanel />}
      {ui.call && <CallPrompt />}
      {view.phase === 'ended' && !ui.tutorial && <EndOfGame key={`${view.result?.handId}:${ui.night?.games.length}`} />}
      {ui.tutorial && <GaryPanel style={{ position: 'absolute', left: GARY_PANEL.x, top: GARY_PANEL.y, width: GARY_PANEL.w }} />}
      {overlay === 'card' && <CardDrawer />}
      {ui.deadNotice && view.phase !== 'ended' && <DeadNotice />}
      {ui.confirmCall && <CallWarning />}
      {overlay === 'help' && <HelpOverlay />}
      {overlay === 'pause' && <PauseMenu />}
      {overlay === 'rules' && <RulesOverlay />}
      {/* Last, so it stays on top of the card drawer. */}
      <MuteButton style={{ left: MUTE_TABLE.x, top: MUTE_TABLE.y }} />
    </div>
  )
}

/** Is the coach strip (or the quiet "no hand left" notice in its place) over the spot under the bottom wall? */
function stripShown(ui: ReturnType<typeof useTable>): boolean {
  const v = ui.view
  if (!v || v.phase === 'ended' || v.dead[HUMAN] || ui.overlay === 'card' || ui.deadNotice) return false
  return !!ui.coach || (ui.noHandLeft && !ui.quietDismissed && !ui.tutorial)
}

/** Why your hand is dead, said to you ("Those exposures..." becomes "Your exposures..."). */
function yourReason(reason: string): string {
  return reason.replace(/\bThose exposures\b/g, 'Your exposures').replace(/\bthose exposures\b/g, 'your exposures')
}

/**
 * Your hand just went dead: the table holds and says why and what it means, then lets you watch the
 * rest at the fastest speed or skip straight to the result.
 */
function DeadNotice() {
  const { deadNotice, night } = useTable()
  if (!deadNotice) return null
  const why = deadNotice.by === null ? yourReason(deadNotice.reason) : `${seatName(deadNotice.by)} called it dead. ${yourReason(deadNotice.reason)}`
  const pays =
    night?.setup.scoring === 'money'
      ? 'You still pay the winner.'
      : night?.setup.scoring === 'points'
        ? 'You can\u2019t win this game, and a dead hand scores nothing on a wall game.'
        : 'You still pay the winner, and you can\u2019t win this game.'
  return (
    <div className="modal-backdrop live">
      <div className="panel modal" style={{ width: 560, top: '42%' }}>
        <h2 style={{ fontSize: 26, marginBottom: 6 }}>Your hand is dead</h2>
        <p style={{ fontSize: 16, margin: '0 0 8px' }}>
          <b>Why:</b> {why}
        </p>
        <p style={{ fontSize: 16, margin: '0 0 14px' }}>
          <b>What it means:</b> you stop picking and discarding for the rest of this game. {pays} Your exposures stay on the table, and the others play on.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
          <button className="btn lime" onClick={watchTheRest} autoFocus>
            Watch the rest
            <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.8 }}>at the fastest speed</div>
          </button>
          <button className="btn" onClick={skipToResult}>
            Skip to the result
            <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.8 }}>the others finish at once</div>
          </button>
        </div>
      </div>
    </div>
  )
}

/** Before a call that would leave you no hand to make (only offered with forgiving mode off). */
function CallWarning() {
  const { confirmCall, view } = useTable()
  if (!confirmCall || confirmCall.kind !== 'expose' || !view?.calls) return null
  return (
    <div className="modal-backdrop live">
      <div className="panel modal" style={{ width: 500, textAlign: 'center' }}>
        <h2 style={{ fontSize: 24, marginBottom: 6 }}>That call leaves you no hand</h2>
        <p style={{ fontSize: 16, margin: '0 0 14px' }}>
          After calling the {tileName(view.calls.discard.kind)} for a {confirmCall.label.toLowerCase()}, no line on the card could still be made, so
          another player could call your hand dead.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button className="btn lime" onClick={cancelCall} autoFocus>
            Don't call
          </button>
          <button className="btn" onClick={() => respondToCall(confirmCall, true)}>
            Call anyway
          </button>
        </div>
      </div>
    </div>
  )
}

function SeatLabel({ seat, onHover }: { seat: Seat; onHover?: (seat: Opponent | null) => void }) {
  const { view, night, deadCallable, aidOff, moods, distracted, bubbles, jolt, napping, tutorial } = useTable()
  if (!view) return null
  const turn = view.turn?.seat === seat
  const who = seatCharacter(seat)
  const dead = !!view.dead[seat]
  const mode: HudMode = tutorial ? 'lesson' : 'night'
  const badges = (
    <div className="seat-badges" style={{ height: CARD.badgesH }}>
      {aidOff.includes(seat) && <span title="Hearing aid off">🔇</span>}
      {view.east === seat && <span className="east-badge">East</span>}
      {night && night.games.length > 0 && !tutorial && <span className="seat-wins">🍸{nightWins()[seat]}</span>}
    </div>
  )
  if (seat === HUMAN) return <MySeat turn={turn} dead={dead} badges={badges} />
  if (!who) return null
  const c = CAST.find((x) => x.id === who)
  const isDistracted = distracted.includes(seat)
  const mood = isDistracted ? 'think' : (moods[seat] ?? (turn ? 'think' : 'idle'))
  const box = SEAT_CARDS[mode][seat as Opponent]
  const name = seatName(seat)
  // The "Call dead" button takes the stars' place, so the card never grows.
  const row = deadCallable.includes(seat) ? (
    <button className="btn small live seat-dead" onClick={() => callDead(seat)}>
      Call dead
    </button>
  ) : (
    c && <div className="seat-stars">{'★'.repeat(c.stars)}<span>{'★'.repeat(5 - c.stars)}</span></div>
  )
  return (
    <div
      className={`seat-card ${seat === 1 ? 'right' : seat === 2 ? 'across' : ''} ${turn ? 'turn' : ''} ${dead ? 'dead' : ''} ${jolt.includes(seat) ? 'jolt' : ''} ${onHover ? 'live' : ''}`}
      style={{ left: box.x, top: box.y, width: box.w, maxHeight: box.h }}
      onMouseEnter={onHover && (() => onHover(seat as Opponent))}
      onMouseLeave={onHover && (() => onHover(null))}
    >
      <div className={`seat-portrait ${isDistracted ? 'distracted' : ''} ${turn ? 'thinking' : ''} ${napping.includes(seat) ? 'napping' : ''}`}>
        <LivePortrait id={who} mood={mood} asleep={napping.includes(seat)} talking={bubbles.some((b) => b.seat === seat)} scale={2} />
        {isDistracted && (
          <span className="zzz hearts" aria-hidden>
            <i>♥</i>
            <i>♥</i>
            <i>♥</i>
          </span>
        )}
        {napping.includes(seat) && (
          <span className="zzz" aria-hidden>
            <i>z</i>
            <i>z</i>
            <i>Z</i>
          </span>
        )}
      </div>
      <div className="seat-info">
        <div className="seat-name" style={{ fontSize: seatNameSize(name, mode, seat) }}>
          {name}
        </div>
        <div className="seat-row" style={{ height: CARD.rowH }}>
          {row}
        </div>
        {badges}
      </div>
    </div>
  )
}

/**
 * The hover card on an opponent's seat: name, stars, how they talk and their quirks, one short line
 * each. With a Twist off, the quirks are grayed out under "Quirks off tonight".
 */
function SeatProfileCard({ seat, twist }: { seat: Opponent; twist: boolean }) {
  const who = seatCharacter(seat)
  if (!who) return null
  const p = seatProfile(who, twist)
  const box = PROFILE_CARDS[seat]
  return (
    <div className="seat-profile" role="tooltip" style={{ left: box.x, top: box.y, width: box.w, maxHeight: box.h }}>
      <div className="seat-profile-name">{p.name}</div>
      <div className="seat-profile-row">
        <span className="seat-stars">
          {'★'.repeat(p.stars)}
          <span>{'★'.repeat(5 - p.stars)}</span>
        </span>{' '}
        · {p.talks}
      </div>
      {(p.quirks.length > 0 || p.note) && (
        <div className={`seat-profile-quirks ${p.quirksOn ? '' : 'off'}`}>
          {p.quirks.map((q) => (
            <div key={q}>{q}</div>
          ))}
          {p.note && <div className="seat-profile-note">{p.note}</div>}
        </div>
      )}
    </div>
  )
}

/** Your own seat card, bottom left: your avatar blinks, thinks on your turn and reacts to the table. */
function MySeat({ turn, dead, badges }: { turn: boolean; dead: boolean; badges: React.ReactNode }) {
  const { account, moods } = useTable()
  const blink = useBlink()
  const mood = moods[HUMAN] ?? (turn ? 'think' : 'idle')
  const shown = (mood === 'idle' || mood === 'think') && blink ? 'blink' : mood
  return (
    <div className={`seat-card mine ${turn ? 'turn' : ''} ${dead ? 'dead' : ''} ${moods[HUMAN] === 'shock' ? 'jolt' : ''}`} style={{ left: MY_CARD.x, top: MY_CARD.y, width: MY_CARD.w, maxHeight: MY_CARD.h }}>
      <div className={`seat-portrait mine ${turn ? 'thinking' : ''}`}>
        {account ? <AvatarImg spec={account.avatar} mood={shown as AvatarMood} scale={1.5} /> : <span style={{ fontSize: 40 }}>🙂</span>}
      </div>
      <div className="seat-info">
        <div className="seat-name" style={{ fontSize: seatNameSize(account?.name ?? 'You', 'night', HUMAN) }}>
          {account?.name ?? 'You'}
        </div>
        {badges}
      </div>
    </div>
  )
}

function statusText(ui: ReturnType<typeof useTable>): string {
  const v = ui.view!
  if (v.phase === 'charleston') {
    const c = v.charleston!
    if (c.step === 'vote') return 'Vote on a second Charleston.'
    if (c.step === 'courtesy-offer') return 'Offer a courtesy pass to the player across.'
    if (c.mine) return 'Waiting for the others to pass…'
    return `Choose ${selectLimit()} tiles to pass. Jokers can't be passed.`
  }
  if (v.phase === 'ended') return 'Game over.'
  if (v.dead[HUMAN]) return `Your hand is dead: ${yourReason(v.dead[HUMAN]!)} You still pay the winner.${ui.watchFast ? ' Watching the rest at full speed.' : ''}`
  if (ui.call) return 'You can call that discard!'
  if (v.turn?.seat === HUMAN) {
    if (v.turn.stage === 'pick') return 'Picking a tile from the wall…'
    if (ui.canMahjongg && ui.settings.forgiving) return 'You have Mah Jongg! Declare it, or keep playing.'
    return ui.selected.length ? 'Click the raised tile again (or press Space) to discard it.' : 'Your turn: choose a tile to discard.'
  }
  if (v.turn) return `${seatName(v.turn.seat)} is thinking…`
  if (v.calls) return `${seatName(v.calls.discard.seat)} discarded ${tileName(v.calls.discard.kind)}.`
  return ''
}

function StatusBox() {
  const ui = useTable()
  const wall = ui.view?.phase === 'play' && stripShown(ui)
  return (
    <div className="panel" style={{ position: 'absolute', left: 14, bottom: 100, width: 228, padding: '7px 11px', fontSize: 16, lineHeight: 1.3 }}>
      {statusText(ui)}
      {wall && <div style={{ fontSize: 13, opacity: 0.7, marginTop: 2 }}>{ui.view!.wallCount} tiles left in the wall</div>}
    </div>
  )
}

function ActionBar() {
  const ui = useTable()
  const v = ui.view!
  const myTurn = v.phase === 'play' && v.turn?.seat === HUMAN && v.turn.stage === 'discard'
  return (
    <div className="live" style={{ position: 'absolute', right: 16, bottom: 12, width: 240, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
      {ui.canMahjongg && (
        <button className="btn primary" style={{ fontSize: 22 }} onClick={declareMahjongg}>
          Mah Jongg! <span className="key">M</span>
        </button>
      )}
      {ui.jokerSwaps.length > 0 && (
        <button className="btn mint" onClick={() => swapJoker()}>
          Take a joker <span className="key">J</span>
        </button>
      )}
      {ui.overlay === 'blank' && ui.blankSwaps.length > 0 && <BlankMenu />}
      {ui.blankSwaps.length > 0 && (
        <button className={`btn ${ui.overlay === 'blank' ? 'mint' : 'lime'}`} onClick={toggleBlankMenu} aria-expanded={ui.overlay === 'blank'}>
          Swap a blank <span className="key">B</span>
        </button>
      )}
      {myTurn && (
        <button className="btn lime" disabled={!ui.selected.length} onClick={discardSelected}>
          Discard <span className="key">Space</span>
        </button>
      )}
      {ui.overlay === 'sort' && v.phase !== 'ended' && <SortMenu />}
      <div style={{ display: 'flex', gap: 6 }}>
        <button className={`btn small ${ui.overlay === 'sort' ? 'mint' : ''}`} onClick={toggleSortMenu} aria-expanded={ui.overlay === 'sort'}>
          Sort <span className="key">S</span>
        </button>
        <button className={`btn small ${ui.overlay === 'card' ? '' : 'mint'}`} onClick={() => setOverlay(ui.overlay === 'card' ? null : 'card')} aria-expanded={ui.overlay === 'card'}>
          🃏 Card <span className="key">Tab</span>
        </button>
        <button className="btn small" onClick={() => setOverlay('rules')}>
          Rules <span className="key">R</span>
        </button>
        <button className="btn small" onClick={() => setOverlay('help')}>
          ?
        </button>
      </div>
    </div>
  )
}

/**
 * The blank swap (blanks table rule): every tile in the discards a blank on your rack could take,
 * one button per kind, with the Coach's pick marked. The swap doesn't use your turn.
 */
function BlankMenu() {
  const ui = useTable()
  const v = ui.view!
  const byKind = new Map<string, number>()
  for (const i of ui.blankSwaps) if (!byKind.has(v.discards[i].kind)) byKind.set(v.discards[i].kind, i)
  const pickKind = ui.blankPick !== null ? v.discards[ui.blankPick]?.kind : null
  return (
    <div className="panel live" style={{ padding: '8px 10px', width: 290, display: 'flex', flexDirection: 'column', gap: 6 }}>
      <b style={{ fontSize: 15 }}>Swap a blank for a discard</b>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {[...byKind].map(([kind, index]) => (
          <button
            key={kind}
            className={`btn small blank-pick ${kind === pickKind ? 'mint' : ''}`}
            style={{ padding: 3 }}
            onClick={() => swapBlank(index)}
            title={`Take the ${tileName(kind)}${kind === pickKind ? ' (the Coach would)' : ''}`}
            aria-label={`Take the ${tileName(kind)}`}
          >
            <TileImg kind={kind} scale={1.25} />
          </button>
        ))}
      </div>
      <div style={{ fontSize: 12, opacity: 0.75, lineHeight: 1.25 }}>
        The blank goes where the tile was. It doesn't use your turn: you still discard. Never a joker, and not the tile just thrown.
      </div>
    </div>
  )
}

/**
 * The Sort menu, above the Sort button: by suit, or toward one of your closest hands (the Coach's
 * list). A hand sort lays the rack out in that hand's groups once, with the rest set apart.
 */
function SortMenu() {
  const hands = sortChoices()
  return (
    <div className="panel live" style={{ padding: '8px 10px', width: 290, display: 'flex', flexDirection: 'column', gap: 5 }}>
      <b style={{ fontSize: 15 }}>Sort your rack</b>
      <button className="btn small" style={{ textAlign: 'left', whiteSpace: 'nowrap' }} onClick={sortRackBySuit}>
        <span className="key">1</span> By suit
      </button>
      {hands.map((c, i) => (
        <button key={c.hand.id} className="btn small" style={{ textAlign: 'left', whiteSpace: 'nowrap' }} onClick={() => sortRackByHand(c.hand)}>
          <span className="key">{i + 2}</span> {lineName(c.hand)}: {c.away === 0 ? 'Mah Jongg!' : `${c.away} away`}
        </button>
      ))}
      {hands.length > 0 && <div style={{ fontSize: 12, opacity: 0.75, lineHeight: 1.25 }}>A hand sort lines up its groups; tiles it doesn't use go on the right.</div>}
    </div>
  )
}

function CharlestonPanel() {
  const ui = useTable()
  const c = ui.view!.charleston!
  const panel: React.CSSProperties = { position: 'absolute', left: 640, top: CENTER_TOP[ui.tutorial ? 'lesson' : 'night'].charleston, transform: 'translateX(-50%)', textAlign: 'center', minWidth: 460 }
  if (c.step === 'vote') {
    return (
      <div className="panel live" style={panel}>
        <h2 style={{ fontSize: 22 }}>Play a second Charleston?</h2>
        <p style={{ fontSize: 15, margin: '6px 0 10px' }}>Anyone can stop it. If everyone keeps going, you pass left, across, then right.</p>
        {c.myVote === null ? (
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button className="btn lime" onClick={() => voteSecondCharleston(false)}>
              Keep going
            </button>
            <button className="btn" onClick={() => voteSecondCharleston(true)}>
              Stop
            </button>
          </div>
        ) : (
          <div style={{ fontSize: 14 }}>Waiting for the others…</div>
        )}
      </div>
    )
  }
  if (c.step === 'courtesy-offer') {
    return (
      <div className="panel live" style={panel}>
        <h2 style={{ fontSize: 22 }}>Courtesy pass with {seatName(2)}?</h2>
        <p style={{ fontSize: 15, margin: '6px 0 10px' }}>Swap 0 to 3 tiles with the player across. The smaller offer wins.</p>
        {c.myOffer === null ? (
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            {[0, 1, 2, 3].map((n) => (
              <button key={n} className={`btn ${n === 0 ? '' : 'mint'}`} onClick={() => offerCourtesy(n)}>
                {n}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 14 }}>Waiting for the others…</div>
        )}
      </div>
    )
  }
  const text = STEP_TEXT[c.step]
  const need = c.step === 'courtesy-pass' ? c.agreed : 3
  return (
    <div className="panel live" style={panel}>
      <h2 style={{ fontSize: 22 }}>
        {text.title} <span style={{ color: '#ff7a6b' }}>{text.arrow}</span>
      </h2>
      {c.mine ? (
        <div style={{ fontSize: 14, marginTop: 8 }}>Passed. Waiting for the others…</div>
      ) : (
        <>
          <p style={{ fontSize: 15, margin: '6px 0 10px' }}>
            Click tiles to choose them ({ui.selected.length}/{need}), then pass.
            {c.blindAllowed && ' Short of tiles to give? Blind pass forwards tiles you receive without looking.'}
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button className="btn lime" disabled={ui.selected.length !== need} onClick={() => passSelected(0)}>
              Pass {text.arrow} <span className="key">Enter</span>
            </button>
            {c.blindAllowed &&
              [1, 2, 3].map((n) => (
                <button key={n} className="btn small" disabled={ui.selected.length !== 3 - n} onClick={() => passSelected(n)}>
                  Blind {n}
                </button>
              ))}
          </div>
        </>
      )}
    </div>
  )
}

function CallPrompt() {
  const { call, view, settings, tutorial } = useTable()
  const [now, setNow] = useState(Date.now())
  const lastTick = useRef(-1)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(t)
  }, [])
  // Tick for the last three seconds of the call window.
  const secondsLeft = call?.deadline ? Math.ceil((call.deadline - now) / 1000) : -1
  useEffect(() => {
    if (secondsLeft > 0 && secondsLeft <= 3 && secondsLeft !== lastTick.current) {
      lastTick.current = secondsLeft
      playSfx('tick')
    }
  }, [secondsLeft])
  if (!call || !view?.calls) return null
  const left = call.deadline ? Math.max(0, call.deadline - now) / (settings.callSeconds * 1000) : 1
  const d = view.calls.discard
  return (
    <div className="panel live" style={{ position: 'absolute', left: 640, top: CENTER_TOP[tutorial ? 'lesson' : 'night'].call, transform: 'translateX(-50%)', textAlign: 'center', width: CALL_W }}>
      {/* The tile itself is the pop-up just above this prompt, in the middle of the table. */}
      <div style={{ fontSize: 16, marginBottom: 6 }}>
        {seatName(d.seat)} discarded <b>{tileName(d.kind)}</b>
      </div>
      {/* A timed call's countdown takes the same 10 pixels as the gap it replaces, so the prompt never grows. */}
      {call.deadline ? (
        <div className="countdown" style={{ marginBottom: 8 }}>
          <div style={{ transform: `scaleX(${left})` }} />
        </div>
      ) : (
        <div style={{ height: 10, marginBottom: 8 }} />
      )}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        {call.options.map((o, i) => (
          <button key={i} className={`btn call-btn ${o.kind === 'mahjongg' ? 'primary' : 'lime'}`} onClick={() => respondToCall(o)}>
            {o.kind === 'mahjongg' ? o.label : `Call for ${o.label}`}
            <span className="key">{o.kind === 'mahjongg' ? 'M' : i + 1}</span>
          </button>
        ))}
        <button className="btn call-btn" onClick={() => respondToCall(null)}>
          Pass <span className="key">P</span>
        </button>
      </div>
    </div>
  )
}

/** The end of a Game Night: everyone on the podium in finishing order. */
function NightPodium() {
  const { night, account } = useTable()
  const order = standings(night!)
  const all = scores(night!)
  const by = night!.setup.scoring
  const heights = [96, 80, 70, 66]
  // Second, first, third, fourth: the classic podium shape.
  const slots = [1, 0, 2, 3].filter((i) => i < order.length)
  return (
    <div className="podium">
      {slots.map((place) => {
        const seat = order[place]
        const who = seatCharacter(seat)
        return (
          <div key={seat} className={`podium-spot place-${place + 1}`} style={{ animationDelay: `${(3 - place) * 220}ms` }}>
            <div className="podium-who">
              {seat === HUMAN && account ? (
                <AvatarImg spec={account.avatar} mood={place === 0 ? 'happy' : place === 3 ? 'sad' : 'idle'} scale={1.5} />
              ) : who ? (
                <Portrait id={who} mood={place === 0 ? 'happy' : place === 3 ? 'sad' : 'idle'} scale={1.5} />
              ) : null}
            </div>
            <div className="podium-block" style={{ height: heights[place] }}>
              <b>{place === 0 ? '🥇' : place === 1 ? '🥈' : place === 2 ? '🥉' : '4th'}</b>
              <span>{seatName(seat)}</span>
              <span>{scoreText(by, all[by][seat])}</span>
              <span className="podium-others">
                {SCORE_ORDER.filter((x) => x !== by)
                  .map((x) => scoreText(x, all[x][seat]))
                  .join(' · ')}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** The finale first, then the results. */
function EndOfGame() {
  const { view, account } = useTable()
  const [finale, setFinale] = useState(true)
  const r = view!.result!
  if (!finale) return <ResultPanel />
  return (
    <Finale
      result={r}
      avatar={account?.avatar ?? null}
      winner={r.winner !== null && r.winner !== HUMAN ? seatCharacter(r.winner) : null}
      winnerName={r.winner !== null ? seatName(r.winner) : ''}
      onDone={() => setFinale(false)}
    />
  )
}

/** A score as the results write it: "2 🍸", "-45¢", "60 pts". */
function scoreText(by: Scoring, n: number): string {
  if (by === 'count') return `${n} 🍸`
  if (by === 'money') return `${n}¢`
  return `${n} pts`
}
const SCORE_ORDER: Scoring[] = SCORINGS.map((x) => x.id)

function ResultPanel() {
  const { view, night } = useTable()
  const r = view!.result!
  const over = !night || isOver(night)
  const all = night ? scores(night) : null
  const by = night?.setup.scoring ?? 'count'
  const card = currentCard()
  const line = r.winner !== null ? card.lines.find((l) => l.section === r.section && l.line === r.line) : null
  const hand = card.hands.find((h) => h.id === r.handId)
  return (
    <div className="modal-backdrop live">
      <div className="panel modal" style={{ width: 640, textAlign: 'center' }}>
        <h2 style={{ fontSize: 34 }}>
          {r.winner === null ? (r.reason === 'wall' ? 'Wall game: no winner' : 'Too many dead hands') : r.winner === HUMAN ? 'Mah Jongg! You win! 🍸' : `${seatName(r.winner)} wins`}
        </h2>
        {r.winner !== null && (
          <>
            <div style={{ fontSize: 16, margin: '6px 0' }}>
              {r.section} #{r.line} for {r.value}
              {r.how === 'self' ? ', self-picked' : r.how === 'heavenly' ? ', a Heavenly Hand!' : `, off ${r.discarder === HUMAN ? 'your' : `${seatName(r.discarder!)}'s`} discard`}
              {r.jokerless ? ', jokerless' : ''}
            </div>
            {line && hand && <PrintedVariant variant={line.variants[hand.variant]} size={16} />}
            {r.winningTiles && (
              <div style={{ margin: '10px 0', display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}>
                {(() => {
                  let n = 0
                  return arrange(r.winningTiles, hand).map((group, gi) => (
                    <span key={gi} style={{ display: 'inline-flex', gap: 1, marginRight: 8 }}>
                      {group.map((k, i) => (
                        <span key={i} className="flip-in" style={{ animationDelay: `${150 + n++ * 45}ms` }}>
                          <TileImg kind={k} scale={1.5} />
                        </span>
                      ))}
                    </span>
                  ))
                })()}
              </div>
            )}
          </>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 18, margin: '10px 0', fontSize: 15 }}>
          {([0, 1, 2, 3] as Seat[]).map((s) => (
            <div key={s}>
              <div style={{ fontWeight: 700 }}>{seatName(s)}</div>
              {(() => {
                // This game: money, or points when the night is scored on points.
                const n = by === 'points' ? (r.points?.[s] ?? 0) : r.payments[s]
                return (
                  <div className="pay-pop" style={{ color: n > 0 ? '#2f9e5b' : n < 0 ? '#d8433a' : undefined, animationDelay: `${450 + s * 100}ms` }}>
                    {n > 0 ? '+' : ''}
                    {by === 'points' ? `${n} pts` : `${n}¢`}
                  </div>
                )
              })()}
              {all && (
                <div style={{ fontSize: 13, lineHeight: 1.3 }}>
                  {SCORE_ORDER.map((x) => (
                    <div key={x} style={{ opacity: x === by ? 0.95 : 0.6, fontWeight: x === by ? 700 : 400 }}>
                      {scoreText(x, all[x][s])}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        {night && over && <NightPodium />}
        {night && (
          <div style={{ fontSize: 14, opacity: 0.75 }}>
            Game {night.games.length}
            {night.setup.length ? ` of ${night.setup.length}` : ''}
            {over && night ? ` · Game Night over! ${seatName(standings(night)[0])} ${standings(night)[0] === HUMAN ? 'win' : 'wins'} the night.` : ''}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 8 }}>
          <button className="btn primary" onClick={nextGame} autoFocus>
            {over ? 'Back to the menu' : 'Next game'} <span className="key">Enter</span>
          </button>
          {!over && (
            <button className="btn" onClick={() => goTo('menu')}>
              Menu
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

const KEYS: [string, string][] = [
  ['Click a tile', 'Select it; click again to discard'],
  ['Drag a tile', 'Rearrange your rack (dragging never discards)'],
  ['← →', 'Move along your rack'],
  ['Space', 'Discard the selected tile (Charleston: mark it)'],
  ['Enter', 'Pass in the Charleston; next game'],
  ['1-4', 'Choose a call'],
  ['M', 'Mah Jongg'],
  ['P', 'Pass on a call'],
  ['H', 'Coach hint (the Hint button on the coach strip)'],
  ['J', 'Take a joker from an exposure'],
  ['B', 'Swap a blank for a discard (with blanks at the table)'],
  ['S', 'Sort: by suit (1) or toward a close hand (2-4)'],
  ['Z', 'Undo your last discard (Coach on; also on the coach strip)'],
  ['Tab', 'Open or close the card drawer (play waits while it is open)'],
  ['C', 'In the card drawer: whole card or your closest hands'],
  ['Esc', 'Close, or pause'],
  ['R', 'Rules (searchable)'],
  ['V', 'Mute or unmute all sound'],
  ['?', 'This help'],
]

function HelpOverlay() {
  return (
    <div className="modal-backdrop live" onClick={() => setOverlay(null)}>
      <div className="panel modal" style={{ width: 520 }}>
        <h2 style={{ fontSize: 24, marginBottom: 8 }}>Controls</h2>
        {KEYS.map(([k, d]) => (
          <div key={k} style={{ display: 'flex', gap: 12, fontSize: 16, padding: '3px 0' }}>
            <b style={{ width: 120, flex: 'none' }}>{k}</b>
            <span>{d}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function PauseMenu() {
  return (
    <div className="modal-backdrop live">
      <div className="panel modal" style={{ width: 360, textAlign: 'center' }}>
        <h2 style={{ fontSize: 26, marginBottom: 12 }}>Paused</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="btn lime" onClick={() => setOverlay(null)} autoFocus>
            Resume
          </button>
          <button className="btn" onClick={() => goTo('menu')}>
            Save and go to the menu
          </button>
          <button className="btn small" onClick={() => quitGameNight()}>
            End this Game Night
          </button>
        </div>
      </div>
    </div>
  )
}

/** The winning tiles laid out group by group in the hand's printed order (jokers where they stood in). */
function arrange(tiles: Kind[], hand: ConcreteHand | undefined): Kind[][] {
  if (!hand) return [tiles]
  const pool = [...tiles]
  const take = (kind: Kind) => {
    const i = pool.indexOf(kind)
    if (i >= 0) return pool.splice(i, 1)[0]
    const j = pool.indexOf('J')
    return j >= 0 ? pool.splice(j, 1)[0] : kind
  }
  // Fill singles and pairs (no jokers) first so jokers end up in the groups that allow them.
  const groups: Kind[][] = hand.units.map(() => [])
  hand.units.forEach((u, i) => {
    if (!u.jokers) for (let n = 0; n < u.count; n++) groups[i].push(take(KINDS[u.kind]))
  })
  hand.units.forEach((u, i) => {
    if (u.jokers) for (let n = 0; n < u.count; n++) groups[i].push(take(KINDS[u.kind]))
  })
  return groups
}

/** What an opponent just said. Emoji lines get a bigger font; Lin's Chinese falls back to PingFang. */
function SpeechBubble({ seat, text }: { seat: Seat; text: string }) {
  const { tutorial } = useTable()
  // You never speak; only the opponents get bubbles.
  if (seat === 0) return null
  const spot = BUBBLES[tutorial ? 'lesson' : 'night'][seat]
  const emojiOnly = !/[A-Za-z\u4e00-\u9fff]/.test(text)
  return (
    <div
      className={`panel bubble ${spot.tail}`}
      style={{
        position: 'absolute',
        ...bubbleStyle(spot),
        maxWidth: BUBBLE.maxW,
        padding: `${BUBBLE.pad}px 12px`,
        borderWidth: BUBBLE.border,
        fontSize: emojiOnly ? 24 : 16,
        borderRadius: 14,
        animation: 'pop-bubble 180ms ease-out',
        zIndex: 5,
      }}
    >
      {/* Cut at a few lines, so a long line can't run into the table's middle panels. */}
      <span className="bubble-text" style={{ lineHeight: BUBBLE.lineHeight, WebkitLineClamp: emojiOnly ? BUBBLE.emojiLines : BUBBLE.lines }}>
        {text}
      </span>
    </div>
  )
}
