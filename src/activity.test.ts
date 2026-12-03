import { describe, expect, it } from 'vitest'
import { formatMinutes, recentTopics, studyMinutes, type ActivityEvent } from './activity'

const MIN = 60 * 1000
const T0 = Date.parse('2026-11-20T10:00:00')
const card = (at: number, s = 'biology', c = '1.1'): ActivityEvent => ({ t: 'known', s, c, at })

describe('studyMinutes', () => {
  it('is zero with no activity', () => {
    expect(studyMinutes([], T0)).toBe(0)
  })

  it('counts the time between answers in one session, plus a start allowance', () => {
    const events = [card(T0), card(T0 + MIN), card(T0 + 3 * MIN)]
    expect(studyMinutes(events, T0)).toBeCloseTo(3.5)
  })

  it('does not count a long pause between sessions', () => {
    const events = [card(T0), card(T0 + MIN), card(T0 + 61 * MIN), card(T0 + 62 * MIN)]
    expect(studyMinutes(events, T0)).toBeCloseTo(3)
  })

  it('only counts answers inside the range', () => {
    const events = [card(T0), card(T0 + MIN), card(T0 + 2 * MIN)]
    expect(studyMinutes(events, T0 + MIN)).toBeCloseTo(2)
    expect(studyMinutes(events, T0, T0 + 2 * MIN)).toBeCloseTo(1.5)
  })
})

describe('formatMinutes', () => {
  it('formats minutes and hours', () => {
    expect(formatMinutes(0.2)).toBe('0m')
    expect(formatMinutes(45)).toBe('45m')
    expect(formatMinutes(60)).toBe('1h')
    expect(formatMinutes(65.4)).toBe('1h 5m')
  })
})

describe('recentTopics', () => {
  it('lists each topic once, newest first', () => {
    const events = [card(T0, 'biology', '1.1'), card(T0 + 1, 'maths', '2.3'), card(T0 + 2, 'biology', '1.1')]
    expect(recentTopics(events).map((r) => `${r.subject} ${r.topic}`)).toEqual(['biology 1.1', 'maths 2.3'])
  })

  it('ignores quizzes and respects the limit', () => {
    const events: ActivityEvent[] = [
      card(T0, 'biology', '1.1'),
      card(T0 + 1, 'biology', '1.2'),
      { t: 'quiz', s: 'maths', n: 10, k: 7, at: T0 + 2 },
    ]
    expect(recentTopics(events, 1)).toEqual([{ subject: 'biology', topic: '1.2', at: T0 + 1 }])
  })
})
