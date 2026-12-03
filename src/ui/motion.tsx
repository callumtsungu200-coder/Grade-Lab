/* Grade Lab's motion system (Motion — motion.dev).

   One place for timing, so every screen moves the same way:
     - springs for anything that follows the hand (presses, indicators,
       sheets) — critically damped, so they settle without bouncing
     - a single ease-out for content that simply appears
     - presets for the recurring cases: pages, staggered groups, overlays,
       sheets, popovers, toasts, growing bars and counting numbers
   Only transform and opacity are animated. <MotionRoot> turns transforms
   off for people who ask their device to reduce motion. */

import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { MotionConfig, animate, motion, useReducedMotion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'

/* --------------------------------------------------------------- Timing */

/** Calm ease-out for content that fades or slides into place. */
export const EASE = [0.22, 1, 0.36, 1] as const

/** Default spring: quick, settles cleanly, no overshoot. */
export const SPRING: Transition = { type: 'spring', stiffness: 460, damping: 40, mass: 0.9 }
/** Softer spring for larger surfaces (sheets, page content). */
export const SPRING_SOFT: Transition = { type: 'spring', stiffness: 300, damping: 32, mass: 1 }
/** Press feedback: stiff, so release feels immediate. */
export const SPRING_PRESS: Transition = { type: 'spring', stiffness: 700, damping: 40, mass: 0.6 }

export const DURATION = { fast: 0.14, base: 0.22, slow: 0.4 } as const

/* ----------------------------------------------------------------- Root */

/** Wrap the app once: default transition + the reduced-motion preference. */
export function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      {children}
    </MotionConfig>
  )
}

/* ---------------------------------------------------------------- Pages */

/** Page / view change: content rises a few pixels as it fades in; the old
    page fades out fast so navigation never waits on an animation. */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0, transition: { ...SPRING_SOFT, opacity: { duration: DURATION.base, ease: EASE } } }}
      exit={{ opacity: 0, transition: { duration: 0.1, ease: 'easeOut' } }}
    >
      {children}
    </motion.div>
  )
}

/* ------------------------------------------------------------- Stagger */

export const staggerContainer = (gap = 0.04, delay = 0.02): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
})

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { ...SPRING_SOFT, opacity: { duration: DURATION.base, ease: EASE } } },
}

/** Staggered list/grid wrapper. Children should be <StaggerItem> (or any
    motion element given `variants={staggerItem}`). */
export function Stagger({
  children,
  className,
  gap = 0.07,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  gap?: number
  as?: 'div' | 'ul' | 'section'
}) {
  const Comp = as === 'ul' ? motion.ul : as === 'section' ? motion.section : motion.div
  return (
    <Comp className={className} variants={staggerContainer(gap)} initial="hidden" animate="show">
      {children}
    </Comp>
  )
}

export function StaggerItem({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'li' }) {
  const Comp = as === 'li' ? motion.li : motion.div
  return (
    <Comp className={className} variants={staggerItem}>
      {children}
    </Comp>
  )
}

/* ------------------------------------------------- Overlays and sheets */

/** Dimmed, blurred backdrop behind a modal. Spread onto a motion.div. */
export const overlayMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: DURATION.base, ease: EASE },
} as const

/** A modal card: scales up a touch as it fades in, and leaves faster. */
export const sheetMotion = {
  initial: { opacity: 0, scale: 0.97, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { ...SPRING, opacity: { duration: DURATION.fast } } },
  exit: { opacity: 0, scale: 0.98, y: 4, transition: { duration: DURATION.fast, ease: 'easeIn' } },
} as const

/** A popover or menu growing from its trigger (set transform-origin in CSS). */
export const popoverMotion = {
  initial: { opacity: 0, scale: 0.97, y: -4 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { ...SPRING, opacity: { duration: DURATION.fast } } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: 0.12, ease: 'easeIn' } },
} as const

/** A toast sliding up from the bottom edge. */
export const toastMotion = {
  initial: { opacity: 0, y: 16, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: SPRING },
  exit: { opacity: 0, y: 8, transition: { duration: DURATION.fast, ease: 'easeIn' } },
} as const

/** The sliding highlight shared by a group of nav items (use with layoutId). */
export const indicatorTransition: Transition = { type: 'spring', stiffness: 520, damping: 44, mass: 0.8 }

/* ---------------------------------------------------- Growing fills */

/** A bar that grows from its base when it appears and whenever `value`
    changes. Animates scale only, so it never triggers layout. */
export function Grow({
  value,
  axis = 'x',
  delay = 0,
  className,
  style,
  children,
}: {
  /** 0–1 */
  value: number
  axis?: 'x' | 'y'
  delay?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  const v = Math.max(0, Math.min(1, value))
  const scale = axis === 'x' ? { scaleX: v } : { scaleY: v }
  return (
    <motion.span
      className={className}
      style={{ display: 'block', transformOrigin: axis === 'x' ? 'left center' : 'center bottom', ...style }}
      initial={axis === 'x' ? { scaleX: 0 } : { scaleY: 0 }}
      animate={scale}
      transition={{ ...SPRING_SOFT, delay }}
    >
      {children}
    </motion.span>
  )
}

/* -------------------------------------------------------------- Numbers */

/** Counts from the previous value (0 at first) to `value` with an ease-out. */
export function AnimatedNumber({
  value,
  duration = 0.7,
  format = (n: number) => Math.round(n).toLocaleString(),
}: {
  value: number
  duration?: number
  format?: (n: number) => string
}) {
  const reduce = useReducedMotion()
  const from = useRef(0)
  const [shown, setShown] = useState(reduce ? value : 0)
  useEffect(() => {
    if (reduce) {
      setShown(value)
      from.current = value
      return
    }
    const controls = animate(from.current, value, {
      duration,
      ease: EASE,
      onUpdate: (v) => setShown(v),
    })
    from.current = value
    return () => controls.stop()
  }, [value, duration, reduce])
  return <>{format(shown)}</>
}
