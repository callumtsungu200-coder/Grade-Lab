import { useLayoutEffect, useMemo, useRef, useState } from "react"
import { SubjectModel } from "../models"
import Dither from "../ui/Dither"
import { SUBJECTS, SUBJECT_ORDER, flattenCards } from "../subjects.js"

/* The landing page's wall: Grade Lab's own flashcards laid out in columns on
   one tilted sheet, each column drifting slowly along its length and its
   neighbour the other way. Every card is a real one from the decks; every
   coloured tile is a real subject with its real card count. The whole thing
   is decoration (hidden from screen readers) and holds still for people who
   ask for less motion (.wall in landing.css). */

/** Column width and gap in px. Keep in step with .wall-col and .wall-plane. */
const COL = 236
const GAP = 16
/** Items in a column before it repeats. */
const PER = 7
/** What a subject tile is filled with, in turn. */
const TONES = ["haze", "fill", "ink", "apricot", "shell"]

// Per subject: how many cards it has, and the ones short enough to read at a
// glance. Worked out once, the first time the wall is shown.
let pools = null
function cardPools() {
  if (pools) return pools
  pools = {}
  for (const id of SUBJECT_ORDER) {
    const all = flattenCards(SUBJECTS[id])
    const short = all.filter((c) => c.q.length >= 14 && c.q.length <= 64 && c.a.length >= 4 && c.a.length <= 88)
    pools[id] = { cards: short.length ? short : all, total: all.length }
  }
  return pools
}

/** The same wall every time: which card or tile sits where is arithmetic, not chance. */
function buildColumns(count) {
  const pool = cardPools()
  const n = SUBJECT_ORDER.length
  let k = 0
  let t = 0
  return Array.from({ length: count }, (_, c) =>
    Array.from({ length: PER }, (_, r) => {
      if ((r + c * 2) % 4 === 1) {
        const id = SUBJECT_ORDER[(t * 5 + 2) % n]
        return { kind: "subject", id, tone: TONES[t++ % TONES.length] }
      }
      const id = SUBJECT_ORDER[(k * 4 + c) % n]
      const list = pool[id].cards
      const card = list[(k * 7 + r * 3) % list.length]
      return { kind: k++ % 3 === 2 ? "answer" : "question", id, card }
    }),
  )
}

function WallItem({ item }) {
  const subject = SUBJECTS[item.id]
  if (item.kind === "subject") {
    const fill = item.tone === "fill"
    return (
      <div className={"wall-card wall-tile tone-" + item.tone + (fill ? " brandfill" : "")} data-subj={item.id}>
        {fill && <Dither />}
        <SubjectModel subject={item.id} size={62} />
        <div>
          <p className="wall-tile-name">{subject.name}</p>
          <p className="wall-tile-meta">
            {subject.spec} · {cardPools()[item.id].total.toLocaleString()} cards
          </p>
        </div>
      </div>
    )
  }
  const answer = item.kind === "answer"
  return (
    <div className={"wall-card" + (answer ? " is-answer" : "")} data-subj={item.id}>
      <div className="wall-card-top">
        <i />
        <span>{subject.name}</span>
        <span className="wall-board">{(subject.spec || "").split(" ")[0]}</span>
      </div>
      <p className="wall-label">
        {answer ? "Answer" : "Question"} · {item.card.topicName}
      </p>
      <p className="wall-text">{answer ? item.card.a : item.card.q}</p>
      {answer && <p className="wall-q">{item.card.q}</p>}
    </div>
  )
}

export default function FlashWall() {
  const ref = useRef(null)
  const [count, setCount] = useState(6)

  // Enough columns for the tilted sheet to cover its frame corner to corner.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const need = el.clientWidth * 0.98 + el.clientHeight * 0.21 + 2 * (COL + GAP)
      setCount(Math.max(3, Math.min(12, Math.ceil(need / (COL + GAP)))))
    }
    measure()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    observer?.observe(el)
    return () => observer?.disconnect()
  }, [])

  const columns = useMemo(() => buildColumns(count), [count])

  return (
    <div className="wall" ref={ref} aria-hidden="true">
      <div className="wall-plane">
        {columns.map((items, c) => (
          <div className="wall-col" key={c} style={{ "--wall-dur": `${72 + ((c * 13) % 28)}s`, animationDelay: `-${(c * 11) % 40}s` }}>
            {/* Twice over, so the column can loop without a seam. */}
            {[0, 1].map((copy) => items.map((item, i) => <WallItem key={copy + "-" + i} item={item} />))}
          </div>
        ))}
      </div>
    </div>
  )
}
