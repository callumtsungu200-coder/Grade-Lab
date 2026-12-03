import { useMemo } from 'react'
import { SubjectModel } from '../models'
import type { Subject } from './Sidebar'
import { subjectStat, type SubjectStat } from '../mastery'
import { Stagger, StaggerItem } from '../ui/motion'
import { Meter } from '../ui/progress'

type Status = 'known' | 'learning'

export interface SubjectsPageProps {
  subjectOrder: string[]
  subjects: Record<string, Subject>
  progressBySubject: Record<string, Record<string, Status>>
  dueBySubject?: Record<string, number>
  onOpenSubject: (id: string) => void
}

/** Every subject as a card: specification, topics completed and mastery. */
export default function SubjectsPage({ subjectOrder, subjects, progressBySubject, dueBySubject = {}, onOpenSubject }: SubjectsPageProps) {
  const stats = useMemo<SubjectStat[]>(
    () =>
      subjectOrder
        .map((id) => (subjects[id] ? subjectStat(subjects[id], progressBySubject[id]) : null))
        .filter((s): s is SubjectStat => !!s),
    [subjectOrder, subjects, progressBySubject],
  )

  return (
    <div className="page subjects-page">
      <header className="page-head">
        <div>
          <h1 className="page-title">Subjects</h1>
          <p className="page-sub">{stats.length} subjects, each matched to its exam board&apos;s specification.</p>
        </div>
      </header>

      <Stagger as="ul" className="subject-grid" gap={0.03}>
        {stats.map((s) => {
          const due = dueBySubject[s.id] || 0
          return (
            <StaggerItem as="li" key={s.id}>
              <button type="button" className="subject-card" data-subj={s.id} onClick={() => onOpenSubject(s.id)}>
                <span className="subject-card-top">
                  <span className="subject-chip lg" aria-hidden="true">
                    <SubjectModel subject={s.id} size={56} />
                  </span>
                  {due > 0 && <span className="due-pill">{due.toLocaleString()} due</span>}
                </span>
                <span className="subject-card-name">{s.name}</span>
                <span className="subject-card-spec">
                  {s.spec} · {s.topics.length} topics
                </span>
                <Meter known={s.known} learning={s.learning} total={s.total} />
                <span className="subject-card-foot">
                  <span>
                    {s.known.toLocaleString()} of {s.total.toLocaleString()} cards known
                  </span>
                  <b>{s.pct}%</b>
                </span>
              </button>
            </StaggerItem>
          )
        })}
      </Stagger>
    </div>
  )
}
