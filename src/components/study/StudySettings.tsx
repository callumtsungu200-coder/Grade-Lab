import { useRef, useState } from 'react'
import { BOARDS } from '../../catalogue/boards'
import { CATALOGUE } from '../../catalogue/catalogue'
import { boardsFor, chosenSubjects, removeSubject, restoreSubject, setSubject, setTier } from '../../catalogue/prefs'
import type { PrefsSync } from '../../catalogue/useStudyPrefs'
import type { StudyPrefs } from '../../catalogue/types'
import ChoiceControls from './ChoiceControls'
import SubjectPicker from './SubjectPicker'

export interface StudySettingsProps {
  prefs: StudyPrefs
  sync: PrefsSync
  signedIn: boolean
  onUpdate: (fn: (prefs: StudyPrefs, now: number) => StudyPrefs) => void
}

const SYNC_TEXT: Record<PrefsSync, string> = {
  device: 'Saved on this device. Create an account to keep your choices everywhere.',
  loading: 'Loading your saved choices.',
  synced: 'Saved to your account.',
  unavailable: 'Saved on this device. Your account copy could not be reached just now.',
}

/** Settings section: the student's subjects, each with its board, tier and
    specification, plus adding, removing and putting back. */
export default function StudySettings({ prefs, sync, signedIn, onUpdate }: StudySettingsProps) {
  const [adding, setAdding] = useState(false)
  const [toAdd, setToAdd] = useState<string[]>([])
  // Remove, Add and Put back all take their own button off the page, so
  // focus goes to the button that is always there.
  const addRef = useRef<HTMLButtonElement>(null)
  const refocus = () => addRef.current?.focus()
  const chosen = chosenSubjects(prefs)
  const previous = CATALOGUE.filter((s) => prefs.previous[s.id] && !prefs.subjects[s.id])

  const toggleAdd = (id: string) => setToAdd((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  // A subject offered by one board in one form is added at once; the rest
  // start on their first board, which the row then lets the student change.
  const confirmAdd = () => {
    onUpdate((p, now) => {
      let next = p
      for (const id of toAdd) {
        const subject = CATALOGUE.find((s) => s.id === id)
        if (!subject) continue
        const old = p.previous[id]
        next = old ? restoreSubject(next, id, now) : setSubject(next, id, subject.offerings[0].code, now)
      }
      return next
    })
    setToAdd([])
    setAdding(false)
    refocus()
  }

  return (
    <section className="set-section" aria-labelledby="set-subjects">
      <h2 className="set-title" id="set-subjects">Subjects and exam boards</h2>
      <div className="set-card">
        {chosen.length === 0 && (
          <div className="set-row">
            <div className="set-row-text">
              <span className="set-row-title">No subjects chosen yet</span>
              <span className="set-row-detail">Grade Lab is showing every subject it has. Add yours to see only those, on the right board.</span>
            </div>
          </div>
        )}
        {chosen.map(({ subject, offering, choice }) => {
          const hasContent = (offering.content ?? []).length > 0
          return (
            <div key={subject.id} className="set-row study-row">
              <div className="set-row-text">
                <span className="set-row-title">{subject.name}</span>
                <span className="set-row-detail">
                  <a className="text-link" href={offering.url} target="_blank" rel="noopener noreferrer">
                    {BOARDS[offering.board].name} {offering.code} specification<span className="sr-only"> (opens in a new tab)</span>
                  </a>
                  {offering.verified ? '' : ' (link not checked)'}
                </span>
                {!hasContent && (
                  <span className="set-row-detail">Grade Lab has no revision content written for this specification yet.</span>
                )}
                {offering.note && <span className="set-row-detail">{offering.note}</span>}
              </div>
              <div className="study-row-controls">
                <ChoiceControls
                  subject={subject}
                  code={choice.code}
                  tier={choice.tier}
                  onCode={(code) => onUpdate((p, now) => setSubject(p, subject.id, code, now))}
                  onTier={(tier) => onUpdate((p, now) => setTier(p, subject.id, tier, now))}
                />
                <button
                  type="button"
                  className="btn ghost"
                  aria-label={`Remove ${subject.name}`}
                  onClick={() => {
                    onUpdate((p, now) => removeSubject(p, subject.id, now))
                    refocus()
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          )
        })}

        <div className="set-row">
          <div className="set-row-text">
            <span className="set-row-title">Add a subject</span>
            <span className="set-row-detail">
              Changing a board changes the topics, questions and papers you see. Progress you have already made is kept.
            </span>
          </div>
          <div className="set-row-control">
            <button type="button" className="btn" ref={addRef} aria-expanded={adding} onClick={() => setAdding((a) => !a)}>
              {adding ? 'Close' : 'Add subjects'}
            </button>
          </div>
        </div>
        {adding && (
          <div className="study-add">
            <SubjectPicker selected={toAdd} onToggle={toggleAdd} exclude={chosen.map((c) => c.subject.id)} />
            <div className="study-add-actions">
              <button type="button" className="btn primary" disabled={toAdd.length === 0} onClick={confirmAdd}>
                Add {toAdd.length || ''} {toAdd.length === 1 ? 'subject' : 'subjects'}
              </button>
              <span className="set-row-detail">New subjects start on the first board that offers them. Set the right board in the list above.</span>
            </div>
          </div>
        )}

        {previous.length > 0 && (
          <div className="set-row">
            <div className="set-row-text">
              <span className="set-row-title">Removed subjects</span>
              <span className="set-row-detail">Their progress is still saved. Put one back to carry on where you stopped.</span>
            </div>
            <div className="set-row-control">
              {previous.map((s) => (
                <button key={s.id} type="button" className="chip"
                  onClick={() => {
                    onUpdate((p, now) => restoreSubject(p, s.id, now))
                    refocus()
                  }}
                >
                  Put back {s.name}
                  <span className="sr-only">, {boardsFor(s).length ? BOARDS[prefs.previous[s.id].board].name : ''}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="study-sync" role="status">
        {SYNC_TEXT[signedIn ? sync : 'device']}
      </p>
    </section>
  )
}
