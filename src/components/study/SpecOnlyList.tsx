import { BOARDS } from '../../catalogue/boards'
import type { ChosenSubject } from '../../catalogue/prefs'

export interface SpecOnlyListProps {
  items: ChosenSubject[]
  /** Opens Maths practice, which works for every board. */
  onOpenMaths?: () => void
  onOpenSettings: () => void
}

/** Subjects the student has chosen on a board Grade Lab has no deck for.
    It says so plainly and points to the board's own specification, instead
    of showing another board's content under the wrong name. */
export default function SpecOnlyList({ items, onOpenMaths, onOpenSettings }: SpecOnlyListProps) {
  if (!items.length) return null
  return (
    <section className="specs" aria-labelledby="specs-title">
      <div className="section-head">
        <h2 id="specs-title">On your list, not written yet</h2>
        <button type="button" className="btn ghost" onClick={onOpenSettings}>
          Change subjects
        </button>
      </div>
      <p className="page-sub" style={{ marginBottom: 'var(--space-3)' }}>
        Grade Lab has no flashcards or questions for these specifications yet. Content written for another board is not shown in its
        place, because the topics and papers differ.
      </p>
      <ul className="specs-list">
        {items.map(({ subject, offering }) => (
          <li key={subject.id} className="specs-row">
            <div className="specs-text">
              <span className="specs-name">{subject.name}</span>
              <span className="specs-detail">
                {BOARDS[offering.board].name} {offering.code}, {offering.title}
              </span>
            </div>
            <div className="specs-actions">
              {subject.id === 'maths' && onOpenMaths && (
                <button type="button" className="btn" onClick={onOpenMaths}>
                  Maths practice
                </button>
              )}
              <a className="btn" href={offering.url} target="_blank" rel="noopener noreferrer">
                Official specification
                <span className="sr-only"> for {subject.name} (opens in a new tab)</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
