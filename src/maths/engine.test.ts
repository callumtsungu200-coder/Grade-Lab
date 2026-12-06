import { describe, expect, it } from 'vitest'
import { MATHS_TOPICS, buildSet, generateQuestion, getTopic, topicsFor, validateQuestion } from './index'
import type { AreaId, Difficulty, Format } from './index'

const DIFFICULTIES: Difficulty[] = [1, 2, 3]
const AREAS: AreaId[] = ['number', 'algebra', 'ratio', 'geometry', 'probability', 'statistics']

describe('topic catalogue', () => {
  it('has at least 36 topics covering all six areas, with unique kebab-case ids', () => {
    expect(MATHS_TOPICS.length).toBeGreaterThanOrEqual(36)
    expect(new Set(MATHS_TOPICS.map((t) => t.id)).size).toBe(MATHS_TOPICS.length)
    for (const t of MATHS_TOPICS) {
      expect(t.id).toMatch(/^[a-z]+(-[a-z]+)*$/)
      expect(t.name.trim()).not.toBe('')
      expect(t.summary.trim().endsWith('.')).toBe(true)
      expect(t.formats).toContain('numeric')
      expect(getTopic(t.id)).toBe(t)
    }
    for (const area of AREAS) expect(MATHS_TOPICS.some((t) => t.area === area)).toBe(true)
  })

  it('leaves Higher-only topics out of Foundation', () => {
    const foundation = topicsFor('foundation')
    expect(foundation.every((t) => t.tier === 'both')).toBe(true)
    expect(topicsFor('higher')).toHaveLength(MATHS_TOPICS.length)
    expect(foundation.length).toBeLessThan(MATHS_TOPICS.length)
    expect(getTopic('no-such-topic')).toBeUndefined()
  })

  it('throws for an unknown topic and for a Higher-only topic at Foundation', () => {
    expect(() => generateQuestion('no-such-topic', { tier: 'higher', difficulty: 1, seed: 1 })).toThrow(/Unknown maths topic/)
    expect(() => generateQuestion('surds', { tier: 'foundation', difficulty: 1, seed: 1 })).toThrow(/Higher tier only/)
    expect(() => generateQuestion('surds', { tier: 'higher', difficulty: 1, seed: 1 })).not.toThrow()
  })
})

