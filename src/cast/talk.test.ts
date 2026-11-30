import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fillLine } from '../game/chatterPicker'
import { CAST, type CharacterId } from './cast'
import {
  BANTER,
  CHAT_EVENTS,
  CHATTER,
  DOG_REACTIONS,
  GARY_NAMES,
  GARY_TO,
  JIMOTHY_BASKS,
  JIMOTHY_FANS,
  LIN_TAUNTS,
  OTHER_WINS_BY,
  TAUNT_COMEBACKS,
  THANKS_REPLIES,
  type ChatEvent,
} from './chatter'
import { MOMENTS, MOMENT_EVENTS } from './moments'

/** Lin's translations live in docs/, which stays in the private working copy; these checks run there. */
const LIN_DOC = new URL('../../docs/lin-lines.md', import.meta.url)
const haveLinDoc = existsSync(LIN_DOC)

const IDS = CAST.map((c) => c.id)
const BY = Object.fromEntries(CAST.map((c) => [c.id, c])) as Record<CharacterId, (typeof CAST)[number]>
const NEWCOMERS: CharacterId[] = ['vizige', 'troll', 'bigfoot', 'frazzle', 'ike', 'kapow', 'lenin']
/** The sore losers: only the cheeky ones show off their hand after someone else wins. */
const CHEEKY: CharacterId[] = ['web', 'rhonda', 'lin', 'cloudy', 'leo', 'pip', 'frazzle', 'troll', 'kapow']

/** Events only some characters have; everyone else stays quiet for them. */
const ONLY: Partial<Record<ChatEvent, CharacterId[]>> = {
  bark: ['archie'],
  barkReaction: ['gary', 'lin'],
  falseMahJongg: CAST.filter((c) => c.quirks.falseMahjongg).map((c) => c.id),
  soreLoser: CHEEKY,
  hypothesis: ['ike'],
  heroicSave: ['kapow'],
  triesOn: ['vizige'],
}
/** Deliberate silence: the event is listed with no lines. The Troll never calls a discard. */
const SILENT: [CharacterId, ChatEvent][] = [
  ['troll', 'call'],
  ['troll', 'backOut'],
]

const CJK = /[㐀-鿿]/
const PICTO = /\p{Extended_Pictographic}/u
const GRAPHEMES = new Intl.Segmenter('en', { granularity: 'grapheme' })
const bare = (emoji: string) => emoji.replace(/️/g, '')
const graphemes = (line: string) => [...GRAPHEMES.segment(line)].map((g) => g.segment)

/** Every line anyone says, with who says it and where it lives. */
function everyLine(): { who: CharacterId; line: string; where: string }[] {
  const out: { who: CharacterId; line: string; where: string }[] = []
  const add = (who: CharacterId, line: string, where: string) => out.push({ who, line, where })
  for (const id of IDS) for (const [event, lines] of Object.entries(CHATTER[id])) for (const l of lines ?? []) add(id, l, event)
  for (const x of BANTER) for (const [who, l] of x.beats) add(who, l, `banter ${x.id}`)
  for (const [who, lines] of Object.entries(THANKS_REPLIES)) for (const l of lines) add(who as CharacterId, l, 'THANKS_REPLIES')
  for (const [who, lines] of Object.entries(TAUNT_COMEBACKS)) for (const l of lines) add(who as CharacterId, l, 'TAUNT_COMEBACKS')
  for (const [who, lines] of Object.entries(JIMOTHY_FANS)) for (const l of lines) add(who as CharacterId, l, 'JIMOTHY_FANS')
  for (const l of JIMOTHY_BASKS) add('jimothy', l, 'JIMOTHY_BASKS')
  for (const lines of Object.values(LIN_TAUNTS)) for (const l of lines) add('lin', l, 'LIN_TAUNTS')
  for (const [who, byWinner] of Object.entries(OTHER_WINS_BY))
    for (const lines of Object.values(byWinner ?? {})) for (const l of lines ?? []) add(who as CharacterId, l, 'OTHER_WINS_BY')
  for (const lines of Object.values(GARY_TO))
    for (const l of lines ?? []) for (const name of Object.values(GARY_NAMES)) add('gary', l.replace('{name}', name), 'GARY_TO')
  for (const dog of ['archie', 'leo'] as const)
    for (const [who, tiers] of Object.entries(DOG_REACTIONS[dog])) for (const l of tiers.flat()) add(who as CharacterId, l, `DOG_REACTIONS.${dog}`)
  return out
}

