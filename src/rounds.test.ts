import { describe, expect, it } from 'vitest'
import { buildRound, isTypeable, isTypedCorrect, normalizeAnswer, type RoundCard } from './rounds'
import { SUBJECTS, SUBJECT_ORDER, flattenCards } from './subjects.js'

const card = (a: string): RoundCard => ({ id: 'x|q', q: 'q', a, code: 'x' })

describe('normalizeAnswer', () => {
  it('ignores case, punctuation, accents and filler words', () => {
    expect(normalizeAnswer('Fetch, decode and execute.')).toBe('fetch decode execute')
    expect(normalizeAnswer('  The  CPU ')).toBe('cpu')
    expect(normalizeAnswer('¿Qué?')).toBe('que')
  })
})

describe('isTypedCorrect', () => {
  it('accepts the answer with or without its bracketed note', () => {
    expect(isTypedCorrect('10', '10 (8 + 2).')).toBe(true)
    expect(isTypedCorrect('fixed length', 'Fixed length (static).')).toBe(true)
    expect(isTypedCorrect('Fixed length static', 'Fixed length (static).')).toBe(true)
  })

  it('accepts different case, punctuation and filler words', () => {
    expect(isTypedCorrect('fetch decode execute', 'Fetch, decode, execute.')).toBe(true)
    expect(isTypedCorrect('MERGE SORT', 'Merge sort.')).toBe(true)
  })

  it('rejects wrong and empty answers', () => {
    expect(isTypedCorrect('bubble sort', 'Merge sort.')).toBe(false)
    expect(isTypedCorrect('   ', 'Merge sort.')).toBe(false)
    expect(isTypedCorrect('25', '255.')).toBe(false)
  })
})

describe('isTypeable', () => {
  it('allows short answers only', () => {
    expect(isTypeable(card('0 to 255.'))).toBe(true)
    expect(isTypeable(card('Binary search.'))).toBe(true)
    expect(isTypeable(card('Compares adjacent items and swaps if out of order, repeating until no swaps.'))).toBe(false)
  })

  it('rejects answers with no letters or digits, and lists', () => {
    expect(isTypeable(card('== , != , < , <= , > , >='))).toBe(false)
    expect(isTypeable(card('Wired: faster; wireless: mobile.'))).toBe(false)
  })
})

describe.each(SUBJECT_ORDER)('buildRound for %s', (id) => {
  const cards: RoundCard[] = flattenCards(SUBJECTS[id])
  const byId = new Map(cards.map((c) => [c.id, c]))
  // Building is random, so check several rounds.
  const rounds = Array.from({ length: 5 }, () => buildRound(cards, 20))

  it('builds the requested number of questions without repeating a card', () => {
    for (const round of rounds) {
      expect(round).toHaveLength(Math.min(20, cards.length))
      const ids = round.map((q) => q.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('builds questions that can be answered correctly', () => {
    for (const q of rounds.flat()) {
      const source = byId.get(q.id)!
      if (q.type === 'mc') {
        expect(q.options).toContain(q.correct)
        expect(new Set(q.options).size).toBe(q.options.length)
      } else if (q.type === 'tf') {
        expect(q.isTrue).toBe(q.shown === q.correct)
      } else if (q.type === 'type') {
        expect(isTypedCorrect(source.a, q.correct)).toBe(true)
      } else {
        expect(q.pairs).toHaveLength(4)
        expect(new Set(q.pairs.map((p) => p.a)).size).toBe(4)
        expect(new Set(q.pairs.map((p) => p.q)).size).toBe(4)
        expect([...q.answers].sort()).toEqual(q.pairs.map((p) => p.a).sort())
        expect(q.cardIds).toHaveLength(4)
      }
    }
  })
})

describe('buildRound', () => {
  const cards: RoundCard[] = flattenCards(SUBJECTS['computer-science'])

  it('mixes question types', () => {
    const types = new Set(Array.from({ length: 5 }, () => buildRound(cards, 20)).flat().map((q) => q.type))
    expect([...types].sort()).toEqual(['match', 'mc', 'tf', 'type'])
  })

  it('skips already-answered cards when enough are left', () => {
    const seen = new Set(cards.slice(0, cards.length - 10).map((c) => c.id))
    for (const q of buildRound(cards, 10, { excludeIds: seen })) expect(seen.has(q.id)).toBe(false)
  })

  it('copes with a tiny pool', () => {
    expect(buildRound(cards.slice(0, 1), 5)).toHaveLength(1)
    expect(buildRound([], 5)).toEqual([])
  })
})
