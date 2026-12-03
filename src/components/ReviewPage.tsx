import { useMemo } from 'react'
import { SubjectModel } from '../models'
import ContinueList, { continueItems } from './ContinueList'
import Empty from './Empty'
import type { Subject } from './Sidebar'
import { IconArrowRight } from './icons'
import { loadActivity, recentTopics } from '../activity'
import { subjectStat, type SubjectStat } from '../mastery'

type Status = 'known' | 'learning'

export interface ReviewPageProps {
  subjectOrder: string[]
  subjects: Record<string, Subject>
  progressBySubject: Record<string, Record<string, Status>>
  /** bump to force a re-read of the activity log */
  activityTick: number
  /** cards due for spaced-repetition review today, per subject */
  dueBySubject?: Record<string, number>
  onReviewDue: (subjectId: string) => void
  onOpenTopic: (subjectId: string, topicCode: string) => void
  onOpenSubjects: () => void
}

/**
 * Review: the home of spaced repetition. Cards you have marked come back
 * here just before you would forget them, grouped by subject, with the
 * topics you studied most recently underneath.
 */
export default function ReviewPage({
  subjectOrder,
  subjects,
  progressBySubject,
  activityTick,
  dueBySubject = {},
  onReviewDue,
  onOpenTopic,
  onOpenSubjects,
}: ReviewPageProps) {
  const stats = useMemo<SubjectStat[]>(
    () =>
      subjectOrder
        .map((id) => (subjects[id] ? subjectStat(subjects[id], progressBySubject[id]) : null))
        .filter((s): s is SubjectStat => !!s),
    [subjectOrder, subjects, progressBySubject],
  )
  const statsById = useMemo(() => Object.fromEntries(stats.map((s) => [s.id, s])), [stats])
  const recent = useMemo(() => continueItems(recentTopics(loadActivity(), 6), statsById), [statsById, activityTick])
  const due = stats
    .map((s) => ({ s, n: dueBySubject[s.id] || 0 }))
    .filter((d) => d.n > 0)
    .sort((a, b) => b.n - a.n)
  const dueTotal = due.reduce((sum, d) => sum + d.n, 0)

  return (
    <div className="page review">
      <header className="page-head">
        <div>
          <h1 className="page-title">Review</h1>
          <p className="page-sub">
            {dueTotal > 0
              ? `${dueTotal.toLocaleString()} ${dueTotal === 1 ? 'card is' : 'cards are'} due today. Reviewing them now is what makes them stick.`
              : 'Cards you mark come back here just before you would forget them.'}
          </p>
        </div>
      </header>

      {due.length > 0 ? (
        <section className="page-section" aria-label="Due today">
          <div className="section-head">
            <h2>Due today</h2>
            <span className="eyebrow">{dueTotal.toLocaleString()} cards</span>
          </div>
          <div className="panel flush">
            <ul className="rows">
              {due.map(({ s, n }, i) => (
                <li key={s.id}>
                  <button type="button" className="row" data-subj={s.id} onClick={() => onReviewDue(s.id)}>
                    <span className="subject-chip" aria-hidden="true">
                      <SubjectModel subject={s.id} size={36} />
                    </span>
                    <span className="row-text">
                      <span className="row-title">{s.name}</span>
                      <span className="row-sub">
                        {n.toLocaleString()} {n === 1 ? 'card' : 'cards'} due
                      </span>
                    </span>
                    <span className={'row-action' + (i === 0 ? ' primary' : '')}>
                      Review <IconArrowRight size={13} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        <div className="panel">
          <Empty
            title="Nothing due today"
            action={
              <button type="button" className="btn" onClick={onOpenSubjects}>
                Choose a subject
              </button>
            }
          >
            Each flashcard you mark is scheduled to return at the right moment: sooner if you&apos;re still learning it, later
            once you know it. Study a topic and your reviews will start to appear here.
          </Empty>
        </div>
      )}

      {recent.length > 0 && (
        <section className="page-section" aria-label="Recently studied">
          <div className="section-head">
            <h2>Recently studied</h2>
          </div>
          <div className="panel flush">
            <ContinueList items={recent} onOpen={onOpenTopic} />
          </div>
        </section>
      )}
    </div>
  )
}
