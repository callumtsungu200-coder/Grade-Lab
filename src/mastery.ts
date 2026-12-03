/* Progress figures derived from the flashcard marks: per topic, per
   subject and across everything. One place, so the dashboard, subject
   list and flashcards hub agree. */

import { flattenCards } from './subjects.js'

export type Marks = Record<string, string | undefined>

interface SubjectLike {
  id: string
  name: string
  spec: string
  topics: unknown[]
}

export interface TopicStat {
  code: string
  name: string
  total: number
  known: number
  learning: number
  /** % of the topic's cards marked known */
  pct: number
}

export interface SubjectStat {
  id: string
  name: string
  board: string
  spec: string
  total: number
  known: number
  learning: number
  pct: number
  topics: TopicStat[]
  /** topics with at least one card marked */
  topicsStarted: number
  /** topics with every card marked known */
  topicsDone: number
}

export function pctOf(n: number, total: number): number {
  return total ? Math.round((n / total) * 100) : 0
}

export function subjectStat(subject: SubjectLike, marks: Marks = {}): SubjectStat {
  const byCode = new Map<string, TopicStat>()
  flattenCards(subject).forEach((c: { id: string; code: string; topicName: string }) => {
    let t = byCode.get(c.code)
    if (!t) {
      t = { code: c.code, name: c.topicName, total: 0, known: 0, learning: 0, pct: 0 }
      byCode.set(c.code, t)
    }
    t.total++
    if (marks[c.id] === 'known') t.known++
    else if (marks[c.id] === 'learning') t.learning++
  })
  const topics = [...byCode.values()].map((t) => ({ ...t, pct: pctOf(t.known, t.total) }))
  const total = topics.reduce((n, t) => n + t.total, 0)
  const known = topics.reduce((n, t) => n + t.known, 0)
  const learning = topics.reduce((n, t) => n + t.learning, 0)
  return {
    id: subject.id,
    name: subject.name,
    board: (subject.spec || '').split(' ')[0],
    spec: subject.spec,
    total,
    known,
    learning,
    pct: pctOf(known, total),
    topics,
    topicsStarted: topics.filter((t) => t.known + t.learning > 0).length,
    topicsDone: topics.filter((t) => t.total > 0 && t.known === t.total).length,
  }
}

export interface Overall {
  cards: number
  known: number
  learning: number
  pct: number
  topics: number
  topicsStarted: number
  /** mean % known across the topics that have been started; 0 if none */
  avgTopicMastery: number
}

export function overall(stats: SubjectStat[]): Overall {
  const cards = stats.reduce((n, s) => n + s.total, 0)
  const known = stats.reduce((n, s) => n + s.known, 0)
  const learning = stats.reduce((n, s) => n + s.learning, 0)
  const started = stats.flatMap((s) => s.topics.filter((t) => t.known + t.learning > 0))
  return {
    cards,
    known,
    learning,
    pct: pctOf(known, cards),
    topics: stats.reduce((n, s) => n + s.topics.length, 0),
    topicsStarted: started.length,
    avgTopicMastery: started.length ? Math.round(started.reduce((n, t) => n + t.pct, 0) / started.length) : 0,
  }
}
