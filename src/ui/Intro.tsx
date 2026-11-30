import { Fragment, useEffect, type CSSProperties, type ReactNode } from 'react'
import { scaleUp, toCanvas, type PixelImage } from '../art/pixels'
import { limeWedge, mintLeaf, mojitoGlass } from '../art/props'
import { INTRO, TAGLINE, pressStart, skipIntro, type IntroPhase } from '../game/intro'
import './intro.css'

/**
 * The title intro's own layers (the dark cover, "Press start", the beams and mojitos, the ribbons,
 * and the burst). The logo and tagline are the title screen's real ones, animated in place
 * by intro.css while the root has the `intro-run` class. Timing lives in src/game/intro.ts.
 */

type Vars = CSSProperties & Record<`--${string}`, string | number>

/** The timing table as CSS custom properties, set on the title screen's root during the intro. */
export function introTimingVars(): Vars {
  const s = (v: number) => `${v}s`
  return {
    '--fall': s(INTRO.fall),
    '--materialize': s(INTRO.materialize),
    '--ribbons': s(INTRO.ribbons),
    '--bar': s(INTRO.bar),
    '--slam': s(INTRO.slam),
    '--glint': s(INTRO.glint),
    '--reveal': s(INTRO.reveal),
    '--reveal-length': s(INTRO.revealLength),
    '--tagline': s(INTRO.tagline),
    '--letter': s(INTRO.letter),
    '--twist': s(INTRO.twist),
  }
}

let sprites: { glass: string; leaf: string; lime: string } | null = null
function art() {
  const url = (img: PixelImage, k: number) => toCanvas(scaleUp(img, k)).toDataURL()
  if (!sprites) sprites = { glass: url(mojitoGlass(), 6), leaf: url(mintLeaf(), 4), lime: url(limeWedge(), 4) }
  return sprites
}

/** Where the backdrop draws its mojitos (MenuScene's Glass, centered at y 160, 6x). */
const DROPS = [
  { x: 300, at: INTRO.beams[0] },
  { x: 980, at: INTRO.beams[1] },
]

const RIBBONS = [
  { dir: -1, dy: -96, c: ['#9ee6c4', '#3fae8a', '#fff6e3'], twist: '0s' },
  { dir: 1, dy: 0, c: ['#c8f169', '#3fae8a', '#fff6e3'], twist: '-0.1s' },
  { dir: -1, dy: 96, c: ['#ff7a6b', '#fff6e3', '#c8f169'], twist: '-0.2s' },
]

/** Eight mint leaves and four lime wedges flying out from behind the logo. */
const BURST = Array.from({ length: 12 }, (_, i) => {
  const a = ((i * 30 + 15) * Math.PI) / 180
  return {
    lime: i % 3 === 0,
    dx: `${Math.round(Math.cos(a) * 760)}px`,
    dy: `${Math.round(Math.sin(a) * 460)}px`,
    r: `${(i % 2 ? 1 : -1) * (200 + i * 35)}deg`,
  }
})

export function Intro({ phase, pressed }: { phase: IntroPhase; pressed: boolean }) {
  // Any click or key: "Press start" starts the intro; during the intro it skips to the end.
  useEffect(() => {
    if (phase !== 'press' && phase !== 'playing') return
    const act = (e: Event) => {
      e.preventDefault()
      e.stopImmediatePropagation()
      swallowNextClick()
      if (phase === 'press') pressStart()
      else skipIntro()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return
      act(e)
    }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      act(e)
    }
    window.addEventListener('keydown', onKey, { capture: true })
    window.addEventListener('pointerdown', onPointer, { capture: true })
    return () => {
      window.removeEventListener('keydown', onKey, { capture: true })
      window.removeEventListener('pointerdown', onPointer, { capture: true })
    }
  }, [phase])

  if (phase === 'off') return null
  const s = art()
  return (
    <div className="intro" aria-hidden={phase !== 'press'}>
      <div className="intro-cover" />
      {phase === 'press' ? (
        <div className={`intro-press${pressed ? ' pressed' : ''}`}>
          <div className="intro-press-title">PRESS START</div>
          <div className="intro-press-hint">Click or press any key</div>
        </div>
      ) : (
        <>
          <div className="intro-ribbons">
            {RIBBONS.map((r, i) => (
              <div
                key={i}
                className="intro-ribbon"
                style={{ '--dir': r.dir, '--dy': `${r.dy}px`, '--c1': r.c[0], '--c2': r.c[1], '--c3': r.c[2], '--twist-delay': r.twist } as Vars}
              >
                <div className="intro-twist">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            ))}
            <div className="intro-bar" />
          </div>
          {DROPS.map((d) => (
            <div key={d.x} className="intro-drop" style={{ left: d.x, '--at': `${d.at}s` } as Vars}>
              <div className="intro-beam" />
              <img className="intro-glass" src={s.glass} width={72} height={96} alt="" draggable={false} />
              <div className="intro-land" />
              <div className="intro-spark" />
            </div>
          ))}
          <div className="intro-burst">
            {BURST.map((b, i) => (
              <img key={i} src={b.lime ? s.lime : s.leaf} alt="" draggable={false} style={{ '--dx': b.dx, '--dy': b.dy, '--r': b.r } as Vars} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/**
 * The title the intro animates: the logo (slammed down, with its glint) and the tagline (typed on),
 * then a line under them that pops in with the rest of the screen at the handoff. The title screen
 * and "Who's playing?" both open with it, so a visit gets Press start and the intro whichever of the
 * two it starts on.
 */
export function IntroTitle({ phase, line, lineStyle }: { phase: IntroPhase; line: ReactNode; lineStyle?: CSSProperties }) {
  const shown = phase === 'off' || phase === 'handoff'
  return (
    <div style={{ position: 'absolute', top: 80, width: '100%', textAlign: 'center', visibility: phase === 'press' ? 'hidden' : 'visible' }}>
      <h1 className="menu-title" style={{ fontSize: 104, color: '#fff6e3', textShadow: '0 6px 0 #1d2b33', letterSpacing: 4 }}>
        Mahjitos{phase === 'playing' && <span className="intro-glint" aria-hidden>Mahjitos</span>}
      </h1>
      <div className="menu-tagline" aria-label="Mah Jongg with a twist" style={{ fontSize: 26, color: '#c8f169', marginTop: 8 }}>
        <Tagline />
      </div>
      {shown && (
        <div className={phase === 'handoff' ? 'menu-pop' : undefined} style={{ fontSize: 16, color: '#fff6e3', opacity: 0.75, marginTop: 6, ...lineStyle }}>
          {line}
        </div>
      )}
    </div>
  )
}

/** The tagline as one span per letter (so the intro can type it on), with "twist" in its own span. */
export function Tagline() {
  const words = TAGLINE.split(' ')
  let i = 0
  return (
    <>
      {words.map((word, w) => {
        const letters = [...word].map((ch) => (
          <span key={i} className="ch" style={{ '--i': i++ } as Vars}>
            {ch}
          </span>
        ))
        const last = w === words.length - 1
        if (!last) i++ // the space takes a beat too
        return (
          <Fragment key={w}>
            {last ? <span className="tagline-twist">{letters}</span> : letters}
            {last ? '' : ' '}
          </Fragment>
        )
      })}
    </>
  )
}

/** The press or click that started or skipped the intro shouldn't also click what's under it. */
function swallowNextClick(): void {
  const swallow = (e: MouseEvent) => {
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  window.addEventListener('click', swallow, { capture: true, once: true })
  setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 500)
}
