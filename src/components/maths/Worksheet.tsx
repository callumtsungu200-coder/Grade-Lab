import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { buildSet, topicsFor } from '../../maths'
import type { Difficulty, Question } from '../../maths'
import { BOARDS } from '../../catalogue/boards'
import type { BoardId, Tier } from '../../catalogue/types'
import { MATHS_SPECS } from '../../practice/mathsSpecs'
import type { MathsArea } from '../../practice/mathsSpecs'

const AREAS: MathsArea[] = ['number', 'algebra', 'ratio', 'geometry', 'probability', 'statistics']
const SHORT_AREA: Record<MathsArea, string> = {
  number: 'Number',
  algebra: 'Algebra',
  ratio: 'Ratio and proportion',
  geometry: 'Geometry and measures',
  probability: 'Probability',
  statistics: 'Statistics',
}
const COUNTS = [5, 10, 15, 20, 30]
type Level = Difficulty | 'rising' | 'mixed'
const LEVELS: [Level, string][] = [
  ['rising', 'Gets harder'],
  [1, 'Fluency'],
  [2, 'Standard'],
  [3, 'Stretch'],
  ['mixed', 'Mixed'],
]

export interface WorksheetProps {
  board: BoardId
  tier: Tier
  locked: boolean
  onNeedAccess: () => void
}

function newSeed(): number {
  return Math.floor(Math.random() * 900000) + 100000
}

/** Builds a printable worksheet and a separate answer sheet from generated
    questions. Every question has already been checked by the generator
    (src/maths), which recomputes each answer a second way. */
export default function Worksheet({ board, tier, locked, onNeedAccess }: WorksheetProps) {
  const topics = useMemo(() => topicsFor(tier), [tier])
  const [picked, setPicked] = useState<string[]>([])
  const [level, setLevel] = useState<Level>('rising')
  const [count, setCount] = useState(10)
  const [seed, setSeed] = useState(newSeed)
  const [printing, setPrinting] = useState<'questions' | 'answers' | null>(null)

  // A Higher-only topic cannot stay picked after switching to Foundation.
  useEffect(() => {
    setPicked((cur) => cur.filter((id) => topics.some((t) => t.id === id)))
  }, [topics])

  const topicIds = picked.length ? picked : topics.map((t) => t.id)
  const { questions, error } = useMemo((): { questions: Question[]; error: string | null } => {
    try {
      return { questions: buildSet({ topicIds, tier, difficulty: level, count, seed, formats: ['numeric', 'written'] }), error: null }
    } catch (e) {
      console.warn('worksheet generation failed', e)
      return { questions: [], error: 'This worksheet could not be built. Choose a new one, or change the topics.' }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicIds.join(','), tier, level, count, seed])

  const totalMarks = questions.reduce((n, q) => n + q.marks, 0)
  const spec = MATHS_SPECS[board]
  const heading = `${BOARDS[board].name} GCSE Mathematics (${spec.code}), ${tier === 'higher' ? 'Higher' : 'Foundation'} tier`

  useEffect(() => {
    if (!printing) return
    const done = () => setPrinting(null)
    window.addEventListener('afterprint', done)
    // Let the sheet render before the print dialog opens.
    const t = setTimeout(() => window.print(), 60)
    return () => {
      clearTimeout(t)
      window.removeEventListener('afterprint', done)
    }
  }, [printing])

  const print = (what: 'questions' | 'answers') => {
    if (locked) onNeedAccess()
    else setPrinting(what)
  }

  const toggle = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  return (
    <div className="ws">
      <div className="panel ws-controls">
        <fieldset className="ws-field">
          <legend>Topics</legend>
          <p className="ws-hint">{picked.length ? `${picked.length} chosen` : 'None chosen, so every topic for this tier is used.'}</p>
          {AREAS.map((area) => {
            const list = topics.filter((t) => t.area === area)
            if (!list.length) return null
            return (
              <div key={area} className="ws-area">
                <span className="ws-area-name">{SHORT_AREA[area]}</span>
                <div className="chips">
                  {list.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={'chip' + (picked.includes(t.id) ? ' active' : '')}
                      aria-pressed={picked.includes(t.id)}
                      onClick={() => toggle(t.id)}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </fieldset>
        <fieldset className="ws-field">
          <legend>Difficulty</legend>
          <div className="chips">
            {LEVELS.map(([v, label]) => (
              <button key={label} type="button" className={'chip' + (level === v ? ' active' : '')} aria-pressed={level === v} onClick={() => setLevel(v)}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="ws-field">
          <legend>Number of questions</legend>
          <div className="chips">
            {COUNTS.map((n) => (
              <button key={n} type="button" className={'chip' + (count === n ? ' active' : '')} aria-pressed={count === n} onClick={() => setCount(n)}>
                {n}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="ws-actions">
          <button type="button" className="btn primary" onClick={() => print('questions')} disabled={!questions.length}>
            Print worksheet
          </button>
          <button type="button" className="btn" onClick={() => print('answers')} disabled={!questions.length}>
            Print answer sheet
          </button>
          <button type="button" className="btn ghost" onClick={() => setSeed(newSeed())}>
            New questions
          </button>
        </div>
        {locked && <p className="ws-hint">Printing is part of full access. You can still read the preview below.</p>}
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {questions.length > 0 && (
        <section className="ws-preview" aria-labelledby="ws-preview-title">
          <div className="section-head">
            <h2 id="ws-preview-title">Preview</h2>
            <span className="ws-hint">
              {questions.length} questions, {totalMarks} marks, worksheet {seed}
            </span>
          </div>
          <Sheet heading={heading} seed={seed} questions={questions} totalMarks={totalMarks} mode="questions" preview />
        </section>
      )}

      {printing &&
        createPortal(
          <div className="ws-print-root">
            <Sheet heading={heading} seed={seed} questions={questions} totalMarks={totalMarks} mode={printing} />
          </div>,
          document.body,
        )}
    </div>
  )
}

interface SheetProps {
  heading: string
  seed: number
  questions: Question[]
  totalMarks: number
  mode: 'questions' | 'answers'
  preview?: boolean
}

function Sheet({ heading, seed, questions, totalMarks, mode, preview = false }: SheetProps) {
  return (
    <article className={'sheet' + (preview ? ' is-preview' : '')}>
      <header className="sheet-head">
        {preview ? <h3 className="sheet-title">Practice worksheet</h3> : <h1 className="sheet-title">{mode === 'answers' ? 'Answer sheet' : 'Practice worksheet'}</h1>}
        <p>{heading}</p>
        <p>
          Worksheet {seed}, {questions.length} questions, {totalMarks} marks. Generated by Grade Lab for practice. These are not exam
          board questions.
        </p>
        {mode === 'questions' && !preview && <p className="sheet-name">Name: ______________________ Date: ____________</p>}
      </header>
      <ol className="sheet-list">
        {questions.map((q) => (
          <li key={q.id} className="sheet-q">
            <p className="sheet-prompt">
              {q.prompt}
              <span className="sheet-marks">
                [{q.marks} {q.marks === 1 ? 'mark' : 'marks'}]
              </span>
            </p>
            {mode === 'questions' ? (
              !preview && <div className="sheet-space" style={{ height: `${Math.min(5, q.marks + 1) * 14}mm` }} aria-hidden="true" />
            ) : (
              <div className="sheet-answer">
                <p>
                  <strong>Answer: {q.answer}</strong>
                </p>
                <ol>
                  {q.solution.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
            )}
          </li>
        ))}
      </ol>
    </article>
  )
}
