import { useState } from 'react'
import { CARD_FILES, getCard } from '../cards/registry'
import type { Card, CardLineRef } from '../engine/card/expand'
import { choiceCaption, examplesOf, flaggedLines, handTiles, versionsOf } from '../game/cardCheck'
import { chooseCard, goTo, useTable } from '../game/table'
import { CardView, PrintedVariant, varLegends } from './CardView'
import { TileImg } from './TileImg'

type Hovered = { line: CardLineRef; variant: number } | null

/**
 * The Card page: the whole card on one page in three columns, each line's numbers in the game's
 * own notation with its instructions ("Any 2 suits"). Hovering a line shows a few ways to make it in
 * tiles. "Check this card" opens the detailed view for checking an encoding against the paper card.
 */
export function CardScreen() {
  const { cardId } = useTable()
  const card = getCard(cardId)
  const [checking, setChecking] = useState(false)
  const [hovered, setHovered] = useState<Hovered>(null)
  const flagged = flaggedLines(card)
  const versions = card.hands.length
  const printed = card.lines.reduce((n, l) => n + l.variants.length, 0)
  return (
    <div className="ui" style={{ background: '#fff6e3' }}>
      <div className="live" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '12px 24px 8px', borderBottom: '3px solid #1d2b33', display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn small" onClick={() => (checking ? setChecking(false) : goTo('menu'))}>
            ← {checking ? 'The card' : 'Back'}
          </button>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 26, display: 'flex', alignItems: 'center', gap: 12 }}>
              {checking ? 'Check this card:' : 'Card:'}
              <select
                value={cardId}
                onChange={(e) => {
                  chooseCard(e.target.value)
                  setHovered(null)
                }}
                style={{ fontFamily: 'inherit', fontSize: 20, border: '3px solid #1d2b33', borderRadius: 8, padding: '2px 8px', background: '#fff' }}
              >
                {CARD_FILES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </h2>
            {checking ? (
              <div style={{ fontSize: 14, opacity: 0.8 }}>
                Check each line against the paper card: the numbers and letters, which groups share a color (same color = same suit; the game uses its own
                three colors, so compare the grouping, not the colors), the value, and C for concealed. Under each hand is one example in tiles.{' '}
                {card.lines.length} lines, {printed} printed hands, {versions} ways to make them.
              </div>
            ) : (
              <div style={{ fontSize: 14, opacity: 0.8 }}>
                Each line is one hand of 14 tiles. Same color means same suit, and you choose which suits. C means concealed; the number is the value.
                Hover a line to see ways to make it.
              </div>
            )}
            {checking && card.file.proofNotes && (
              <div style={{ fontSize: 14, marginTop: 4, background: '#ffe7a8', borderRadius: 6, padding: '2px 8px', display: 'inline-block' }}>
                👀 {card.file.proofNotes}
              </div>
            )}
          </div>
          {!checking && (
            <button className="link-button" onClick={() => setChecking(true)}>
              Check this card{flagged.size ? ` (${flagged.size} to check)` : ''}
            </button>
          )}
        </div>
        {checking ? (
          <div className="scroll" style={{ flex: 1, padding: '12px 24px' }}>
            <CardView card={card} proof columns={2} flagged={flagged} />
          </div>
        ) : (
          <>
            <div className="scroll" style={{ flex: 1, padding: '10px 24px' }} onMouseLeave={() => setHovered(null)}>
              <CardColumns card={card} hovered={hovered} onHover={setHovered} />
            </div>
            <Examples card={card} hovered={hovered} />
          </>
        )}
      </div>
    </div>
  )
}

/** The card in three columns: numbers, instructions and values. */
function CardColumns({ card, hovered, onHover }: { card: Card; hovered: Hovered; onHover: (h: Hovered) => void }) {
  return (
    <div className="card-page-columns">
      {card.file.sections.map((section) => (
        <div key={section.name} className="card-page-section">
          <div className="card-page-section-head">
            <h3>{section.name}</h3>
            {section.note && <span>{section.note}</span>}
          </div>
          {card.lines
            .filter((l) => l.section === section.name)
            .map((line) =>
              line.variants.map((v, vi) => {
                const legend = varLegends(v)
                const how = [vi === line.variants.length - 1 ? line.note : null, legend].filter(Boolean).join('; ')
                const on = hovered?.line === line && hovered.variant === vi
                return (
                  <div key={`${line.line}/${vi}`} className={`card-page-line ${on ? 'on' : ''}`} onMouseEnter={() => onHover({ line, variant: vi })}>
                    <span className="num">{vi === 0 ? line.line : ''}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {vi > 0 && <span style={{ fontSize: 12, opacity: 0.7, marginRight: 6 }}>or</span>}
                      <PrintedVariant variant={v} size={17} />
                      {how && <div className="how">{how}</div>}
                    </div>
                    <span className="value">{vi === 0 ? `${line.concealed ? 'C' : ''}${line.value}` : ''}</span>
                  </div>
                )
              }),
            )}
        </div>
      ))}
    </div>
  )
}

/** A few ways to make the hovered line, in tiles. */
function Examples({ card, hovered }: { card: Card; hovered: Hovered }) {
  if (!hovered)
    return (
      <div className="card-page-examples" style={{ display: 'flex', alignItems: 'center', fontSize: 15, opacity: 0.8 }}>
        Hover a line to see a few ways to make it, in tiles.
      </div>
    )
  const { line, variant } = hovered
  const total = versionsOf(card, line.section, line.line, variant).length
  const examples = examplesOf(card, line, variant, 3)
  return (
    <div className="card-page-examples">
      <div style={{ fontSize: 14 }}>
        <b>
          {line.section} #{line.line}
          {line.variants.length > 1 ? (variant === 0 ? ' (first)' : ' (or)') : ''}
        </b>{' '}
        <span style={{ opacity: 0.75 }}>
          {total === 1 ? 'only one way to make it' : `${examples.length} of ${total} ways to make it`}; jokers can fill any group of three or more
        </span>
      </div>
      <div className="card-page-examples-list">
        {examples.map((h) => (
          <div key={h.id} className="card-page-example">
            <div className="card-page-example-tiles">
              {handTiles(card, h).map((group, gi) => (
                <span key={gi}>
                  {group.map((kind, i) => (
                    <TileImg key={i} kind={kind} />
                  ))}
                </span>
              ))}
            </div>
            <small>{choiceCaption(line.variants[variant], h.choice) || 'as printed'}</small>
          </div>
        ))}
      </div>
    </div>
  )
}
