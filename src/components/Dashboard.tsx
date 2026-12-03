import { useMemo } from 'react'
import { motion } from 'motion/react'
import Model, { SubjectModel } from '../models'
import type { Subject } from './Sidebar'
import { IconArrowRight, IconCheck } from './icons'
import { dayKey, lastNDaysCounts, loadActivity, recentTopics, startOfDayAgo, streakDays, studyMinutes } from '../activity'
import { overall, subjectStat, type SubjectStat } from '../mastery'
import { nextStep } from '../recommend'
import { AnimatedNumber, Grow, staggerContainer, staggerItem } from '../ui/motion'
import { Ring, Trend } from '../ui/progress'
import Dither from '../ui/Dither'

/* ---------------------------------------------------------------- Types */

type Status = 'known' | 'learning'

export interface DashboardProps {
  displayName: string
  subjectOrder: string[]
  subjects: Record<string, Subject>
  progressBySubject: Record<string, Record<string, Status>>
  currentSubjectId: string
  /** bump to force a re-read of the activity log */
  activityTick: number
  /** daily study target, in minutes */
  dailyGoal: number
  /** cards due for spaced-repetition review today, per subject */
  dueBySubject?: Record<string, number>
  /** cards coming due across all subjects on each of the next seven days, today first */
  dueByDay?: number[]
  /** level, rank and shop avatar, for the name plate */
  profile?: { level: number; rank: string; avatar?: string | null }
  onOpenSubject: (id: string) => void
  onOpenTopic: (subjectId: string, topicCode: string) => void
  onReviewDue?: (subjectId: string) => void
  onOpenSubjects: () => void
  onOpenProgress: () => void
  onOpenSettings: () => void
  onOpenProfile?: () => void
}

/** The one thing to do next, in words. */
interface NextView {
  subj: string
  kicker: string
  title: string
  cta: string
  run: () => void
  /** a model to show in place of the subject's own */
  art?: string
}

/* -------------------------------------------------------------- Helpers */

const DAY = 24 * 60 * 60 * 1000
/** How many days the activity line covers. */
const TREND_DAYS = 14

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

const fmt = (n: number) => n.toLocaleString()
const plural = (n: number, one: string, many = one + 's') => (n === 1 ? one : many)

/* ------------------------------------------------------------ Component */

/**
 * Home, as a board of tiles. Four things and nothing else:
 *
 *   Today      who you are, how much you know, and the one thing to do next
 *   This week  the days you studied and the reviews coming up
 *   Subjects   every subject as a track that fills as you learn it
 *   Progress   today's goal, your streak and the last fortnight's activity
 *
 * Detailed charts and weak topics are on the Progress page; levels and
 * badges on the profile. Every figure comes from the student's own marks,
 * review schedule and activity log.
 */
