import { useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { overlayMotion, sheetMotion } from '../ui/motion'
import { loadSettings, setSetting } from '../settings.js'
import { isSoundOn, setSoundOn } from '../sounds'
import type { ThemePref } from '../theme'
import { IconClose, IconMonitor, IconMoon, IconSun } from './icons'
import Logo from './Logo.jsx'
import { LEADERBOARD_ON } from '../features'

export interface SettingsProps {
  themePref: ThemePref
  onThemePref: (pref: ThemePref) => void

  /** daily study target in minutes, shown on the dashboard */
  dailyGoal: number
  onDailyGoal: (minutes: number) => void

  name: string
  /** null for guests */
  email: string | null
  onSaveName: (name: string) => void
  onOpenProfile: () => void

  /** e.g. "Free trial — 5 days left" */
  planLabel: string
  planDetail: string
  /** Subscribe / create account; hidden once subscribed */
  onUpgrade?: () => void
  upgradeLabel?: string
  /** Stripe customer portal, for paying subscribers */
  portalLink?: string

  /** signed-in only */
  syncLabel?: string
  syncing?: boolean
  onBackup?: () => void

  subjectName: string
  onResetSubject: () => void

  onContact: () => void
  onSignOut?: () => void
  signOutLabel?: string
  onDeleteAccount?: () => Promise<{ ok: boolean; error?: string } | void>
  /** Save a copy of the student's data as a file. */
  onExport?: () => Promise<void> | void
  onOpenAdmin?: () => void
  /** The Subjects and exam boards section (src/components/study/StudySettings). */
  studySection?: ReactNode
}

const THEMES: { id: ThemePref; label: string; icon: ReactNode }[] = [
  { id: 'system', label: 'System', icon: <IconMonitor size={15} /> },
  { id: 'light', label: 'Light', icon: <IconSun size={15} /> },
  { id: 'dark', label: 'Dark', icon: <IconMoon size={15} /> },
]

const GOALS = [10, 20, 30, 45, 60]

function Row({ title, detail, children, danger = false }: { title: string; detail?: ReactNode; children?: ReactNode; danger?: boolean }) {
  return (
    <div className={'set-row' + (danger ? ' danger' : '')}>
      <div className="set-row-text">
        <span className="set-row-title">{title}</span>
        {detail && <span className="set-row-detail">{detail}</span>}
      </div>
      {children && <div className="set-row-control">{children}</div>}
    </div>
  )
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" className={'toggle' + (on ? ' on' : '')} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}>
      <span className="toggle-knob" />
    </button>
  )
}

