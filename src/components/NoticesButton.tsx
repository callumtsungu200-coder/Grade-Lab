import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { popoverMotion } from '../ui/motion'
import { IconArrowRight, IconBell } from './icons'

export interface Notice {
  id: string
  title: string
  detail?: string
  /** label for the action, e.g. "Review" */
  action?: string
  run?: () => void
}

/**
 * The bell and its list of notices: cards due, trial status, a failed
 * backup. Used in the sidebar on desktop and the top bar on phones.
 * `align` says which edge of the button the list lines up with.
 */
export default function NoticesButton({ notices, align = 'right' }: { notices: Notice[]; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  // Close on an outside click or Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="notices" ref={wrapRef}>
      <button
        type="button"
        className="icon-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label={notices.length ? `Notifications (${notices.length})` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="true"
      >
        <IconBell size={16} />
        {notices.length > 0 && <span className="notices-dot" aria-hidden="true" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className={'notices-pop ' + align} role="region" aria-label="Notifications" {...popoverMotion}>
            <p className="notices-title">Notifications</p>
            {notices.length === 0 ? (
              <p className="notices-empty">You&apos;re all caught up.</p>
            ) : (
              <ul className="notices-list">
                {notices.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      className="notice"
                      disabled={!n.run}
                      onClick={() => {
                        setOpen(false)
                        n.run?.()
                      }}
                    >
                      <span className="notice-text">
                        <span className="notice-title">{n.title}</span>
                        {n.detail && <span className="notice-detail">{n.detail}</span>}
                      </span>
                      {n.run && (
                        <span className="notice-go">
                          {n.action} <IconArrowRight size={12} />
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
