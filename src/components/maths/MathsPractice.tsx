import { useCallback, useMemo, useState } from 'react'
import { buildSet, getTopic, topicsFor } from '../../maths'
import type { Difficulty, Format, Question } from '../../maths'
import { BOARDS, BOARD_IDS } from '../../catalogue/boards'
import type { BoardId, StudyChoice, Tier } from '../../catalogue/types'
import { LINK_KIND_LABEL, MATHS_SPECS, OBJECTIVES, WORKSHEET_SITES, linksFor } from '../../practice/mathsSpecs'
import type { MathsArea } from '../../practice/mathsSpecs'
import { accuracy, recommend, topicState } from '../../practice/progress'
import type { Answered } from '../../practice/progress'
import { usePractice } from '../../practice/usePractice'
import QuizRunner from './QuizRunner'
import Worksheet from './Worksheet'

const AREAS: MathsArea[] = ['number', 'algebra', 'ratio', 'geometry', 'probability', 'statistics']
type Tab = 'practise' | 'worksheet' | 'papers' | 'exam'
const TABS: [Tab, string][] = [
  ['practise', 'Practise'],
  ['worksheet', 'Worksheet generator'],
  ['papers', 'Papers and worksheets'],
  ['exam', 'Your exam'],
]
type Level = Difficulty | 'rising'
const LEVELS: [Level, string][] = [
  ['rising', 'Gets harder'],
  [1, 'Fluency'],
  [2, 'Standard'],
  [3, 'Stretch'],
]
type Kind = 'mixed' | Format
const KINDS: [Kind, string][] = [
  ['mixed', 'Mixed'],
  ['choice', 'Multiple choice'],
  ['numeric', 'Typed answer'],
  ['written', 'Written solution'],
]
const STATE_LABEL = { new: 'Not tried', started: 'Started', practise: 'Keep practising', secure: 'Secure' } as const
const STATE_TAG = { new: '', started: '', practise: ' is-warn', secure: ' is-known' } as const
/** Guests and accounts whose trial has ended can try a short set. */
const SAMPLE_COUNT = 3

export interface MathsPracticeProps {
  /** The student's Maths choice from their subjects, if they have made one. */
  choice?: StudyChoice
  userId: string | null
  /** Full access (subscribed or on trial). */
  canUse: boolean
  onNeedAccess: () => void
  onOpenSettings: () => void
  /** A finished set: questions answered and how many were right. */
  onLog: (answered: number, correct: number) => void
}

interface Running {
  title: string
  questions: Question[]
  seconds: number | null
}

/** Maths practice for the student's own board and tier: generated questions
    by topic with worked solutions, printable worksheets, links to the
    board's own papers, and how the exam is set out. */