/** Settings: appearance, study preferences, account, data and help. */
export default function Settings({
  themePref,
  onThemePref,
  dailyGoal,
  onDailyGoal,
  name,
  email,
  onSaveName,
  onOpenProfile,
  planLabel,
  planDetail,
  onUpgrade,
  upgradeLabel,
  portalLink,
  syncLabel,
  syncing = false,
  onBackup,
  subjectName,
  onResetSubject,
  onContact,
  onSignOut,
  signOutLabel = 'Sign out',
  onDeleteAccount,
  onExport,
  onOpenAdmin,
  studySection,
}: SettingsProps) {
  const [deckCel, setDeckCel] = useState<boolean>(() => loadSettings().deckCelebration)
  const [sound, setSound] = useState<boolean>(isSoundOn)

  const [nameDraft, setNameDraft] = useState(name === 'Guest' || name === 'You' ? '' : name)
  const nameChanged = nameDraft.trim() !== '' && nameDraft.trim() !== name

  const [delOpen, setDelOpen] = useState(false)
  const [delText, setDelText] = useState('')
  const [delBusy, setDelBusy] = useState(false)
  const [delError, setDelError] = useState('')
  const [exporting, setExporting] = useState(false)
  const exportData = async () => {
    if (!onExport || exporting) return
    setExporting(true)
    try {
      await onExport()
    } finally {
      setExporting(false)
    }
  }

  const canDelete = !!email && delText.trim().toLowerCase() === email.trim().toLowerCase()

  const confirmDelete = async () => {
    if (!canDelete || !onDeleteAccount) return
    setDelBusy(true)
    setDelError('')
    const res = await onDeleteAccount()
    if (res && res.ok === false) {
      setDelBusy(false)
      setDelError(res.error || 'Could not delete your account. Try again.')
    }
    // On success the app signs out and this screen unmounts.
  }

  return (
    <div className="settings">
      <header className="page-head">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-sub">Appearance, your subjects and exam boards, study preferences and your account.</p>
        </div>
      </header>

      <section className="set-section" aria-labelledby="set-appearance">
        <h2 className="set-title" id="set-appearance">Appearance</h2>
        <div className="set-card">
          <Row title="Theme" detail="System follows your device's light or dark setting.">
            <div className="seg" role="radiogroup" aria-label="Theme">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={themePref === t.id}
                  className={'seg-item' + (themePref === t.id ? ' active' : '')}
                  onClick={() => onThemePref(t.id)}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
          </Row>
        </div>
      </section>

      {studySection}

      <section className="set-section" aria-labelledby="set-study">
        <h2 className="set-title" id="set-study">Study</h2>
        <div className="set-card">
          <Row title="Daily study goal" detail="Your target for each day. The dashboard tracks your progress towards it.">
            <div className="seg" role="radiogroup" aria-label="Daily study goal">
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={dailyGoal === g}
                  className={'seg-item' + (dailyGoal === g ? ' active' : '')}
                  onClick={() => onDailyGoal(g)}
                >
                  {g} min
                </button>
              ))}
            </div>
          </Row>
          <Row title="Deck celebration" detail="Show a congratulations screen when you finish a deck.">
            <Toggle
              on={deckCel}
              label="Deck celebration"
              onChange={(v) => {
                setDeckCel(v)
                setSetting('deckCelebration', v)
              }}
            />
          </Row>
          <Row title="Quiz sounds" detail="Play a sound for right and wrong answers in quizzes.">
            <Toggle
              on={sound}
              label="Quiz sounds"
              onChange={(v) => {
                setSound(v)
                setSoundOn(v)
              }}
            />
          </Row>
        </div>
      </section>

      <section className="set-section" aria-labelledby="set-account">
        <h2 className="set-title" id="set-account">Account</h2>
        <div className="set-card">
          <Row title="Name" detail={LEADERBOARD_ON ? 'Shown on your profile and the leaderboard.' : 'Shown on your profile.'}>
            <form
              className="set-inline"
              onSubmit={(e) => {
                e.preventDefault()
                if (nameChanged) onSaveName(nameDraft.trim())
              }}
            >
              <input
                className="set-input"
                value={nameDraft}
                maxLength={40}
                placeholder="Your name"
                aria-label="Name"
                onChange={(e) => setNameDraft(e.target.value)}
              />
              <button type="submit" className="btn" disabled={!nameChanged}>
                Save
              </button>
            </form>
          </Row>
          <Row title="Email" detail={email ?? 'You are using Grade Lab as a guest. Progress is saved on this device only.'} />
          <Row title="Plan" detail={<>{planLabel}. {planDetail}</>}>
            {onUpgrade && (
              <button type="button" className="btn primary" onClick={onUpgrade}>
                {upgradeLabel}
              </button>
            )}
            {portalLink && (
              <a className="btn" href={portalLink} target="_blank" rel="noreferrer">
                Manage subscription
              </a>
            )}
          </Row>
          <Row title="Profile" detail={LEADERBOARD_ON ? 'Level, badges, shop and leaderboard.' : 'Level, badges and shop.'}>
            <button type="button" className="btn" onClick={onOpenProfile}>
              Open profile
            </button>
          </Row>
          {onOpenAdmin && (
            <Row title="Owner dashboard" detail="Manage accounts and see who has access.">
              <button type="button" className="btn" onClick={onOpenAdmin}>
                Open dashboard
              </button>
            </Row>
          )}
          {onSignOut && (
            <Row title={signOutLabel} detail={email ? 'Sign out of Grade Lab on this device.' : 'Lock Grade Lab on this device.'}>
              <button type="button" className="btn" onClick={onSignOut}>
                {signOutLabel}
              </button>
            </Row>
          )}
        </div>
      </section>

      <section className="set-section" aria-labelledby="set-data">
        <h2 className="set-title" id="set-data">Data</h2>
        <div className="set-card">
          {onBackup && (
            <Row title="Cloud backup" detail={syncLabel}>
              <button type="button" className="btn" onClick={onBackup} disabled={syncing}>
                {syncing ? 'Backing up…' : 'Back up now'}
              </button>
            </Row>
          )}
          <Row title={`Reset ${subjectName}`} detail="Clear every flashcard mark for this subject only. Other subjects are not affected.">
            <button type="button" className="btn" onClick={onResetSubject}>
              Reset progress
            </button>
          </Row>
          {onExport && (
            <Row title="Download my data" detail="Save a copy of everything Grade Lab holds about you, as a file.">
              <button type="button" className="btn" onClick={exportData} disabled={exporting}>
                {exporting ? 'Preparing…' : 'Download my data'}
              </button>
            </Row>
          )}
          {email && onDeleteAccount && (
            <Row danger title="Delete account" detail="Permanently remove your account and all your progress. This can't be undone.">
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  setDelText('')
                  setDelError('')
                  setDelOpen(true)
                }}
              >
                Delete account
              </button>
            </Row>
          )}
        </div>
      </section>

      <section className="set-section" aria-labelledby="set-help">
        <h2 className="set-title" id="set-help">Help</h2>
        <div className="set-card">
          <Row title="Contact" detail="Questions, access issues or feedback.">
            <button type="button" className="btn" onClick={onContact}>
              Get in touch
            </button>
          </Row>
          <Row title="Legal">
            <a className="btn" href="./privacy.html" target="_blank" rel="noopener">
              Privacy
            </a>
            <a className="btn" href="./terms.html" target="_blank" rel="noopener">
              Terms
            </a>
            <a className="btn" href="./subscription.html" target="_blank" rel="noopener">
              Subscription and refunds
            </a>
            <a className="btn" href="./copyright.html" target="_blank" rel="noopener">
              Copyright
            </a>
          </Row>
        </div>
      </section>

      <div className="set-about">
        <Logo />
        <p>GCSE revision, done properly.</p>
      </div>

      <AnimatePresence>
        {delOpen && (
          <motion.div
            className="modal-overlay"
            {...overlayMotion}
            onClick={() => !delBusy && setDelOpen(false)}
          >
            <motion.div
              className="modal-card del-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="del-title"
              {...sheetMotion}
              onClick={(e) => e.stopPropagation()}
            >
              <button type="button" className="modal-close" onClick={() => !delBusy && setDelOpen(false)} aria-label="Close"><IconClose size={18} /></button>
              <h2 id="del-title" style={{ marginTop: 0 }}>Delete your account?</h2>
              <p className="del-warn">
                This permanently deletes your account, your name and email, and all your progress, subject choices, badges and
                Gems, from Grade Lab and from this device. It cannot be undone.
              </p>
              <p className="del-warn">
                Deleting your account does not cancel a subscription.{' '}
                {portalLink ? (
                  <>
                    If you subscribe,{' '}
                    <a className="text-link" href={portalLink} target="_blank" rel="noreferrer">
                      cancel it first<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    .{' '}
                  </>
                ) : (
                  'If you subscribe, cancel it first. '
                )}
                Stripe, which takes payments, keeps its own payment records as the law requires.
              </p>
              <label className="del-label" htmlFor="del-email">Type your email to confirm: <b>{email}</b></label>
              <input
                id="del-email"
                className="input"
                type="email"
                value={delText}
                autoFocus
                placeholder="your email"
                onChange={(e) => {
                  setDelText(e.target.value)
                  setDelError('')
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canDelete) confirmDelete()
                  if (e.key === 'Escape' && !delBusy) setDelOpen(false)
                }}
              />
              {delError && <p className="form-error" role="alert">{delError}</p>}
              <div className="del-actions">
                <button className="btn" onClick={() => setDelOpen(false)} disabled={delBusy}>Cancel</button>
                <button className="btn danger" onClick={confirmDelete} disabled={delBusy || !canDelete}>
                  {delBusy ? 'Deleting…' : 'Delete my account'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
