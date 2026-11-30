/**
 * Checks the star ratings by self-play: each character plays games against three plain
 * three-star opponents (Gary, quirks off), With a Twist and without, and we count how often it wins.
 * Usage: npx tsx scripts/calibrate.ts cards/practice-card.json [games] [ids...]
 */
import { readFileSync } from 'node:fs'
import { CAST, type CharacterId } from '../src/cast/cast'
import { loadCard } from '../src/engine/card/expand'
import type { CardFile } from '../src/engine/card/types'
import { testConfig } from '../src/engine/game/fixtures'
import { simulate } from '../src/engine/game/simulate'
import type { Seat } from '../src/engine/seats'
import { Opponent } from '../src/opponents/brain'

const [path, n = '40', ...only] = process.argv.slice(2)
const file = JSON.parse(readFileSync(path, 'utf8')) as CardFile
const card = loadCard(file)
const games = Number(n)
const ids = (only.length ? only : CAST.map((c) => c.id)) as CharacterId[]

for (const id of ids) {
  for (const straightUp of [false, true]) {
    let wins = 0
    let fed = 0
    let wall = 0
    let jokerless = 0
    const t0 = performance.now()
    for (let g = 0; g < games; g++) {
      const seed = 1000 + g
      const seat = (g % 4) as Seat
      const players = [0, 1, 2, 3].map((s) =>
        s === seat ? new Opponent(id, seed * 7 + s, straightUp) : new Opponent('gary', seed * 7 + s, true),
      )
      const { state } = simulate(
        card,
        testConfig({ cardId: file.id, ruleSet: file.ruleSet, seed, east: (g % 4) as Seat, players: players.map((p) => ({ name: p.id, cheats: !!p.quirks.cheats })) as never }),
        players.map((p) => (c, v) => p.decide(c, v)),
      )
      const r = state.result!
      if (r.winner === seat) {
        wins++
        if (r.jokerless) jokerless++
      }
      if (r.winner === null) wall++
      if (r.discarder === seat) fed++
    }
    const c = CAST.find((x) => x.id === id)!
    console.log(
      `${(c.name + (straightUp ? ' (no twist)' : '')).padEnd(34)} ${'★'.repeat(c.stars).padEnd(5)} wins ${((100 * wins) / games).toFixed(0).padStart(3)}%  fed others ${((100 * fed) / games).toFixed(0).padStart(3)}%  wall ${((100 * wall) / games).toFixed(0)}%  jokerless wins ${wins ? Math.round((100 * jokerless) / wins) : 0}%  ${((performance.now() - t0) / games).toFixed(0)}ms/game`,
    )
  }
}
