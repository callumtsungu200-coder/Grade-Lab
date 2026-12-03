/* Grade Lab's progress indicators. One visual language for "how far am I":

     Ring      a single proportion (today's goal, a quiz score)
     Meter     known / still learning / not seen, as one bar
     Track     one mark per item: each card in a deck, each quiz question
     Spectrum  every subject side by side, sized by how many cards it has

   Colours come from CSS: --subj where a subject is in scope, otherwise the
   accent. Fills animate once when they appear and hold still for people
   who ask their device to reduce motion. */

import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { EASE } from './motion'

const clamp01 = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0))
const pct = (n: number) => `${Math.round(clamp01(n) * 1000) / 10}%`

/* ------------------------------------------------------------------ Ring */

export function Ring({
  value,
  size = 56,
  stroke = 6,
  label,
  className = '',
  children,
}: {
  /** 0–1 */
  value: number
  size?: number
  stroke?: number
  /** read out by screen readers, e.g. "60% of today's goal" */
  label: string
  className?: string
  children?: ReactNode
}) {
  const reduce = useReducedMotion()
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const target = c * (1 - clamp01(value))
  return (
    <span className={'ring' + (className ? ' ' + className : '')} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        <motion.circle
          className="ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          strokeDasharray={c}
          initial={{ strokeDashoffset: reduce ? target : c }}
          animate={{ strokeDashoffset: target }}
          transition={{ duration: reduce ? 0 : 0.9, ease: EASE, delay: reduce ? 0 : 0.15 }}
        />
      </svg>
      {children != null && <span className="ring-center">{children}</span>}
    </span>
  )
}

/* ----------------------------------------------------------------- Meter */

export function Meter({
  known,
  learning = 0,
  total,
  label,
  className = '',
}: {
  known: number
  learning?: number
  total: number
  label?: string
  className?: string
}) {
  const t = Math.max(1, total)
  return (
    <span
      className={'meter' + (className ? ' ' + className : '')}
      role="img"
      aria-label={label ?? `${known} known, ${learning} still learning, of ${total}`}
    >
      <span className="meter-known" style={{ width: pct(known / t) }} />
      {learning > 0 && <span className="meter-learning" style={{ width: pct(learning / t) }} />}
    </span>
  )
}

/* ----------------------------------------------------------------- Track */

/** One segment per item. `marks[i]` is a state name used as a class
    (e.g. "known", "learning", "right", "wrong", "full"), or undefined. */
export function Track({
  marks,
  current,
  label,
  className = '',
}: {
  marks: (string | null | undefined)[]
  /** index of the item being worked on */
  current?: number
  label: string
  className?: string
}) {
  return (
    <div className={'track' + (className ? ' ' + className : '')} role="img" aria-label={label}>
      {marks.map((m, i) => (
        <span key={i} className={'track-seg' + (m ? ' ' + m : '') + (i === current ? ' current' : '')} />
      ))}
    </div>
  )
}

/* -------------------------------------------------------------- Spectrum */

export interface SpectrumItem {
  id: string
  name: string
  total: number
  known: number
  learning: number
}

/** Every subject in one bar. Each segment is as wide as the subject's
    share of the cards and filled, in the subject's colour, to how much of
    it is known. */
export function Spectrum({ items, label }: { items: SpectrumItem[]; label: string }) {
  return (
    <div className="spectrum" role="img" aria-label={label}>
      {items.map((s) => (
        <span key={s.id} className="spectrum-seg" data-subj={s.id} style={{ flexGrow: Math.max(1, s.total) }} title={`${s.name}: ${s.known} of ${s.total} known`}>
          <span className="spectrum-known" style={{ width: pct(s.known / Math.max(1, s.total)) }} />
          {s.learning > 0 && <span className="spectrum-learning" style={{ width: pct(s.learning / Math.max(1, s.total)) }} />}
        </span>
      ))}
    </div>
  )
}

/* ----------------------------------------------------------------- Trend */

const round1 = (n: number) => Math.round(n * 10) / 10

/** A smooth path through the points that never overshoots them, so a run
    of quiet days stays flat instead of dipping below zero. */
function smoothPath(p: [number, number][]): string {
  const n = p.length
  if (n < 2) return ''
  const dx: number[] = []
  const slope: number[] = []
  for (let i = 0; i < n - 1; i++) {
    dx.push(p[i + 1][0] - p[i][0])
    slope.push((p[i + 1][1] - p[i][1]) / dx[i])
  }
  const t: number[] = [slope[0]]
  for (let i = 1; i < n - 1; i++) t.push(slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2)
  t.push(slope[n - 2])
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      t[i] = 0
      t[i + 1] = 0
      continue
    }
    const a = t[i] / slope[i]
    const b = t[i + 1] / slope[i]
    const s = a * a + b * b
    if (s > 9) {
      const k = 3 / Math.sqrt(s)
      t[i] = k * a * slope[i]
      t[i + 1] = k * b * slope[i]
    }
  }
  let d = `M${round1(p[0][0])},${round1(p[0][1])}`
  for (let i = 0; i < n - 1; i++) {
    d += ` C${round1(p[i][0] + dx[i] / 3)},${round1(p[i][1] + (t[i] * dx[i]) / 3)} ${round1(p[i + 1][0] - dx[i] / 3)},${round1(p[i + 1][1] - (t[i + 1] * dx[i]) / 3)} ${round1(p[i + 1][0])},${round1(p[i + 1][1])}`
  }
  return d
}

/** A line through a run of values, oldest first: activity day by day. It
    draws itself once, and the last point (today) carries a dot. */
export function Trend({ values, label, className = '' }: { values: number[]; label: string; className?: string }) {
  const reduce = useReducedMotion()
  const W = 300
  const H = 100
  const PAD = 8
  const max = Math.max(1, ...values)
  const steps = Math.max(1, values.length - 1)
  const pts = values.map((v, i) => [PAD + (i * (W - 2 * PAD)) / steps, H - PAD - clamp01(v / max) * (H - 2 * PAD)] as [number, number])
  const last = pts[pts.length - 1] ?? [W - PAD, H - PAD]
  return (
    <div className={'trend' + (className ? ' ' + className : '')} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <motion.path
          d={smoothPath(pts)}
          className="trend-line"
          fill="none"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: reduce ? 0 : 1.2, ease: EASE, delay: reduce ? 0 : 0.3 }}
        />
      </svg>
      <i className="trend-dot" style={{ left: `${(last[0] / W) * 100}%`, top: `${(last[1] / H) * 100}%` }} />
    </div>
  )
}
