import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { SubjectModel } from '../models'
import type { ContentMode, Subject } from './Sidebar'
import { IconCards, IconExam, IconPapers, IconQuiz, IconTarget } from './icons'
import { indicatorTransition } from '../ui/motion'

/** `short` is what a phone shows, where four full labels will not fit. */
const MODES: { id: ContentMode; label: string; short: string; icon: ReactNode }[] = [
  { id: 'cards', label: 'Flashcards', short: 'Cards', icon: <IconCards size={16} /> },
  { id: 'quiz', label: 'Quizzes', short: 'Quiz', icon: <IconQuiz size={16} /> },
  { id: 'exam', label: 'Exam questions', short: 'Exam', icon: <IconExam size={16} /> },
  { id: 'papers', label: 'Past papers', short: 'Papers', icon: <IconPapers size={16} /> },
]
const MOCK_MODE = { id: 'mock' as ContentMode, label: 'PPE mock', short: 'Mock', icon: <IconTarget size={16} /> }

export interface SubjectHeaderProps {
  subject: Subject
  cardCount: number
  contentMode: ContentMode
  onChangeMode: (m: ContentMode) => void
  showMock?: boolean
  /** Maths only: opens the Maths practice page. */
  onPractice?: () => void
  /** Shown in place of the deck's own specification, e.g. for combined science. */
  specLabel?: string
}

/**
 * Top of every subject page: which subject and specification this is, and
 * tabs for the ways to study it.
 */
export default function SubjectHeader({ subject, cardCount, contentMode, onChangeMode, showMock = false, onPractice, specLabel }: SubjectHeaderProps) {
  const modes = showMock ? [...MODES, MOCK_MODE] : MODES
  const topicCount = subject.topics.length

  return (
    <header className="subj-head" data-subj={subject.id}>
      <div className="subj-id">
        <SubjectModel subject={subject.id} size={56} className="subj-model" />
        <div className="subj-id-text">
          <h1 className="subj-title">{subject.name}</h1>
          <p className="subj-meta">
            {(specLabel || subject.spec) && <span className="tag">{specLabel || subject.spec}</span>}
            <span>{topicCount} {topicCount === 1 ? 'topic' : 'topics'}</span>
            <span>{cardCount.toLocaleString()} cards</span>
          </p>
        </div>
      </div>

      <nav className="tabs" aria-label={`${subject.name} study modes`}>
        {modes.map((m) => {
          const active = contentMode === m.id
          return (
            <button
              key={m.id}
              type="button"
              className={'tab' + (active ? ' active' : '')}
              aria-label={m.label}
              aria-current={active ? 'page' : undefined}
              onClick={() => onChangeMode(m.id)}
            >
              {m.icon}
              <span className="tab-label">{m.label}</span>
              <span className="tab-short" aria-hidden="true">{m.short}</span>
              {active && <motion.span layoutId="subj-tab-line" className="tab-line" transition={indicatorTransition} />}
            </button>
          )
        })}
        {onPractice && (
          <button type="button" className="tab" aria-label="Maths practice" onClick={onPractice}>
            <IconTarget size={16} />
            <span className="tab-label">Practice</span>
            <span className="tab-short" aria-hidden="true">Practice</span>
          </button>
        )}
      </nav>
    </header>
  )
}
