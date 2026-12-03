import { useMemo, useState } from 'react'
import Empty from './Empty'
import { SubjectModel } from '../models'
import { IconArrowRight } from './icons'
import type { CSSProperties } from 'react'
import type { Subject } from './Sidebar'
import { flattenCards } from '../subjects.js'
import { questionSections } from '../questions/index.js'
import { loadActivity, lastNDaysCounts, streakDays, type ActivityEvent } from '../activity'
import { subjectStat } from '../mastery'
import { AnimatedNumber, Stagger, staggerItem } from '../ui/motion'
import { Meter } from '../ui/progress'
import { motion } from 'motion/react'

type Status = 'known' | 'learning'

export interface AnalyticsProps {
  subjectOrder: string[]
  subjects: Record<string, Subject>
  progressBySubject: Record<string, Record<string, Status>>
  currentSubjectId: string
  /** bump to force a re-read of the activity log */
  activityTick: number
  onOpenSubject: (id: string) => void
  onOpenTopic: (subjectId: string, topicCode: string) => void
}

interface TopicRow {
  code: string
  name: string
  total: number
  known: number
  learning: number
  pct: number
}

const RANGES = [7, 14, 30] as const
const DAY = 24 * 60 * 60 * 1000

function fmt(n: number): string {
  return n.toLocaleString()
}

function pctOf(n: number, total: number): number {
  return total ? Math.round((n / total) * 100) : 0
}

/** Exam-question self-marks saved by QuestionsView, per subject. */
function examMarks(subjectId: string): { full: number; part: number; none: number } {
  const out = { full: 0, part: 0, none: 0 }
  try {
    const marks = JSON.parse(localStorage.getItem(`gradelab-exam-${subjectId}-v1`) || '{}') || {}
    Object.values(marks).forEach((v) => {
      if (v === 'full' || v === 'part' || v === 'none') out[v]++
    })
  } catch {
    /* ignore */
  }
  return out
}

/** Activity inside the range, split by what was done. */
function breakdown(events: ActivityEvent[], sinceMs: number) {
  const out = { known: 0, learning: 0, quizQ: 0, quizCorrect: 0, exam: 0 }
  events.forEach((e) => {
    if (e.at < sinceMs) return
    if (e.t === 'known') out.known++
    else if (e.t === 'learning') out.learning++
    else if (e.t === 'quiz') {
      out.quizQ += e.n ?? 0
      out.quizCorrect += e.k ?? 0
    } else if (e.t === 'exam') out.exam++
  })
  return out
}

/**
 * Analytics: study activity over a chosen range, mastery by subject, what
 * the activity was made of, and topic-by-topic mastery for one subject.
 */
