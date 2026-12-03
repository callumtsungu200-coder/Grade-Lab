/* What should the student do next?

   One recommendation, chosen from their own progress, in this order:

     1. due     cards scheduled for review today (time-sensitive, so first)
     2. resume  the topic they studied most recently, if it isn't finished
     3. weak    the topic with the most cards still marked "learning"
     4. start   a subject to begin, when nothing above applies

   Pure and synchronous so it can be tested; the home page turns the result
   into words. */

import type { SubjectStat, TopicStat } from './mastery'

export interface RecentTopicRef {
  subjectId: string
  topicCode: string
}

export type NextStep =
  | { kind: 'due'; subjectId: string; count: number; otherCount: number; otherSubjects: number }
  | { kind: 'resume'; subjectId: string; topic: TopicStat }
  | { kind: 'weak'; subjectId: string; topic: TopicStat }
  | { kind: 'start'; subjectId: string; fresh: boolean }

export function nextStep(input: {
  stats: SubjectStat[]
  /** cards due for review today, per subject id */
  dueBySubject?: Record<string, number>
  /** recently studied topics, most recent first */
  recent?: RecentTopicRef[]
  /** the subject the student last had open */
  currentSubjectId?: string
}): NextStep | null {
  const { stats, dueBySubject = {}, recent = [], currentSubjectId } = input
  if (stats.length === 0) return null
  const byId = new Map(stats.map((s) => [s.id, s]))

  // 1. Due today: the subject with the most due, and how much else is waiting.
  const due = stats
    .map((s) => ({ id: s.id, n: dueBySubject[s.id] || 0 }))
    .filter((d) => d.n > 0)
    .sort((a, b) => b.n - a.n)
  if (due.length > 0) {
    const others = due.slice(1)
    return {
      kind: 'due',
      subjectId: due[0].id,
      count: due[0].n,
      otherCount: others.reduce((sum, d) => sum + d.n, 0),
      otherSubjects: others.length,
    }
  }

  // 2. The most recent topic that still has cards to learn.
  for (const r of recent) {
    const topic = byId.get(r.subjectId)?.topics.find((t) => t.code === r.topicCode)
    if (topic && topic.total > 0 && topic.known < topic.total) return { kind: 'resume', subjectId: r.subjectId, topic }
  }

  // 3. The weakest topic: most cards still learning, lowest mastery first on a tie.
  let weak: { subjectId: string; topic: TopicStat } | null = null
  for (const s of stats) {
    for (const t of s.topics) {
      if (t.learning === 0) continue
      if (!weak || t.learning > weak.topic.learning || (t.learning === weak.topic.learning && t.pct < weak.topic.pct)) {
        weak = { subjectId: s.id, topic: t }
      }
    }
  }
  if (weak) return { kind: 'weak', ...weak }

  // 4. Something to begin: the current subject if it's untouched, else the first untouched one.
  const untouched = (s: SubjectStat) => s.known + s.learning === 0
  const fresh = stats.every(untouched)
  const current = currentSubjectId ? byId.get(currentSubjectId) : undefined
  const pick = (current && untouched(current) ? current : stats.find(untouched)) ?? current ?? stats[0]
  return { kind: 'start', subjectId: pick.id, fresh }
}