describe('who says what', () => {
  it('gives every character lines for every event, or a deliberate silence', () => {
    for (const id of IDS)
      for (const event of CHAT_EVENTS) {
        const lines = CHATTER[id][event]
        const only = ONLY[event]
        if (only && !only.includes(id)) {
          expect(lines, `${id} ${event}`).toBeUndefined()
          continue
        }
        expect(lines, `${id} ${event}`).toBeDefined()
        if (SILENT.some(([who, e]) => who === id && e === event)) expect(lines, `${id} ${event}`).toEqual([])
        else expect(lines!.length, `${id} ${event}`).toBeGreaterThanOrEqual(2)
      }
  })

  it('lists every moment, and keeps the moments in their own file', () => {
    expect(new Set(CHAT_EVENTS).size).toBe(CHAT_EVENTS.length)
    for (const e of MOMENT_EVENTS) expect(CHAT_EVENTS).toContain(e)
    expect(Object.keys(MOMENTS).sort()).toEqual([...IDS].sort())
  })

  it('lets only Pip, Pearl and Biscuit declare Mah Jongg by mistake', () => {
    expect([...ONLY.falseMahJongg!].sort()).toEqual(['biscuit', 'pearl', 'pip'])
  })

  it('never shares a line across characters', () => {
    const owners = new Map<string, Set<CharacterId>>()
    for (const { who, line } of everyLine()) {
      const key = line.trim()
      if (!owners.has(key)) owners.set(key, new Set())
      owners.get(key)!.add(who)
    }
    const shared = [...owners].filter(([, who]) => who.size > 1).map(([line, who]) => `${line} (${[...who].join(', ')})`)
    expect(shared).toEqual([])
  })
})