export default function Analytics({
  subjectOrder,
  subjects,
  progressBySubject,
  currentSubjectId,
  activityTick,
  onOpenSubject,
  onOpenTopic,
}: AnalyticsProps) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(14)
  const [topicSubject, setTopicSubject] = useState(currentSubjectId)
  const [weakestFirst, setWeakestFirst] = useState(false)

  const events = useMemo(() => loadActivity(), [activityTick])

  // Topics with the most cards still marked "learning", across every subject.
  const weak = useMemo(
    () =>
      subjectOrder
        .flatMap((id) =>
          subjects[id]
            ? subjectStat(subjects[id], progressBySubject[id])
                .topics.filter((t) => t.learning > 0)
                .map((t) => ({ ...t, subjectId: id, subjectName: subjects[id].name }))
            : [],
        )
        .sort((a, b) => b.learning - a.learning || a.pct - b.pct)
        .slice(0, 5),
    [subjectOrder, subjects, progressBySubject],
  )
  const days = useMemo(() => lastNDaysCounts(events, range), [events, range])
  const total = days.reduce((a, d) => a + d.count, 0)
  const activeDays = days.filter((d) => d.count > 0).length
  const maxDay = Math.max(1, ...days.map((d) => d.count))
  const streak = useMemo(() => streakDays(events), [events])

  const split = useMemo(() => {
    const since = new Date()
    since.setHours(0, 0, 0, 0)
    return breakdown(events, since.getTime() - (range - 1) * DAY)
  }, [events, range])
  const accuracy = split.quizQ ? pctOf(split.quizCorrect, split.quizQ) : null

  const bySubject = useMemo(() => {
    return subjectOrder
      .map((id) => {
        const s = subjects[id]
        if (!s) return null
        const cards: { id: string }[] = flattenCards(s)
        const prog = progressBySubject[id] || {}
        let known = 0
        let learning = 0
        cards.forEach((c) => {
          if (prog[c.id] === 'known') known++
          else if (prog[c.id] === 'learning') learning++
        })
        return { id, name: s.name, total: cards.length, known, learning, pct: pctOf(known, cards.length) }
      })
      .filter((x): x is NonNullable<typeof x> => !!x)
      .sort((a, b) => b.pct - a.pct || b.known - a.known)
  }, [subjectOrder, subjects, progressBySubject])

  const exam = useMemo(() => {
    let questions = 0
    const marks = { full: 0, part: 0, none: 0 }
    subjectOrder.forEach((id) => {
      Object.values(questionSections(id) as Record<string, unknown[]>).forEach((arr) => (questions += arr.length))
      const m = examMarks(id)
      marks.full += m.full
      marks.part += m.part
      marks.none += m.none
    })
    return { questions, ...marks, marked: marks.full + marks.part + marks.none }
    // activityTick: marks change as exam questions are self-marked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectOrder, activityTick])

  const topics = useMemo<TopicRow[]>(() => {
    const s = subjects[topicSubject]
    if (!s) return []
    const prog = progressBySubject[topicSubject] || {}
    const rows = new Map<string, TopicRow>()
    flattenCards(s).forEach((c: { id: string; code: string; topicName: string }) => {
      let row = rows.get(c.code)
      if (!row) {
        row = { code: c.code, name: c.topicName, total: 0, known: 0, learning: 0, pct: 0 }
        rows.set(c.code, row)
      }
      row.total++
      if (prog[c.id] === 'known') row.known++
      else if (prog[c.id] === 'learning') row.learning++
    })
    const list = [...rows.values()].map((r) => ({ ...r, pct: pctOf(r.known, r.total) }))
    return weakestFirst ? [...list].sort((a, b) => a.pct - b.pct || a.known - b.known) : list
  }, [subjects, topicSubject, progressBySubject, weakestFirst])

  // Label roughly six evenly spaced days along the x axis.
  const labelEvery = Math.max(1, Math.ceil(range / 7))
  const splitMax = Math.max(1, split.known, split.learning, split.quizQ, split.exam)
  const splitRows = [
    { label: 'Cards marked known', value: split.known, tone: 'known' },
    { label: 'Cards still learning', value: split.learning, tone: 'learning' },
    { label: 'Quiz questions', value: split.quizQ, tone: 'accent' },
    { label: 'Exam questions marked', value: split.exam, tone: 'accent' },
  ]

  return (
    <div className="analytics">
      <header className="page-head">
        <div>
          <h1 className="page-title">Progress</h1>
          <p className="page-sub">How much you know, where the gaps are and how consistently you revise.</p>
        </div>
        <div className="seg" role="group" aria-label="Time range">
          {RANGES.map((r) => (
            <button key={r} className={'seg-item' + (range === r ? ' active' : '')} aria-pressed={range === r} onClick={() => setRange(r)}>
              {r} days
            </button>
          ))}
        </div>
      </header>

      <Stagger className="bento" gap={0.08}>
        <motion.section className="panel cell span-3" aria-label="Items reviewed" variants={staggerItem}>
          <span className="eyebrow">Reviewed</span>
          <p className="figure">
            <AnimatedNumber value={total} />
          </p>
          <span className="cell-sub">cards and questions, last {range} days</span>
        </motion.section>
        <motion.section className="panel cell span-3" aria-label="Active days" variants={staggerItem}>
          <span className="eyebrow">Active days</span>
          <p className="figure">
            <AnimatedNumber value={activeDays} />
            <span> / {range}</span>
          </p>
          <span className="cell-sub">{activeDays ? `${fmt(Math.round(total / activeDays))} a day when you study` : 'No study days yet'}</span>
        </motion.section>
        <motion.section className="panel cell span-3" aria-label="Streak" variants={staggerItem}>
          <span className="eyebrow">Streak</span>
          <p className="figure">
            <AnimatedNumber value={streak} />
            <span> {streak === 1 ? 'day' : 'days'}</span>
          </p>
          <span className="cell-sub">Days in a row with activity</span>
        </motion.section>
        <motion.section className="panel cell span-3" aria-label="Quiz accuracy" variants={staggerItem}>
          <span className="eyebrow">Quiz accuracy</span>
          <p className="figure">
            {accuracy === null ? '—' : <AnimatedNumber value={accuracy} format={(n) => `${Math.round(n)}%`} />}
          </p>
          <span className="cell-sub">
            {accuracy === null ? `No quizzes in the last ${range} days` : `${fmt(split.quizCorrect)} of ${fmt(split.quizQ)} correct`}
          </span>
        </motion.section>

        {/* ---------- Activity over time ---------- */}
        <motion.section className="panel cell span-12" aria-label="Study activity" variants={staggerItem}>
          <div className="cell-head">
            <h2 className="cell-title">Study activity</h2>
            <span className="eyebrow">Cards and questions per day</span>
          </div>
          {total > 0 ? (
            <div className="an-chart">
              <div className="an-axis" aria-hidden="true">
                <span>{fmt(maxDay)}</span>
                <span>{fmt(Math.round(maxDay / 2))}</span>
                <span>0</span>
              </div>
              <div
                className="an-plot"
                role="list"
                aria-label={`Cards and questions per day, last ${range} days`}
                style={{ gridTemplateColumns: `repeat(${range}, 1fr)` }}
              >
                {days.map((d, i) => (
                  <button
                    key={d.day}
                    type="button"
                    role="listitem"
                    className={'an-bar' + (d.count === 0 ? ' empty' : '')}
                    aria-label={`${d.weekday} ${d.date}: ${d.count}`}
                    style={{ ['--v' as string]: Math.max(d.count / maxDay, 0.012), ['--i' as string]: i } as CSSProperties}
                  >
                    <span className="an-bar-fill" />
                    {(range - 1 - i) % labelEvery === 0 && (
                      <span className="an-bar-label" aria-hidden="true">
                        {d.date}
                      </span>
                    )}
                    <span className="an-tip" aria-hidden="true">
                      <strong>{d.count}</strong>
                      <span className="an-tip-date">
                        {d.weekday} {d.date}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <Empty title="No activity in this period" compact>Study some cards, take a quiz or mark an exam question and it will chart here.</Empty>
          )}
        </motion.section>

        {/* ---------- Topics to work on ---------- */}
        {weak.length > 0 && (
          <motion.section className="panel flush cell span-12" aria-label="Topics to work on" variants={staggerItem}>
            <div className="cell-head">
              <h2 className="cell-title">Topics to work on</h2>
              <span className="eyebrow">Most cards still marked as learning</span>
            </div>
            <ul className="rows">
              {weak.map((t) => (
                <li key={`${t.subjectId}|${t.code}`}>
                  <button type="button" className="row" data-subj={t.subjectId} onClick={() => onOpenTopic(t.subjectId, t.code)}>
                    <span className="subject-chip" aria-hidden="true">
                      <SubjectModel subject={t.subjectId} size={36} />
                    </span>
                    <span className="row-text">
                      <span className="row-title">{t.name}</span>
                      <span className="row-sub">
                        {t.subjectName} · {t.learning} still learning · {t.known} known
                      </span>
                    </span>
                    <Meter known={t.known} learning={t.learning} total={t.total} className="row-meter" />
                    <span className="row-action">
                      Practise <IconArrowRight size={13} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.section>
        )}

        {/* ---------- Mastery by subject ---------- */}
        <motion.section className="panel flush cell span-7" aria-label="Mastery by subject" variants={staggerItem}>
          <div className="cell-head">
            <h2 className="cell-title">Mastery by subject</h2>
            <span className="cell-legend">
              <span><i className="dot known" /> Known</span>
              <span><i className="dot learning" /> Learning</span>
            </span>
          </div>
          <ul className="an-rows">
            {bySubject.map((s) => (
              <li key={s.id}>
                <button type="button" className="an-row" data-subj={s.id} onClick={() => onOpenSubject(s.id)}>
                  <SubjectModel subject={s.id} size={30} className="an-row-art" />
                  <span className="an-row-name">{s.name}</span>
                  <Meter known={s.known} learning={s.learning} total={s.total} />
                  <span className="an-row-num">
                    {fmt(s.known)}
                    <span className="quiet">/{fmt(s.total)}</span>
                  </span>
                  <span className="an-row-pct">{s.pct}%</span>
                </button>
              </li>
            ))}
          </ul>
        </motion.section>

        {/* ---------- Breakdown ---------- */}
        <motion.div className="span-5 bento-stack" variants={staggerItem}>
          <section className="panel cell" aria-label="Activity breakdown">
            <div className="cell-head">
              <h2 className="cell-title">What you did</h2>
              <span className="eyebrow">Last {range} days</span>
            </div>
            <ul className="an-split">
              {splitRows.map((r) => (
                <li key={r.label}>
                  <span className="an-split-label">{r.label}</span>
                  <span className="an-split-value">{fmt(r.value)}</span>
                  <span className="an-split-bar">
                    <span className={'tone-' + r.tone} style={{ width: `${(r.value / splitMax) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel cell" aria-label="Exam questions">
            <div className="cell-head">
              <h2 className="cell-title">Exam questions</h2>
              <span className="eyebrow">
                {fmt(exam.marked)} of {fmt(exam.questions)} marked
              </span>
            </div>
            <div className="an-exam">
              <div>
                <span className="an-exam-num is-full">{fmt(exam.full)}</span>
                <span className="an-exam-label">Full marks</span>
              </div>
              <div>
                <span className="an-exam-num is-part">{fmt(exam.part)}</span>
                <span className="an-exam-label">Partial</span>
              </div>
              <div>
                <span className="an-exam-num">{fmt(exam.none)}</span>
                <span className="an-exam-label">Not yet</span>
              </div>
            </div>
          </section>
        </motion.div>

        {/* ---------- Topic mastery ---------- */}
        <motion.section className="panel flush cell span-12" aria-label="Topic mastery" variants={staggerItem}>
          <div className="cell-head">
            <h2 className="cell-title">Topic mastery</h2>
            <div className="cell-controls">
              <select value={topicSubject} onChange={(e) => setTopicSubject(e.target.value)} aria-label="Subject">
                {subjectOrder.map((id) => (
                  <option key={id} value={id}>
                    {subjects[id]?.name}
                  </option>
                ))}
              </select>
              <div className="seg" role="group" aria-label="Order">
                <button className={'seg-item' + (!weakestFirst ? ' active' : '')} aria-pressed={!weakestFirst} onClick={() => setWeakestFirst(false)}>
                  Spec order
                </button>
                <button className={'seg-item' + (weakestFirst ? ' active' : '')} aria-pressed={weakestFirst} onClick={() => setWeakestFirst(true)}>
                  Weakest first
                </button>
              </div>
            </div>
          </div>
          <ul className="an-rows an-topics">
            {topics.map((t) => (
              <li key={t.code} className="an-row">
                <span className="an-code">{t.code}</span>
                <span className="an-row-name">{t.name}</span>
                <Meter known={t.known} learning={t.learning} total={t.total} />
                <span className="an-row-num">
                  {t.known}
                  <span className="quiet">/{t.total}</span>
                </span>
                <span className="an-row-pct">{t.pct}%</span>
              </li>
            ))}
          </ul>
        </motion.section>
      </Stagger>
    </div>
  )
}
