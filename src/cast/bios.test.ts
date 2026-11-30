import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BIOS, bioFor, type Bio } from './bios'
import { CAST } from './cast'

/** Lin's translations live in docs/, which stays in the private working copy; these checks run there. */
const LIN_DOC = new URL('../../docs/lin-lines.md', import.meta.url)
const haveLinDoc = existsSync(LIN_DOC)

const CJK = /[㐀-鿿]/
const FIELDS: (keyof Bio)[] = ['tagline', 'bio', 'catchPhrase', 'likes', 'dislikes']

describe('bios', () => {
  it('gives every character a bio, and no one else', () => {
    expect(Object.keys(BIOS).sort()).toEqual(CAST.map((c) => c.id).sort())
    for (const c of CAST) {
      for (const f of FIELDS) expect(bioFor(c.id)[f].trim(), `${c.id}.${f}`).not.toBe('')
    }
  })

  it("writes Lin's entirely in Chinese and everyone else's in English", () => {
    for (const c of CAST) {
      for (const f of FIELDS) {
        const text = BIOS[c.id][f]
        if (c.id === 'lin') {
          expect(text, `lin.${f}`).toMatch(CJK)
          expect(text, `lin.${f} has no English`).not.toMatch(/[A-Za-z]/)
        } else {
          expect(text, `${c.id}.${f}`).not.toMatch(CJK)
        }
      }
    }
  })

  it('keeps the bios short enough for the picker', () => {
    for (const c of CAST) {
      const { bio, tagline } = BIOS[c.id]
      const [min, max] = c.id === 'lin' ? [40, 160] : [150, 600]
      expect(bio.length, `${c.id} bio`).toBeGreaterThanOrEqual(min)
      expect(bio.length, `${c.id} bio`).toBeLessThanOrEqual(max)
      expect(tagline.length, `${c.id} tagline`).toBeLessThanOrEqual(90)
    }
  })

  it('writes Lin as a woman (她, never 他)', () => {
    for (const f of FIELDS) expect(BIOS.lin[f], `lin.${f}`).not.toContain('他')
    expect(BIOS.lin.bio).toContain('她')
  })

  it("names Ike in full, and credits the Troll's sculptors", () => {
    expect(BIOS.ike.bio).toContain('Ike Isotope, Professor of Science')
    for (const artist of ['Steve Badanes', 'Will Martin', 'Donna Walter', 'Ross Whitehead']) expect(BIOS.troll.bio).toContain(artist)
  })

  it.runIf(haveLinDoc)("has the English for Lin's bio in docs/lin-lines.md", () => {
    const doc = readFileSync(LIN_DOC, 'utf8')
    expect(doc).toContain('## Bio')
    for (const f of FIELDS) {
      // The bio is translated sentence by sentence.
      for (const part of BIOS.lin[f].split(/(?<=。)/).filter(Boolean)) expect(doc, `lin.${f}: ${part}`).toContain(part)
    }
  })
})
