import { SubjectModel } from '../models'
import { IconArrowRight } from './icons'
import { relTime, type RecentTopic } from '../activity'
import type { SubjectStat } from '../mastery'
import { Meter } from '../ui/progress'

export interface ContinueItem {
  subjectId: string
  subjectName: string
  board: string
  topicCode: string
  topicName: string
  pct: number
  known: number
  learning: number
  total: number
  at: number
}

/** Join recently studied topics to their current progress. Topics that no
    longer exist (e.g. a deleted custom deck) are dropped. */
export function continueItems(recent: RecentTopic[], stats: Record<string, SubjectStat>): ContinueItem[] {
  const out: ContinueItem[] = []
  recent.forEach((r) => {
    const s = stats[r.subject]
    const t = s?.topics.find((x) => x.code === r.topic)
    if (!s || !t) return
    out.push({
      subjectId: s.id,
      subjectName: s.name,
      board: s.board,
      topicCode: t.code,
      topicName: t.name,
      pct: t.pct,
      known: t.known,
      learning: t.learning,
      total: t.total,
      at: r.at,
    })
  })
  return out
}

/** Recently studied topics, each a shortcut straight back into its flashcards. */
export default function ContinueList({ items, onOpen }: { items: ContinueItem[]; onOpen: (subjectId: string, topicCode: string) => void }) {
  return (
    <ul className="rows">
      {items.map((it) => (
        <li key={`${it.subjectId}|${it.topicCode}`}>
          <button type="button" className="row" data-subj={it.subjectId} onClick={() => onOpen(it.subjectId, it.topicCode)}>
            <span className="subject-chip" aria-hidden="true">
              <SubjectModel subject={it.subjectId} size={36} />
            </span>
            <span className="row-text">
              <span className="row-title">{it.topicName}</span>
              <span className="row-sub">
                {it.subjectName} · {relTime(it.at)}
              </span>
            </span>
            <Meter known={it.known} learning={it.learning} total={it.total} className="row-meter" />
            <span className="row-end">{it.pct}%</span>
            <IconArrowRight size={14} className="row-arrow" />
          </button>
        </li>
      ))}
    </ul>
  )
}
