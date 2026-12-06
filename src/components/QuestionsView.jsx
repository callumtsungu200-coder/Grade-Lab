import { useEffect, useMemo, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { GRADES, questionSections, questionId } from "../questions/index.js"
import { logActivity } from "../activity"
import Empty from "./Empty"
import { Track } from "../ui/progress"
import { TRIAL_DAYS } from "../trial"

const markKey = (subjectId) => `gradelab-exam-${subjectId}-v1`

function loadMarks(subjectId) {
  try {
    return JSON.parse(localStorage.getItem(markKey(subjectId))) || {}
  } catch {
    return {}
  }
}

const RESULT = { full: "Full marks", part: "Partial", none: "Not yet" }

/* One exam question, laid out like a question on a paper: number in the
   margin, marks on the right, room to write, then the mark scheme and a
   model answer to mark yourself against. What you type is a working space
   only; it isn't saved or sent anywhere. */
function Question({ n, id, q, mark, onMark }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  return (
    <article className={"q-item" + (mark ? " is-" + mark : "")}>
      <header className="q-head">
        <span className="q-num">Q{n}</span>
        <span className="tag">Grade {q.g}</span>
        {mark && <span className={"tag q-result is-" + mark}>{RESULT[mark]}</span>}
        <span className="q-marks">
          [{q.marks} {q.marks === 1 ? "mark" : "marks"}]
        </span>
      </header>
      <p className="q-text">{q.q}</p>

      <textarea
        className="q-answer"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={Math.min(8, 2 + q.marks)}
        placeholder="Write your answer here, or on paper. It isn't saved."
        aria-label={`Your answer to question ${n}`}
      />

      {!open ? (
        <button className="btn" onClick={() => setOpen(true)}>
          Show mark scheme
        </button>
      ) : (
        <motion.div className="q-scheme" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          <div className="q-scheme-cols">
            <div>
              <h4 className="eyebrow">
                Mark scheme ({q.marks} {q.marks === 1 ? "mark" : "marks"})
              </h4>
              <ul className="q-points">
                {q.scheme.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="eyebrow">Model answer</h4>
              <p className="q-model">{q.answer}</p>
            </div>
          </div>
          <div className="q-self">
            <span className="q-self-label">How did you do?</span>
            <button className={"btn q-mark is-full" + (mark === "full" ? " on" : "")} onClick={() => onMark(id, "full")}>
              Full marks
            </button>
            <button className={"btn q-mark is-part" + (mark === "part" ? " on" : "")} onClick={() => onMark(id, "part")}>
              Partial
            </button>
            <button className={"btn q-mark is-none" + (mark === "none" ? " on" : "")} onClick={() => onMark(id, "none")}>
              Not yet
            </button>
          </div>
        </motion.div>
      )}
    </article>
  )
}

/**
 * Exam-style questions for a subject: pick a section of the specification
 * and a target grade, answer, then mark yourself against the scheme.
 */
export default function QuestionsView({ subjectId, isFree = false, guest = false, isUnlocked, onGate }) {
  const sections = useMemo(() => questionSections(subjectId), [subjectId])
  const sectionNames = useMemo(() => Object.keys(sections), [sections])
  const [section, setSection] = useState(sectionNames[0] || null)
  const [grade, setGrade] = useState(4)
  const [marks, setMarks] = useState(() => loadMarks(subjectId))

  // Reset to this subject's first section when the subject changes.
  useEffect(() => {
    setSection(sectionNames[0] || null)
    setMarks(loadMarks(subjectId))
  }, [subjectId, sectionNames])

  const setMark = (id, value) => {
    logActivity({ t: "exam", s: subjectId, n: 1, k: value === "full" ? 2 : value === "part" ? 1 : 0 })
    setMarks((m) => {
      const next = { ...m, [id]: value }
      try {
        localStorage.setItem(markKey(subjectId), JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }

  if (!section) {
    return (
      <div className="panel">
        <Empty title="Exam questions are on their way">
          This subject doesn&apos;t have exam-style questions yet. Its flashcards and quizzes are ready to use.
        </Empty>
      </div>
    )
  }

  const all = sections[section] || []
  const forGrade = all.map((q, i) => ({ q, id: questionId(section, i, q) })).filter((x) => x.q.g === grade)
  const gradeCount = (g) => all.filter((q) => q.g === g).length
  const done = forGrade.filter((x) => marks[x.id]).length
  const full = forGrade.filter((x) => marks[x.id] === "full").length
  // After the trial: each section is one "set", open only if unlocked earlier.
  const sectionLocked = isFree && typeof isUnlocked === "function" && !isUnlocked(section)

  return (
    <div className="questions">
      <div className="q-controls">
        <div className="q-control">
          <span className="eyebrow">Section</span>
          <div className="chips">
            {sectionNames.map((name) => (
              <button key={name} className={"chip" + (name === section ? " active" : "")} onClick={() => setSection(name)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="q-control">
          <span className="eyebrow">Target grade</span>
          <div className="seg" role="tablist" aria-label="Target grade">
            {GRADES.map((g) => (
              <button
                key={g}
                role="tab"
                aria-selected={g === grade}
                className={"seg-item" + (g === grade ? " active" : "")}
                onClick={() => setGrade(g)}
                title={`${gradeCount(g)} questions`}
              >
                {g === grade && <motion.span layoutId="q-grade-pill" className="seg-pill" transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} />}
                <span className="seg-label">{g}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {sectionLocked ? (
        <div className="panel">
          <Empty
            title={`${section} needs ${guest ? "an account" : "full access"}`}
            action={
              <button type="button" className="btn primary" onClick={() => onGate && onGate(section)}>
                {guest ? "Start free trial" : "See full access"}
              </button>
            }
          >
            {guest
              ? `Exam questions are part of the ${TRIAL_DAYS}-day free trial. Create a free account to work through them at every grade and mark yourself.`
              : "Your free trial has ended. Subscribe to work through its exam questions at every grade and mark yourself."}
          </Empty>
        </div>
      ) : (
        <>
          <div className="q-status">
            <Track marks={forGrade.map((x) => (marks[x.id] ? "is-" + marks[x.id] : null))} label={`${done} of ${forGrade.length} questions marked`} />
            <p className="meta-row">
              <span>{forGrade.length} {forGrade.length === 1 ? "question" : "questions"} at grade {grade}</span>
              <span>{done} marked</span>
              <span>{full} with full marks</span>
            </p>
          </div>
          <AnimatePresence mode="popLayout">
            <motion.div key={section + grade} className="q-list" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {forGrade.length === 0 ? (
                <div className="panel">
                  <Empty title={`No grade ${grade} questions in this section`} compact>
                    Try another grade or section.
                  </Empty>
                </div>
              ) : (
                forGrade.map(({ q, id }, i) => <Question key={id} n={i + 1} id={id} q={q} mark={marks[id]} onMark={setMark} />)
              )}
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </div>
  )
}
