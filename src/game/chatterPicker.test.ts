import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CAST, type CharacterId } from '../cast/cast'
import {
  BANTER,
  CHATTER,
  DOG_REACTIONS,
  GARY_NAMES,
  GARY_TO,
  JIMOTHY_BASKS,
  JIMOTHY_FANS,
  LIN_TAUNTS,
  TAUNT_COMEBACKS,
  THANKS_REPLIES,
  type BanterEvent,
} from '../cast/chatter'
import {
  BANTER_CHANCE,
  beatDelays,
  dogReaction,
  dogReactions,
  dogTier,
  lineFor,
  pickBanter,
  rememberBanter,
  type Banter,
} from './chatterPicker'

/** Lin's translations live in docs/, which stays in the private working copy; these checks run there. */
const LIN_DOC = new URL('../../docs/lin-lines.md', import.meta.url)
const haveLinDoc = existsSync(LIN_DOC)

/** A small seeded random source (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const IDS = CAST.map((c) => c.id)
const SPEAKS = Object.fromEntries(CAST.map((c) => [c.id, c.speaks])) as Record<CharacterId, string>
/** Frazzle's and Kapow's emoji, which may appear in their English. */
const SIGNATURE = Object.fromEntries(CAST.map((c) => [c.id, (c.signatureEmoji ?? []).map(bare)])) as Record<CharacterId, string[]>
const GRAPHEMES = new Intl.Segmenter('en', { granularity: 'grapheme' })
function bare(emoji: string): string {
  return emoji.replace(/\uFE0F/g, '')
}
const EVENTS = Object.keys(BANTER_CHANCE) as BanterEvent[]
const CJK = /[㐀-鿿]/
const PICTO = /\p{Extended_Pictographic}/u
/** The sounds emoji speakers may make; anything else would be readable English. */
const SOUND =
  /^(?:b+o+r+k+|a+r+f+|a+r+r+r*f*|w+o+o+f+|r+u+f+f*|y+i+p+|g+r+r+|a+w+o+o*|w+a+g+|s+n+i+f+f+|c+h+o+m+p+|n+o+m+|s+c+r+a+t+c+h+|b+l+u+b+|b+l+o+o+p+|g+l+u+b+|h+o+o+|a+h+e+m+|h+e+h+|e+h+|e+e+|c+h+i+t+t+e+r+|c+h+r+r*|h+i+s+s+|h+m+p+h+|z+z+z+|m+m+|h+m+|t+s+k+|s+n+r+k+|h+e+h+e+|t+e+e+|h+e+e+|y+a+y+|w+a+a+h+|s+l+u+r+p+|w+h+a+m+|b+a+m+|h+y+a+h+|o+i+|w+o+o+o*|o+o+f+|z+o+o+m+|h+u+p+|t+a+p+|z+i+p+|w+h+e+e+|s+h+h+|w+h+o+a+)$/i

/** Every line said by `who`, from the new banter content and the dog reactions. */
function newLines(): [CharacterId, string][] {
  const out: [CharacterId, string][] = []
  for (const x of BANTER) out.push(...x.beats)
  for (const [who, lines] of Object.entries(THANKS_REPLIES)) for (const l of lines) out.push([who as CharacterId, l])
  for (const [who, lines] of Object.entries(TAUNT_COMEBACKS)) for (const l of lines) out.push([who as CharacterId, l])
  for (const [who, lines] of Object.entries(JIMOTHY_FANS)) for (const l of lines) out.push([who as CharacterId, l])
  for (const l of JIMOTHY_BASKS) out.push(['jimothy', l])
  for (const lines of Object.values(GARY_TO))
    for (const l of lines) for (const name of Object.values(GARY_NAMES)) out.push(['gary', l.replace('{name}', name)])
  for (const dog of ['archie', 'leo'] as const)
    for (const [who, tiers] of Object.entries(DOG_REACTIONS[dog])) for (const l of tiers.flat()) out.push([who as CharacterId, l])
  return out
}

function checkVoice(who: CharacterId, line: string) {
  const where = `${who}: ${line}`
  if (SPEAKS[who] === 'mandarin') {
    expect(line, where).toMatch(CJK)
    expect(line, where).not.toMatch(/[A-Za-z]/)
  } else {
    expect(line, where).not.toMatch(CJK)
    if (SPEAKS[who] === 'english') {
      // Plain English, apart from Frazzle's and Kapow's signature emoji.
      for (const { segment } of GRAPHEMES.segment(line))
        if (PICTO.test(segment)) expect(SIGNATURE[who], where).toContain(bare(segment))
    } else if (SPEAKS[who] === 'whoAmI') expect(line, where).toMatch(/\b(who|am|me|you|we|us)\b/i)
    else for (const word of line.match(/[A-Za-z]+/g) ?? []) expect(word, where).toMatch(SOUND)
  }
}

