import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { SUBJECTS, SUBJECT_ORDER, flattenCards } from './subjects.js'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import { PageTransition, overlayMotion, sheetMotion } from './ui/motion'
import PastPapersView from './components/PastPapersView'
import UnlockSetModal from './components/UnlockSetModal.jsx'
import { setKey, isSetUnlocked, useFreeSets, attachAccount, detachAccount } from './freeSets'
import { currentTrial, TRIAL_DAYS } from './trial'
import { logActivity } from './activity'
import { dayNumber, dueByDay as cardsDueByDay, dueCards, gatherSchedules, getAnchor, loadSchedule, recordReview, writeSchedules } from './srs'
import { SRS_KEY, hasProgress, mergeCloudBlob } from './progressSync'
import TopicsView from './components/TopicsView.jsx'
import StudyView from './components/StudyView.jsx'
import Toast from './components/Toast.jsx'
import Gate from './components/Gate.jsx'
import AuthGate from './components/AuthGate.jsx'
import Paywall from './components/Paywall.jsx'
import AdminDashboard from './components/AdminDashboard.jsx'
import Profile from './components/Profile.jsx'
import Shop from './components/Shop.jsx'
import Leaderboard from './components/Leaderboard.jsx'
import { LEADERBOARD_ON } from './features'
import Landing from './components/Landing.jsx'
import QuestionsView from './components/QuestionsView.jsx'
import QuizView from './components/QuizView.jsx'
import DeckComplete from './components/DeckComplete.jsx'
import { getSetting, setSetting } from './settings.js'
import { hasQuestions } from './questions/index.js'
import { loadCustom, saveCustom, customToCards } from './customCards.js'
import { AUTH_KEY } from './auth.js'
import { computeGame, equippedAvatar, recordQuiz, setPicture } from './gamification.js'
import { isSupabaseConfigured, supabase, fetchCloudProgress, saveCloudProgress, fetchPaid, upsertLeaderboard, deleteOwnAccount, fetchMyData } from './supabaseClient.js'
import { buildExport, clearDeviceData, collectDeviceData, downloadJson } from './deviceData'
import { OWNER_EMAILS, SUPPORT_EMAIL, STRIPE_PORTAL_LINK, NAME_OVERRIDES, PRICE_MONTHLY } from './supabaseConfig.js'
import { MOCK_SUBJECT_ID, hasMockPage } from './mockTopics'
import MockTopicsView from './components/MockTopicsView'
import SubjectHeader from './components/SubjectHeader'
import Analytics from './components/Analytics'
import Settings from './components/Settings'
import CommandPalette from './components/CommandPalette'
import Logo from './components/Logo.jsx'
import TopBar from './components/TopBar'
import SubjectsPage from './components/SubjectsPage'
import ReviewPage from './components/ReviewPage'
import Empty from './components/Empty'
import {
  IconBag,
  IconCards,
  IconChart,
  IconExam,
  IconHome,
  IconLogOut,
  IconMail,
  IconMonitor,
  IconMoon,
  IconPapers,
  IconQuiz,
  IconRefresh,
  IconReview,
  IconMenu,
  IconSettings,
  IconSubjects,
  IconSun,
  IconTrophy,
  IconUser,
} from './components/icons'
import { applyTheme, loadThemePref, saveThemePref, watchDeviceTheme } from './theme'
import { useStudyPrefs } from './catalogue/useStudyPrefs'
import { prefsFromProgress, studyView } from './catalogue/prefs'
import Onboarding from './components/study/Onboarding'
import StudySettings from './components/study/StudySettings'
import SpecOnlyList from './components/study/SpecOnlyList'

// Maths practice carries the question generator, so it loads when opened.
const MathsPractice = lazy(() => import('./components/maths/MathsPractice'))

// Gather every subject's progress from localStorage into one object for the cloud.
function gatherLocalProgress() {
  const all = {}
  SUBJECT_ORDER.forEach((id) => {
    try {
      const raw = localStorage.getItem(`gcse-flashcards-${id}-v1`)
      if (raw) all[id] = JSON.parse(raw)
    } catch {
      /* ignore */
    }
  })
  return all
}

// Progress plus spaced-repetition schedules, as stored in the cloud row.
function gatherCloudBlob() {
  const blob = gatherLocalProgress()
  const srs = gatherSchedules(SUBJECT_ORDER)
  if (Object.keys(srs).length) blob[SRS_KEY] = srs
  return blob
}

// Write a merged cloud blob back into this browser.
function writeCloudBlob(blob) {
  Object.entries(blob).forEach(([sid, obj]) => {
    if (sid === SRS_KEY) {
      writeSchedules(obj)
      return
    }
    try {
      localStorage.setItem(`gcse-flashcards-${sid}-v1`, JSON.stringify(obj))
    } catch {
      /* ignore */
    }
  })
}

const LAST_KEY = 'gcse-flashcards-last-subject'
const storeKey = (id) => `gcse-flashcards-${id}-v1`

