import { useEffect, useMemo } from 'react'
import { playSfx } from '../audio'
import { limeWedge, mintLeaf, mojitoGlass } from '../art/props'
import { createImage, scaleUp, setPixel, toCanvas, type PixelImage } from '../art/pixels'
import type { GameResult } from '../engine/game/types'
import type { AvatarSpec } from '../art/avatar'
import type { CharacterId } from '../cast/cast'
import { AvatarImg } from './AvatarImg'
import { LivePortrait } from './Portrait'

const urls = new Map<string, string>()
function url(key: string, make: () => PixelImage, scale: number): string {
  const k = `${key}:${scale}`
  let u = urls.get(k)
  if (!u) {
    u = toCanvas(scaleUp(make(), scale)).toDataURL()
    urls.set(k, u)
  }
  return u
}

/** A scraggly 18 x 18 tumbleweed: twigs scattered round a loose ball. */
function tumbleweed(): PixelImage {
  const img = createImage(18, 18)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let y = 0; y < 18; y++)
    for (let x = 0; x < 18; x++) {
      const d = Math.hypot(x - 8.5, y - 8.5)
      if (d > 8.6) continue
      const ring = d > 6.5 ? 0.62 : d > 3 ? 0.5 : 0.7
      if (rnd() > ring) setPixel(img, x, y, rnd() > 0.5 ? 0x9c7a3e : 0x6b4f25)
    }
  return img
}

/** A little gray rain cloud (20 x 9). */
function cloud(): PixelImage {
  const img = createImage(20, 9)
  const rows = ['.....xxxx...........', '...xxxxxxxx..xxx....', '..xxxxxxxxxxxxxxxx..', '.xxxxxxxxxxxxxxxxxx.', 'xxxxxxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxxxxxx', '.xxxxxxxxxxxxxxxxxx.', '..xxxxxxxxxxxxxxxx..', '....................']
  rows.forEach((r, y) =>
    [...r].forEach((c, x) => {
      if (c === 'x') setPixel(img, x, y, y < 3 ? 0xb9c4cc : y < 6 ? 0x98a6b0 : 0x7d8b95)
    }),
  )
  return img
}

/**
 * The few seconds between the last tile and the results: a celebration when you win, a
 * spotlight for whoever beat you (and a rain cloud over you), a tumbleweed when nobody wins.
 * Click anywhere to skip.
 */
export function Finale({
  result: r,
  avatar,
  winner,
  winnerName,
  onDone,
}: {
  result: GameResult
  /** Your avatar, if you have a player. */
  avatar: AvatarSpec | null
  /** The opponent who won, if one did. */
  winner: CharacterId | null
  winnerName: string
  onDone: () => void
}) {
  const kind = r.winner === 0 ? 'win' : r.winner === null ? 'wall' : 'lose'
  const length = kind === 'win' ? 3600 : kind === 'lose' ? 3400 : 3000
  useEffect(() => {
    const cues: number[] = []
    if (kind === 'win') cues.push(window.setTimeout(() => playSfx('pour'), 700))
    if (kind === 'lose') cues.push(window.setTimeout(() => playSfx('sadTrombone'), 900))
    if (kind === 'wall') cues.push(window.setTimeout(() => playSfx('wind'), 100))
    cues.push(window.setTimeout(onDone, length))
    return () => cues.forEach((c) => window.clearTimeout(c))
  }, [])
  const confetti = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        left: (i * 37) % 100,
        delay: (i % 7) * 120 + Math.floor(i / 7) * 60,
        lime: i % 3 === 0,
        dur: 1800 + ((i * 53) % 900),
        spin: i % 2 ? 1 : -1,
      })),
    [],
  )
  return (
    <div className={`ui live finale ${kind}`} onClick={onDone}>
      {kind === 'win' && (
        <>
          <div className="finale-shine" />
          <div className="finale-title">
            {'MAH JONGG!'.split('').map((ch, i) => (
              <span key={i} style={{ animationDelay: `${i * 70}ms`, color: ['#c8f169', '#fff6e3', '#ff7a6b', '#9ee6c4'][i % 4] }}>
                {ch === ' ' ? ' ' : ch}
              </span>
            ))}
          </div>
          <div className="finale-glass">
            <img src={url('glass-empty', () => mojitoGlass(true), 12)} className="glass-empty" alt="" />
            <img src={url('glass', () => mojitoGlass(), 12)} className="glass-full" alt="" />
          </div>
          {avatar && (
            <div className="finale-me hop">
              <AvatarImg spec={avatar} mood="happy" scale={3} />
            </div>
          )}
          <div className="finale-cheers">Cheers! 🍸</div>
          {confetti.map((c, i) => (
            <img
              key={i}
              className="confetti"
              src={url(c.lime ? 'lime' : 'leaf', c.lime ? limeWedge : mintLeaf, 3)}
              style={{ left: `${c.left}%`, animationDelay: `${c.delay}ms`, animationDuration: `${c.dur}ms`, ['--spin' as string]: `${c.spin * 540}deg` }}
              alt=""
            />
          ))}
        </>
      )}
      {kind === 'lose' && (
        <>
          <div className="finale-spotlight" />
          <div className="finale-winner">
            {winner && <LivePortrait id={winner} mood="happy" talking scale={5} />}
            <div className="finale-winner-name">{winnerName} wins!</div>
          </div>
          {avatar && (
            <div className="finale-me sulk">
              <img src={url('cloud', cloud, 5)} className="rain-cloud" alt="" />
              {Array.from({ length: 6 }, (_, i) => (
                <i key={i} className="raindrop" style={{ left: 18 + i * 14, animationDelay: `${i * 110}ms` }} />
              ))}
              <AvatarImg spec={avatar} mood="sad" scale={2.5} />
            </div>
          )}
        </>
      )}
      {kind === 'wall' && (
        <>
          <img src={url('tumbleweed', tumbleweed, 6)} className="tumbleweed" alt="" />
          <div className="finale-wall">{r.reason === 'wall' ? 'The wall ran out. Nobody wins.' : 'Too many dead hands. Nobody wins.'}</div>
        </>
      )}
      <div className="finale-skip">click to skip</div>
    </div>
  )
}
