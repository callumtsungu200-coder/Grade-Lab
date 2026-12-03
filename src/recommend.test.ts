import { describe, expect, it } from 'vitest'
import { nextStep } from './recommend'
import type { SubjectStat, TopicStat } from './mastery'

const topic = (code: string, known: number, learning: number, total: number): TopicStat => ({
  code,
  name: `Topic ${code}`,
  total,
  known,
  learning,
  pct: total ? Math.round((known / total) * 100) : 0,
})

const subject = (id: string, topics: TopicStat[]): SubjectStat => {
  const total = topics.reduce((n, t) => n + t.total, 0)
  const known = topics.reduce((n, t) => n + t.known, 0)
  const learning = topics.reduce((n, t) => n + t.learning, 0)
  return {
    id,
    name: id,
    board: 'AQA',
    spec: 'AQA 0000',
    total,
    known,
    learning,
    pct: total ? Math.round((known / total) * 100) : 0,
    topics,
    topicsStarted: topics.filter((t) => t.known + t.learning > 0).length,
    topicsDone: topics.filter((t) => t.total > 0 && t.known === t.total).length,
  }
}

const untouched = [subject('maths', [topic('M1', 0, 0, 10)]), subject('biology', [topic('B1', 0, 0, 10)])]

describe('nextStep', () => {
  it('returns nothing when there are no subjects', () => {
    expect(nextStep({ stats: [] })).toBeNull()
  })

  it('puts cards due today first, led by the subject with the most', () => {
    const stats = [subject('maths', [topic('M1', 5, 2, 10)]), subject('biology', [topic('B1', 3, 3, 10)])]
    expect(nextStep({ stats, dueBySubject: { maths: 2, biology: 7 }, recent: [{ subjectId: 'maths', topicCode: 'M1' }] })).toEqual({
      kind: 'due',
      subjectId: 'biology',
      count: 7,
      otherCount: 2,
      otherSubjects: 1,
    })
  })

  it('otherwise resumes the most recent unfinished topic', () => {
    const stats = [subject('maths', [topic('M1', 10, 0, 10), topic('M2', 4, 1, 10)]), subject('biology', [topic('B1', 0, 6, 10)])]
    const step = nextStep({
      stats,
      recent: [
        { subjectId: 'maths', topicCode: 'M1' }, // finished, so skipped
        { subjectId: 'maths', topicCode: 'M2' },
      ],
    })
    expect(step).toMatchObject({ kind: 'resume', subjectId: 'maths', topic: { code: 'M2' } })
  })

  it('ignores recent topics that no longer exist', () => {
    const stats = [subject('biology', [topic('B1', 0, 6, 10)])]
    expect(nextStep({ stats, recent: [{ subjectId: 'gone', topicCode: 'X' }] })).toMatchObject({ kind: 'weak', subjectId: 'biology' })
  })

  it('falls back to the topic with the most cards still learning', () => {
    const stats = [
      subject('maths', [topic('M1', 2, 3, 10), topic('M2', 0, 5, 10)]),
      subject('biology', [topic('B1', 4, 5, 10)]),
    ]
    // M2 and B1 both have 5 learning; M2 has the lower mastery.
    expect(nextStep({ stats })).toMatchObject({ kind: 'weak', subjectId: 'maths', topic: { code: 'M2' } })
  })

  it('suggests a start for someone brand new, in the subject they have open', () => {
    expect(nextStep({ stats: untouched, currentSubjectId: 'biology' })).toEqual({ kind: 'start', subjectId: 'biology', fresh: true })
    expect(nextStep({ stats: untouched })).toEqual({ kind: 'start', subjectId: 'maths', fresh: true })
  })

  it('suggests an untouched subject once everything started is finished', () => {
    const stats = [subject('maths', [topic('M1', 10, 0, 10)]), subject('biology', [topic('B1', 0, 0, 10)])]
    expect(nextStep({ stats, currentSubjectId: 'maths' })).toEqual({ kind: 'start', subjectId: 'biology', fresh: false })
  })
})