export default function MathsPractice({ choice, userId, canUse, onNeedAccess, onOpenSettings, onLog }: MathsPracticeProps) {
  const chosenBoard = choice && (BOARD_IDS as string[]).includes(choice.board) ? (choice.board as BoardId) : null
  const [boardPick, setBoardPick] = useState<BoardId>('edexcel')
  const [tierPick, setTierPick] = useState<Tier>('foundation')
  const board = chosenBoard ?? boardPick
  const tier = choice?.tier ?? tierPick
  const spec = MATHS_SPECS[board]

  const [tab, setTab] = useState<Tab>('practise')
  const [level, setLevel] = useState<Level>('rising')
  const [kind, setKind] = useState<Kind>('mixed')
  const [count, setCount] = useState(10)
  const [timed, setTimed] = useState(false)
  const [running, setRunning] = useState<Running | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { store, record } = usePractice(userId)

  const topics = useMemo(() => topicsFor(tier), [tier])
  const topicIds = useMemo(() => topics.map((t) => t.id), [topics])
  const next = useMemo(() => recommend(store, topicIds, 3), [store, topicIds])
  const answeredTotal = topicIds.reduce((n, id) => n + (store.topics[id]?.n ?? 0), 0)
  const secure = topicIds.filter((id) => topicState(store.topics[id]) === 'secure').length

  const start = (title: string, ids: string[]) => {
    const n = canUse ? count : SAMPLE_COUNT
    try {
      const questions = buildSet({
        topicIds: ids,
        tier,
        difficulty: level,
        count: n,
        seed: Math.floor(Math.random() * 1e9),
        formats: kind === 'mixed' ? ['choice', 'numeric', 'written'] : [kind],
      })
      if (!questions.length) throw new Error('empty set')
      const marks = questions.reduce((m, q) => m + q.marks, 0)
      // Exam pace: each paper allows a little over a minute a mark.
      setRunning({ title, questions, seconds: timed ? Math.max(60, Math.round((marks * spec.minutes * 60) / spec.marks)) : null })
      setError(null)
      window.scrollTo({ top: 0 })
    } catch (e) {
      console.warn('maths set failed', e)
      setError('That set could not be built. Try a different question type or difficulty.')
    }
  }

  const finish = useCallback(
    (answers: Answered[]) => {
      record(answers)
      if (answers.length) onLog(answers.length, answers.filter((a) => a.correct).length)
    },
    [record, onLog],
  )

  if (running) {
    return (
      <div className="maths">
        <QuizRunner
          key={running.questions[0]?.id}
          title={`${BOARDS[board].short} ${tier === 'higher' ? 'Higher' : 'Foundation'}`}
          questions={running.questions}
          seconds={running.seconds}
          onFinish={finish}
          onExit={() => setRunning(null)}
        />
      </div>
    )
  }

  return (
    <div className="maths">
      <header className="page-head">
        <div>
          <h1 className="page-title">Maths practice</h1>
          <p className="page-sub">
            {BOARDS[board].name} GCSE Mathematics ({spec.code}), {tier === 'higher' ? 'Higher' : 'Foundation'} tier.
          </p>
        </div>
      </header>

      <div className="panel maths-setup">
        {chosenBoard ? (
          <p className="maths-setup-text">
            Board from your subjects: {BOARDS[board].name}.{' '}
            <button type="button" className="text-link" onClick={onOpenSettings}>
              Change in Settings
            </button>
          </p>
        ) : (
          <div className="maths-setup-row">
            <span className="maths-setup-label" id="maths-board">Exam board</span>
            <div className="seg" role="radiogroup" aria-labelledby="maths-board">
              {BOARD_IDS.map((b) => (
                <button key={b} type="button" role="radio" aria-checked={board === b} className={'seg-item' + (board === b ? ' active' : '')} onClick={() => setBoardPick(b)}>
                  {BOARDS[b].short}
                </button>
              ))}
            </div>
            <button type="button" className="text-link" onClick={onOpenSettings}>
              Save your board in Settings
            </button>
          </div>
        )}
        {!choice?.tier && (
          <div className="maths-setup-row">
            <span className="maths-setup-label" id="maths-tier">Tier</span>
            <div className="seg" role="radiogroup" aria-labelledby="maths-tier">
              {(['foundation', 'higher'] as Tier[]).map((t) => (
                <button key={t} type="button" role="radio" aria-checked={tier === t} className={'seg-item' + (tier === t ? ' active' : '')} onClick={() => setTierPick(t)}>
                  {t === 'higher' ? 'Higher' : 'Foundation'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <nav className="tabs maths-tabs" aria-label="Maths practice sections">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" className={'tab' + (tab === id ? ' active' : '')} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <span>{label}</span>
            {tab === id && <span className="tab-line" />}
          </button>
        ))}
      </nav>

      {tab === 'practise' && (
        <div className="page">
          <p className="maths-note">
            <span className="tag">Generated practice</span> Questions here are made by Grade Lab and each answer is checked two ways before
            you see it. They follow the GCSE content but are not written or endorsed by {BOARDS[board].name}. For real exam questions, see
            Papers and worksheets.
          </p>

          <section className="panel maths-options" aria-label="Set options">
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
              <legend>Question type</legend>
              <div className="chips">
                {KINDS.map(([v, label]) => (
                  <button key={v} type="button" className={'chip' + (kind === v ? ' active' : '')} aria-pressed={kind === v} onClick={() => setKind(v)}>
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="ws-field">
              <legend>Questions</legend>
              <div className="chips">
                {[5, 10, 15, 20].map((n) => (
                  <button key={n} type="button" className={'chip' + (count === n ? ' active' : '')} aria-pressed={count === n} disabled={!canUse} onClick={() => setCount(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="check">
              <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
              Timed, at exam pace ({spec.marks} marks in {spec.minutes} minutes)
            </label>
            {!canUse && (
              <p className="ws-hint">
                You can try sets of {SAMPLE_COUNT} questions.{' '}
                <button type="button" className="text-link" onClick={onNeedAccess}>
                  Get full access
                </button>{' '}
                for longer sets and printing.
              </p>
            )}
            <div className="ws-actions">
              <button type="button" className="btn primary" onClick={() => start('Mixed topics', topicIds)}>
                Start a mixed-topic set
              </button>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </section>

          <section className="page-section" aria-labelledby="maths-next">
            <div className="section-head">
              <h2 id="maths-next">Practise next</h2>
              <span className="ws-hint">
                {answeredTotal} answered, {secure} of {topics.length} topics secure
              </span>
            </div>
            <ul className="rows panel flush">
              {next.map((r) => {
                const t = getTopic(r.topicId)
                if (!t) return null
                return (
                  <li key={r.topicId} className="maths-row">
                    <div className="maths-row-text">
                      <span className="maths-row-name">{t.name}</span>
                      <span className="maths-row-detail">{r.reason}</span>
                    </div>
                    <button type="button" className="btn" onClick={() => start(t.name, [t.id])} aria-label={`Practise ${t.name}`}>
                      Practise
                    </button>
                  </li>
                )
              })}
              {next.length === 0 && (
                <li className="maths-row">
                  <span className="maths-row-detail">Every topic for this tier is secure. Try a mixed set at Stretch difficulty.</span>
                </li>
              )}
            </ul>
          </section>

          {AREAS.map((area) => {
            const list = topics.filter((t) => t.area === area)
            if (!list.length) return null
            return (
              <section key={area} className="page-section" aria-labelledby={`maths-${area}`}>
                <div className="section-head">
                  <h2 id={`maths-${area}`}>{spec.areaName[area]}</h2>
                </div>
                <ul className="rows panel flush">
                  {list.map((t) => {
                    const r = store.topics[t.id]
                    const st = topicState(r)
                    const pct = accuracy(r)
                    return (
                      <li key={t.id} className="maths-row">
                        <div className="maths-row-text">
                          <span className="maths-row-name">
                            {t.name}
                            {t.tier === 'higher' && <span className="tag">Higher only</span>}
                          </span>
                          <span className="maths-row-detail">{t.summary}</span>
                        </div>
                        <span className={'tag' + STATE_TAG[st]}>
                          {STATE_LABEL[st]}
                          {pct !== null && r ? `, ${r.c} of ${r.n} right` : ''}
                        </span>
                        <button type="button" className="btn" onClick={() => start(t.name, [t.id])} aria-label={`Practise ${t.name}`}>
                          Practise
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      {tab === 'worksheet' && <Worksheet board={board} tier={tier} locked={!canUse} onNeedAccess={onNeedAccess} />}

      {tab === 'papers' && (
        <div className="page">
          <section className="page-section" aria-labelledby="maths-official">
            <div className="section-head">
              <h2 id="maths-official">From {BOARDS[board].name}</h2>
              <span className="tag is-known">Official</span>
            </div>
            <p className="maths-note">
              These open on {BOARDS[board].name}’s own website in a new tab. {BOARDS[board].name} does not allow its papers to be copied to or
              shown inside another site, so Grade Lab links to them instead. The newest papers are kept for teachers until the board
              releases them.
            </p>
            <ul className="rows panel flush">
              {linksFor(board, tier).map((l) => (
                <li key={l.url} className="maths-row">
                  <div className="maths-row-text">
                    <span className="maths-row-name">{l.title}</span>
                    <span className="maths-row-detail">
                      {LINK_KIND_LABEL[l.kind]}
                      {l.tier ? `, ${l.tier === 'higher' ? 'Higher' : 'Foundation'} tier` : ''}
                    </span>
                  </div>
                  <a className="btn" href={l.url} target="_blank" rel="noopener noreferrer">
                    Open original
                    <span className="sr-only">: {l.title} (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="page-section" aria-labelledby="maths-sites">
            <div className="section-head">
              <h2 id="maths-sites">Free worksheet sites</h2>
              <span className="tag">Not exam board material</span>
            </div>
            <p className="maths-note">
              Independent sites with free GCSE Maths worksheets. Their terms allow linking but not copying or embedding, so these are links
              too. They are not matched to one board.
            </p>
            <ul className="rows panel flush">
              {WORKSHEET_SITES.map((s) => (
                <li key={s.url} className="maths-row">
                  <div className="maths-row-text">
                    <span className="maths-row-name">{s.name}</span>
                    <span className="maths-row-detail">{s.what}</span>
                  </div>
                  <a className="btn" href={s.url} target="_blank" rel="noopener noreferrer">
                    Open site
                    <span className="sr-only">: {s.name} (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {tab === 'exam' && (
        <div className="page">
          <p className="maths-note">
            <span className="tag is-known">Official</span> Taken from the {BOARDS[board].name} {spec.code} specification, checked on 5 December
            2026.{' '}
            <a className="text-link" href={spec.links.find((l) => l.kind === 'specification')?.url} target="_blank" rel="noopener noreferrer">
              Read the specification
            </a>
          </p>
          <section className="page-section" aria-labelledby="maths-papers">
            <div className="section-head">
              <h2 id="maths-papers">{tier === 'higher' ? 'Higher' : 'Foundation'} tier papers</h2>
              <span className="ws-hint">Grades {spec.grades[tier]}</span>
            </div>
            <ul className="rows panel flush">
              {spec.papers[tier].map((p) => (
                <li key={p.name} className="maths-row">
                  <div className="maths-row-text">
                    <span className="maths-row-name">{p.name}</span>
                    <span className="maths-row-detail">
                      {spec.minutes / 60} hours, {spec.marks} marks, one third of the GCSE
                    </span>
                  </div>
                  <span className="tag">{p.calculator ? 'Calculator' : 'Non-calculator'}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="page-section" aria-labelledby="maths-content">
            <div className="section-head">
              <h2 id="maths-content">Content</h2>
            </div>
            <p className="maths-note">{spec.references}</p>
            {spec.weighting.length > 0 && (
              <div className="panel flush maths-table-wrap">
                <table className="maths-table">
                  <caption className="sr-only">Share of marks by content area</caption>
                  <thead>
                    <tr>
                      <th scope="col">Area</th>
                      <th scope="col">Foundation</th>
                      <th scope="col">Higher</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spec.weighting.map((w) => (
                      <tr key={w.area}>
                        <th scope="row">{w.area}</th>
                        <td>{w.foundation}</td>
                        <td>{w.higher}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {spec.weightingNote && <p className="ws-hint">{spec.weightingNote}</p>}
          </section>

          <section className="page-section" aria-labelledby="maths-aos">
            <div className="section-head">
              <h2 id="maths-aos">Assessment objectives</h2>
            </div>
            <ul className="rows panel flush">
              {OBJECTIVES.map((o, i) => (
                <li key={o} className="maths-row">
                  <span className="maths-row-name">{o}</span>
                  <span className="tag">{spec.objectives[tier][i]}%</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="page-section" aria-labelledby="maths-formulae">
            <div className="section-head">
              <h2 id="maths-formulae">Formulae sheet</h2>
            </div>
            <p className="maths-note">{spec.formulae}</p>
          </section>
        </div>
      )}
    </div>
  )
}
