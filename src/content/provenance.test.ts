import { describe, expect, it } from 'vitest'
import { FLASHCARD_PROVENANCE, OTHER_PROVENANCE, QUESTION_PROVENANCE, provenanceOf, unreviewed } from './provenance'
import type { Provenance } from './provenance'

// Lazy globs: the file names are all that is needed, so nothing is loaded.
const names = (found: Record<string, unknown>): string[] =>
  Object.keys(found)
    .map((path) => path.split('/').pop()!.replace(/\.js$/, ''))
    .filter((name) => name !== 'index')
    .sort()
const DATA = names(import.meta.glob('../data/*.js'))
const QUESTIONS = names(import.meta.glob('../questions/*.js'))

describe('content provenance', () => {
  it('has an entry for every flashcard file, and no entry for a file that is gone', () => {
    expect(Object.keys(FLASHCARD_PROVENANCE).sort()).toEqual(DATA)
  })
  it('has an entry for every question file', () => {
    expect(Object.keys(QUESTION_PROVENANCE).sort()).toEqual(QUESTIONS)
  })
  it('gives every entry a source, a status and a board or an explicit null', () => {
    const all: Provenance[] = [FLASHCARD_PROVENANCE, QUESTION_PROVENANCE, OTHER_PROVENANCE].flatMap((r) => Object.values(r))
    for (const p of all) {
      expect(p.source.trim().length).toBeGreaterThan(20)
      expect(['original', 'generated', 'ai-assisted', 'adapted', 'linked', 'unconfirmed']).toContain(p.status)
      expect(p.reviewed === null || /^\d{4}-\d{2}-\d{2}$/.test(p.reviewed)).toBe(true)
      // Third-party material that is adapted must say what permission is held, or carry a note to resolve it.
      if (p.status === 'adapted') expect(p.licence ?? p.note).toBeTruthy()
    }
  })
  it('lays an item exception over its file entry', () => {
    const register: Record<string, Provenance> = {
      deck: { ...FLASHCARD_PROVENANCE.maths, exceptions: { 'N1|What is a prime?': { status: 'original', creator: 'A. Teacher' } } },
    }
    expect(provenanceOf(register, 'deck')?.status).toBe('unconfirmed')
    expect(provenanceOf(register, 'deck', 'N1|What is a prime?')).toMatchObject({ status: 'original', creator: 'A. Teacher', examBoard: 'Pearson Edexcel' })
    expect(provenanceOf(register, 'missing')).toBeNull()
  })
  it('lists what still needs a review', () => {
    expect(unreviewed()).toContain('data/biology')
  })
})
