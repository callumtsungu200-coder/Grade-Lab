import { describe, expect, it } from 'vitest'
import { overall, subjectStat } from './mastery'

const subject = {
  id: 'demo',
  name: 'Demo',
  spec: 'AQA 1234',
  topics: [
    { code: '1.1', name: 'One', cards: [['a', 'x', ''], ['b', 'x', '']] },
    { code: '1.2', name: 'Two', cards: [['c', 'x', ''], ['d', 'x', ''], ['e', 'x', ''], ['f', 'x', '']] },
    { code: '1.3', name: 'Three', cards: [['g', 'x', '']] },
  ],
}

describe('subjectStat', () => {
  it('counts nothing for no marks', () => {
    const s = subjectStat(subject)
    expect(s).toMatchObject({ board: 'AQA', total: 7, known: 0, learning: 0, pct: 0, topicsStarted: 0, topicsDone: 0 })
    expect(s.topics.map((t) => t.total)).toEqual([2, 4, 1])
  })

  it('counts known and learning per topic', () => {
    const s = subjectStat(subject, { '1.1|a': 'known', '1.1|b': 'known', '1.2|c': 'known', '1.2|d': 'learning' })
    expect(s.topics.map((t) => t.pct)).toEqual([100, 25, 0])
    expect(s).toMatchObject({ known: 3, learning: 1, pct: 43, topicsStarted: 2, topicsDone: 1 })
  })
})

describe('overall', () => {
  it('averages mastery over started topics only', () => {
    const s = subjectStat(subject, { '1.1|a': 'known', '1.1|b': 'known', '1.2|c': 'known', '1.2|d': 'learning' })
    expect(overall([s])).toMatchObject({ cards: 7, known: 3, topics: 3, topicsStarted: 2, avgTopicMastery: 63 })
  })

  it('is zero before anything is studied', () => {
    expect(overall([subjectStat(subject)])).toMatchObject({ topicsStarted: 0, avgTopicMastery: 0, pct: 0 })
  })
})