// Short relative time for the "Saved 2m ago" label.
function relTime(at) {
  if (!at) return ''
  const s = Math.floor((Date.now() - at) / 1000)
  if (s < 5) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function loadProgress(id) {
  try {
    return JSON.parse(localStorage.getItem(storeKey(id))) || {}
  } catch {
    return {}
  }
}

function initialSubject() {
  try {
    const last = localStorage.getItem(LAST_KEY)
    if (last && SUBJECTS[last]) return last
  } catch {
    /* ignore */
  }
  return SUBJECT_ORDER[0]
}

function initialAccess() {
  try {
    if (localStorage.getItem(AUTH_KEY) === 'ok') return 'full'
  } catch {
    /* ignore */
  }
  return 'locked' // 'locked' | 'full' | 'demo'
}

export default function App() {
  const [access, setAccess] = useState(initialAccess)
  const [subjectId, setSubjectId] = useState(initialSubject)
  const [progress, setProgress] = useState(() => loadProgress(initialSubject()))
  // Data-safety refs (see the sync hotfix):
  // - subjectIdRef: the live subject id, for async callbacks that would
  //   otherwise capture a stale one.
  // - progressOwnerRef: which subject the in-memory `progress` belongs to; the
  //   persist effect refuses to write one subject's marks under another's key.
  // - syncedUserRef: the user already merged with the cloud this page session.
  const subjectIdRef = useRef(subjectId)
  subjectIdRef.current = subjectId
  const progressOwnerRef = useRef(subjectId)
  const syncedUserRef = useRef(null)
  const [view, setView] = useState('topics') // 'topics' | 'study'
  const [hideHT, setHideHT] = useState(false)
  const [hideOnly, setHideOnly] = useState(false)
  const [mode, setMode] = useState('all')
  const [session, setSession] = useState({ topicCode: null, cards: [], index: 0 })
  const [flipped, setFlipped] = useState(false)
  // Which way the current card leaves: 'known' (right), 'learning' (left) or null (plain fade).
  const [leaveDir, setLeaveDir] = useState(null)
  const [toast, setToast] = useState(null)
  const [deckDone, setDeckDone] = useState(null) // { count } while the celebration shows
  const celebratedRef = useRef(false) // guard: celebrate a deck only once per session
  const syncedRef = useRef(false) // true once the initial cloud→local sync has finished
  const [syncState, setSyncState] = useState({ status: 'idle', at: null }) // 'idle'|'saving'|'saved'|'error'
  const [nowTick, setNowTick] = useState(0) // ticks so the "saved 2m ago" label stays fresh
  const [user, setUser] = useState(null) // Supabase auth user (null if not logged in)
  const [paid, setPaid] = useState(false) // has this user paid for access?
  const [checkingPaid, setCheckingPaid] = useState(false)
  const [recovery, setRecovery] = useState(false) // password-reset flow in progress

  const [paywallOpen, setPaywallOpen] = useState(false) // paywall popup — opened on demand, never on login
  const [contactOpen, setContactOpen] = useState(false) // contact popup
  const [adminOpen, setAdminOpen] = useState(true) // owner sees the dashboard first
  const [contentMode, setContentMode] = useState('cards') // 'cards' | 'exam'
  const [profileOpen, setProfileOpen] = useState(false)
  const [shopOpen, setShopOpen] = useState(false)
  const [leaderboardOpen, setLeaderboardOpen] = useState(false)
  const [gameTick, setGameTick] = useState(0)
  const [themePref, setThemePref] = useState(loadThemePref) // 'system' | 'light' | 'dark'
  const [paletteOpen, setPaletteOpen] = useState(false) // Ctrl+K command palette
  const [dailyGoal, setDailyGoal] = useState(() => getSetting('dailyGoalMinutes')) // minutes
  const shellRef = useRef(false) // true while the signed-in app shell is on screen
  const [custom, setCustom] = useState(() => loadCustom(initialSubject()))
  const [mineOnly, setMineOnly] = useState(false) // show only the user's own cards
  const [showAuth, setShowAuth] = useState(false) // landing → auth
  const [authStart, setAuthStart] = useState('login') // which tab the auth screen opens on
  const [sidebarOpen, setSidebarOpen] = useState(false) // mobile drawer
  // 'dashboard' | 'subjects' | 'flashcards' | 'subject' | 'analytics' | 'settings'
  const [page, setPage] = useState('dashboard')
  const [activityTick, setActivityTick] = useState(0) // bumps when the activity log changes
  const [guestName, setGuestName] = useState(() => {
    try {
      return localStorage.getItem('gradelab-guest-name') || ''
    } catch {
      return ''
    }
  })

  // The student's own subjects, each with its exam board and tier. Until
  // some are chosen, every deck is shown, as it always was. Progress is
  // still read and saved for every deck (SUBJECT_ORDER), shown or not.
  const study = useStudyPrefs(user ? user.id : null)
  const studyShown = useMemo(() => studyView(study.prefs, SUBJECT_ORDER), [study.prefs])
  const subjectOrder = studyShown.deckIds ?? SUBJECT_ORDER
  const combinedDeck = studyShown.combinedOnly.includes(subjectId)

  // Owner accounts always have access; so do anyone who has paid.
  // Dev-only: `localStorage.setItem('gradelab-dev-owner', '1')` under
  // `npm run dev` simulates the owner account (full access, owner tools)
  // so those paths can be previewed without Supabase. Dead code in builds.
  const devOwner = import.meta.env.DEV && localStorage.getItem('gradelab-dev-owner') === '1'
  const isOwner =
    (!!user && OWNER_EMAILS.map((e) => e.toLowerCase()).includes((user.email || '').toLowerCase())) || devOwner
  const displayName = (() => {
    if (user) {
      // A name the user set themselves (user_metadata) wins; then any hardcoded
      // override; then the email as a last resort.
      const o = NAME_OVERRIDES[(user.email || '').toLowerCase()]
      const fn = user.user_metadata?.first_name || o?.first
      const ln = user.user_metadata?.last_name ?? o?.last
      if (fn) return `${fn}${ln ? ' ' + ln : ''}`
      return user.email
    }
    if (guestName.trim()) return guestName.trim()
    return access === 'demo' ? 'Guest' : 'You'
  })()
  // An account gets the free trial (TRIAL_DAYS, in trial.ts), then needs the subscription.
  // Guests (no account) have no trial: they can try the first flashcard in
  // each topic and are asked to create an account for anything more.
  // Dev-only: `localStorage.setItem('gradelab-dev-full', '1')` under `npm run dev`
  // previews full access without an account. Dead code in builds.
  const devFull = import.meta.env.DEV && localStorage.getItem('gradelab-dev-full') === '1'
  const subscribed = paid || isOwner || devFull
  const trial = currentTrial(user?.created_at)
  const onTrial = !subscribed && trial.active
  const hasAccess = subscribed || onTrial
  const isGuest = !user && !subscribed

  // Personal mock page. Dev-only: `localStorage.setItem('gradelab-dev-mock', '1')`
  // under `npm run dev` previews it without signing in. Dead code in builds.
  const devMock = import.meta.env.DEV && localStorage.getItem('gradelab-dev-mock') === '1'
  const showMock = hasMockPage(user?.email, subjectId) || (devMock && subjectId === MOCK_SUBJECT_ID)

  // Trial over and not subscribed. Sets unlocked under the earlier free plan
  // (5 free sets) stay open; nothing new can be unlocked.
  const isFree = !hasAccess
  const freeSets = useFreeSets()
  // Sets unlocked under the earlier free plan only count for accounts.
  const setOpen = (key) => !isGuest && freeSets.isUnlocked(key)
  const [setRequest, setSetRequest] = useState(null) // { key, label, kind, premiumOnly? }

  const subject = SUBJECTS[subjectId]
  const allCards = useMemo(() => [...flattenCards(subject), ...customToCards(custom)], [subject, custom])
  const hasHT = useMemo(() => allCards.some((c) => c.tier.includes('HT')), [allCards])
  const hasOnly = useMemo(
    () => allCards.some((c) => c.tier.includes(subject.onlyCode)),
    [allCards, subject],
  )

  const visibleByTier = useCallback(
    (card) => {
      if (hideHT && card.tier.includes('HT')) return false
      // Combined science is the separate-science deck without its separate-only cards.
      if ((hideOnly || combinedDeck) && card.tier.includes(subject.onlyCode)) return false
      return true
    },
    [hideHT, hideOnly, combinedDeck, subject],
  )

  // Appearance: apply the saved preference, and follow the device while it
  // is set to "system".
  useEffect(() => {
    applyTheme(themePref)
    if (themePref !== 'system') return
    return watchDeviceTheme(() => applyTheme('system'))
  }, [themePref])
  const changeTheme = useCallback((pref) => {
    saveThemePref(pref)
    setThemePref(pref)
  }, [])
  const changeDailyGoal = useCallback((minutes) => {
    setSetting('dailyGoalMinutes', minutes)
    setDailyGoal(minutes)
  }, [])

  // Ctrl+K / Cmd+K opens the command palette anywhere in the app shell.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        if (!shellRef.current) return
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Mobile drawer hygiene: close on Escape, and when the viewport grows
  // past the breakpoint (the persistent sidebar takes over there).
  useEffect(() => {
    if (!sidebarOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setSidebarOpen(false) }
    const mq = window.matchMedia('(min-width: 901px)')
    const onChange = (e) => { if (e.matches) setSidebarOpen(false) }
    window.addEventListener('keydown', onKey)
    mq.addEventListener('change', onChange)
    return () => {
      window.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onChange)
    }
  }, [sidebarOpen])

  // Reflect the active subject on the root element so CSS can theme the accent.
  useEffect(() => {
    document.documentElement.setAttribute('data-subject', subjectId)
    try {
      localStorage.setItem(LAST_KEY, subjectId)
    } catch {
      /* ignore */
    }
  }, [subjectId])

  // A Foundation student starts with Higher-only cards hidden; the toggle
  // on the topics page still shows them.
  const deckTier = studyShown.tierByDeck[subjectId]
  useEffect(() => {
    setHideHT(deckTier === 'foundation')
  }, [subjectId, deckTier])

  // If the open subject is no longer on the student's list, open the first that is.
  useEffect(() => {
    if (subjectOrder.length && !subjectOrder.includes(subjectId)) {
      switchSubject(subjectOrder[0])
      setPage((p) => (p === 'subject' ? 'subjects' : p))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectOrder, subjectId])

  // Persist progress whenever it changes — on this device for everyone;
  // the cloud copy is a full-access feature (see pushProgress).
  useEffect(() => {
    // Never write one subject's marks under another subject's key.
    if (progressOwnerRef.current !== subjectId) return
    try {
      localStorage.setItem(storeKey(subjectId), JSON.stringify(progress))
    } catch {
      /* ignore */
    }
  }, [progress, subjectId])

  const showToast = useCallback((msg) => {
    setToast({ msg, at: Date.now() })
  }, [])

  // Called when the user finishes a whole deck. Shows the cinematic celebration
  // (once per session) unless they've turned it off — otherwise a quiet toast.
  const finishDeck = useCallback(
    (count) => {
      if (celebratedRef.current) return
      celebratedRef.current = true
      if (getSetting('deckCelebration')) {
        setDeckDone({ count })
      } else {
        showToast('Deck complete')
      }
    },
    [showToast],
  )

  // Merge a user's cloud progress with whatever is in this browser, then keep the
  // union. This runs before any upload is allowed (syncedRef), so we can never
  // clobber saved progress with an empty/stale local copy on login.
  const syncFromCloud = useCallback(async (u) => {
    if (!u) return
    const cloud = await fetchCloudProgress(u.id)
    const local = gatherCloudBlob()
    const cloudHas = cloud && Object.keys(cloud).length

    if (cloudHas) {
      // Union of subjects; within a subject, union of card marks (cloud wins on
      // conflict); spaced-repetition schedules keep the latest review per card.
      const merged = mergeCloudBlob(local, cloud)
      writeCloudBlob(merged)
      // Reload whichever subject is open NOW — not the one open when this
      // callback was created.
      const current = subjectIdRef.current
      progressOwnerRef.current = current
      setProgress(loadProgress(current))
      // Push the merged result back so the cloud gains any local-only marks.
      saveCloudProgress(u.id, merged)
      setSyncState({ status: 'saved', at: Date.now() })
      showToast('Progress synced')
    } else if (hasProgress(local)) {
      // Cloud empty but we have local progress — seed the cloud from it.
      saveCloudProgress(u.id, local)
      setSyncState({ status: 'saved', at: Date.now() })
    }
    // Only now is it safe to let the debounced uploader run.
    syncedRef.current = true
  }, [showToast])

  // Re-check whether the user has paid (used after returning from Stripe).
  const refreshPaid = useCallback(async () => {
    if (!user) return
    setCheckingPaid(true)
    const p = await fetchPaid(user.id)
    setPaid(p)
    setCheckingPaid(false)
    if (!p) showToast('No payment found yet. It can take a few seconds to come through.')
  }, [user, showToast])

  // Watch the Supabase auth session (only when configured).
  useEffect(() => {
    if (!isSupabaseConfigured) return
    const handle = (u) => {
      setUser(u)
      if (u) {
        fetchPaid(u.id).then(setPaid)
        // Supabase re-announces the session on every tab/app focus and every
        // token refresh. Merge with the cloud only once per user per page
        // session; the debounced uploader keeps the cloud current after that.
        if (syncedUserRef.current !== u.id) {
          syncedUserRef.current = u.id
          syncFromCloud(u)
          attachAccount(u.id)
        }
      } else {
        setPaid(false)
        syncedRef.current = false
        syncedUserRef.current = null
        detachAccount()
      }
    }
    supabase.auth.getSession().then(({ data }) => handle(data.session?.user ?? null))
    const { data: sub } = supabase.auth.onAuthStateChange((event, sess) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      handle(sess?.user ?? null)
    })
    return () => sub.subscription.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Upload the current progress to the cloud and report the outcome so the UI can
  // show a live "Saved" status. Returns the save result.
  const pushProgress = useCallback(async () => {
    if (!isSupabaseConfigured || !user) return { ok: false }
    if (!Object.keys(gatherLocalProgress()).length) return { ok: false, empty: true }
    const blob = gatherCloudBlob()
    setSyncState((s) => ({ status: 'saving', at: s.at }))
    const res = await saveCloudProgress(user.id, blob)
    if (res && res.ok) setSyncState({ status: 'saved', at: Date.now() })
    else if (res && res.error) setSyncState((s) => ({ status: 'error', at: s.at }))
    return res || { ok: false }
  }, [user])

  // Manual "Back up now" — force an immediate upload.
  const backupNow = useCallback(async () => {
    const res = await pushProgress()
    if (res.ok) showToast('Progress backed up')
    else if (res.empty) showToast('Nothing to back up yet. Study a few cards first.')
    else showToast('Backup failed. Check your connection and try again.')
  }, [pushProgress, showToast])

  // Debounced push of all progress to the cloud whenever it changes (only if logged in).
  useEffect(() => {
    if (!isSupabaseConfigured || !user) return
    // Never upload before the initial download/merge has run — that would wipe
    // saved progress with an empty/stale local copy.
    if (!syncedRef.current) return
    if (!Object.keys(gatherLocalProgress()).length) return
    const t = setTimeout(() => pushProgress(), 800)
    return () => clearTimeout(t)
  }, [progress, subjectId, user, pushProgress])

  // Keep the "saved 2m ago" label fresh.
  useEffect(() => {
    const id = setInterval(() => setNowTick((t) => t + 1), 30000)
    return () => clearInterval(id)
  }, [])

  const unlock = useCallback(() => {
    try {
      localStorage.setItem(AUTH_KEY, 'ok')
    } catch {
      /* ignore */
    }
    setAccess('full')
  }, [])
  const enterDemo = useCallback(() => {
    setShowAuth(false)
    setAccess('demo')
  }, [])
  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut()
      } catch {
        /* ignore */
      }
      setUser(null)
      setPaid(false)
    }
    try {
      localStorage.removeItem(AUTH_KEY)
    } catch {
      /* ignore */
    }
    setAccess('locked')
  }, [])

  // Self-service account deletion. On success we sign the user out (which returns
  // them to the landing page). Returns { ok, error } so the modal can show errors.
  const handleDeleteAccount = useCallback(async () => {
    const res = await deleteOwnAccount()
    if (res.ok) {
      setProfileOpen(false)
      await signOut()
      showToast('Your account has been deleted.')
      // Take the student's data off this device too. The page is reloaded so
      // nothing still held in memory is written back afterwards.
      setTimeout(() => {
        try {
          clearDeviceData(localStorage)
        } catch {
          /* storage blocked */
        }
        window.location.reload()
      }, 1800)
    }
    return res
  }, [signOut, showToast])

  // "Download my data": the account's rows and this device's copy, as a file.
  const handleExport = useCallback(async () => {
    const account = user ? await fetchMyData(user.id) : null
    let device = {}
    try {
      device = collectDeviceData(localStorage)
    } catch {
      /* storage blocked */
    }
    downloadJson('grade-lab-my-data.json', buildExport(account, device, new Date()))
    showToast('Your data has been saved as a file.')
  }, [user, showToast])

  const switchSubject = useCallback((id) => {
    if (!SUBJECTS[id]) return
    setSubjectId(id)
    progressOwnerRef.current = id
    setProgress(loadProgress(id))
    setCustom(loadCustom(id))
    setView('topics')
    setContentMode((m) => (m === 'mock' ? 'cards' : m)) // the mock page belongs to one subject
    setHideHT(false)
    setHideOnly(false)
    setMode('all')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const collectCards = useCallback(
    (topicCode) =>
      allCards.filter(
        (c) =>
          (topicCode === 'ALL' || c.code === topicCode) &&
          visibleByTier(c) &&
          (!mineOnly || c.custom),
      ),
    [allCards, visibleByTier, mineOnly],
  )

  const applyMode = useCallback(
    (list, m) => {
      if (m === 'all') return list
      return list.filter((c) => {
        const st = progress[c.id]
        if (m === 'learning') return st !== 'known'
        if (m === 'unseen') return !st
        if (m === 'known') return st === 'known'
        return true
      })
    },
    [progress],
  )

  // Spaced repetition: this subject's cards due for review today.
  // Free plan: only decks the user has unlocked (and their own cards).
  const dueNow = useMemo(() => {
    const allowed = allCards.filter(
      (c) => visibleByTier(c) && (!isFree || c.custom || setOpen(setKey.cards(subjectId, c.code))),
    )
    return dueCards(allowed, progress, loadSchedule(subjectId), getAnchor(), dayNumber())
    // activityTick re-reads schedules after every mark; freeSets.used after an unlock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allCards, visibleByTier, progress, subjectId, isFree, freeSets.used, activityTick])

  const startSession = useCallback(
    (topicCode) => {
      const cards = topicCode === 'DUE' ? dueNow : applyMode(collectCards(topicCode), mode)
      celebratedRef.current = false
      setLeaveDir(null)
      setSession({ topicCode, cards, index: 0 })
      setFlipped(false)
      setView('study')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [applyMode, collectCards, mode, dueNow],
  )

  const startMockSession = useCallback((title, cards) => {
    celebratedRef.current = false
    setSession({ topicCode: 'MOCK', title, cards, index: 0 })
    setFlipped(false)
    setView('study')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const goTopics = useCallback(() => setView('topics'), [])

  const next = useCallback(() => {
    setLeaveDir(null)
    setSession((s) => {
      if (s.index < s.cards.length - 1) {
        setFlipped(false)
        return { ...s, index: s.index + 1 }
      }
      if (s.cards.length > 0) finishDeck(s.cards.length)
      return s
    })
  }, [finishDeck])

  const prev = useCallback(() => {
    setLeaveDir(null)
    setSession((s) => {
      if (s.index > 0) {
        setFlipped(false)
        return { ...s, index: s.index - 1 }
      }
      return s
    })
  }, [])

  const mark = useCallback(
    (status) => {
      // Log outside the state updater so StrictMode's double-invoke can't
      // record the same mark twice.
      const cur = session.cards[session.index]
      setLeaveDir(status)
      if (cur) {
        recordReview(subjectId, cur.id, status, progress[cur.id])
        logActivity({ t: status, s: subjectId, c: cur.code })
        setActivityTick((t) => t + 1)
      }
      setSession((s) => {
        const card = s.cards[s.index]
        if (!card) return s
        const nextProgress = { ...progress, [card.id]: status }
        setProgress(nextProgress)

        if (mode !== 'all' && s.topicCode !== 'DUE' && s.topicCode !== 'MOCK') {
          // Rebuild the filtered list, trying to keep our place.
          const base = allCards.filter(
            (c) => (s.topicCode === 'ALL' || c.code === s.topicCode) && visibleByTier(c),
          )
          const rebuilt = base.filter((c) => {
            const st = nextProgress[c.id]
            if (mode === 'learning') return st !== 'known'
            if (mode === 'unseen') return !st
            if (mode === 'known') return st === 'known'
            return true
          })
          if (rebuilt.length === 0) {
            finishDeck(base.length)
            return { ...s, cards: [], index: 0 }
          }
          let idx = rebuilt.findIndex((c) => c.id === card.id)
          if (idx === -1) idx = Math.min(s.index, rebuilt.length - 1)
          setFlipped(false)
          return { ...s, cards: rebuilt, index: idx }
        }

        if (s.index < s.cards.length - 1) {
          setFlipped(false)
          return { ...s, index: s.index + 1 }
        }
        finishDeck(s.cards.length)
        return s
      })
    },
    [allCards, mode, progress, visibleByTier, finishDeck, session, subjectId],
  )

  const shuffle = useCallback(() => {
    setSession((s) => {
      const cards = [...s.cards]
      for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[cards[i], cards[j]] = [cards[j], cards[i]]
      }
      return { ...s, cards, index: 0 }
    })
    setFlipped(false)
    showToast('Shuffled')
  }, [showToast])

  const changeMode = useCallback(
    (m) => {
      setMode(m)
      setSession((s) => ({
        ...s,
        cards: (() => {
          if (s.topicCode === 'DUE') return s.cards // a review queue isn't re-filtered
          const base = allCards.filter(
            (c) => (s.topicCode === 'ALL' || c.code === s.topicCode) && visibleByTier(c),
          )
          if (m === 'all') return base
          return base.filter((c) => {
            const st = progress[c.id]
            if (m === 'learning') return st !== 'known'
            if (m === 'unseen') return !st
            if (m === 'known') return st === 'known'
            return true
          })
        })(),
        index: 0,
      }))
      setFlipped(false)
    },
    [allCards, progress, visibleByTier],
  )

  const resetSubject = useCallback(() => {
    if (
      window.confirm(
        `Reset your progress for ${subject.name}? This clears every mark for this subject only.`,
      )
    ) {
      setProgress({})
      showToast(`${subject.name} progress reset`)
    }
  }, [subject, showToast])

  const addCustomCard = useCallback((q, a, code, topicName) => {
    const question = (q || '').trim()
    const answer = (a || '').trim()
    if (!question || !answer) return
    const card = {
      id: `MINE|${Date.now()}-${Math.round(Math.random() * 1e6)}`,
      q: question,
      a: answer,
      code: code || 'MINE',
      topicName: topicName || 'My flashcards',
    }
    setCustom((cur) => {
      const next = [...cur, card]
      saveCustom(subjectId, next)
      return next
    })
    showToast('Card added')
  }, [subjectId, showToast])

  // Let the user rename themselves. Logged-in users save to their Supabase
  // account (syncs across devices); guests save to this browser.
  const saveName = useCallback(
    async (raw) => {
      const name = (raw || '').trim().slice(0, 40)
      if (!name) return
      if (user && isSupabaseConfigured) {
        const [first, ...rest] = name.split(/\s+/)
        const last = rest.join(' ')
        const { data, error } = await supabase.auth.updateUser({
          data: { first_name: first, last_name: last },
        })
        if (error) {
          showToast('Could not update your name. Try again.')
          return
        }
        if (data?.user) setUser(data.user)
      } else {
        setGuestName(name)
        try {
          localStorage.setItem('gradelab-guest-name', name)
        } catch {
          /* ignore */
        }
      }
      showToast('Name updated')
    },
    [user, showToast],
  )

  const promptUnlock = useCallback(() => {
    if (user) {
      setPaywallOpen(true)
    } else {
      // Guests keep their place: the sign-up screen's Back returns to the app.
      setShowAuth(true)
    }
  }, [user])

  // Access gate. Runs `proceed` straight away for full access (subscribed or
  // on trial) or a set unlocked under the earlier free plan; otherwise shows
  // the "trial ended" prompt.
  const requestSet = useCallback(
    (req, proceed) => {
      if (hasAccess || (isGuest ? req.guestPreview : !req.premiumOnly && isSetUnlocked(req.key))) {
        proceed()
        return
      }
      setSetRequest(req)
    },
    [hasAccess, isGuest],
  )
  const closeSet = useCallback(() => setSetRequest(null), [])

  // Guests: the one free card in the deck being studied (its first card).
  const guestFreeId = useMemo(() => {
    if (!isGuest) return null
    const first = allCards.find((c) => c.code === session.topicCode && !c.custom && visibleByTier(c))
    return first ? first.id : null
  }, [isGuest, allCards, session.topicCode, visibleByTier])
  const studyCard = session.cards[session.index]
  const guestLocked = isGuest && !!studyCard && !studyCard.custom && studyCard.id !== guestFreeId
  // The first time a guest moves past the free card in a deck, say why the
  // next one is locked. After that the locked card itself explains.
  const guestNudged = useRef('')
  useEffect(() => {
    if (!guestLocked || view !== 'study' || page !== 'subject') return
    const deck = subjectId + ':' + session.topicCode
    if (guestNudged.current === deck) return
    guestNudged.current = deck
    const t = subject.topics.find((x) => x.code === session.topicCode)
    setSetRequest({ key: deck, label: t ? `${t.code} ${t.name}` : subject.name, kind: 'cards' })
  }, [guestLocked, view, page, subjectId, session.topicCode, subject])
  const upgradeFromSet = useCallback(() => {
    closeSet()
    promptUnlock()
  }, [closeSet, promptUnlock])

  const removeCustomCard = useCallback((id) => {
    setCustom((cur) => {
      const next = cur.filter((c) => c.id !== id)
      saveCustom(subjectId, next)
      return next
    })
  }, [subjectId])

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL)
      showToast('Email address copied')
    } catch {
      window.prompt('Copy our contact email:', SUPPORT_EMAIL)
    }
  }, [showToast])

  // Keyboard shortcuts while studying.
  useEffect(() => {
    if (view !== 'study' || page !== 'subject' || paletteOpen) return
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target && /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return
      switch (e.key) {
        case ' ':
        case 'Enter':
          e.preventDefault()
          setFlipped((f) => !f)
          break
        case 'ArrowRight':
          e.preventDefault()
          next()
          break
        case 'ArrowLeft':
          e.preventDefault()
          prev()
          break
        case 'k':
        case 'K':
          mark('known')
          break
        case 'j':
        case 'J':
          mark('learning')
          break
        default:
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, page, paletteOpen, next, prev, mark])

  // Overall stats for the visible cards.
  const stats = useMemo(() => {
    const vis = allCards.filter(visibleByTier)
    let known = 0
    let learning = 0
    vis.forEach((c) => {
      if (progress[c.id] === 'known') known++
      else if (progress[c.id] === 'learning') learning++
    })
    const total = vis.length
    return { known, learning, unseen: total - known - learning, total, pct: total ? Math.round((known / total) * 100) : 0 }
  }, [allCards, progress, visibleByTier])

  // Live "saved" label for the footer (nowTick keeps it fresh).
  const syncLabel = useMemo(() => {
    void nowTick
    if (syncState.status === 'saving') return 'Saving…'
    if (syncState.status === 'error') return 'Save failed. Tap Back up now'
    if (syncState.at) return `Saved ${relTime(syncState.at)}`
    return 'Progress syncs to your account'
  }, [syncState, nowTick])

  // Gamification: recompute whenever progress, the active subject, custom cards
  // or a manual tick (shop purchase / finished quiz) changes.
  const refreshGame = useCallback(() => setGameTick((t) => t + 1), [])
  const game = useMemo(() => computeGame(), [progress, subjectId, custom, gameTick])
  const headerGame = useMemo(
    () => ({
      level: game.level,
      balance: game.balance,
      avatar: equippedAvatar(game.game),
    }),
    [game],
  )

  // Dashboard navigation + data. The current subject's in-memory progress
  // is merged over the localStorage snapshot because the persist effect
  // runs after render — without this the dashboard would lag one mark.
  const progressBySubject = useMemo(
    () => ({ ...gatherLocalProgress(), [subjectId]: progress }),
    [progress, subjectId],
  )
  // Profile, shop and leaderboard sit on top of whichever page is open.
  const closeExtras = useCallback(() => {
    setProfileOpen(false)
    setShopOpen(false)
    setLeaderboardOpen(false)
  }, [])
  const goPage = useCallback((p) => {
    closeExtras()
    setPage(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])
  // % of each subject's cards marked known, for the sidebar.
  const pctBySubject = useMemo(() => {
    const out = {}
    SUBJECT_ORDER.forEach((id) => {
      const s = SUBJECTS[id]
      if (!s) return
      const cards = flattenCards(s)
      const prog = progressBySubject[id] || {}
      const known = cards.reduce((n, c) => n + (prog[c.id] === 'known' ? 1 : 0), 0)
      out[id] = cards.length ? Math.round((known / cards.length) * 100) : 0
    })
    return out
  }, [progressBySubject])
  const openSubject = useCallback(
    (id) => {
      switchSubject(id)
      closeExtras()
      setPage('subject')
    },
    [switchSubject],
  )
  const quickAction = useCallback(
    (m, id) => {
      if (id && id !== subjectId) switchSubject(id)
      setContentMode(m)
      if (view === 'study') setView('topics')
      closeExtras()
      setPage('subject')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [switchSubject, subjectId, view],
  )

  // Reviews due, for the home screen (free plan: unlocked decks only): how many
  // per subject today, and how many across every subject on each of the next
  // seven days.
  const { dueBySubject, dueByDay } = useMemo(() => {
    const today = dayNumber()
    const anchor = getAnchor(today)
    const bySubject = {}
    const byDay = Array.from({ length: 7 }, () => 0)
    subjectOrder.forEach((id) => {
      const s = SUBJECTS[id]
      if (!s) return
      const prog = id === subjectId ? progress : progressBySubject[id] || {}
      const cards = flattenCards(s).filter((c) => !isFree || setOpen(setKey.cards(id, c.code)))
      const days = cardsDueByDay(cards, prog, loadSchedule(id), anchor, today, 7)
      bySubject[id] = days[0]
      days.forEach((n, i) => {
        byDay[i] += n
      })
    })
    return { dueBySubject: bySubject, dueByDay: byDay }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressBySubject, progress, subjectId, subjectOrder, isFree, freeSets.used, activityTick])

  // "Review due cards" from the dashboard: switch subject first if needed, then
  // start the review once that subject's cards are loaded.
  const [pendingReview, setPendingReview] = useState(null)
  const reviewDue = useCallback(
    (id) => {
      setContentMode('cards')
      closeExtras()
      setPage('subject')
      if (id && id !== subjectId) {
        switchSubject(id)
        setPendingReview(id)
      } else {
        startSession('DUE')
      }
    },
    [subjectId, switchSubject, startSession],
  )
  useEffect(() => {
    if (pendingReview && pendingReview === subjectId) {
      setPendingReview(null)
      startSession('DUE')
    }
  }, [pendingReview, subjectId, startSession])

  // Open one topic's flashcards from anywhere (the command palette). Always
  // goes through `pendingTopic`, so the session starts from a render that
  // already has the right subject's cards.
  const [pendingTopic, setPendingTopic] = useState(null) // { id, code }
  const openTopic = useCallback(
    (id, code) => {
      setContentMode('cards')
      setMineOnly(false)
      closeExtras()
      setPage('subject')
      if (id !== subjectId) switchSubject(id)
      setPendingTopic({ id, code })
    },
    [subjectId, switchSubject],
  )
  useEffect(() => {
    if (!pendingTopic || pendingTopic.id !== subjectId || mineOnly) return
    const { code } = pendingTopic
    setPendingTopic(null)
    const t = subject.topics.find((x) => x.code === code)
    requestSet(
      { key: setKey.cards(subjectId, code), label: t ? `${code} ${t.name}` : code, kind: 'cards' },
      () => startSession(code),
    )
  }, [pendingTopic, subjectId, mineOnly, subject, requestSet, startSession])

  // Everything the command palette can search and run.
  const commands = useMemo(() => {
    const list = [
      { id: 'page-dashboard', group: 'Go to', label: 'Home', keywords: 'dashboard overview today', icon: <IconHome />, run: () => goPage('dashboard') },
      { id: 'page-subjects', group: 'Go to', label: 'Subjects', keywords: 'all subjects list', icon: <IconSubjects />, run: () => goPage('subjects') },
      { id: 'page-flashcards', group: 'Go to', label: 'Review', keywords: 'flashcards due spaced repetition cards', icon: <IconReview />, run: () => goPage('flashcards') },
      { id: 'page-analytics', group: 'Go to', label: 'Progress', keywords: 'analytics stats charts mastery activity', icon: <IconChart />, run: () => goPage('analytics') },
      { id: 'page-settings', group: 'Go to', label: 'Settings', keywords: 'preferences account appearance subjects exam boards tier', icon: <IconSettings />, run: () => goPage('settings') },
      { id: 'page-maths', group: 'Go to', label: 'Maths practice', keywords: 'mathematics worksheet generator quiz questions papers', icon: <IconQuiz />, run: () => goPage('maths') },
      { id: 'page-profile', group: 'Go to', label: 'Profile', keywords: 'badges level xp', icon: <IconUser />, run: () => setProfileOpen(true) },
      { id: 'page-shop', group: 'Go to', label: 'Shop', keywords: 'gems avatar buy', icon: <IconBag />, run: () => setShopOpen(true) },
      ...(LEADERBOARD_ON
        ? [{ id: 'page-leaderboard', group: 'Go to', label: 'Leaderboard', keywords: 'ranking xp', icon: <IconTrophy />, run: () => setLeaderboardOpen(true) }]
        : []),
    ]
    const modes = [
      ['cards', 'Flashcards', <IconCards key="i" />],
      ['quiz', 'Quizzes', <IconQuiz key="i" />],
      ['exam', 'Exam questions', <IconExam key="i" />],
      ['papers', 'Past papers', <IconPapers key="i" />],
    ]
    modes.forEach(([m, label, icon]) => {
      list.push({
        id: `mode-${m}`,
        group: subject.name,
        label,
        keywords: subject.name,
        icon,
        run: () => quickAction(m),
      })
    })
    subjectOrder.forEach((id) => {
      const sub = SUBJECTS[id]
      if (!sub) return
      list.push({ id: `subject-${id}`, group: 'Subjects', label: sub.name, keywords: sub.spec, hint: sub.spec, subj: id, run: () => openSubject(id) })
    })
    list.push(
      { id: 'theme-light', group: 'Appearance', label: 'Use light theme', keywords: 'appearance mode', icon: <IconSun />, run: () => changeTheme('light') },
      { id: 'theme-dark', group: 'Appearance', label: 'Use dark theme', keywords: 'appearance mode night', icon: <IconMoon />, run: () => changeTheme('dark') },
      { id: 'theme-system', group: 'Appearance', label: 'Match device theme', keywords: 'appearance mode system auto', icon: <IconMonitor />, run: () => changeTheme('system') },
      { id: 'act-contact', group: 'Actions', label: 'Contact support', keywords: 'help email', icon: <IconMail />, run: () => setContactOpen(true) },
    )
    if (user) {
      list.push(
        { id: 'act-backup', group: 'Actions', label: 'Back up now', keywords: 'sync cloud save', icon: <IconRefresh />, run: () => backupNow() },
        { id: 'act-signout', group: 'Actions', label: 'Sign out', keywords: 'log out', icon: <IconLogOut />, run: () => signOut() },
      )
    }
    subjectOrder.forEach((id) => {
      const sub = SUBJECTS[id]
      if (!sub) return
      sub.topics.forEach((t) => {
        list.push({
          id: `topic-${id}-${t.code}`,
          group: 'Topics',
          label: t.name,
          keywords: `${t.code} ${sub.name} ${t.group || ''}`,
          hint: `${sub.name}, ${t.code}`,
          subj: id,
          run: () => openTopic(id, t.code),
        })
      })
    })
    return list
  }, [subject, subjectOrder, user, goPage, quickAction, openSubject, openTopic, changeTheme, backupNow, signOut])

  // Push the player's score to the global leaderboard (debounced) when signed
  // in, unless the leaderboard is switched off (features.ts).
  useEffect(() => {
    if (!LEADERBOARD_ON || !isSupabaseConfigured || !user) return
    const t = setTimeout(() => {
      upsertLeaderboard({
        id: user.id,
        name: displayName,
        xp: game.xp,
        level: game.level,
        rank: game.rank.name,
      })
    }, 1200)
    return () => clearTimeout(t)
  }, [user, game.xp, game.level, displayName])

  shellRef.current = false
  if (isSupabaseConfigured) {
    if (recovery) {
      return <AuthGate recovery onRecovered={() => setRecovery(false)} />
    }
    if (!user && (access !== 'demo' || showAuth)) {
      if (!showAuth) {
        return (
          <Landing
            onStart={() => { setAuthStart('login'); setShowAuth(true) }}
            onSignup={() => { setAuthStart('signup'); setShowAuth(true) }}
            onDemo={enterDemo}
          />
        )
      }
      // Guests reach this from "Create free account" and go straight back to
      // the app with Back; visitors from the landing page go back to it.
      return (
        <AuthGate
          onDemo={enterDemo}
          startMode={access === 'demo' ? 'signup' : authStart}
          onBack={() => setShowAuth(false)}
          backLabel={access === 'demo' ? 'Back to Grade Lab' : 'Back to home'}
        />
      )
    }
  } else if (access === 'locked') {
    return <Gate onUnlock={unlock} onDemo={enterDemo} />
  }

  // The owner account is for watching, not answering — show the dashboard.
  if (user && isOwner && adminOpen) {
    return (
      <AdminDashboard user={user} onExit={() => setAdminOpen(false)} />
    )
  }

  // First-run questions, for accounts (and the password mode), once the
  // account's saved choices have loaded. Guests keep browsing every subject
  // and can choose theirs in Settings.
  if (study.ready && study.prefs.onboardedAt == null && (user || access === 'full' || devFull) && !isOwner) {
    const marked = Object.entries(gatherLocalProgress())
      .filter(([, marks]) => marks && Object.keys(marks).length > 0)
      .map(([id]) => id)
    const hasChoices = Object.keys(study.prefs.subjects).length > 0
    return (
      <Onboarding
        initial={hasChoices ? study.prefs : prefsFromProgress(marked, Date.now())}
        prefilled={!hasChoices && marked.length > 0}
        onDone={(next) => study.update(() => next)}
        name={displayName}
        picture={headerGame.avatar}
        onPicture={(name) => {
          setPicture(name)
          refreshGame()
        }}
      />
    )
  }

  shellRef.current = true

  // Notifications: only things that are true right now.
  const notices = []
  const dueTotal = Object.values(dueBySubject).reduce((a, n) => a + n, 0)
  if (dueTotal > 0) {
    const dueId = subjectOrder.reduce((best, id) => ((dueBySubject[id] || 0) > (dueBySubject[best] || 0) ? id : best), subjectOrder[0])
    notices.push({
      id: 'due',
      title: `${dueTotal.toLocaleString()} ${dueTotal === 1 ? 'card is' : 'cards are'} due for review`,
      detail: `Start with ${SUBJECTS[dueId].name}`,
      action: 'Review',
      run: () => reviewDue(dueId),
    })
  }
  if (isGuest) {
    notices.push({
      id: 'guest',
      title: `Start your ${TRIAL_DAYS}-day free trial`,
      detail: 'Create a free account to open everything. No card details needed',
      action: 'Sign up',
      run: promptUnlock,
    })
  } else if (onTrial) {
    notices.push({
      id: 'trial',
      title: `Free trial: ${trial.daysLeft} ${trial.daysLeft === 1 ? 'day' : 'days'} left`,
      detail: `Full access is ${PRICE_MONTHLY} a month afterwards`,
      action: user ? 'Subscribe' : 'Sign up',
      run: promptUnlock,
    })
  } else if (!subscribed) {
    notices.push({
      id: 'trial-ended',
      title: 'Your free trial has ended',
      detail: `Subscribe for ${PRICE_MONTHLY} a month to open everything again`,
      action: user ? 'Subscribe' : 'Sign up',
      run: promptUnlock,
    })
  }
  if (user && syncState.status === 'error') {
    notices.push({ id: 'sync', title: 'Cloud backup failed', detail: 'Your progress is still saved on this device', action: 'Retry', run: backupNow })
  }

  const studying = view === 'study' && (contentMode === 'cards' || contentMode === 'mock')
  // 'shop' | 'leaderboard' | 'profile' | null: a page opened from the profile, shown in place of `page`.
  const extra = shopOpen ? 'shop' : leaderboardOpen ? 'leaderboard' : profileOpen ? 'profile' : null
  return (
    <div className="app">

      {!subscribed && (
        <div className="demo-banner">
          <span>
            {isGuest
              ? 'You’re a guest. The first flashcard in each topic is free.'
              : onTrial
                ? `Free trial, ${trial.daysLeft} ${trial.daysLeft === 1 ? 'day' : 'days'} left`
                : 'Your free trial has ended'}
          </span>
          <button className="demo-signin" onClick={promptUnlock}>
            {user ? `Subscribe for ${PRICE_MONTHLY} a month` : `Start ${TRIAL_DAYS}-day free trial`}
          </button>
        </div>
      )}

      <div className="app-shell">
      <Sidebar
        subject={subject}
        subjectOrder={subjectOrder}
        subjects={SUBJECTS}
        onSwitch={openSubject}
        pctBySubject={pctBySubject}
        onProfile={() => setProfileOpen(true)}
        profileName={displayName}
        game={headerGame}
        page={extra ? 'profile' : page}
        onGo={goPage}
        onSearch={() => setPaletteOpen(true)}
        notices={notices}
        dueTotal={dueTotal}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="app-body">
        <TopBar
          onMenu={() => setSidebarOpen(true)}
          onHome={() => goPage('dashboard')}
          onSearch={() => setPaletteOpen(true)}
          notices={notices}
          profileName={displayName}
          avatar={headerGame.avatar}
          onProfile={() => setProfileOpen(true)}
        />

      <main className={'main' + (!extra && page === 'subject' && studying ? ' main-focus' : '')}>
        {!extra && page === 'subject' && !studying && (
          <SubjectHeader
            subject={subject}
            cardCount={allCards.length}
            contentMode={contentMode}
            onChangeMode={(m) => quickAction(m)}
            showMock={showMock}
            onPractice={subjectId === 'maths' ? () => goPage('maths') : undefined}
            specLabel={combinedDeck ? 'AQA 8464 Combined Science: Trilogy' : undefined}
          />
        )}
        <AnimatePresence mode="wait" initial={false}>
        <PageTransition key={extra || (page === 'subject' ? `${subjectId}:${contentMode}` : page)}>
        {extra === 'shop' ? (
          <Shop onExit={() => setShopOpen(false)} onChange={refreshGame} />
        ) : extra === 'leaderboard' ? (
          <Leaderboard user={user} displayName={displayName} onExit={() => setLeaderboardOpen(false)} />
        ) : extra === 'profile' ? (
          <Profile
            name={displayName}
            onExit={() => setProfileOpen(false)}
            onOpenShop={() => setShopOpen(true)}
            onOpenLeaderboard={LEADERBOARD_ON ? () => setLeaderboardOpen(true) : undefined}
            onSaveName={saveName}
            onPicture={refreshGame}
            subjectIds={subjectOrder}
          />
        ) : page === 'analytics' ? (
          <Analytics
            subjectOrder={subjectOrder}
            subjects={SUBJECTS}
            progressBySubject={progressBySubject}
            currentSubjectId={subjectId}
            activityTick={activityTick}
            onOpenSubject={openSubject}
            onOpenTopic={openTopic}
          />
        ) : page === 'maths' ? (
          <Suspense fallback={<p className="page-sub" role="status">Loading Maths practice.</p>}>
            <MathsPractice
              choice={study.prefs.subjects.maths}
              userId={user ? user.id : null}
              canUse={hasAccess}
              onNeedAccess={promptUnlock}
              onOpenSettings={() => goPage('settings')}
              onLog={(n, k) => {
                logActivity({ t: 'quiz', s: 'maths', n, k })
                setActivityTick((t) => t + 1)
              }}
            />
          </Suspense>
        ) : page === 'subjects' ? (
          <>
            <SubjectsPage
              subjectOrder={subjectOrder}
              subjects={SUBJECTS}
              progressBySubject={progressBySubject}
              dueBySubject={dueBySubject}
              onOpenSubject={openSubject}
            />
            <SpecOnlyList
              items={studyShown.withoutContent}
              onOpenMaths={() => goPage('maths')}
              onOpenSettings={() => goPage('settings')}
            />
          </>
        ) : page === 'flashcards' ? (
          <ReviewPage
            subjectOrder={subjectOrder}
            subjects={SUBJECTS}
            progressBySubject={progressBySubject}
            activityTick={activityTick}
            dueBySubject={dueBySubject}
            onReviewDue={reviewDue}
            onOpenTopic={openTopic}
            onOpenSubjects={() => goPage('subjects')}
          />
        ) : page === 'settings' ? (
          <Settings
            themePref={themePref}
            onThemePref={changeTheme}
            dailyGoal={dailyGoal}
            onDailyGoal={changeDailyGoal}
            name={displayName}
            email={user ? user.email : null}
            onSaveName={saveName}
            onOpenProfile={() => setProfileOpen(true)}
            planLabel={
              isOwner
                ? 'Owner account'
                : paid
                  ? 'Subscribed'
                  : isGuest
                    ? 'Guest'
                    : onTrial
                      ? `Free trial, ${trial.daysLeft} ${trial.daysLeft === 1 ? 'day' : 'days'} left`
                      : 'Free trial ended'
            }
            planDetail={
              subscribed
                ? 'You have full access to every subject'
                : isGuest
                  ? `Guests get the first flashcard in each topic. Create a free account for a ${TRIAL_DAYS}-day free trial of everything`
                  : `Full access is ${PRICE_MONTHLY} a month after the trial`
            }
            onUpgrade={subscribed ? undefined : promptUnlock}
            upgradeLabel={user ? `Subscribe for ${PRICE_MONTHLY} a month` : `Start ${TRIAL_DAYS}-day free trial`}
            portalLink={user && !isOwner && paid && STRIPE_PORTAL_LINK ? STRIPE_PORTAL_LINK : undefined}
            syncLabel={syncLabel}
            syncing={syncState.status === 'saving'}
            onBackup={user ? backupNow : undefined}
            subjectName={subject.name}
            onResetSubject={resetSubject}
            onContact={() => setContactOpen(true)}
            onSignOut={user || subscribed ? signOut : undefined}
            signOutLabel={user ? 'Sign out' : 'Lock'}
            onDeleteAccount={user ? handleDeleteAccount : undefined}
            onExport={handleExport}
            onOpenAdmin={user && isOwner ? () => setAdminOpen(true) : undefined}
            studySection={
              <StudySettings prefs={study.prefs} sync={study.sync} signedIn={!!user} onUpdate={study.update} />
            }
          />
        ) : page === 'dashboard' ? (
          <Dashboard
            displayName={displayName}
            subjectOrder={subjectOrder}
            subjects={SUBJECTS}
            progressBySubject={progressBySubject}
            currentSubjectId={subjectId}
            activityTick={activityTick}
            dailyGoal={dailyGoal}
            dueBySubject={dueBySubject}
            dueByDay={dueByDay}
            profile={{ level: game.level, rank: game.rank.name, avatar: headerGame.avatar }}
            onOpenSubject={openSubject}
            onOpenTopic={openTopic}
            onReviewDue={reviewDue}
            onOpenSubjects={() => goPage('subjects')}
            onOpenProgress={() => goPage('analytics')}
            onOpenSettings={() => goPage('settings')}
            onOpenProfile={() => setProfileOpen(true)}
          />
        ) : contentMode === 'mock' && showMock && view !== 'study' ? (
          <MockTopicsView
            subjectName={subject.name}
            subjectSpec={subject.spec}
            allCards={allCards}
            onStudy={startMockSession}
          />
        ) : contentMode === 'papers' ? (
          <PastPapersView subject={subject} canPost={isOwner} />
        ) : contentMode === 'exam' ? (
          hasQuestions(subjectId) ? (
            <QuestionsView
              subjectId={subjectId}
              isFree={isFree}
              guest={isGuest}
              isUnlocked={(section) => setOpen(setKey.exam(subjectId, section))}
              onGate={(section) =>
                requestSet({ key: setKey.exam(subjectId, section), label: section, kind: 'exam' }, () => {})
              }
            />
          ) : (
            <div className="panel">
              <Empty
                title="Exam questions are on their way"
                action={
                  <button type="button" className="btn" onClick={() => quickAction('quiz')}>
                    Take a quiz instead
                  </button>
                }
              >
                {subject.name} doesn&apos;t have exam-style questions yet. Its flashcards and quizzes are ready to use.
              </Empty>
            </div>
          )
        ) : contentMode === 'quiz' ? (
          <QuizView
            subject={subject}
            cards={allCards}
            onGate={requestSet}
            onComplete={(correct, total) => {
              recordQuiz(correct, total)
              logActivity({ t: 'quiz', s: subjectId, n: total, k: correct })
              setActivityTick((t) => t + 1)
              refreshGame()
            }}
          />
        ) : (
        <AnimatePresence mode="wait">
          {view === 'topics' ? (
            <motion.div
              key="topics"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <TopicsView
                subject={subject}
                progress={progress}
                visibleByTier={visibleByTier}
                hasHT={hasHT}
                hasOnly={hasOnly && !combinedDeck}
                hideHT={hideHT}
                hideOnly={hideOnly}
                setHideHT={setHideHT}
                setHideOnly={setHideOnly}
                onStudyTopic={(code) => {
                  if (mineOnly) return startSession(code) // your own cards are always free
                  const t = subject.topics.find((x) => x.code === code)
                  requestSet(
                    { key: setKey.cards(subjectId, code), label: t ? `${code} ${t.name}` : code, kind: 'cards', guestPreview: true },
                    () => startSession(code),
                  )
                }}
                dueCount={dueNow.length}
                onReviewDue={() => startSession('DUE')}
                onStudyAll={() =>
                  requestSet({ key: 'all', label: 'Study all topics', kind: 'cards', premiumOnly: true }, () =>
                    startSession('ALL'),
                  )
                }
                topicFreeState={(code) =>
                  !isFree
                    ? null
                    : isGuest
                      ? 'preview'
                    : setOpen(setKey.cards(subjectId, code))
                      ? 'unlocked'
                      : 'locked'
                }
                custom={custom}
                onAddCustom={addCustomCard}
                onRemoveCustom={removeCustomCard}
                mineOnly={mineOnly}
                setMineOnly={setMineOnly}
              />
            </motion.div>
          ) : (
            <motion.div
              key="study"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <StudyView
                subject={subject}
                session={session}
                progress={progress}
                flipped={flipped}
                setFlipped={setFlipped}
                mode={mode}
                onChangeMode={changeMode}
                onBack={goTopics}
                onNext={next}
                onPrev={prev}
                onMark={mark}
                onShuffle={shuffle}
                leaving={leaveDir}
                guest={isGuest}
                locked={
                  isGuest ? guestLocked :
                  isFree &&
                  session.topicCode !== 'DUE' &&
                  session.topicCode !== 'MOCK' &&
                  !setOpen(setKey.cards(subjectId, session.topicCode))
                }
                onUnlock={promptUnlock}
              />
            </motion.div>
          )}
        </AnimatePresence>
        )}
        </PageTransition>
        </AnimatePresence>
      </main>

      <footer className="footer">
        <span className="footer-brand"><Logo /></span>
        <span className="footer-note">
          {user ? (
            <>
              Signed in as {user.email}{isOwner ? ' (owner)' : ''}
              <span className="dotsep">. </span>
              <span className={'sync-status ' + syncState.status}>{syncLabel}</span>
            </>
          ) : !subscribed ? (
            'Progress saves on this device. Create a free account to keep it everywhere.'
          ) : (
            'Progress saves automatically in this browser, per subject.'
          )}
        </span>
        <span className="footer-actions">
          <button className="link-btn" onClick={() => setContactOpen(true)}>Contact</button>
          <a className="link-btn" href="./privacy.html" target="_blank" rel="noopener">Privacy</a>
          <a className="link-btn" href="./terms.html" target="_blank" rel="noopener">Terms</a>
          <a className="link-btn" href="./copyright.html" target="_blank" rel="noopener">Copyright</a>
          <button className="link-btn" onClick={() => goPage('settings')}>Settings</button>
        </span>
      </footer>
      </div>
      </div>

      {(extra || !(page === 'subject' && studying)) && (
        <nav className="tabbar" aria-label="Main">
          {[
            ['dashboard', 'Home', <IconHome key="i" size={20} />],
            ['subjects', 'Subjects', <IconSubjects key="i" size={20} />],
            ['flashcards', 'Review', <IconReview key="i" size={20} />],
            ['analytics', 'Progress', <IconChart key="i" size={20} />],
          ].map(([p, label, icon]) => (
            <button
              key={p}
              type="button"
              className={'tabbar-item' + (!extra && page === p ? ' active' : '')}
              aria-current={!extra && page === p ? 'page' : undefined}
              onClick={() => goPage(p)}
            >
              {icon}
              <span>{label}</span>
              {p === 'flashcards' && dueTotal > 0 && <i className="tabbar-dot" aria-hidden="true" />}
            </button>
          ))}
          <button type="button" className="tabbar-item" onClick={() => setSidebarOpen(true)}>
            <IconMenu size={20} />
            <span>More</span>
          </button>
        </nav>
      )}

      <AnimatePresence>
        {paletteOpen && <CommandPalette commands={commands} onClose={() => setPaletteOpen(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {setRequest && (
          <UnlockSetModal
            request={setRequest}
            signedIn={!!user}
            guest={isGuest}
            onUpgrade={upgradeFromSet}
            onClose={closeSet}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSupabaseConfigured && user && !subscribed && paywallOpen && (
          <Paywall
            email={user.email}
            userId={user.id}
            trialDaysLeft={onTrial ? trial.daysLeft : 0}
            onClose={() => setPaywallOpen(false)}
            onRefresh={refreshPaid}
            onSignOut={signOut}
            refreshing={checkingPaid}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {contactOpen && (
          <motion.div
            className="modal-overlay"
            {...overlayMotion}
            onClick={() => setContactOpen(false)}
          >
            <motion.div
              className="modal-card"
              {...sheetMotion}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="modal-close"
                onClick={() => setContactOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
              <h2 style={{ marginTop: 0 }}>Get in touch</h2>
              <p>Questions, access issues or feedback? Email us and we'll get back to you.</p>
              <p className="contact-email">{SUPPORT_EMAIL}</p>
              <div className="contact-actions">
                <button className="btn primary" onClick={copyEmail}>
                  Copy email
                </button>
                <a
                  className="btn"
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${SUPPORT_EMAIL}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Gmail
                </a>
                <a className="btn" href={`mailto:${SUPPORT_EMAIL}`}>
                  Use mail app
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deckDone && (
          <DeckComplete count={deckDone.count} onClose={() => setDeckDone(null)} />
        )}
      </AnimatePresence>

      <Toast toast={toast} />
    </div>
  )
}
