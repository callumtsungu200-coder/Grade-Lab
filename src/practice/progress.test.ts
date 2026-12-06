import { describe, expect, it } from 'vitest'
import { accuracy, emptyStore, mergeStores, recommend, recordAnswers, sanitiseStore, topicState } from './progress'

const answer = (topicId: string, correct: boolean, difficulty: 1 | 2 | 3 = 1) => ({ topicId, correct, difficulty })

describe('maths practice results', () => {
  it('counts answers per topic and per difficulty', () => {
    const s = recordAnswers(emptyStore(), [answer('a', true), answer('a', false, 3), answer('b', true, 2)], 10)
    expect(s.topics.a).toEqual({ n: 2, c: 1, d: [[1, 1], [0, 0], [1, 0]], at: 10 })
    expect(s.topics.b.d[1]).toEqual([1, 1])
    expect(accuracy(s.topics.a)).toBe(50)
  })

  it('does not change the store it was given', () => {
    const a = recordAnswers(emptyStore(), [answer('a', true)], 1)
    const b = recordAnswers(a, [answer('a', true)], 2)
    expect(a.topics.a.n).toBe(1)
    expect(b.topics.a.n).toBe(2)
  })

  it('merges two copies by keeping the larger count, so nothing is lost', () => {
    const device = recordAnswers(emptyStore(), [answer('a', true), answer('a', true), answer('c', false)], 5)
    const account = recordAnswers(emptyStore(), [answer('a', false), answer('b', true)], 9)
    const m = mergeStores(device, account)
    expect(m.topics.a.n).toBe(2)
    expect(m.topics.b.n).toBe(1)
    expect(m.topics.c.n).toBe(1)
    expect(mergeStores(account, device)).toEqual(m)
  })

  it('drops malformed data instead of trusting it', () => {
    const s = sanitiseStore({ topics: { ok: { n: 3, c: 9, d: [[3, 5]], at: 1 }, bad: 'x', neg: { n: -1 }, nan: { n: NaN } } })
    expect(Object.keys(s.topics)).toEqual(['ok'])
    expect(s.topics.ok.c).toBe(3)
    expect(s.topics.ok.d).toEqual([[3, 3], [0, 0], [0, 0]])
    expect(sanitiseStore(null)).toEqual(emptyStore())
    expect(sanitiseStore('junk')).toEqual(emptyStore())
  })

  it('judges a topic only once it has enough answers', () => {
    let s = recordAnswers(emptyStore(), [answer('a', false)], 1)
    expect(topicState(s.topics.a)).toBe('started')
    s = recordAnswers(s, [answer('a', false), answer('a', true), answer('a', true)], 2)
    expect(topicState(s.topics.a)).toBe('practise')
    s = recordAnswers(s, Array.from({ length: 8 }, () => answer('a', true)), 3)
    expect(topicState(s.topics.a)).toBe('secure')
    expect(topicState(undefined)).toBe('new')
  })

  it('recommends the weakest judged topic first, then barely started, then new', () => {
    let s = emptyStore()
    s = recordAnswers(s, [answer('weak', false), answer('weak', false), answer('weak', false), answer('weak', true)], 1)
    s = recordAnswers(s, [answer('ok', true), answer('ok', false), answer('ok', true), answer('ok', false)], 1)
    s = recordAnswers(s, Array.from({ length: 5 }, () => answer('strong', true)), 1)
    s = recordAnswers(s, [answer('tried', true)], 1)
    const r = recommend(s, ['strong', 'ok', 'new', 'tried', 'weak'], 10)
    expect(r.map((x) => x.topicId)).toEqual(['weak', 'ok', 'tried', 'new'])
    expect(recommend(s, ['strong', 'ok', 'new', 'tried', 'weak'], 2)).toHaveLength(2)
  })
})