export default function Dashboard({
  displayName,
  subjectOrder,
  subjects,
  progressBySubject,
  currentSubjectId,
  activityTick,
  dailyGoal,
  dueBySubject = {},
  dueByDay = [],
  profile,
  onOpenSubject,
  onOpenTopic,
  onReviewDue,
  onOpenSubjects,
  onOpenProgress,
  onOpenSettings,
  onOpenProfile,
}: DashboardProps) {
  const events = useMemo(() => loadActivity(), [activityTick])

  const stats = useMemo<SubjectStat[]>(
    () =>
      subjectOrder
        .map((id) => (subjects[id] ? subjectStat(subjects[id], progressBySubject[id]) : null))
        .filter((s): s is SubjectStat => !!s),
    [subjectOrder, subjects, progressBySubject],
  )
  const statsById = useMemo(() => Object.fromEntries(stats.map((s) => [s.id, s])), [stats])
  const all = useMemo(() => overall(stats), [stats])

  // Monday to Sunday of this week: studied or not for the days gone, and the
  // reviews coming due from today on.
  const week = useMemo(() => {
    const studied = new Set(events.map((e) => dayKey(e.at)))
    const todayIndex = (new Date().getDay() + 6) % 7
    return Array.from({ length: 7 }, (_, i) => {
      const offset = i - todayIndex
      const d = new Date(startOfDayAgo(-offset))
      return {
        key: dayKey(d.getTime()),
        num: d.getDate(),
        weekday: d.toLocaleDateString(undefined, { weekday: 'short' }),
        name: d.toLocaleDateString(undefined, { weekday: 'long' }),
        when: offset < 0 ? 'past' : offset === 0 ? 'today' : 'future',
        studied: offset <= 0 && studied.has(dayKey(d.getTime())),
        due: offset >= 0 ? (dueByDay[offset] ?? 0) : 0,
      }
    })
  }, [events, dueByDay])

  const todayMinutes = useMemo(() => Math.round(studyMinutes(events, startOfDayAgo(0), startOfDayAgo(0) + DAY)), [events])
  const streak = useMemo(() => streakDays(events), [events])

  // The last fortnight day by day, and how it compares with the one before.
  const trend = useMemo(() => {
    const days = lastNDaysCounts(events, TREND_DAYS * 2)
    const sum = (list: typeof days) => list.reduce((n, d) => n + d.count, 0)
    const before = sum(days.slice(0, TREND_DAYS))
    const recent = days.slice(TREND_DAYS)
    const total = sum(recent)
    return { values: recent.map((d) => d.count), total, change: before > 0 ? Math.round(((total - before) / before) * 100) : null }
  }, [events])

  const started = all.known + all.learning > 0
  const subjectsStarted = stats.filter((s) => s.known + s.learning > 0).length
  const studiedToday = week.find((d) => d.when === 'today')?.studied ?? false
  const daysStudied = week.filter((d) => d.studied).length
  const dueToday = dueByDay[0] ?? 0
  const goalReached = dailyGoal > 0 && todayMinutes >= dailyGoal
  const firstName = (displayName || 'there').split(' ')[0]
  const initial = (displayName || 'You').trim().charAt(0).toUpperCase()

  /* ---- Next step: chosen in src/recommend.ts, put into words here. */
  const step = nextStep({
    stats,
    dueBySubject: onReviewDue ? dueBySubject : {},
    recent: recentTopics(events, 6).map((r) => ({ subjectId: r.subject, topicCode: r.topic })),
    currentSubjectId,
  })
  const next: NextView | null = (() => {
    const s = step ? statsById[step.subjectId] : null
    if (!step || !s) return null
    switch (step.kind) {
      case 'due':
        return {
          subj: s.id,
          art: 'due',
          kicker: `Due today · ${s.name}`,
          title: `Review ${fmt(step.count)} ${plural(step.count, 'card')}`,
          cta: 'Start',
          run: () => onReviewDue?.(s.id),
        }
      case 'resume':
        return {
          subj: s.id,
          kicker: `Pick up where you left off · ${s.name}`,
          title: step.topic.name,
          cta: 'Continue',
          run: () => onOpenTopic(s.id, step.topic.code),
        }
      case 'weak':
        return {
          subj: s.id,
          kicker: `Needs another look · ${s.name}`,
          title: step.topic.name,
          cta: 'Practise',
          run: () => onOpenTopic(s.id, step.topic.code),
        }
      default:
        return {
          subj: s.id,
          kicker: step.fresh ? 'Start here' : 'Something new',
          title: s.name,
          cta: 'Start',
          run: () => onOpenSubject(s.id),
        }
    }
  })()

  /* ---- One sentence on where today stands. */
  const status = !started
    ? 'Pick one topic to begin. A first session takes about two minutes.'
    : goalReached
      ? `Today's goal is done${streak > 1 ? `, and you're on a ${streak}-day streak` : ''}. Anything more is a bonus.`
      : studiedToday
        ? `${todayMinutes} of ${dailyGoal} minutes done today. Keep going.`
        : streak > 1
          ? `You're on a ${streak}-day streak. A few cards today keeps it going.`
          : `You know ${fmt(all.known)} ${plural(all.known, 'card')} across ${subjectsStarted} ${plural(subjectsStarted, 'subject')}.`

  const now = new Date()
  const todayLabel = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
  const monthLabel = now.toLocaleDateString(undefined, { month: 'long' })

  return (
    <motion.div className="home" variants={staggerContainer(0.06)} initial="hidden" animate="show">
      {/* ---------- Today: the name plate, how much you know, what to do next ---------- */}
      <motion.section className="tile hero brandfill" aria-label="Today" variants={staggerItem}>
        <Dither />
        <div className="hero-top">
          <button type="button" className="hero-user" onClick={onOpenProfile} aria-label={`${displayName}: open your profile`}>
            <span className={'avatar' + (profile?.avatar ? ' has-model' : '')}>
              {profile?.avatar ? <Model name={profile.avatar} size={28} /> : initial}
            </span>
            <span className="hero-user-text">
              <b>{displayName}</b>
              {profile && (
                <span>
                  Level {profile.level} · {profile.rank}
                </span>
              )}
            </span>
          </button>
          <p className="hero-date">{todayLabel}</p>
        </div>

        <h1 className="hero-title">
          {greeting()},<br />
          {firstName}
        </h1>
        <p className="hero-status">{status}</p>

        <div className="hero-progress">
          <span>
            {fmt(all.known)} of {fmt(all.cards)} flashcards known
          </span>
          <div className="hero-bar" role="img" aria-label={`${all.pct}% of all flashcards known`}>
            <Grow value={all.pct / 100} className="hero-bar-fill" />
          </div>
          <b>
            <AnimatedNumber value={all.pct} />%
          </b>
        </div>

        {next && (
          <button type="button" className="hero-next" data-subj={next.subj} onClick={next.run}>
            <span className="hero-next-model" aria-hidden="true">
              {next.art ? <Model name={next.art} size={40} /> : <SubjectModel subject={next.subj} size={40} />}
            </span>
            <span className="hero-next-text">
              <span className="hero-next-kicker">{next.kicker}</span>
              <span className="hero-next-title">{next.title}</span>
            </span>
            <span className="hero-next-go">
              {next.cta} <IconArrowRight size={16} />
            </span>
          </button>
        )}
      </motion.section>

      {/* ---------- This week: days studied, reviews coming up ---------- */}
      <motion.section className="tile week" aria-label="This week" variants={staggerItem}>
        <div className="tile-head">
          <h2 className="tile-title">
            This
            <br />
            week
          </h2>
          <span className="tile-pill">{monthLabel}</span>
        </div>
        <p className="tile-sub">
          {dueToday > 0 ? `${fmt(dueToday)} ${plural(dueToday, 'card')} due today` : 'Nothing due today'}
          <i>·</i>
          {daysStudied} of 7 days studied
        </p>
        <ol className="days">
          {week.map((d, i) => (
            <motion.li
              key={d.key}
              className={'day is-' + d.when + (d.studied ? ' is-studied' : '')}
              title={`${d.name}${d.studied ? ': studied' : ''}${d.due > 0 ? `: ${fmt(d.due)} ${plural(d.due, 'card')} due` : ''}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 26, delay: 0.15 + i * 0.04 }}
            >
              <span className="day-disc">
                <b>{d.num}</b>
                {d.due > 0 && <i className="day-due">{d.due > 99 ? '99+' : d.due}</i>}
                {d.studied && (
                  <i className="day-tick">
                    <IconCheck size={10} />
                  </i>
                )}
              </span>
              <span className="day-name">{d.weekday}</span>
            </motion.li>
          ))}
        </ol>
        <p className="days-key">
          <span>
            <i className="day-tick"><IconCheck size={10} /></i> a day you studied
          </span>
          <span>
            <i className="day-due">8</i> cards coming back for review
          </span>
        </p>
      </motion.section>

      {/* ---------- Subjects: one track each ---------- */}
      <motion.section className="tile subjects" aria-label="Subjects" variants={staggerItem}>
        <div className="tile-head">
          <h2 className="tile-title">Subjects</h2>
          <button type="button" className="btn ink" onClick={onOpenSubjects}>
            All subjects <IconArrowRight size={14} />
          </button>
        </div>
        <ul className="tracks">
          {stats.map((s) => {
            const due = dueBySubject[s.id] || 0
            const begun = s.known + s.learning > 0
            const total = Math.max(1, s.total)
            return (
              <li key={s.id}>
                <button type="button" className="subject-track" data-subj={s.id} onClick={() => onOpenSubject(s.id)}>
                  <span className="subject-track-fill" aria-hidden="true">
                    <Grow value={(s.known + s.learning) / total} className="subject-track-learning" />
                    <Grow value={s.known / total} className="subject-track-known" delay={0.08} />
                  </span>
                  <SubjectModel subject={s.id} size={30} />
                  <span className="subject-track-name">{s.name}</span>
                  <span className="subject-track-end">
                    {due > 0 ? <span className="due-pill">{fmt(due)} due</span> : begun ? `${s.pct}%` : <span className="quiet">New</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </motion.section>

      {/* ---------- Progress: goal, streak, the last fortnight ---------- */}
      <div className="home-side">
        <motion.section className="tile goal" aria-label="Today's goal" variants={staggerItem}>
          <p className="eyebrow">Today&apos;s goal</p>
          <p className="tile-figure">
            {todayMinutes}
            <span> of {dailyGoal} min</span>
          </p>
          <Ring value={dailyGoal ? todayMinutes / dailyGoal : 0} size={44} stroke={6} label={`${todayMinutes} of ${dailyGoal} minutes today`} className="goal-ring" />
          <button type="button" className="text-link goal-change" onClick={onOpenSettings}>
            Change goal
          </button>
        </motion.section>

        <motion.section className="tile streak" aria-label="Streak" variants={staggerItem}>
          <p className="eyebrow">Streak</p>
          <p className="tile-figure">
            {streak}
            <span> {plural(streak, 'day')}</span>
          </p>
          <p className="streak-note">{streak > 0 ? (studiedToday ? 'Today is counted.' : 'Study today to keep it.') : 'Study today to start one.'}</p>
          <Model name="flame" size={72} className="streak-model" />
        </motion.section>

        <motion.section className="tile activity" aria-label="Activity" variants={staggerItem}>
          <div className="tile-head">
            <h2 className="tile-title">Activity</h2>
            {trend.change !== null && (
              <span className="tile-pill">
                {trend.change >= 0 ? '+' : ''}
                {trend.change}%
              </span>
            )}
          </div>
          <p className="tile-sub">
            {trend.total > 0
              ? `${fmt(trend.total)} ${plural(trend.total, 'card')} and questions in the last ${TREND_DAYS} days`
              : 'Your first session will start the line.'}
          </p>
          <Trend values={trend.values} label={`Cards and questions answered on each of the last ${TREND_DAYS} days`} />
          <button type="button" className="text-link activity-more" onClick={onOpenProgress}>
            See your progress <IconArrowRight size={13} />
          </button>
        </motion.section>
      </div>
    </motion.div>
  )
}