const pairKey = (a: CharacterId, b: CharacterId) => [a, b].sort().join('+')

describe('banter content', () => {
  it('has unique ids, two or three bubbles, and at least two speakers', () => {
    const ids = BANTER.map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const x of BANTER) {
      expect(x.beats.length, x.id).toBeGreaterThanOrEqual(2)
      expect(x.beats.length, x.id).toBeLessThanOrEqual(3)
      expect(new Set(x.beats.map(([w]) => w)).size, x.id).toBeGreaterThanOrEqual(2)
      for (const [who] of x.beats) expect(IDS, x.id).toContain(who)
      expect(EVENTS, x.id).toContain(x.event)
    }
  })

  it("keeps each speaker's voice: the humans English, Lin Mandarin, Vizige asking, the rest emoji and sounds", () => {
    for (const [who, line] of newLines()) checkVoice(who, line)
    for (const [who, events] of Object.entries(CHATTER))
      for (const lines of Object.values(events)) for (const l of lines ?? []) checkVoice(who as CharacterId, l)
  })

  it('fits the speech bubbles', () => {
    for (const [who, line] of newLines()) {
      const max = SPEAKS[who] === 'english' ? 44 : SPEAKS[who] === 'mandarin' ? 16 : SPEAKS[who] === 'whoAmI' ? 30 : 24
      expect([...line].length, `${who}: ${line}`).toBeLessThanOrEqual(max)
    }
  })

  it('covers every pair, and gives the memorable ones several exchanges', () => {
    const pairs = new Map<string, number>()
    for (const x of BANTER) {
      const who = [...new Set(x.beats.map(([w]) => w))]
      for (let i = 0; i < who.length; i++)
        for (let j = i + 1; j < who.length; j++) pairs.set(pairKey(who[i], who[j]), (pairs.get(pairKey(who[i], who[j])) ?? 0) + 1)
    }
    expect(pairs.size).toBe((IDS.length * (IDS.length - 1)) / 2) // all 210
    const memorable: [CharacterId, CharacterId][] = [
      ['archie', 'leo'],
      ['biscuit', 'leo'],
      ['biscuit', 'cloudy'],
      ['biscuit', 'archie'],
      ['web', 'pearl'],
      ['pearl', 'pip'],
      ['lin', 'gary'],
      ['rhonda', 'shell'],
      ['troll', 'lenin'],
    ]
    for (const [a, b] of memorable) expect(pairs.get(pairKey(a, b)) ?? 0, `${a} and ${b}`).toBeGreaterThanOrEqual(3)
    // Gary and Lin reach everyone through their templates, and Jimothy is adored by all.
    expect(Object.keys(THANKS_REPLIES).sort()).toEqual(IDS.filter((id) => id !== 'gary').sort())
    expect(Object.keys(TAUNT_COMEBACKS).sort()).toEqual(IDS.filter((id) => id !== 'lin').sort())
    expect(Object.keys(JIMOTHY_FANS).sort()).toEqual(IDS.filter((id) => id !== 'jimothy').sort())
  })

  it('has idle banter and event banter for every event', () => {
    for (const e of EVENTS) expect(BANTER.filter((x) => x.event === e).length, e).toBeGreaterThanOrEqual(5)
  })

  it.runIf(haveLinDoc)('has a translation in docs/lin-lines.md for every Lin line', () => {
    const doc = readFileSync(LIN_DOC, 'utf8')
    const lin = new Set<string>()
    for (const [who, line] of newLines()) if (who === 'lin') lin.add(line)
    for (const lines of Object.values(CHATTER.lin)) for (const l of lines ?? []) lin.add(l)
    for (const lines of Object.values(LIN_TAUNTS)) for (const l of lines) lin.add(l)
    const missing = [...lin].filter((l) => !doc.includes(`| ${l} |`))
    expect(missing).toEqual([])
  })
})

