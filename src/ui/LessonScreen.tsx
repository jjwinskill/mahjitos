import { useEffect, useRef } from 'react'
import { familyCardId, getCard } from '../cards/registry'
import { KINDS, tileName } from '../engine/tiles'
import { lesson } from '../tutorial/lessons'
import { getUi, lessonStep, useTable } from '../game/table'
import { CardView } from './CardView'
import { GaryPanel } from './GaryPanel'
import { TileImg } from './TileImg'

/** Rows of the tile gallery, sized so the whole set fits without scrolling. */
const ROWS: [string, string[]][][] = [
  [['Bams', KINDS.filter((k) => k.startsWith('b'))]],
  [['Craks', KINDS.filter((k) => k.startsWith('c'))]],
  [['Dots', KINDS.filter((k) => k.startsWith('d'))]],
  [
    ['Winds', ['N', 'E', 'W', 'S']],
    ['Dragons', ['DR', 'DG', 'DW']],
  ],
  [
    ['Flowers', ['F']],
    ['Jokers', ['J']],
  ],
]

function TileGallery({ glow }: { glow?: string[] }) {
  const some = !!glow?.length
  return (
    <div className="lesson-gallery">
      {ROWS.map((row, r) => (
        <div key={r} className="lesson-gallery-row">
          {row.map(([name, kinds]) => (
            <div key={name}>
              <div className="lesson-group-name">{name}</div>
              <div className="lesson-group-tiles">
                {kinds.map((k) => {
                  const lit = glow?.includes(k)
                  return (
                    <div key={k} className={`lesson-tile ${lit ? 'lit' : some ? 'dim' : ''}`}>
                      <TileImg kind={k} scale={2} />
                      <div className="lesson-tile-name">{k === 'DW' ? 'White Dragon (Soap)' : tileName(k)}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

/** A panel lesson: Gary on the left, the tiles or a card on the right. ← and → step through it. */
export function LessonScreen() {
  const { tutorial } = useTable()
  const scroller = useRef<HTMLDivElement>(null)
  const l = tutorial ? lesson(tutorial.lessonId) : null
  const step = l?.steps[Math.min(tutorial!.step, l.steps.length - 1)]
  const focus = step?.focus
  useEffect(() => {
    const el = focus ? scroller.current?.querySelector(`[data-section="${focus.section}"]`) : null
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    else scroller.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [focus?.section, focus?.line])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || getUi().tutorial?.complete || (e.target as HTMLElement).tagName === 'INPUT') return
      if (e.key === 'ArrowRight') lessonStep(1)
      else if (e.key === 'ArrowLeft') lessonStep(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  if (!l || !tutorial) return null
  const card = getCard(l.panel === 'familyCard' ? familyCardId() : 'practice-card')
  return (
    <div className="ui lesson-screen">
      <GaryPanel tall style={{ position: 'absolute', left: 20, top: 20, width: 410, maxHeight: 680 }} />
      <div ref={scroller} className="live scroll lesson-stage">
        {l.panel === 'tiles' ? (
          <TileGallery glow={step?.tiles} />
        ) : (
          <div className="lesson-card">
            <h2>{card.file.name}</h2>
            <CardView card={card} columns={1} focus={focus} />
          </div>
        )}
      </div>
    </div>
  )
}
