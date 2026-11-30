import { LESSONS } from '../tutorial/lessons'
import { goTo, setOverlay, startLesson, useTable } from '../game/table'
import { Portrait } from './Portrait'
import { RulesOverlay } from './RulesOverlay'

const COUNT = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

/** Happy Hour: Gary's lessons, in order, with your progress. */
export function HappyHourScreen() {
  const { progress, overlay } = useTable()
  const done = new Set(progress.lessonsDone)
  const nextUp = LESSONS.find((l) => !done.has(l.id))
  return (
    <div className="ui hh-screen">
      <div className="panel live hh-panel">
        <div className="hh-host">
          <div className="hh-face">
            <Portrait id="gary" mood="happy" scale={4} />
          </div>
          <h2>Happy Hour</h2>
          <p>
            "Hi, I'm Gary. I'll walk you through it. {COUNT[LESSONS.length] ?? LESSONS.length} short lessons, about twenty minutes. Take them in order; each one builds on the last. The others… you'll see."
          </p>
          <div className="hh-host-buttons">
            <button className="btn small" onClick={() => setOverlay('rules')}>
              Rules cheat sheet
            </button>
            <button className="btn" onClick={() => goTo('menu')}>
              Back to the menu
            </button>
          </div>
        </div>
        <div className="hh-list">
          {LESSONS.map((l, i) => (
            <button key={l.id} className={`btn hh-lesson ${l === nextUp ? 'lime' : ''}`} onClick={() => startLesson(l.id)} autoFocus={l === nextUp}>
              <span className="hh-lesson-no">{done.has(l.id) ? '✅' : `${i + 1}.`}</span>
              <span className="hh-lesson-text">
                <b>
                  {l.title}
                  {l === nextUp && <span className="hh-tag">Up next</span>}
                </b>
                <span>{l.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      {overlay === 'rules' && <RulesOverlay />}
    </div>
  )
}
