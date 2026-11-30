import { afterEach, describe, expect, it, vi } from 'vitest'
import { createElement, type FunctionComponent } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// Node has no canvas: a portrait's image becomes a fingerprint of its pixels instead.
const { fingerprint } = vi.hoisted(() => ({
  fingerprint: (img: { w: number; h: number; data: Uint8ClampedArray }) => {
    let h = 2166136261
    for (let i = 0; i < img.data.length; i++) h = Math.imul(h ^ img.data[i], 16777619) >>> 0
    return `art:${img.w}x${img.h}:${h.toString(16)}`
  },
}))
vi.mock('../art/pixels', async (importOriginal) => {
  const real = await importOriginal<typeof import('../art/pixels')>()
  return { ...real, toCanvas: (img: { w: number; h: number; data: Uint8ClampedArray }) => ({ toDataURL: () => fingerprint(img) }) }
})
// The screens read the table's store; on the server renderer, read it directly.
vi.mock('../game/table', async (importOriginal) => {
  const real = await importOriginal<typeof import('../game/table')>()
  return { ...real, useTable: () => real.getUi() }
})

import { portrait, silhouette } from '../art/portraits'
import { scaleUp } from '../art/pixels'
import { CAST } from '../cast/cast'
import { TWIST_INFO } from '../cast/profile'
import { characterUnlocked, unlockEveryone } from '../game/table'
import { Portrait, portraitKey, seasonFor } from './Portrait'
import { CharacterGallery } from './CharacterGallery'
import { ABOUT, AboutScreen } from './AboutScreen'
import { SetupScreen } from './SetupScreen'

function render<P extends object>(el: FunctionComponent<P>, props: P): string {
  return renderToStaticMarkup(createElement(el, props))
}
const drawn = (img: Parameters<typeof scaleUp>[0], scale: number) => fingerprint(scaleUp(img, scale))

afterEach(() => {
  vi.useRealTimers()
})

describe('Portrait', () => {
  it("dresses the Lenin statue for today's season, and keys its cache by season", () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const at = (month: number) => {
      vi.setSystemTime(new Date(2026, month, 5))
      return render(Portrait, { id: 'lenin', scale: 1 })
    }
    expect(at(11)).toContain(drawn(portrait('lenin', 'idle', 'christmas'), 2))
    expect(at(5)).toContain(drawn(portrait('lenin', 'idle', 'pride'), 2))
    expect(at(9)).toContain(drawn(portrait('lenin', 'idle', 'plain'), 2))
    expect(new Set([at(11), at(5), at(9)]).size).toBe(3)
    // Nobody else changes with the calendar.
    vi.setSystemTime(new Date(2026, 11, 5))
    const garyDecember = render(Portrait, { id: 'gary' })
    vi.setSystemTime(new Date(2026, 9, 5))
    expect(render(Portrait, { id: 'gary' })).toBe(garyDecember)
    expect(seasonFor(undefined, new Date(2026, 11, 24))).toBe('christmas')
    expect(seasonFor('pride', new Date(2026, 11, 24))).toBe('pride')
    expect(portraitKey('lenin', 'idle', 2, 'christmas')).not.toBe(portraitKey('lenin', 'idle', 2, 'plain'))
  })

  it('takes a season to show, whatever the date', () => {
    expect(render(Portrait, { id: 'lenin', season: 'christmas' })).toContain(drawn(portrait('lenin', 'idle', 'christmas'), 2))
  })

  it('draws all seven newcomers', () => {
    for (const id of ['vizige', 'troll', 'bigfoot', 'frazzle', 'ike', 'kapow', 'lenin'] as const)
      expect(render(Portrait, { id, season: 'plain' })).toContain(drawn(portrait(id, 'idle', 'plain'), 2))
  })
})

describe('Game Night setup', () => {
  it('starts With a Twist off, as a switch with its (i), and no Straight Up checkbox', () => {
    const html = render(SetupScreen, {})
    expect(html).toContain('role="switch" aria-checked="false"')
    expect(html).toContain('With a Twist')
    expect(html).toContain(TWIST_INFO.replace(/'/g, '&#x27;'))
    expect(html).not.toContain('Straight Up')
    expect(html).not.toContain('type="checkbox"')
    // The switch sits between the scrolling choices and Start, outside the scroll.
    expect(html.indexOf('role="switch"')).toBeGreaterThan(html.indexOf('Keep score by'))
    expect(html.indexOf('role="switch"')).toBeLessThan(html.indexOf('Start the night'))
  })
})

describe('the Character Gallery screen', () => {
  const tiles = (html: string) => html.split('<button class="gallery-tile ').slice(1)

  it('shows all twenty-one: unlocked ones by name, locked ones as silhouettes and "???"', () => {
    const html = render(CharacterGallery, { onClose: () => {} })
    const all = tiles(html)
    expect(all).toHaveLength(CAST.length)
    CAST.forEach((c, i) => {
      const tile = all[i]
      if (characterUnlocked(c.id)) {
        expect(tile.startsWith('open'), c.id).toBe(true)
        expect(tile).toContain(`>${c.name}<`)
        expect(tile).toContain(drawn(portrait(c.id, 'idle'), 3))
      } else {
        expect(tile.startsWith('locked'), c.id).toBe(true)
        expect(tile).toContain('>???<')
        expect(tile).not.toContain(c.name)
        expect(tile).toContain(drawn(silhouette(c.id), 3))
      }
    })
    // A fresh player has met some and not others.
    expect(CAST.some((c) => characterUnlocked(c.id))).toBe(true)
    expect(CAST.some((c) => !characterUnlocked(c.id))).toBe(true)
  })

  it('opens on someone met, with moods, quirks, lines and your record', () => {
    const html = render(CharacterGallery, { onClose: () => {} })
    expect(html).toContain('gallery-detail scroll')
    expect(html.match(/class="gallery-mood /g)).toHaveLength(6)
    for (const section of ['Quirks', 'Bio', 'At the table', 'Your record']) expect(html).toContain(`>${section}<`)
  })

  it('opens up to everyone after the secret code', () => {
    unlockEveryone()
    const all = tiles(render(CharacterGallery, { onClose: () => {} }))
    CAST.forEach((c, i) => {
      expect(all[i].startsWith('open'), c.id).toBe(true)
      expect(all[i]).toContain(`>${c.name}<`)
    })
  })
})

describe('the About screen', () => {
  it('says the game is fan-made and not affiliated, credits the Troll, and says the art and sound are made in code', () => {
    const html = render(AboutScreen, { onClose: () => {} })
    expect(ABOUT.notAffiliated).toBe(
      'Mahjitos is a fan-made game, not affiliated with or endorsed by the National Mah Jongg League or The Mahjong Line.',
    )
    expect(ABOUT.troll).toContain('Inspired by the Fremont Troll (1990) by Steve Badanes, Will Martin, Donna Walter and Ross Whitehead')
    expect(html).toContain(ABOUT.notAffiliated)
    expect(html).toContain(ABOUT.troll)
    expect(html).toContain('All art and sound are made in code')
  })
})