describe('generateQuestion', () => {
  it('gives a deep-equal question for the same inputs and a different one for another seed', () => {
    const opts = { tier: 'higher', difficulty: 2, format: 'choice', seed: 77 } as const
    expect(generateQuestion('linear-equations', opts)).toEqual(generateQuestion('linear-equations', opts))
    expect(generateQuestion('linear-equations', { ...opts, seed: 78 })).not.toEqual(generateQuestion('linear-equations', opts))
  })

  it('asks the same underlying question in every format', () => {
    const base = { tier: 'foundation', difficulty: 2, seed: 5 } as const
    const numeric = generateQuestion('percentages', { ...base, format: 'numeric' })
    const choice = generateQuestion('percentages', { ...base, format: 'choice' })
    const written = generateQuestion('percentages', { ...base, format: 'written' })
    expect(choice.prompt).toBe(numeric.prompt)
    expect(choice.answer).toBe(numeric.answer)
    expect(written.answer).toBe(numeric.answer)
    expect(written.prompt).toBe(`${numeric.prompt} Show your working.`)
    expect(choice.options).toHaveLength(4)
    expect(choice.options?.[choice.correctIndex as number]).toBe(choice.answer)
    expect(numeric.options).toBeUndefined()
    expect(written.markScheme).toHaveLength(written.marks)
    expect(written.markScheme[written.markScheme.length - 1]).toBe(`A1 for ${written.answer}`)
    expect(written.markScheme[0]).toMatch(/^M1 for /)
  })

  it('defaults to a typed answer when no format is given', () => {
    expect(generateQuestion('pythagoras', { tier: 'foundation', difficulty: 1, seed: 3 }).format).toBe('numeric')
  })

  it('uses plain text with no LaTeX, HTML, em dashes or number artefacts', () => {
    for (const topic of MATHS_TOPICS) {
      for (const difficulty of DIFFICULTIES) {
        for (let seed = 1; seed <= 12; seed++) {
          const q = generateQuestion(topic.id, { tier: 'higher', difficulty, format: 'choice', seed })
          const all = [q.prompt, q.answer, ...(q.options ?? []), ...q.markScheme, ...q.solution.steps, q.solution.explanation, ...q.solution.commonMistakes].join('\n')
          expect(all, q.id).not.toMatch(/[\\${}<>]{2}|\\[a-z]+|—|NaN|undefined|Infinity|\d\.\d{8,}/)
          // Negative numbers use the Unicode minus, never a hyphen before a digit.
          expect(all, q.id).not.toMatch(/(^|[\s(=])-\d/)
          expect(q.solution.steps.length).toBeGreaterThanOrEqual(2)
          expect(q.solution.commonMistakes.length).toBeGreaterThanOrEqual(1)
        }
      }
    }
  })
})

describe('buildSet', () => {
  const foundationIds = topicsFor('foundation').map((t) => t.id)
  const allIds = MATHS_TOPICS.map((t) => t.id)

  it('returns the requested number of questions with no repeated prompt', () => {
    for (const count of [1, 7, 30, 90]) {
      const set = buildSet({ topicIds: foundationIds, tier: 'foundation', difficulty: 2, count, seed: 11 })
      expect(set).toHaveLength(count)
      expect(new Set(set.map((q) => q.prompt)).size).toBe(count)
      expect(set.flatMap(validateQuestion)).toEqual([])
    }
  })

  it('avoids repeats even when one small topic supplies the whole set', () => {
    const set = buildSet({ topicIds: ['powers-roots'], tier: 'foundation', difficulty: 1, count: 40, seed: 3, formats: ['numeric', 'written', 'choice'] })
    expect(set).toHaveLength(40)
    const stems = set.map((q) => q.prompt.replace(' Show your working.', ''))
    expect(new Set(stems).size).toBe(40)
  })

  it('cycles through the topics evenly', () => {
    const ids = ['percentages', 'pythagoras', 'linear-equations']
    const set = buildSet({ topicIds: ids, tier: 'foundation', difficulty: 1, count: 12, seed: 4 })
    expect(set.map((q) => q.topicId)).toEqual([...ids, ...ids, ...ids, ...ids])
  })

  it('rises in difficulty in thirds and never goes back down', () => {
    const set = buildSet({ topicIds: foundationIds, tier: 'foundation', difficulty: 'rising', count: 12, seed: 9 })
    expect(set.map((q) => q.difficulty)).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3])
    for (const count of [5, 10, 17]) {
      const levels = buildSet({ topicIds: allIds, tier: 'higher', difficulty: 'rising', count, seed: count }).map((q) => q.difficulty)
      expect(levels).toHaveLength(count)
      expect(levels).toEqual([...levels].sort((a, b) => a - b))
      expect(levels[0]).toBe(1)
      expect(levels[count - 1]).toBe(3)
    }
  })

  it('mixes difficulties when asked', () => {
    const levels = buildSet({ topicIds: foundationIds, tier: 'foundation', difficulty: 'mixed', count: 30, seed: 2 }).map((q) => q.difficulty)
    expect(new Set(levels)).toEqual(new Set([1, 2, 3]))
  })

  it('never includes a Higher-only topic at Foundation and skips unknown ids', () => {
    const set = buildSet({ topicIds: [...allIds, 'no-such-topic'], tier: 'foundation', difficulty: 'mixed', count: 80, seed: 5 })
    expect(set).toHaveLength(80)
    expect(set.every((q) => q.tier === 'foundation' && getTopic(q.topicId)?.tier === 'both')).toBe(true)
    expect(buildSet({ topicIds: ['surds', 'bounds'], tier: 'foundation', difficulty: 1, count: 5, seed: 1 })).toEqual([])
    expect(buildSet({ topicIds: ['surds', 'bounds'], tier: 'higher', difficulty: 1, count: 5, seed: 1 })).toHaveLength(5)
    expect(buildSet({ topicIds: [], tier: 'higher', difficulty: 1, count: 5, seed: 1 })).toEqual([])
    expect(buildSet({ topicIds: allIds, tier: 'higher', difficulty: 1, count: 0, seed: 1 })).toEqual([])
  })

  it('uses the requested formats in turn', () => {
    const formats: Format[] = ['choice', 'written']
    const set = buildSet({ topicIds: foundationIds, tier: 'foundation', difficulty: 2, count: 10, seed: 6, formats })
    expect(set.map((q) => q.format)).toEqual(['choice', 'written', 'choice', 'written', 'choice', 'written', 'choice', 'written', 'choice', 'written'])
    expect(buildSet({ topicIds: foundationIds, tier: 'foundation', difficulty: 2, count: 4, seed: 6 }).every((q) => q.format === 'numeric')).toBe(true)
  })

  it('is deterministic for a seed and changes with the seed', () => {
    const opts = { topicIds: allIds, tier: 'higher', difficulty: 'rising', count: 24, seed: 123 } as const
    expect(buildSet({ ...opts, topicIds: [...allIds] })).toEqual(buildSet({ ...opts, topicIds: [...allIds] }))
    expect(buildSet({ ...opts, topicIds: [...allIds], seed: 124 }).map((q) => q.prompt)).not.toEqual(buildSet({ ...opts, topicIds: [...allIds] }).map((q) => q.prompt))
  })

  it('every question in a set can be regenerated from its id', () => {
    for (const q of buildSet({ topicIds: allIds, tier: 'higher', difficulty: 'mixed', count: 20, seed: 8, formats: ['numeric', 'choice', 'written'] })) {
      const seed = Number(q.id.split(':')[4])
      expect(generateQuestion(q.topicId, { tier: q.tier, difficulty: q.difficulty, format: q.format, seed })).toEqual(q)
    }
  })
})
