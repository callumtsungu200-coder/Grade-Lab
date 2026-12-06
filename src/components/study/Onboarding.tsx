import { useEffect, useMemo, useRef, useState } from 'react'
import { CATALOGUE } from '../../catalogue/catalogue'
import { BOARDS } from '../../catalogue/boards'
import { COMBINED_ID, SEPARATE_IDS, boardsFor, chosenSubjects, emptyPrefs, markOnboarded, removeSubject, setSubject } from '../../catalogue/prefs'
import type { StudyPrefs, Tier } from '../../catalogue/types'
import Logo from '../Logo.jsx'
import Model, { SubjectModel } from '../../models'
import Dither from '../../ui/Dither'
import PicturePicker from './PicturePicker'
import ChoiceControls from './ChoiceControls'
import SubjectPicker from './SubjectPicker'

interface Draft {
  code: string | null
  tier?: Tier
}

export interface OnboardingProps {
  /** Preferences to start from: empty for a new student, or pre-filled from earlier progress. */
  initial: StudyPrefs
  /** True when `initial` was filled in from the student's earlier progress. */
  prefilled?: boolean
  onDone: (prefs: StudyPrefs) => void
  /** The student's name, for the profile shown at the end. */
  name?: string
  /** Their profile picture: a model name, or null for their initial. */
  picture?: string | null
  onPicture?: (name: string | null) => void
}

const TIER_NAME: Record<Tier, string> = { foundation: 'Foundation', higher: 'Higher' }
/** The model on a subject's tile. Combined Science borrows a science model. */
const tileModel = (id: string): string => (id === COMBINED_ID ? 'chemistry' : id)

function draftsFrom(prefs: StudyPrefs): Record<string, Draft> {
  const out: Record<string, Draft> = {}
  for (const [id, c] of Object.entries(prefs.subjects)) out[id] = { code: c.code, tier: c.tier }
  return out
}

/** First-run questions: which subjects, then which board (and tier) for
    each. Every answer can be changed later in Settings, and the whole thing
    can be skipped. */
