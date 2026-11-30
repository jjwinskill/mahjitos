import { useState } from 'react'
import { HOW_A_HAND_GOES, searchRules } from '../tutorial/rules'
import { setOverlay } from '../game/table'

/** The rules page: the whole game in five lines, then a searchable reference. */
export function RulesOverlay() {
  const [q, setQ] = useState('')
  const results = searchRules(q)
  return (
    <div className="modal-backdrop live" onClick={() => setOverlay(null)}>
      <div className="panel modal rules-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rules-top">
          <h2>Rules</h2>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            // The game's keys ignore text fields, so Esc is handled here.
            onKeyDown={(e) => e.key === 'Escape' && setOverlay(null)}
            placeholder="Search: jokers, Charleston, paying…"
            autoFocus
            aria-label="Search the rules"
          />
          <button className="btn small" onClick={() => setOverlay(null)}>
            Close <span className="key">Esc</span>
          </button>
        </div>
        <div className="scroll rules-body">
          {!q.trim() && (
            <section className="rules-overview">
              <h3>How a hand goes</h3>
              <ol>
                {HOW_A_HAND_GOES.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </section>
          )}
          {results.length === 0 && <div className="rules-none">Nothing found. Try another word.</div>}
          {results.map((r) => (
            <div key={r.title} className="rules-entry">
              <b>{r.title}</b>
              <div>{r.text}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
