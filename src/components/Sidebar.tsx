import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import Logo from './Logo.jsx'
import Model, { SubjectModel } from '../models'
import NoticesButton, { type Notice } from './NoticesButton'
import { IconChart, IconClose, IconHome, IconReview, IconSearch, IconSettings, IconSubjects } from './icons'
import { indicatorTransition } from '../ui/motion'

/* ---------------------------------------------------------------- Types */

export type ContentMode = 'cards' | 'quiz' | 'exam' | 'papers' | 'mock'
export type View = 'topics' | 'study'
/** 'flashcards' is the Review page; the key is kept so saved state still works. */
export type Page = 'dashboard' | 'subjects' | 'flashcards' | 'subject' | 'analytics' | 'settings'

export interface Subject {
  id: string
  name: string
  spec: string
  onlyCode?: string
  onlyBadge?: string
  onlyFilterLabel?: string
  topics: unknown[]
}

export interface GameSummary {
  level: number
  balance: number
  avatar?: string | null
}

export interface SidebarProps {
  subject: Subject
  subjectOrder: string[]
  subjects: Record<string, Subject>
  /** % of each subject's cards marked known, shown beside its name */
  pctBySubject?: Record<string, number>
  onSwitch: (id: string) => void
  onProfile?: () => void
  profileName?: string
  game?: GameSummary | null
  page: Page
  onGo: (page: Exclude<Page, 'subject'>) => void
  onSearch: () => void
  notices: Notice[]
  /** cards due for review today, shown beside Review */
  dueTotal?: number
  open: boolean
  onClose: () => void
}

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/* ------------------------------------------------------------ Component */

/** One nav row with the shared sliding active indicator. */
function NavItem({
  active,
  icon,
  label,
  trailing,
  onClick,
  subj,
}: {
  active: boolean
  icon: ReactNode
  label: string
  trailing?: ReactNode
  onClick: () => void
  subj?: string
}) {
  return (
    <button className={'nav-item' + (active ? ' active' : '')} aria-current={active ? 'page' : undefined} data-subj={subj} onClick={onClick}>
      {active && <motion.span layoutId="nav-active" className="nav-active" transition={indicatorTransition} />}
      <span className="nav-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="nav-label">{label}</span>
      {trailing}
    </button>
  )
}

/**
 * Left sidebar: logo, search, the main pages, a link to each subject and
 * the profile. Main pages use quiet line icons; subjects carry their own
 * colour illustrations. On phones and tablets it is a slide-in drawer.
 */
export default function Sidebar({
  subject,
  subjectOrder,
  subjects,
  pctBySubject = {},
  onSwitch,
  onProfile,
  profileName,
  game,
  page,
  onGo,
  onSearch,
  notices,
  dueTotal = 0,
  open,
  onClose,
}: SidebarProps) {
  const initial = (profileName || 'You').trim().charAt(0).toUpperCase()
  const avatar = game?.avatar || null
  const go = (fn: () => void) => () => {
    fn()
    onClose()
  }

  return (
    <>
      {open && <div className="sidebar-scrim" onClick={onClose} aria-hidden="true" />}

      <aside className={'sidebar' + (open ? ' open' : '')} aria-label="Main navigation">
        <div className="sidebar-top">
          <button type="button" className="sidebar-brand" onClick={go(() => onGo('dashboard'))} aria-label="Grade Lab, go to home">
            <Logo stacked />
          </button>
          <span className="sidebar-top-tools">
            <NoticesButton notices={notices} />
            <button className="icon-btn sidebar-close" onClick={onClose} aria-label="Close menu">
              <IconClose size={17} />
            </button>
          </span>
        </div>

        <button type="button" className="sidebar-search" onClick={go(onSearch)}>
          <IconSearch size={15} />
          <span>Search</span>
          <span className="sidebar-search-keys" aria-hidden="true">
            <kbd>{IS_MAC ? '⌘' : 'Ctrl'}</kbd>
            <kbd>K</kbd>
          </span>
        </button>

        <nav className="nav" aria-label="Main">
          <NavItem active={page === 'dashboard'} icon={<IconHome />} label="Home" onClick={go(() => onGo('dashboard'))} />
          <NavItem active={page === 'subjects'} icon={<IconSubjects />} label="Subjects" onClick={go(() => onGo('subjects'))} />
          <NavItem
            active={page === 'flashcards'}
            icon={<IconReview />}
            label="Review"
            trailing={dueTotal > 0 ? <span className="nav-count">{dueTotal > 99 ? '99+' : dueTotal}</span> : undefined}
            onClick={go(() => onGo('flashcards'))}
          />
          <NavItem active={page === 'analytics'} icon={<IconChart />} label="Progress" onClick={go(() => onGo('analytics'))} />
          <NavItem active={page === 'settings'} icon={<IconSettings />} label="Settings" onClick={go(() => onGo('settings'))} />
        </nav>

        <div className="sidebar-subjects">
          <p className="eyebrow sidebar-label">Subjects</p>
          <nav className="nav" aria-label="Subjects">
            {subjectOrder.map((id) => {
              const s = subjects[id]
              if (!s) return null
              const pct = pctBySubject[id] ?? 0
              return (
                <NavItem
                  key={id}
                  subj={id}
                  active={page === 'subject' && id === subject.id}
                  icon={<SubjectModel subject={id} size={24} />}
                  label={s.name}
                  trailing={<span className="nav-meta">{pct > 0 ? `${pct}%` : ''}</span>}
                  onClick={go(() => onSwitch(id))}
                />
              )
            })}
          </nav>
        </div>

        {onProfile && (
          <button className="sidebar-profile" onClick={go(onProfile)} title="Your profile, badges and shop">
            <span className={'avatar' + (avatar ? ' has-model' : '')}>{avatar ? <Model name={avatar} size={26} /> : initial}</span>
            <span className="sidebar-profile-text">
              <span className="sidebar-profile-name">{profileName || 'Profile'}</span>
              {game && (
                <span className="sidebar-profile-meta">
                  Level {game.level} · {game.balance.toLocaleString()} gems
                </span>
              )}
            </span>
          </button>
        )}
      </aside>
    </>
  )
}