export default function Onboarding({ initial, prefilled = false, onDone, name = '', picture = null, onPicture }: OnboardingProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [choosing, setChoosing] = useState(false)
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() => draftsFrom(initial))
  const headingRef = useRef<HTMLHeadingElement>(null)

  // Move focus to the new heading when the step changes, so keyboard and
  // screen reader users land at the top of it.
  useEffect(() => {
    headingRef.current?.focus()
    window.scrollTo({ top: 0 })
  }, [step])

  const selected = useMemo(() => CATALOGUE.filter((s) => drafts[s.id]).map((s) => s.id), [drafts])

  const toggle = (id: string) => {
    setDrafts((cur) => {
      const next = { ...cur }
      if (next[id]) {
        delete next[id]
        return next
      }
      const subject = CATALOGUE.find((s) => s.id === id)
      if (!subject) return cur
      // Only one board offers it: nothing to ask.
      const boards = boardsFor(subject)
      next[id] = { code: boards.length === 1 && subject.offerings.length === 1 ? subject.offerings[0].code : null }
      if (id === COMBINED_ID) SEPARATE_IDS.forEach((s) => delete next[s])
      else if (SEPARATE_IDS.includes(id)) delete next[COMBINED_ID]
      return next
    })
  }

  const setDraft = (id: string, patch: Partial<Draft>) => setDrafts((cur) => ({ ...cur, [id]: { ...cur[id], ...patch } }))

  const missing = selected.filter((id) => !drafts[id].code)

  const build = (skip: boolean): StudyPrefs => {
    const now = Date.now()
    // Skipping must not save subjects guessed from past progress: the
    // student has not confirmed them.
    let prefs = skip && prefilled ? emptyPrefs() : initial
    if (!skip) {
      for (const id of Object.keys(prefs.subjects)) if (!drafts[id]?.code) prefs = removeSubject(prefs, id, now)
      for (const id of selected) {
        const d = drafts[id]
        if (d.code) prefs = setSubject(prefs, id, d.code, now, d.tier)
      }
    }
    return markOnboarded(prefs, now)
  }
  const finish = (skip: boolean) => onDone(build(skip))

  // The last step: the student's profile, made from what they just chose.
  if (step === 3) {
    const result = build(false)
    const chosen = chosenSubjects(result)
    const boards = new Set(chosen.map((c) => c.offering.board))
    const who = name && name !== 'Guest' && name !== 'You' ? name : ''
    const letter = (who || 'You').charAt(0).toUpperCase()
    return (
      <div className="onb onb-reveal">
        <div className="onb-inner">
          <div className="onb-brand">
            <Logo />
          </div>
          <p className="onb-step">Your profile is ready</p>
          <h1 className="onb-title" tabIndex={-1} ref={headingRef}>
            {who ? `This is your Grade Lab, ${who}.` : 'This is your Grade Lab.'}
          </h1>
          <p className="onb-sub">
            {chosen.length} {chosen.length === 1 ? 'subject' : 'subjects'} across {boards.size} exam {boards.size === 1 ? 'board' : 'boards'}. Everything you see from here is
            matched to these.
          </p>

          <section className="reveal-card" aria-label="Your profile">
            <div className="reveal-banner brandfill" aria-hidden="true">
              <Dither angle={90} />
            </div>
            <div className="reveal-id">
              <span className={'reveal-avatar' + (picture ? ' has-model' : '')}>{picture ? <Model name={picture} size={76} /> : letter}</span>
              <div className="reveal-who">
                <p className="reveal-name">{who || 'Your profile'}</p>
                <p className="reveal-line">
                  GCSE student, {chosen.length} {chosen.length === 1 ? 'subject' : 'subjects'}
                </p>
              </div>
              {onPicture && (
                <button type="button" className="btn" aria-expanded={choosing} onClick={() => setChoosing((c) => !c)}>
                  {choosing ? 'Done' : 'Change picture'}
                </button>
              )}
            </div>
            {choosing && onPicture && (
              <PicturePicker value={picture} initial={letter} first={chosen.flatMap((c) => c.offering.content ?? [])} onChange={onPicture} />
            )}
            <ul className="reveal-grid">
              {chosen.map(({ subject, offering, choice }, i) => (
                <li key={subject.id} className="reveal-tile" style={{ animationDelay: `${Math.min(i, 11) * 70 + 350}ms` }}>
                  <SubjectModel subject={tileModel(subject.id)} size={44} />
                  <span className="reveal-tile-name">{subject.name}</span>
                  <span className="reveal-tile-spec">
                    {BOARDS[offering.board].short} {offering.code}
                    {choice.tier ? `, ${TIER_NAME[choice.tier]}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="onb-actions">
            <button type="button" className="btn primary big" onClick={() => onDone(result)}>
              Start revising
            </button>
            <button type="button" className="btn ghost big" onClick={() => setStep(2)}>
              Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="onb">
      <div className="onb-inner">
        <div className="onb-brand">
          <Logo />
        </div>
        <p className="onb-step" aria-live="polite">
          Step {step} of 3
        </p>

        {step === 1 ? (
          <>
            <h1 className="onb-title" tabIndex={-1} ref={headingRef}>
              Which GCSE subjects do you study?
            </h1>
            <p className="onb-sub">
              {prefilled
                ? 'The subjects you have already revised here are picked for you. Add or remove any.'
                : 'Pick every subject you are taking. You can change this at any time in Settings.'}
            </p>
            <SubjectPicker selected={selected} onToggle={toggle} />
          </>
        ) : (
          <>
            <h1 className="onb-title" tabIndex={-1} ref={headingRef}>
              Which exam board do you study for each subject?
            </h1>
            <p className="onb-sub">
              Each subject has its own board, so they do not have to match. Your teacher or the front of an exam paper will tell you.
              Only boards that offer the subject are shown.
            </p>
            <ul className="onb-list">
              {CATALOGUE.filter((s) => drafts[s.id]).map((s) => {
                const d = drafts[s.id]
                return (
                  <li key={s.id} className="onb-row">
                    <span className="onb-row-name">{s.name}</span>
                    <ChoiceControls
                      subject={s}
                      code={d.code}
                      tier={d.tier}
                      onCode={(code) => setDraft(s.id, { code })}
                      onTier={(tier) => setDraft(s.id, { tier })}
                    />
                  </li>
                )
              })}
            </ul>
            {missing.length > 0 && (
              <p className="onb-note" role="status">
                {missing.length === 1 ? '1 subject has' : `${missing.length} subjects have`} no board yet. Subjects without a board are
                left off your list for now; add them later in Settings.
              </p>
            )}
          </>
        )}

        <div className="onb-actions">
          {step === 1 ? (
            <>
              <button type="button" className="btn primary big" disabled={selected.length === 0} onClick={() => setStep(2)}>
                Continue{selected.length > 0 ? ` with ${selected.length} ${selected.length === 1 ? 'subject' : 'subjects'}` : ''}
              </button>
              <button type="button" className="btn ghost big" onClick={() => finish(true)}>
                Skip for now
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn primary big"
                disabled={selected.length === missing.length}
                onClick={() => setStep(3)}
              >
                See my profile
              </button>
              <button type="button" className="btn ghost big" onClick={() => setStep(1)}>
                Back
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
