import { useMemo } from 'react'
import { checkCard, knowledgeOf, type VariantCheck } from '../game/cardCheck'
import { lineName } from '../game/coach'
import { currentCard, setCoachTarget, setDrawerView, setOverlay, useTable } from '../game/table'
import { PrintedVariant } from './CardView'
import { DRAWER } from './hudLayout'
import { TileImg } from './TileImg'

const awayText = (away: number) => (away === 0 ? 'Mah Jongg!' : `${away} away`)
const awayClass = (away: number) => (away <= 2 ? 'near' : away <= 4 ? 'close' : '')

/**
 * The card drawer (Tab): it slides down over the top of the table, never the rack, and holds play
 * while it's open. Every printed hand shows the tiles you hold bright and the rest dim, with how many
 * tiles away you are; hands nobody can make any more are grayed with the reason. Click a hand to
 * make it the coach's target. "Closest" lists your nearest hands first, with their tiles.
 */
export function CardDrawer() {
  const { view, drawerView, coachTarget, coach, settings, tutorial } = useTable()
  const card = currentCard()
  const checks = useMemo(() => (view ? checkCard(card, knowledgeOf(view)) : []), [card, view])
  if (!view) return null
  const target = coachTarget ?? (coach?.read ? { section: coach.read.plan.hand.section, line: coach.read.plan.hand.line, variant: coach.read.plan.hand.variant } : null)
  const isTarget = (c: VariantCheck) => !!target && target.section === c.line.section && target.line === c.line.line && target.variant === c.variant
  const pick = (c: VariantCheck) => {
    if (c.blocked) return
    setCoachTarget({ section: c.line.section, line: c.line.line, variant: c.variant })
  }
  const coachOn = settings.coach || !!tutorial
  return (
    <div className="card-drawer live" style={{ left: DRAWER.x, top: DRAWER.y, width: DRAWER.w, height: DRAWER.h }} onClick={(e) => e.stopPropagation()}>
      <div className="drawer-head">
        <h2>{card.file.name}</h2>
        <div className="drawer-tabs" role="tablist">
          <button role="tab" aria-selected={drawerView === 'card'} className={drawerView === 'card' ? 'on' : ''} onClick={() => setDrawerView('card')}>
            Whole card
          </button>
          <button role="tab" aria-selected={drawerView === 'closest'} className={drawerView === 'closest' ? 'on' : ''} onClick={() => setDrawerView('closest')}>
            Closest
          </button>
          <span className="key">C</span>
        </div>
        <div className="drawer-help">
          Bright tiles are ones you hold. {coachOn ? 'Click a hand to make it the coach’s target.' : 'Turn the Coach on to follow a hand.'}
          {coachTarget && coachOn && (
            <button className="drawer-auto" onClick={() => setCoachTarget(null)}>
              Back to my closest
            </button>
          )}
        </div>
        <span className="drawer-paused">Play is paused</span>
        <button className="btn small" onClick={() => setOverlay(null)}>
          Close <span className="key">Tab</span>
        </button>
      </div>
      <div className="drawer-body scroll">
        {drawerView === 'card' ? <WholeCard checks={checks} isTarget={isTarget} pick={pick} /> : <Closest checks={checks} isTarget={isTarget} pick={pick} />}
      </div>
    </div>
  )
}

type Props = { checks: VariantCheck[]; isTarget: (c: VariantCheck) => boolean; pick: (c: VariantCheck) => void }

/** The whole card in three columns, in card order. */
function WholeCard({ checks, isTarget, pick }: Props) {
  const card = currentCard()
  return (
    <div className="drawer-card">
      {card.file.sections.map((section) => (
        <div key={section.name} className="drawer-section">
          <div className="drawer-section-head">
            <b>{section.name}</b>
            {section.note && <span>{section.note}</span>}
          </div>
          {checks
            .filter((c) => c.line.section === section.name)
            .map((c) => (
              <div
                key={`${c.line.line}/${c.variant}`}
                className={`drawer-line ${c.blocked ? 'blocked' : ''} ${isTarget(c) ? 'target' : ''}`}
                onClick={() => pick(c)}
                title={c.blocked ? `Out of reach: ${c.blocked}` : c.line.note ? `${lineName(c.line)}: ${c.line.note}` : lineName(c.line)}
              >
                <span className="drawer-num">{c.variant === 0 ? c.line.line : 'or'}</span>
                <PrintedVariant variant={c.line.variants[c.variant]} size={13} lit={c.lit} muted={!!c.blocked} />
                <span className="drawer-note">{c.blocked ? `✕ ${c.blocked}` : c.variant === 0 ? (c.line.note ?? '') : ''}</span>
                <span className={`drawer-away ${awayClass(c.away)}`}>{c.blocked ? '' : awayText(c.away)}</span>
                <span className="drawer-value">{c.variant === 0 ? `${c.line.concealed ? 'C' : ''}${c.line.value}` : ''}</span>
              </div>
            ))}
        </div>
      ))}
    </div>
  )
}

/** Your nearest hands first, each with the tiles of its closest version. */
function Closest({ checks, isTarget, pick }: Props) {
  const near = checks
    .filter((c) => !c.blocked && c.plan)
    .sort((a, b) => a.away - b.away || b.line.value - a.line.value)
    .slice(0, 18)
  const gone = checks.filter((c) => c.blocked).length
  return (
    <div>
      <div className="drawer-closest">
        {near.map((c) => (
          <div key={`${c.line.section}#${c.line.line}/${c.variant}`} className={`drawer-entry ${isTarget(c) ? 'target' : ''}`} onClick={() => pick(c)}>
            <div className="drawer-entry-head">
              <b>
                {lineName(c.line)}
                {c.line.variants.length > 1 ? (c.variant === 0 ? ' (first)' : ' (or)') : ''}
              </b>
              <span>
                {c.line.concealed ? 'C' : ''}
                {c.line.value}
              </span>
              <span className={`drawer-away ${awayClass(c.away)}`}>{awayText(c.away)}</span>
            </div>
            <PrintedVariant variant={c.line.variants[c.variant]} size={14} lit={c.lit} />
            <div className="drawer-entry-tiles">
              {c.plan!.groups.map((g, gi) => (
                <span key={gi} className="drawer-entry-group">
                  {g.slots.map((s, si) => (
                    <span key={si} className={s.state === 'need' ? 'coach-need' : undefined}>
                      <TileImg kind={s.shows} scale={0.75} />
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      {gone > 0 && <div className="drawer-gone">{gone} printed hand{gone === 1 ? ' is' : 's are'} out of reach; see the whole card for why.</div>}
    </div>
  )
}