describe('how each of them talks', () => {
  it('keeps emoji speakers to emoji: no letters in any moment, and none at all from the newcomers', () => {
    for (const { who, line, where } of everyLine()) {
      if (BY[who].speaks !== 'emoji') continue
      const isMoment = (MOMENT_EVENTS as readonly string[]).includes(where)
      if (isMoment || NEWCOMERS.includes(who)) {
        expect(line, `${who} ${where}`).not.toMatch(/[A-Za-z]/)
        expect(line, `${who} ${where}`).toMatch(PICTO)
      }
    }
  })

  it('has every emoji speaker send 🐦🥂 for the 1 Bam, and everyone toast it their own way', () => {
    for (const id of IDS) {
      const cheers = CHATTER[id].cheers!
      if (BY[id].speaks === 'emoji') for (const l of cheers) expect(l, id).toContain('🐦🥂')
      else expect(cheers.length, id).toBeGreaterThanOrEqual(2)
    }
  })

  it('keeps the English speakers in English, with only their own signature emoji', () => {
    for (const { who, line, where } of everyLine()) {
      if (BY[who].speaks !== 'english') continue
      const allowed = (BY[who].signatureEmoji ?? []).map(bare)
      const words = graphemes(line.replace(/\{(section|name)\}/g, 'X'))
        .filter((g) => {
          if (!PICTO.test(g)) return true
          expect(allowed, `${who} ${where}: ${line}`).toContain(bare(g))
          return false
        })
        .join('')
      expect(words, `${who} ${where}: ${line}`).toMatch(/^[A-Za-z0-9 .,!?'"*:;()&-]+$/)
      expect(words, `${who} ${where}: ${line}`).toMatch(/[A-Za-z]{2}/)
    }
    // Frazzle and Kapow keep their emoji, and use them.
    for (const id of ['frazzle', 'kapow'] as const) {
      const lines = Object.values(CHATTER[id]).flat() as string[]
      expect(lines.filter((l) => PICTO.test(l)).length / lines.length, id).toBeGreaterThan(0.9)
    }
  })

  it('keeps Vizige to variations of "Who am I?" plus a few emoji', () => {
    const vocab = new Set(
      'a again all am are he here him i is it joker just me no not now really she still that the these they this to tonight too us wall was we were who without yet you'.split(
        ' ',
      ),
    )
    for (const { who, line, where } of everyLine()) {
      if (who !== 'vizige') continue
      expect(line, where).toMatch(/\b(who|am|me|you|we|us)\b/i)
      for (const word of line.replace(/\{name\}/g, '').match(/[A-Za-z]+/g) ?? []) expect(vocab, `${where}: ${line}`).toContain(word.toLowerCase())
      expect(graphemes(line).filter((g) => PICTO.test(g)).length, line).toBeLessThanOrEqual(3)
    }
  })

  it.runIf(haveLinDoc)('keeps Lin in Chinese, with a row in docs/lin-lines.md for every line', () => {
    const doc = readFileSync(LIN_DOC, 'utf8')
    const lin = new Set(everyLine().filter((x) => x.who === 'lin').map((x) => x.line))
    for (const l of lin) {
      expect(l).toMatch(CJK)
      // "Polo衫" is how Chinese says "polo shirt" (her taunt at Gary); otherwise no Latin letters.
      expect(l.replace('Polo衫', '衫')).not.toMatch(/[A-Za-z]/)
    }
    expect([...lin].filter((l) => !doc.includes(`| ${l} |`))).toEqual([])
  })

  it.runIf(haveLinDoc)('says Lin is a woman in her lines doc', () => {
    const doc = readFileSync(LIN_DOC, 'utf8')
    expect(doc).toContain('Lin is a woman')
    expect(doc).not.toMatch(/Lin himself|for when he talks/)
  })

  it('never names a discard aloud', () => {
    const tileName = /\b(bams?|craks?|cracks?|dots?|soap|north|south|east|west|dragons?|flowers?|birds?|one bam)\b/i
    for (const { who, line, where } of everyLine()) if (BY[who].speaks === 'english') expect(line, `${who} ${where}`).not.toMatch(tileName)
  })

  it('fits the speech bubbles', () => {
    const max = { english: 50, mandarin: 16, emoji: 24, whoAmI: 30 }
    for (const id of IDS)
      for (const [event, lines] of Object.entries(CHATTER[id]))
        for (const l of lines ?? []) expect([...l].length, `${id} ${event}: ${l}`).toBeLessThanOrEqual(max[BY[id].speaks])
  })

  it("fills placeholders only in Ike's hypotheses and Vizige's tries", () => {
    for (const { line, where } of everyLine().filter((x) => x.where !== 'GARY_TO')) {
      if (where === 'hypothesis') expect(line).toContain('{section}')
      else if (where === 'triesOn') expect(line).toContain('{name}')
      else expect(line, where).not.toMatch(/[{}]/)
    }
    expect(fillLine('Hypothesis: {section}!', { section: 'Quints' })).toBe('Hypothesis: Quints!')
    expect(fillLine('Am I {name}? 🤔', { name: 'Gary' })).toBe('Am I Gary? 🤔')
    expect(fillLine('Am I {name}?', {})).toBe('Am I {name}?')
  })
})

describe('the seven newcomers', () => {
  it('have the planned names, stars, quirks and speech', () => {
    const want: [CharacterId, string, number, keyof (typeof CAST)[number]['quirks'], string][] = [
      ['vizige', 'Vizige', 3, 'triesOn', 'whoAmI'],
      ['troll', 'The Troll', 2, 'neverCalls', 'emoji'],
      ['bigfoot', 'The Bigfoot', 3, 'prefersConcealed', 'emoji'],
      ['frazzle', 'Dr. Frazzle Heron', 3, 'minHandValue', 'english'],
      ['ike', 'Ike Isotope', 4, 'announcesSection', 'english'],
      ['kapow', 'Captain Kapow', 4, 'heroicSave', 'english'],
      ['lenin', 'Comrade Lenin', 2, 'fiveYearPlan', 'emoji'],
    ]
    for (const [id, name, stars, quirk, speaks] of want) {
      const c = BY[id]
      expect([c.name, c.stars, c.speaks], id).toEqual([name, stars, speaks])
      expect(c.quirks[quirk], id).toBeTruthy()
    }
    expect(BY.frazzle.signatureEmoji).toEqual(['🥗', '🍳', '🛋️', '🍷', '📻', '🧠'])
    expect(BY.kapow.signatureEmoji).toEqual(['🦇', '⚡', '🎸'])
  })

  it('unlock by games finished: Vizige, the Troll and the Bigfoot from the start, then 4, 8, 12 and 16', () => {
    for (const id of ['vizige', 'troll', 'bigfoot'] as const) {
      expect(BY[id].unlock, id).toBeUndefined()
      expect(BY[id].unlockAfterGames, id).toBeUndefined()
    }
    const counted = ['frazzle', 'ike', 'kapow', 'lenin'] as const
    expect(counted.map((id) => BY[id].unlockAfterGames)).toEqual([4, 8, 12, 16])
    for (const id of counted) expect(BY[id].unlock?.hint, id).toMatch(/Finish/)
    // Nobody else unlocks by games finished.
    for (const c of CAST) if (!(counted as readonly string[]).includes(c.id)) expect(c.unlockAfterGames, c.id).toBeUndefined()
  })

  it('speak English, Mandarin, emoji or "Who am I?", and the four who moved to English did', () => {
    for (const id of ['web', 'rhonda', 'pearl', 'pip', 'gary', 'ike', 'frazzle', 'kapow'] as const) expect(BY[id].speaks, id).toBe('english')
    expect(BY.lin.speaks).toBe('mandarin')
    for (const id of ['biscuit', 'bubbles', 'hoot', 'jimothy', 'cloudy', 'shell', 'archie', 'leo', 'troll', 'bigfoot', 'lenin'] as const)
      expect(BY[id].speaks, id).toBe('emoji')
  })
})
