import { useEffect, useState } from 'react'
import { doText, lesson, LESSONS, sayText } from '../tutorial/lessons'
import { goTo, lessonStep, nextLessonId, openHappyHour, startLesson, useTable } from '../game/table'
import { Portrait } from './Portrait'

/**
 * Gary, hosting Happy Hour: what he says, the one thing to do now (set apart in a green box),
 * and where you are in the lesson. `tall` stacks it for the panel lessons; at the table it's wide
 * and short, so it stays clear of the call prompt and the Charleston panel below it.
 */
export function GaryPanel({ style, tall = false }: { style?: React.CSSProperties; tall?: boolean }) {
  const { tutorial, view } = useTable()
  // At the table, Back only re-reads earlier steps (the game can't rewind): how many steps back.
  const [back, setBack] = useState(0)
  useEffect(() => setBack(0), [tutorial?.lessonId, tutorial?.step])
  if (!tutorial) return null
  const l = lesson(tutorial.lessonId)
  const total = l.steps.length
  const now = Math.min(tutorial.step, total - 1)
  const shown = Math.max(0, now - back)
  const step = l.steps[shown]
  const atTable = !!l.game
  const missed = !back && view ? step.missed?.(view) : null
  const next = nextLessonId(l.id)
  const lessonNo = LESSONS.indexOf(l) + 1

  const goBack = () => (atTable ? setBack(back + 1) : lessonStep(-1))
  const canBack = !tutorial.complete && shown > 0

  const face = (
    <div className="gary-face">
      <Portrait id="gary" mood={tutorial.complete ? 'happy' : missed ? 'shock' : step.until ? 'think' : 'talk'} scale={1.5} />
    </div>
  )
  const progress = (
    <span className="gary-progress">
      {tutorial.complete ? 'Done!' : `Step ${shown + 1} of ${total}`}
      <span className="gary-bar" aria-hidden>
        <span style={{ width: `${((tutorial.complete ? total : shown + 1) / total) * 100}%` }} />
      </span>
    </span>
  )

  let say: string
  let bottom: React.ReactNode
  if (tutorial.complete) {
    say = next ? 'Lesson complete. Cheers! 🍸' : "That's Happy Hour. Cheers! 🍸 You're ready for a real Game Night."
    bottom = (
      <div className="gary-row">
        {next ? (
          <button className="btn primary gary-next" onClick={() => startLesson(next)} autoFocus>
            Next: {lesson(next).title} ▶
          </button>
        ) : (
          <button
            className="btn primary gary-next"
            onClick={() => {
              openHappyHour() // leaves the lesson cleanly
              goTo('setup')
            }}
            autoFocus
          >
            Set up a Game Night ▶
          </button>
        )}
        <button className="btn small" onClick={openHappyHour}>
          All lessons
        </button>
      </div>
    )
  } else {
    say = sayText(step, view)
    const todo = doText(step, view)
    if (back > 0)
      bottom = (
        <div className="gary-row gary-row-end">
          <button className="btn lime gary-next" onClick={() => setBack(0)} autoFocus>
            Back to step {now + 1} ▶
          </button>
        </div>
      )
    else if (missed) bottom = <div className="gary-do gary-missed">{missed}</div>
    else if (todo)
      bottom = (
        <div className="gary-do" role="status">
          <span aria-hidden>👉 </span>
          {todo}
        </div>
      )
    else
      bottom = (
        <div className="gary-row gary-row-end">
          <button className="btn lime gary-next" onClick={() => lessonStep(1)} autoFocus>
            {shown === total - 1 ? 'Finish ✓' : 'Next ▶'}
          </button>
        </div>
      )
  }

  const backButton = canBack && (
    <button className="btn small gary-back" onClick={goBack} title={atTable ? 'Read the step before this one' : 'Go back a step'}>
      ◀ Back
    </button>
  )

  if (tall)
    return (
      <div className="panel live gary gary-tall" style={style}>
        <div className="gary-top">
          {face}
          <div className="gary-heading">
            <div className="gary-kicker">
              Happy Hour · lesson {lessonNo} of {LESSONS.length}
            </div>
            <div className="gary-title">{l.title}</div>
            {progress}
          </div>
        </div>
        <div className="gary-say">{say}</div>
        {tutorial.complete ? (
          bottom
        ) : (
          <div className="gary-nav">
            {backButton || <span />}
            {bottom}
          </div>
        )}
        <button className="btn small gary-leave" onClick={openHappyHour}>
          Leave lesson
        </button>
      </div>
    )

  return (
    <div className="panel live gary gary-wide" style={style}>
      <div className="gary-side">{face}</div>
      <div className="gary-main">
        <div className="gary-head">
          <span className="gary-title">{l.title}</span>
          {progress}
          {backButton}
          <span style={{ flex: 1 }} />
          {atTable && (
            <button className={`btn small gary-mini ${missed ? 'lime' : ''}`} onClick={() => startLesson(l.id)} title="Deal this lesson again from the start">
              Restart
            </button>
          )}
          <button className="btn small gary-mini" onClick={openHappyHour} title="Back to the list of lessons">
            Leave
          </button>
        </div>
        <div className="gary-say">{say}</div>
        {bottom}
      </div>
    </div>
  )
}
