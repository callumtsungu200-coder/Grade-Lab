import type { ReactNode } from 'react'
import Mascot from './Mascot'

/**
 * An empty state: Orbi, a short title, one or two sentences on what will
 * appear here and why, and optionally a button for the way forward.
 */
export default function Empty({
  title,
  children,
  action,
  compact = false,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
  /** smaller, for inside a panel */
  compact?: boolean
}) {
  return (
    <div className={'empty-state' + (compact ? ' compact' : '')}>
      <Mascot size={compact ? 64 : 92} />
      <p className="empty-title">{title}</p>
      {children && <p className="empty-text">{children}</p>}
      {action}
    </div>
  )
}
