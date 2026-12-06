import { useEffect, useMemo, useRef, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { Ring, Track } from "../ui/progress"
import { AnimatedNumber } from "../ui/motion"
import Confetti from "../ui/Confetti"
import { IconCheck, IconClose, IconSoundOff, IconSoundOn, IconZap } from "./icons"
import { buildQuiz, loadSeen, markSeen, clearSeen } from "../quiz.js"
import { buildRound, isTypedCorrect } from "../rounds"
import { quizReward } from "../gamification.js"
import { sounds, haptic, isSoundOn, setSoundOn, unlockAudio } from "../sounds"

const LENGTHS = [5, 10, 20, 30]
const MODES = [
  ["mixed", "Mixed"],
  ["mc", "Multiple choice"],
]

export default function QuizView({ subject, cards, onComplete, onGate }) {
  // phases: 'setup' | 'run' | 'results'
  const [phase, setPhase] = useState("setup")
  const [scope, setScope] = useState("all") // 'all' or a group name
  const [mode, setMode] = useState("mixed") // 'mixed' question types | 'mc' only
  const [length, setLength] = useState(10)
  const [excludeSeen, setExcludeSeen] = useState(false)
  const [questions, setQuestions] = useState([])
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState([]) // { id, chosen, correct, isRight }
  const [picked, setPicked] = useState(null) // current selection (locks the question)
  const [typed, setTyped] = useState("") // "type the answer" input
  const [matchSel, setMatchSel] = useState(null) // match: selected question id
  const [matchDone, setMatchDone] = useState([]) // match: ids of matched pairs
  const [matchWrong, setMatchWrong] = useState(0) // match: wrong tries so far
  const [matchMiss, setMatchMiss] = useState(null) // match: last wrong answer tapped
  const [soundOn, setSound] = useState(isSoundOn)

  const toggleSound = () => {
    const next = !soundOn
    setSound(next)
    setSoundOn(next)
    if (next) {
      unlockAudio()
      sounds.tap()
    }
  }

  // Map subtopic codes → section (group) so the user can scope by section.
  const groups = useMemo(() => {
    const g = []
    const codeToGroup = {}
    subject.topics.forEach((t) => {
      const grp = t.group || subject.name
      codeToGroup[t.code] = grp
      if (!g.includes(grp)) g.push(grp)
    })
    return { list: g, codeToGroup }
  }, [subject])

  const poolForScope = useMemo(() => {
    if (scope === "all") return cards
    return cards.filter((c) => (groups.codeToGroup[c.code] || subject.name) === scope)
  }, [scope, cards, groups, subject])

  const seenCount = useMemo(() => {
    const seen = loadSeen(subject.id)
    return poolForScope.filter((c) => seen.has(c.id)).length
  }, [poolForScope, subject.id, phase])

  // Clear the per-question state before showing a question.
  const resetQuestion = () => {
    setPicked(null)
    setTyped("")
    setMatchSel(null)
    setMatchDone([])
    setMatchWrong(0)
    setMatchMiss(null)
  }

  const start = () => {
    const seen = excludeSeen ? loadSeen(subject.id) : null
    const qs =
      mode === "mixed"
        ? buildRound(poolForScope, length, { excludeIds: seen })
        : buildQuiz(poolForScope, length, { excludeIds: seen }).map((q) => ({ ...q, type: "mc", cardIds: [q.id] }))
    if (!qs.length) return
    const proceed = () => {
      unlockAudio()
      sounds.tap()
      setQuestions(qs)
      setAnswers([])
      setIndex(0)
      resetQuestion()
      setPhase("run")
    }
    // Free plan: a quiz section is one "set"; "All topics" needs full access.
    if (onGate) {
      onGate(
        {
          key: `quiz:${subject.id}:${scope}`,
          label: scope === "all" ? `${subject.name}, all topics` : scope,
          kind: "quiz",
          premiumOnly: scope === "all",
        },
        proceed,
      )
    } else proceed()
  }

  const retry = () => {
    sounds.tap()
    setAnswers([])
    setIndex(0)
    resetQuestion()
    setPhase("run")
  }

  // Record the answer to the current question and lock it.
  // `correct` is the text shown as the right answer in the review (null: none).
  const answer = (chosen, isRight, correct) => {
    if (picked !== null) return
    const q = questions[index]
    setPicked(chosen)
    // What the review shows as the question. True-or-false needs the claim
    // that was on screen, or "You said: False" means nothing afterwards.
    const asked =
      q.type === "match"
        ? "Match each question to its answer"
        : q.type === "tf"
          ? `${q.q} True or false: “${q.shown}”`
          : q.q
    setAnswers((a) => [...a, { id: q.id, chosen, correct, isRight, q: asked }])
    if (isRight) sounds.correct()
    else {
      sounds.wrong()
      haptic(30)
    }
  }

  const choose = (option) => {
    const q = questions[index]
    answer(option, option === q.correct, q.correct)
  }

  const chooseTf = (saysTrue) => {
    const q = questions[index]
    answer(saysTrue ? "True" : "False", saysTrue === q.isTrue, q.isTrue ? "True" : `False. ${q.correct}`)
  }

  const submitTyped = (e) => {
    e.preventDefault()
    if (!typed.trim()) return
    const q = questions[index]
    answer(typed.trim(), isTypedCorrect(typed, q.correct), q.correct)
  }

  const pickMatchAnswer = (questionId, ans) => {
    if (picked !== null || !questionId) return
    const q = questions[index]
    const pair = q.pairs.find((p) => p.id === questionId)
    if (pair.a !== ans) {
      setMatchWrong((n) => n + 1)
      setMatchMiss(ans)
      sounds.wrong()
      haptic(30)
      return
    }
    const done = [...matchDone, pair.id]
    setMatchDone(done)
    setMatchSel(null)
    setMatchMiss(null)
    if (done.length < q.pairs.length) sounds.tap()
    else if (matchWrong === 0) answer("All matched first time", true, null)
    else answer(`Matched with ${matchWrong} wrong ${matchWrong === 1 ? "try" : "tries"}`, false, null)
  }

  const next = () => {
    if (index + 1 >= questions.length) {
      markSeen(subject.id, questions.flatMap((q) => q.cardIds))
      const correct = answers.filter((a) => a.isRight).length
      if (onComplete) onComplete(correct, answers.length)
      setPhase("results")
    } else {
      // Not a functional update: the outgoing card's Next button stays
      // clickable while it animates out, and a second click must not skip.
      setIndex(index + 1)
      resetQuestion()
    }
  }

  // Keyboard: 1–4 / A–D pick an option (T / F for true or false), Enter or →
  // moves on. Typed answers submit through their form.
  useEffect(() => {
    if (phase !== "run") return
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // Typing in a field (the answer box, the command palette) is not a shortcut.
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
      const q = questions[index]
      if (!q) return
      if (picked === null) {
        if (q.type === "mc") {
          let i = -1
          if (/^[1-4]$/.test(e.key)) i = Number(e.key) - 1
          else if (/^[a-dA-D]$/.test(e.key)) i = e.key.toUpperCase().charCodeAt(0) - 65
          if (i >= 0 && i < q.options.length) {
            e.preventDefault()
            choose(q.options[i])
          }
        } else if (q.type === "tf" && /^[tTfF]$/.test(e.key)) {
          e.preventDefault()
          chooseTf(e.key.toLowerCase() === "t")
        }
      } else if (e.key === "Enter" || e.key === "ArrowRight") {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  // Results fanfare — once, when the results screen appears.
  const score = answers.filter((a) => a.isRight).length
  const total = answers.length
  const pct = total ? Math.round((score / total) * 100) : 0
  const playedRef = useRef(false)
  useEffect(() => {
    if (phase !== "results") {
      playedRef.current = false
      return
    }
    if (playedRef.current) return
    playedRef.current = true
    if (total > 0 && score === total) sounds.perfect()
    else sounds.complete()
  }, [phase, score, total])

  const soundButton = (
    <button
      type="button"
      className="icon-btn quiz-sound"
      onClick={toggleSound}
      aria-pressed={soundOn}
      aria-label={soundOn ? "Sound is on. Turn it off" : "Sound is off. Turn it on"}
      title={soundOn ? "Sound on" : "Sound off"}
    >
      {soundOn ? <IconSoundOn size={17} /> : <IconSoundOff size={17} />}
    </button>
  )

  // ---------------- SETUP ----------------
  if (phase === "setup") {
    const available = poolForScope.length
    return (
      <div className="quiz" data-subj={subject.id}>
        <div className="page-head">
          <div>
            <h2 className="page-title">Quick quiz</h2>
            <p className="page-sub">Auto-marked questions made from this subject&apos;s flashcards. Choose what to cover and go.</p>
          </div>
          {soundButton}
        </div>

        <div className="panel quiz-setup">
          <div className="quiz-field">
            <span className="eyebrow" id="quiz-topic">Topic</span>
            <div className="chips" role="group" aria-labelledby="quiz-topic">
              <button type="button" className={"chip" + (scope === "all" ? " active" : "")} aria-pressed={scope === "all"} onClick={() => setScope("all")}>
                All topics
              </button>
              {groups.list.map((g) => (
                <button type="button" key={g} className={"chip" + (scope === g ? " active" : "")} aria-pressed={scope === g} onClick={() => setScope(g)}>
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="quiz-field">
            <span className="eyebrow" id="quiz-types">Question types</span>
            <div className="seg" role="group" aria-labelledby="quiz-types">
              {MODES.map(([id, label]) => (
                <button type="button" key={id} className={"seg-item" + (mode === id ? " active" : "")} aria-pressed={mode === id} onClick={() => setMode(id)}>
                  {label}
                </button>
              ))}
            </div>
            {mode === "mixed" && (
              <p className="quiz-hint">Multiple choice, true or false, typing the answer and matching pairs.</p>
            )}
          </div>

          <div className="quiz-field">
            <span className="eyebrow" id="quiz-length">How many questions</span>
            <div className="seg" role="group" aria-labelledby="quiz-length">
              {LENGTHS.map((n) => (
                <button
                  type="button"
                  key={n}
                  className={"seg-item" + (length === n ? " active" : "")}
                  aria-pressed={length === n}
                  onClick={() => setLength(n)}
                  disabled={available < 1}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <label className="check">
            <input type="checkbox" checked={excludeSeen} onChange={(e) => setExcludeSeen(e.target.checked)} />
            <span>Skip questions I&apos;ve already answered{seenCount > 0 ? ` (${seenCount} done)` : ""}</span>
          </label>

          <div className="quiz-start">
            <button type="button" className="btn big primary" onClick={start} disabled={available < 1}>
              Start quiz
            </button>
            <p className="quiz-hint">
              {available.toLocaleString()} {available === 1 ? "question" : "questions"} to draw from.
              {seenCount > 0 && (
                <>
                  {" "}
                  <button type="button" className="text-link" onClick={() => { clearSeen(subject.id); setPhase("setup") }}>
                    Reset my answered history
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    )
  }

  // ---------------- RESULTS ----------------
  if (phase === "results") {
    const reward = quizReward(score, total)
    const msg = reward.perfect
      ? "Perfect score"
      : pct >= 80
        ? "Excellent"
        : pct >= 50
          ? "Good effort"
          : "Keep practising"
    const band = pct >= 80 ? "high" : pct >= 50 ? "mid" : "low"
    let best = 0
    let run = 0
    answers.forEach((a) => {
      run = a.isRight ? run + 1 : 0
      if (run > best) best = run
    })
    return (
      <div className="quiz" data-subj={subject.id}>
        {reward.perfect && <Confetti />}

        <div className="panel quiz-result">
          <div className="quiz-result-head">
            <Ring value={pct / 100} size={124} stroke={10} label={`${pct} percent`} className={"quiz-ring " + band}>
              <span className="quiz-ring-pct"><AnimatedNumber value={pct} />%</span>
              <span className="quiz-ring-sub">{score} / {total}</span>
            </Ring>
            <div className="quiz-result-copy">
              <p className="eyebrow">Quiz complete</p>
              <h2 className="quiz-result-title">{msg}</h2>
              <p className="quiz-result-sub">
                {score} of {total} right{best >= 3 ? `, with ${best} in a row at your best` : ""}.
                {pct < 80 && total > score ? " The ones you missed are below." : ""}
              </p>
            </div>
          </div>

          <dl className="quiz-stats">
            <div>
              <dt>Correct</dt>
              <dd className="is-right">{score}</dd>
            </div>
            <div>
              <dt>Wrong</dt>
              <dd className={total - score > 0 ? "is-wrong" : ""}>{total - score}</dd>
            </div>
            <div>
              <dt>Earned</dt>
              <dd>+{reward.xp} XP <span>+{reward.c} gems</span></dd>
            </div>
          </dl>

          <div className="quiz-result-actions">
            <button type="button" className="btn big primary" onClick={() => { sounds.tap(); setPhase("setup") }}>New quiz</button>
            <button type="button" className="btn big" onClick={retry}>Try these again</button>
          </div>
        </div>

        <section className="page-section">
          <div className="section-head">
            <h2>Your answers</h2>
          </div>
          <ul className="panel flush rows quiz-review">
            {answers.map((a, i) => (
              <li key={i} className={"quiz-review-item " + (a.isRight ? "is-right" : "is-wrong")}>
                <span className="quiz-review-mark" aria-hidden="true">
                  {a.isRight ? <IconCheck size={13} /> : <IconClose size={13} />}
                </span>
                <div className="quiz-review-text">
                  <p className="qr-q">{a.q}</p>
                  {a.isRight ? (
                    <p className="qr-a">{a.chosen}</p>
                  ) : a.correct === null ? (
                    <p className="qr-a qr-yours">{a.chosen}</p>
                  ) : (
                    <>
                      <p className="qr-a qr-yours">You said: {a.chosen}</p>
                      <p className="qr-a qr-correct">Answer: {a.correct}</p>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    )
  }

  // ---------------- RUN ----------------
  const q = questions[index]
  const scoreSoFar = answers.filter((a) => a.isRight).length
  let streak = 0
  for (let i = answers.length - 1; i >= 0 && answers[i].isRight; i--) streak++
  const answered = picked !== null
  const wasRight = answered && !!answers[index]?.isRight
  // Match: the question being matched — the tapped one, else the first left.
  const matchActive =
    q.type !== "match"
      ? null
      : matchSel && !matchDone.includes(matchSel)
        ? matchSel
        : (q.pairs.find((p) => !matchDone.includes(p.id))?.id ?? null)

  // One answer button: a key (A, B, T…), the text, and a tick or cross once marked.
  const option = (key, label, text, state, onPick) => (
    <button
      type="button"
      key={key}
      className={"quiz-option" + (state ? " " + state : "")}
      onClick={onPick}
      disabled={answered}
    >
      <span className="quiz-opt-key" aria-hidden="true">{label}</span>
      <span className="quiz-opt-text">{text}</span>
      <span className="quiz-opt-mark" aria-hidden="true">
        {state === "correct" ? <IconCheck size={16} /> : state === "incorrect" ? <IconClose size={16} /> : null}
      </span>
    </button>
  )

  return (
    <div className="quiz quiz-run" data-subj={subject.id}>
      <div className="quiz-bar">
        <span className="eyebrow">Question {index + 1} of {questions.length}</span>
        <span className="quiz-score">{scoreSoFar} right</span>
        {soundButton}
      </div>
      <Track
        marks={questions.map((_, i) => (answers[i] ? (answers[i].isRight ? "is-right" : "is-wrong") : null))}
        current={index}
        label={`${scoreSoFar} right out of ${answers.length} answered`}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          className="panel quiz-qcard"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25 }}
        >
          <div className="quiz-meta">
            {q.topicName && <span className="tag">{q.topicName}</span>}
            {streak >= 2 && (
              <span className="quiz-streak">
                <IconZap size={12} /> {streak} in a row
              </span>
            )}
          </div>
          <p className="quiz-question">{q.type === "match" ? "Match each question to its answer" : q.q}</p>

          {q.type === "mc" && (
            <div className="quiz-options">
              {q.options.map((opt, i) =>
                option(
                  i,
                  String.fromCharCode(65 + i),
                  opt,
                  !answered ? "" : opt === q.correct ? "correct" : opt === picked ? "incorrect" : "dim",
                  () => choose(opt),
                ),
              )}
            </div>
          )}

          {q.type === "tf" && (
            <>
              <div className="quiz-claim">
                <span className="eyebrow">Is this the right answer?</span>
                <p>{q.shown}</p>
              </div>
              <div className="quiz-options quiz-tf">
                {[true, false].map((value) => {
                  const label = value ? "True" : "False"
                  return option(
                    label,
                    label[0],
                    label,
                    !answered ? "" : value === q.isTrue ? "correct" : picked === label ? "incorrect" : "dim",
                    () => chooseTf(value),
                  )
                })}
              </div>
              {answered && !q.isTrue && <p className="quiz-reveal">The right answer: {q.correct}</p>}
            </>
          )}

          {q.type === "type" && (
            <>
              <form className="quiz-type" onSubmit={submitTyped}>
                <input
                  className={"input quiz-input" + (answered ? (wasRight ? " correct" : " incorrect") : "")}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  disabled={answered}
                  placeholder="Type your answer"
                  aria-label="Your answer"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  autoFocus
                />
                {!answered && (
                  <button type="submit" className="btn big primary" disabled={!typed.trim()}>
                    Check
                  </button>
                )}
              </form>
              {answered && (
                <p className={"quiz-reveal" + (wasRight ? " right" : "")}>
                  {wasRight ? "Correct" : "The right answer"}: {q.correct}
                </p>
              )}
            </>
          )}

          {q.type === "match" && (
            <div className="quiz-match">
              <div className="quiz-match-col">
                {q.pairs.map((p) => {
                  const done = matchDone.includes(p.id)
                  const cls = done ? " correct" : p.id === matchActive ? " active" : ""
                  return (
                    <button type="button" key={p.id} className={"quiz-tile" + cls} onClick={() => setMatchSel(p.id)} disabled={done}>
                      {p.q}
                    </button>
                  )
                })}
              </div>
              <div className="quiz-match-col">
                {q.answers.map((ans) => {
                  const done = q.pairs.some((p) => p.a === ans && matchDone.includes(p.id))
                  const cls = done ? " correct" : ans === matchMiss ? " incorrect" : ""
                  return (
                    <button
                      type="button"
                      key={ans}
                      className={"quiz-tile" + cls}
                      onClick={() => pickMatchAnswer(matchActive, ans)}
                      disabled={done}
                    >
                      {ans}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {answered && (
            <button type="button" className="btn big primary quiz-next" onClick={next}>
              {index + 1 >= questions.length ? "See results" : "Next question"}
            </button>
          )}
        </motion.div>
      </AnimatePresence>

      <p className="quiz-keys meta-row">
        <span>{q.type === "mc" ? "Press 1 to 4 or A to D to answer" : q.type === "tf" ? "Press T or F to answer" : q.type === "type" ? "Press Enter to check" : "Tap a question, then its answer"}</span>
        <span>Enter for the next question</span>
      </p>
    </div>
  )
}
