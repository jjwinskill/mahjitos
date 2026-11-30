import type { Card, CardLineRef } from '../engine/card/expand'
import type { CardVariant, VarSpec } from '../engine/card/types'
import { KINDS } from '../engine/tiles'
import { TileImg } from './TileImg'

/**
 * The game's own three card colors, used for every card: teal, purple and orange. Same color means
 * same suit, different colors mean different suits, and a color never names a suit. They're picked
 * apart in lightness as well as hue so they stay distinct for color-blind players, and they copy no
 * printed card (the Guild Card and Jumbo Card print in blue, red and green).
 */
export const CARD_COLORS: Record<string, string> = { a: '#0e6b63', b: '#9c4cc0', c: '#d65a1f' }
/** Groups with no color (flowers, winds, Soap as zero) belong to no suit, so they print in plain ink. */
const SUITLESS = '#1d2b33'
/** The colors' names, for lessons and help text. */
export const CARD_COLOR_NAMES: Record<string, string> = { a: 'teal', b: 'purple', c: 'orange' }
const OPERATORS = new Set(['+', '*', '×', '='])

function varLegend(name: string, spec: VarSpec): string {
  if ('numbers' in spec) {
    const n = spec.numbers
    const desc = n.length === 9 ? 'any number' : n.join(' or ')
    return `${name} = ${desc}${spec.notEqual?.length ? ` (not ${spec.notEqual.join(', ')})` : ''}`
  }
  if ('winds' in spec) return `${name} = ${spec.winds.length === 4 ? 'any wind' : spec.winds.join('/')}`
  return `${name} = ${spec.dragons === 'any' ? 'any dragon' : spec.dragons.join('/')}`
}

/** A variant's variables in words: "x = any number". Empty when it has none. */
export function varLegends(variant: CardVariant): string {
  return Object.entries(variant.vars ?? {})
    .map(([n, s]) => varLegend(n, s))
    .join('; ')
}

/**
 * A variant in the game's notation: each group in its color. With `lit` (one list per group, one
 * flag per character, from cardCheck's litChars), the tiles you hold show bright and the rest dim.
 */
export function PrintedVariant({ variant, size = 18, lit, muted = false }: { variant: CardVariant; size?: number; lit?: boolean[][] | null; muted?: boolean }) {
  return (
    <span style={{ fontSize: size, fontWeight: 700, letterSpacing: 1, whiteSpace: 'nowrap' }}>
      {variant.groups.map((g, i) => {
        if (OPERATORS.has(g))
          return (
            <span key={i} style={{ margin: '0 3px', opacity: 0.6 }}>
              {g === '*' ? '×' : g}
            </span>
          )
        const [tiles, color] = g.split(':')
        return (
          <span key={i} style={{ marginRight: size * 0.5, color: muted ? '#7d8a90' : color ? (CARD_COLORS[color] ?? CARD_COLORS.a) : SUITLESS }}>
            {[...tiles].map((ch, j) => {
              const dim = lit ? !lit[i]?.[j] : false
              const style = { opacity: dim ? 0.28 : 1, textDecoration: /[a-z]/.test(ch) ? 'underline dotted' : undefined }
              return /[a-z]/.test(ch) ? (
                <i key={j} style={style}>
                  {ch}
                </i>
              ) : (
                <span key={j} style={style}>
                  {ch}
                </span>
              )
            })}
          </span>
        )
      })}
      {variant.run && <span style={{ fontSize: size * 0.7, opacity: 0.7 }}> (any run)</span>}
    </span>
  )
}

function Legend({ variant }: { variant: CardVariant }) {
  const text = varLegends(variant)
  if (!text) return null
  return <span style={{ fontSize: 14, opacity: 0.8, marginLeft: 6 }}>{text}</span>
}

function ExampleTiles({ card, line, variant }: { card: Card; line: CardLineRef; variant: number }) {
  const hand = card.hands.find((h) => h.section === line.section && h.line === line.line && h.variant === variant)
  if (!hand) return null
  const count = card.hands.filter((h) => h.section === line.section && h.line === line.line && h.variant === variant).length
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 1, marginTop: 4 }}>
      {hand.units.flatMap((u, ui) => [
        ...Array.from({ length: u.count }, (_, i) => (
          <TileImg key={`${ui}-${i}`} kind={u.jokers && i >= 4 ? 'J' : KINDS[u.kind]} />
        )),
        <span key={`gap-${ui}`} style={{ width: 6 }} />,
      ])}
      <span style={{ fontSize: 14, opacity: 0.7, marginLeft: 8 }}>
        one of {count} way{count === 1 ? '' : 's'}
      </span>
    </div>
  )
}

/**
 * The whole card. `proof` adds an example hand of tiles under every printed hand, for checking
 * an encoded card against the physical one; `flagged` marks lines its notes ask to check first.
 */
export function CardView({
  card,
  proof = false,
  columns = 2,
  focus,
  flagged,
}: {
  card: Card
  proof?: boolean
  columns?: number
  /** A section (and line) to highlight, for lessons. */
  focus?: { section: string; line?: number }
  /** Lines to check first, as "Section#line". */
  flagged?: ReadonlySet<string>
}) {
  const sections = card.file.sections
  return (
    <div style={{ columnCount: columns, columnGap: 28 }}>
      {sections.map((section) => (
        <div key={section.name} data-section={section.name} style={{ breakInside: 'avoid', marginBottom: 14, opacity: focus && focus.section !== section.name ? 0.4 : 1, transition: 'opacity 200ms' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '2px solid #1d2b33', marginBottom: 4 }}>
            <h3 style={{ fontSize: 22 }}>{section.name}</h3>
            {section.note && <span style={{ fontSize: 14, opacity: 0.75 }}>{section.note}</span>}
          </div>
          {card.lines
            .filter((l) => l.section === section.name)
            .map((line) => {
              const flag = flagged?.has(`${line.section}#${line.line}`)
              return (
                <div
                  key={line.line}
                  style={{
                    display: 'flex',
                    gap: 8,
                    padding: '3px 4px',
                    borderBottom: '1px solid rgba(29,43,51,0.12)',
                    breakInside: 'avoid',
                    background: focus?.section === line.section && focus.line === line.line ? '#c8f169' : flag ? '#ffe7a8' : undefined,
                    borderRadius: 6,
                  }}
                >
                  <span style={{ width: 22, textAlign: 'right', opacity: 0.6, fontSize: 14, paddingTop: 2 }}>{line.line}</span>
                  <div style={{ flex: 1 }}>
                    {flag && <div style={{ fontSize: 13, fontWeight: 700 }}>👀 Check this reading first</div>}
                    {line.variants.map((v, vi) => (
                      <div key={vi}>
                        {vi > 0 && <span style={{ fontSize: 14, opacity: 0.7, marginRight: 6 }}>or</span>}
                        <PrintedVariant variant={v} />
                        <Legend variant={v} />
                        {proof && <ExampleTiles card={card} line={line} variant={vi} />}
                      </div>
                    ))}
                    {line.note && <div style={{ fontSize: 14, opacity: 0.75 }}>({line.note})</div>}
                  </div>
                  <span style={{ width: 48, textAlign: 'right', fontWeight: 700, fontSize: 18 }}>
                    {line.concealed ? 'C' : ''}
                    {line.value}
                  </span>
                </div>
              )
            })}
        </div>
      ))}
    </div>
  )
}