describe('pickBanter', () => {
  const all = (seated: CharacterId[], event: BanterEvent, opts = {}): Banter[] => {
    // Drain every exchange that fits, using recentIds to forbid repeats.
    const r = seeded(7)
    let recent: string[] = []
    const out: Banter[] = []
    for (;;) {
      const b = pickBanter(seated, event, r, recent, { force: true, ...opts })
      if (!b) return out
      out.push(b)
      recent = rememberBanter(recent, b.id, 10_000)
    }
  }

  it('usually says nothing: the chance roll comes first', () => {
    expect(pickBanter(['archie', 'leo', 'gary'], 'idle', () => 0.99)).toBeNull()
  })

  it('only uses people who are seated, in two or three bubbles', () => {
    const r = seeded(1)
    for (let n = 0; n < 2000; n++) {
      const seated = [...IDS].sort(() => r() - 0.5).slice(0, 3)
      const event = EVENTS[Math.floor(r() * EVENTS.length)]
      const actor = seated[Math.floor(r() * 3)]
      const b = pickBanter(seated, event, r, [], { force: true, actor })
      if (!b) continue
      expect(b.beats.length).toBeGreaterThanOrEqual(2)
      expect(b.beats.length).toBeLessThanOrEqual(3)
      for (const beat of b.beats) {
        expect(seated).toContain(beat.speaker)
        expect(beat.text).not.toContain('{name}')
      }
    }
  })

  it('never repeats a recent exchange, and runs dry rather than repeating', () => {
    const got = all(['web', 'pearl', 'pip'], 'idle')
    const ids = got.map((b) => b.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toEqual(expect.arrayContaining(['web-pearl-kiss', 'pip-tucks-pearl', 'pip-pearl-web']))
  })

  it('keeps event banter to the right actor and target', () => {
    const rhonda = all(['lin', 'rhonda', 'gary'], 'call', { actor: 'rhonda' }).map((b) => b.id)
    expect(rhonda).toContain('lin-rhonda-bumper')
    expect(rhonda).not.toContain('lin-gary-call')
    const gary = all(['lin', 'rhonda', 'gary'], 'call', { actor: 'gary' }).map((b) => b.id)
    expect(gary).toContain('lin-gary-call')
    expect(gary).not.toContain('lin-rhonda-bumper')
    expect(all(['lin', 'rhonda', 'gary'], 'jokerExchange', { actor: 'lin', target: 'rhonda' }).map((b) => b.id)).not.toContain(
      'lin-takes-gary-joker',
    )
    expect(all(['lin', 'rhonda', 'gary'], 'jokerExchange', { actor: 'lin', target: 'gary' }).map((b) => b.id)).toContain(
      'lin-takes-gary-joker',
    )
    // Without Web at the table, nothing reacts to a swap.
    expect(pickBanter(['shell', 'cloudy', 'bubbles'], 'webSwap', seeded(3), [], { force: true })).toBeNull()
  })

  it('lets Gary be polite to anyone, by the name he uses', () => {
    const got = all(['gary', 'shell', 'lin'], 'idle').filter((b) => b.id.startsWith('gary:'))
    const toShell = got.find((b) => b.id.startsWith('gary:idle:shell:'))!
    expect(toShell.beats[0].text).toContain('Captain')
    expect(THANKS_REPLIES.shell).toContain(toShell.beats[1].text)
    const toLin = got.find((b) => b.id.startsWith('gary:idle:lin:'))!
    expect(toLin.beats[0].text).toContain('Grandmaster')
    expect(THANKS_REPLIES.lin).toContain(toLin.beats[1].text)
  })

  it('lets Lin needle anyone, and they answer back', () => {
    const got = all(['lin', 'pip', 'biscuit'], 'idle').filter((b) => b.id.startsWith('lin:pip:'))
    expect(got.length).toBe(LIN_TAUNTS.pip.length)
    for (const b of got) {
      expect(LIN_TAUNTS.pip).toContain(b.beats[0].text)
      expect(TAUNT_COMEBACKS.pip).toContain(b.beats[1].text)
    }
  })

  it('has the whole table adore Jimothy', () => {
    const got = all(['jimothy', 'gary', 'lin'], 'call', { actor: 'jimothy' })
    const gary = got.find((b) => b.id.startsWith('fan:call:gary:'))!
    expect(JIMOTHY_FANS.gary).toContain(gary.beats[0].text)
    expect(gary.beats[1].speaker).toBe('jimothy')
    expect(got.some((b) => b.id.startsWith('fan:call:lin:'))).toBe(true)
  })

  it('stays a treat: a few percent of idle moments, more when chatty, none when off', () => {
    const rate = (chattiness: 'chatty' | 'some' | 'off') => {
      const r = seeded(11)
      let hits = 0
      for (let n = 0; n < 20_000; n++) if (pickBanter(['archie', 'leo', 'gary'], 'idle', r, [], { chattiness })) hits++
      return hits / 20_000
    }
    const some = rate('some')
    expect(some).toBeGreaterThan(0.02)
    expect(some).toBeLessThan(0.04)
    expect(rate('off')).toBe(0)
    expect(rate('chatty')).toBeGreaterThan(some)
  })

  it('is deterministic for a given random source', () => {
    const a = pickBanter(['biscuit', 'cloudy', 'leo'], 'idle', seeded(5), [], { force: true })
    const b = pickBanter(['biscuit', 'cloudy', 'leo'], 'idle', seeded(5), [], { force: true })
    expect(a).toEqual(b)
  })

  it('times the beats so each can be read', () => {
    const d = beatDelays([
      { speaker: 'gary', text: 'Grandmaster, can I get you a drink?' },
      { speaker: 'lin', text: '茶。热的。快点。' },
      { speaker: 'gary', text: 'Coming right up!' },
    ])
    expect(d[0]).toBe(0)
    expect(d[1]).toBeGreaterThan(1300)
    expect(d[2] - d[1]).toBeGreaterThanOrEqual(1300)
  })
})

describe('dog reactions', () => {
  it('escalates: mild at first, fed up by the fifth time', () => {
    expect([1, 2, 3, 4, 5, 9].map(dogTier)).toEqual([0, 0, 1, 1, 2, 2])
    for (const dog of ['archie', 'leo'] as const)
      for (const id of IDS) {
        const [mild, , fedUp] = DOG_REACTIONS[dog][id]
        expect(mild).toContain(dogReaction(dog, id, 1, seeded(2)))
        expect(fedUp).toContain(dogReaction(dog, id, 5, seeded(2)))
      }
  })

  it('has three tiers of lines for everyone, for both dogs', () => {
    for (const dog of ['archie', 'leo'] as const) {
      expect(Object.keys(DOG_REACTIONS[dog]).sort()).toEqual([...IDS].sort())
      for (const id of IDS) {
        expect(DOG_REACTIONS[dog][id]).toHaveLength(3)
        for (const tier of DOG_REACTIONS[dog][id]) expect(tier.length, `${dog} ${id}`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it("keeps Gary's classics", () => {
    expect(DOG_REACTIONS.archie.gary[0]).toContain('Archie. Inside voice.')
    expect(DOG_REACTIONS.leo.gary[0]).toContain('Leo. We talked about this.')
    expect(DOG_REACTIONS.leo.gary[0]).toContain('Leo! Not the table!')
  })

  it('gets more of the table involved as it keeps happening, never the dog himself', () => {
    const seated: CharacterId[] = ['leo', 'gary', 'lin']
    const average = (count: number, chattiness: 'some' | 'off' = 'some') => {
      const r = seeded(count * 31)
      let total = 0
      for (let n = 0; n < 4000; n++) {
        const beats = dogReactions('leo', seated, count, r, chattiness)
        for (const b of beats) expect(b.speaker).not.toBe('leo')
        expect(new Set(beats.map((b) => b.speaker)).size).toBe(beats.length)
        total += beats.length
      }
      return total / 4000
    }
    const first = average(1)
    const fifth = average(5)
    expect(first).toBeGreaterThan(0.3)
    expect(first).toBeLessThanOrEqual(1)
    expect(fifth).toBeGreaterThan(1.4)
    expect(average(5, 'off')).toBe(0)
    expect(dogReactions('archie', ['archie'], 5, seeded(1))).toEqual([])
  })

  it('lets Archie and Leo react to each other', () => {
    expect(DOG_REACTIONS.archie.leo.flat().length).toBeGreaterThan(0)
    expect(DOG_REACTIONS.leo.archie.flat().length).toBeGreaterThan(0)
    const r = seeded(9)
    const speakers = new Set<CharacterId>()
    for (let n = 0; n < 200; n++) for (const b of dogReactions('archie', ['archie', 'leo', 'pip'], 6, r)) speakers.add(b.speaker)
    expect(speakers).toEqual(new Set(['leo', 'pip']))
  })
})

describe('table talk off', () => {
  it('says nothing at all, not even for a win or a bark', () => {
    for (const id of IDS)
      for (const event of ['win', 'selfPick', 'bark', 'greeting', 'call', 'idle'] as const) {
        expect(lineFor(id, event, 'off', () => 0)).toBeNull()
      }
  })

  it('plays no banter, even when forced', () => {
    for (const event of Object.keys(BANTER_CHANCE) as BanterEvent[]) {
      expect(pickBanter(['gary', 'lin', 'jimothy'], event, () => 0, [], { chattiness: 'off', force: true })).toBeNull()
    }
  })

  it('still gives a winner a line when chatty or some', () => {
    expect(lineFor('gary', 'win', 'some', () => 0.99)).not.toBeNull()
    expect(lineFor('gary', 'win', 'chatty', () => 0.99)).not.toBeNull()
  })
})
