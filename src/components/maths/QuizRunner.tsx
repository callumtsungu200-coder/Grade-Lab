import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { checkAnswer, getTopic } from '../../maths'
import type { CheckReason, Question } from '../../maths'
import type { Answered } from '../../practice/progress'

export interface QuizRunnerProps {
  title: string
  questions: Question[]
  /** Seconds allowed for the whole set, or null for untimed. */
  seconds: number | null
  onFinish: (answers: Answered[]) => void
  onExit: () => void
}

interface Result {
  correct: boolean
  /** What the student entered, for the summary. */
  given: string
  /** Marks awarded (self-marked for written questions). */
  marks: number
  /** Set when the value was right but the form asked for was not. */
  reason?: CheckReason
}

const REASON: Record<CheckReason, string> = {
  'not-simplest': 'Your answer has the right value, but it is not in its simplest form.',
  'not-a-fraction': 'Your answer has the right value, but the question asks for a fraction.',
}

function clock(s: number): string {
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

/** One generated set, a question at a time. The answer is checked, then the
    worked solution is shown before moving on. A wrong answer costs nothing:
    there are no lives and no waiting. */
export default function QuizRunner({ title, questions, seconds, onFinish, onExit }: QuizRunnerProps) {
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<(Result | undefined)[]>([])
  const [typed, setTyped] = useState('')
  const [working, setWorking] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [left, setLeft] = useState<number | null>(seconds)
  const [done, setDone] = useState(false)
  const startedAt = useRef(Date.now())
  const [tookSeconds, setTookSeconds] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const reported = useRef(false)
  const verdictRef = useRef<HTMLParagraphElement>(null)
  const selfMarkRef = useRef<HTMLFieldSetElement>(null)

  const q = questions[index]
  const result = results[index]
  const timeUp = left !== null && left <= 0

  // Counted from the clock, not from ticks, so a tab left in the background
  // does not gain time.
  useEffect(() => {
    if (seconds === null || done) return
    const deadline = startedAt.current + seconds * 1000
    const tick = () => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
    const t = setInterval(tick, 500)
    return () => clearInterval(t)
  }, [seconds, done])

  const finish = () => {
    setTookSeconds(Math.round((Date.now() - startedAt.current) / 1000))
    setDone(true)
  }

  // Time ran out: stop at once, counting only what was answered.
  useEffect(() => {
    if (timeUp && !done) finish()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeUp, done])

  const answered = useMemo(
    () =>
      questions
        .map((qq, i) => ({ qq, r: results[i] }))
        .filter((x): x is { qq: Question; r: Result } => !!x.r)
        .map(({ qq, r }) => ({ topicId: qq.topicId, difficulty: qq.difficulty, correct: r.correct })),
    [questions, results],
  )

  useEffect(() => {
    if (done && !reported.current) {
      reported.current = true
      onFinish(answered)
    }
  }, [done, answered, onFinish])

  // Leaving through the sidebar mid-set still saves what was answered.
  const latest = useRef({ answered, onFinish })
  latest.current = { answered, onFinish }
  useEffect(
    () => () => {
      const { answered: a, onFinish: report } = latest.current
      if (!reported.current && a.length) {
        reported.current = true
        report(a)
      }
    },
    [],
  )

  useEffect(() => {
    headingRef.current?.focus()
  }, [index, done])

  // The button just used disappears once an answer is stored or the mark
  // scheme is shown, so focus moves to what replaced it.
  const hasResult = !!result
  useEffect(() => {
    if (hasResult) verdictRef.current?.focus()
  }, [hasResult, index])
  useEffect(() => {
    if (revealed && !hasResult) selfMarkRef.current?.focus()
  }, [revealed, hasResult])

  const store = (r: Result) => setResults((cur) => Object.assign([...cur], { [index]: r }))

  const submitTyped = (e: FormEvent) => {
    e.preventDefault()
    if (!typed.trim() || result) return
    const res = checkAnswer(q, typed)
    // Right value in the wrong form loses the final mark, as it would in an exam.
    const marks = res.correct ? q.marks : res.reason ? q.marks - 1 : 0
    store({ correct: res.correct, given: typed.trim(), marks, reason: res.reason })
  }

  const choose = (i: number) => {
    if (result) return
    const res = checkAnswer(q, i)
    store({ correct: res.correct, given: q.options?.[i] ?? '', marks: res.correct ? q.marks : 0 })
  }

  const next = () => {
    if (index >= questions.length - 1) {
      finish()
      return
    }
    setIndex(index + 1)
    setTyped('')
    setWorking('')
    setRevealed(false)
  }

  if (done) {
    const right = answered.filter((a) => a.correct).length
    const marks = results.reduce((n, r) => n + (r?.marks ?? 0), 0)
    const outOf = questions.reduce((n, qq) => n + qq.marks, 0)
    return (
      <section className="mq" aria-labelledby="mq-done">
        <h2 className="mq-title" id="mq-done" tabIndex={-1} ref={headingRef}>
          {timeUp ? 'Time is up' : 'Set finished'}
        </h2>
        <p className="mq-score">
          {right} of {answered.length} right
          <span>
            {marks} of {outOf} marks{answered.length < questions.length ? `, ${questions.length - answered.length} not answered` : ''}
          </span>
        </p>
        <p className="page-sub">Time taken: {clock(tookSeconds)}. Your results by topic are saved under Practise.</p>
        <ol className="mq-review">
          {questions.map((qq, i) => {
            const r = results[i]
            return (
              <li key={qq.id}>
                <span className={'tag ' + (r ? (r.correct ? 'is-known' : 'is-none') : '')}>{r ? (r.correct ? 'Right' : 'Not yet') : 'Not answered'}</span>
                <span className="mq-review-q">{qq.prompt}</span>
                <span className="mq-review-a">Answer: {qq.answer}</span>
              </li>
            )
          })}
        </ol>
        <div className="mq-actions">
          <button type="button" className="btn primary" onClick={onExit}>
            Back to practice
          </button>
        </div>
      </section>
    )
  }

  const topic = getTopic(q.topicId)
  return (
    <section className="mq" aria-labelledby="mq-q">
      <div className="mq-bar">
        {/* Leaving part-way still saves what was answered, through the summary. */}
        <button type="button" className="btn ghost" onClick={() => (answered.length ? finish() : onExit())}>
          Leave set
        </button>
        <span className="mq-count">
          Question {index + 1} of {questions.length}
        </span>
        {left !== null && (
          <span className={'mq-clock' + (left <= 30 ? ' low' : '')} role="timer" aria-label={`${clock(Math.max(0, left))} left`}>
            {clock(Math.max(0, left))}
          </span>
        )}
      </div>
      <p className="mq-meta meta-row">
        <span>{title}</span>
        {topic && <span>{topic.name}</span>}
        <span>
          {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
        </span>
        <span className="tag">Generated practice question</span>
      </p>
      <h2 className="mq-prompt" id="mq-q" tabIndex={-1} ref={headingRef}>
        {q.prompt}
      </h2>

      {q.format === 'choice' && q.options && (
        <div className="mq-options" role="group" aria-label="Answers">
          {q.options.map((opt, i) => {
            const picked = result && result.given === opt
            const isRight = result && i === q.correctIndex
            return (
              <button
                key={opt}
                type="button"
                className={'mq-option' + (isRight ? ' right' : picked ? ' wrong' : '')}
                disabled={!!result}
                onClick={() => choose(i)}
              >
                {opt}
                {isRight && <span className="sr-only"> (correct answer)</span>}
                {picked && !isRight && <span className="sr-only"> (your answer)</span>}
              </button>
            )
          })}
        </div>
      )}

      {q.format === 'numeric' && (
        <form className="mq-form" onSubmit={submitTyped}>
          <label className="mq-label" htmlFor="mq-answer">
            Your answer
          </label>
          <div className="mq-inline">
            <input
              id="mq-answer"
              className="input"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={typed}
              readOnly={!!result}
              onChange={(e) => setTyped(e.target.value)}
            />
            {!result && (
              <button type="submit" className="btn primary" disabled={!typed.trim()}>
                Check
              </button>
            )}
          </div>
          <p className="mq-hint">Fractions like 3/4, decimals and negative numbers all work.</p>
        </form>
      )}

      {q.format === 'written' && !result && (
        <div className="mq-form">
          <label className="mq-label" htmlFor="mq-working">
            Your working (for you; it is not sent anywhere or marked automatically)
          </label>
          <textarea id="mq-working" className="input mq-working" rows={5} value={working} onChange={(e) => setWorking(e.target.value)} />
          {!revealed ? (
            <div className="mq-actions">
              <button type="button" className="btn primary" onClick={() => setRevealed(true)}>
                Show the mark scheme
              </button>
            </div>
          ) : (
            <fieldset className="mq-selfmark" tabIndex={-1} ref={selfMarkRef}>
              <legend className="mq-label">Mark your answer against the scheme below. How many marks did you get?</legend>
              <div className="chips">
                {Array.from({ length: q.marks + 1 }, (_, m) => (
                  <button
                    key={m}
                    type="button"
                    className="chip"
                    onClick={() => store({ correct: m === q.marks, given: `${m} of ${q.marks} marks`, marks: m })}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
        </div>
      )}

      {/* Always in the page so screen readers announce it when it fills. */}
      <p
        className={'mq-verdict' + (result && q.format !== 'written' ? (result.correct ? ' right' : ' wrong') : '')}
        role="status"
        tabIndex={-1}
        ref={verdictRef}
        hidden={!result}
      >
        {result &&
          (q.format === 'written'
            ? `You gave yourself ${result.given}.`
            : result.correct
              ? 'Correct.'
              : result.reason
                ? `${REASON[result.reason]} The answer is ${q.answer}.`
                : `Not quite. The answer is ${q.answer}.`)}
      </p>

      {(result || revealed) && (
        <div className="mq-solution">
          <h3>Worked solution</h3>
          <ol>
            {q.solution.steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
          <p className="mq-answer">Answer: {q.answer}</p>
          <p>{q.solution.explanation}</p>
          <h3>
            Marks available: {q.marks}
          </h3>
          <ul>
            {q.markScheme.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
          {q.solution.commonMistakes.length > 0 && (
            <>
              <h3>Common mistakes</h3>
              <ul>
                {q.solution.commonMistakes.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {result && (
        <div className="mq-actions">
          <button type="button" className="btn primary big" onClick={next}>
            {index >= questions.length - 1 ? 'Finish set' : 'Next question'}
          </button>
        </div>
      )}
    </section>
  )
}
