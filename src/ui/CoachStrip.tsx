import { HUMAN, dismissNoHandNotice, setCoachTarget, skipToResult, takeHint, undo, useTable } from '../game/table'
import { lineName } from '../game/coach'
import type { PlanGroup } from '../game/cardCheck'
import { CARD_COLORS } from './CardView'
import { COACH_STRIP } from './hudLayout'
import { TileImg } from './TileImg'

/** One printed group of the target hand: tiles you hold in full color, tiles you need as faint outlines. */
function Group({ group }: { group: PlanGroup }) {
  return (
    <div className="coach-group">
      <div className="coach-tiles" style={{ borderBottomColor: group.color ? CARD_COLORS[group.color] : 'rgba(29,43,51,0.25)' }}>
        {group.slots.map((s, i) =>
          s.state === 'need' ? (
            <span key={i} className="coach-need">
              <TileImg kind={s.shows} scale={0.75} title={`Needed: ${group.label ?? ''}`} />
            </span>
          ) : (
            <span key={i} className={s.state === 'exposed' ? 'coach-exposed' : undefined}>
              <TileImg kind={s.shows} scale={0.75} />
            </span>
          ),
        )}
      </div>
      <div className={`coach-label ${group.exposed ? 'locked' : ''}`}>{group.exposed ? '🔒 exposed' : (group.label ?? '')}</div>
    </div>
  )
}

/**
 * The coach strip, above your rack: the target hand laid out the way the card prints it, what each
 * spot still needs, the choices still open or locked, one close alternative, and hints. It also holds
 * Hint and Undo. When no line on the card can be made, it offers to skip to the result instead.
 */
export function CoachStrip() {
  const ui = useTable()
  const { coach, view, canUndo, overlay, tutorial } = ui
  // It steps aside for the card drawer, and a dead hand has nothing to coach.
  if (!view || view.phase === 'ended' || view.dead[HUMAN] || overlay === 'card' || ui.deadNotice) return null
  const quiet = ui.noHandLeft && !ui.quietDismissed && !tutorial
  const read = coach?.read ?? null
  if (!read && !quiet && !coach) return null
  const box = { left: COACH_STRIP.x, top: COACH_STRIP.y, width: COACH_STRIP.w, height: COACH_STRIP.h }
  const buttons = coach && (
    <div className="coach-buttons">
      <button className="btn small coach-btn" onClick={takeHint} disabled={coach.hint.length === 0} title={coach.reason || 'No suggestion right now'}>
        Hint <span className="key">H</span>
      </button>
      <button className="btn small coach-btn" onClick={undo} disabled={!canUndo} title="Take back your last discard">
        Undo <span className="key">Z</span>
      </button>
    </div>
  )
  if (quiet || !read) {
    return (
      <div className="panel live coach-strip" style={box} aria-label="Coach">
        <div className="coach-quiet">
          <b>No line on the card can still be made.</b>
          <span>You can keep playing defense, or let the others finish.</span>
        </div>
        {quiet && (
          <div className="coach-quiet-buttons">
            <button className="btn small lime" onClick={skipToResult}>
              Skip to the result
            </button>
            <button className="btn small" onClick={dismissNoHandNotice}>
              Keep playing
            </button>
          </div>
        )}
        {buttons}
      </div>
    )
  }
  const { plan } = read
  const hint = read.hints[0] ?? coach?.reason ?? ''
  const tagTexts = read.tags.map((t) => (t.locked ? `🔒 ${t.text}` : t.text))
  // Three lines of notes: each choice on its own line when there's room, else all on one.
  const rest = [read.alternative, hint].filter(Boolean).length
  const tagLines = tagTexts.length === 0 ? ['Tiles shown are one way to make it.'] : tagTexts.length + rest <= 3 ? tagTexts : [tagTexts.join(' · ')]
  return (
    <div className="panel live coach-strip" style={box} aria-label="Coach">
      <div className="coach-main">
        <div className="coach-head">
          <span className="coach-tag">Coach</span>
          <b>{lineName(plan.hand)}</b>
          <span>{plan.need === 0 ? 'Mah Jongg!' : `have ${plan.have}, need ${plan.need}`}</span>
          <span className="coach-value">
            {plan.hand.concealed ? 'C' : ''}
            {plan.hand.value}
          </span>
          {read.picked && (
            <button className="coach-pin" onClick={() => setCoachTarget(null)} title="Your pick from the card. Click to go back to your closest hand.">
              📌 your pick ✕
            </button>
          )}
        </div>
        <div className="coach-groups">
          {plan.groups.map((g, i) => (
            <Group key={i} group={g} />
          ))}
        </div>
      </div>
      <div className="coach-notes">
        {tagLines.map((t, i) => (
          <div key={i} title={t}>
            {t}
          </div>
        ))}
        {read.alternative && <div title={read.alternative}>{read.alternative}</div>}
        {hint && (
          <div className="coach-hint" title={hint}>
            {hint}
          </div>
        )}
      </div>
      {buttons}
    </div>
  )
}
