import { motion } from "motion/react"
import PhoneMock from "./PhoneMock.jsx"
import Logo from "./Logo.jsx"
import FlashWall from "./FlashWall.jsx"
import Model, { SubjectModel } from "../models"
import Dither from "../ui/Dither"
import { Meter } from "../ui/progress"
import { SUBJECTS, SUBJECT_ORDER, flattenCards } from "../subjects.js"
import { questionSections } from "../questions/index.js"
import { RANKS } from "../gamification.js"
import { PRICE_MONTHLY, SUPPORT_EMAIL } from "../supabaseConfig.js"
import { TRIAL_DAYS } from "../trial"
import { LEADERBOARD_ON } from "../features"

const Brand = () => <Logo />

// Counted from the content itself and rounded down, so the page never
// claims more than the app holds.
const roundDown = (n) => (Math.floor(n / 100) * 100).toLocaleString()
const SUBJECT_COUNT = SUBJECT_ORDER.length
const CARD_COUNT = roundDown(SUBJECT_ORDER.reduce((n, id) => n + flattenCards(SUBJECTS[id]).length, 0))
const QUESTION_COUNT = roundDown(
  SUBJECT_ORDER.reduce((n, id) => n + Object.values(questionSections(id)).reduce((m, list) => m + list.length, 0), 0),
)

const FEATURES = [
  {
    art: "cards",
    title: "Flashcards",
    text: "Written to each exam board's specification and split into its subtopics. Mark every card as known or still learning.",
  },
  {
    art: "exam",
    title: "Exam questions, graded 4–9",
    text: `Over ${QUESTION_COUNT} exam-style questions sorted by grade, each with a mark scheme and a model answer.`,
  },
  {
    art: "quiz",
    title: "Quizzes that mark themselves",
    text: "Mixed rounds of multiple choice, true or false, typed answers and matching pairs, marked as you answer.",
  },
]

// Sample rows for the review panel. Decorative, like the phone screens.
const DUE = [
  { id: "biology", topic: "Cell structure", known: 9, learning: 5, total: 18, due: 12 },
  { id: "chemistry", topic: "Bonding and structure", known: 11, learning: 4, total: 22, due: 8 },
  { id: "history", topic: "The Western Front, 1914–18", known: 6, learning: 3, total: 16, due: 5 },
]

// The hero says hello once, on load. Nothing else on the page waits for the
// scroll to appear.
const rise = (d = 0) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { type: "spring", stiffness: 190, damping: 24, delay: d },
})

const go = (id) => (e) => {
  e.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
}

export default function Landing({ onStart, onSignup, onDemo }) {
  const signup = onSignup || onStart
  return (
    <div className="nland">
      <header className="nl-nav nlx-nav">
        <Brand />
        <nav className="nlx-pill" aria-label="Sections">
          <a href="#nl-features" onClick={go("nl-features")}>Features</a>
          <a href="#nl-app" onClick={go("nl-app")}>The app</a>
          <a href="#nl-courses" onClick={go("nl-courses")}>Courses</a>
        </nav>
        <div className="nl-nav-right">
          <button type="button" className="nl-link" onClick={onStart}>Log in</button>
          <button type="button" className="nl-btn" onClick={signup}>Start free trial</button>
        </div>
      </header>

      {/* Hero: the words on white, beside a drifting wall of real flashcards */}
      <section className="nlx-hero">
        <FlashWall />
        <div className="nlx-hero-inner">
          <div className="nlx-hero-copy">
            <motion.h1 className="nl-h1" {...rise(0)}>
              Revise for your GCSEs, topic by topic.
            </motion.h1>
            <motion.p className="nl-lead" {...rise(0.07)}>
              Over {CARD_COUNT} flashcards and {QUESTION_COUNT} exam questions with mark schemes, across{" "}
              {SUBJECT_COUNT} subjects.
            </motion.p>
            <motion.div className="nl-cta" {...rise(0.14)}>
              <button type="button" className="nl-btn lg" onClick={signup}>Start {TRIAL_DAYS}-day free trial</button>
              <button type="button" className="nl-btn ghost lg" onClick={onDemo}>Look around as a guest</button>
            </motion.div>
            <motion.p className="nlx-note" {...rise(0.2)}>
              Free for {TRIAL_DAYS} days, then {PRICE_MONTHLY} a month. No card details needed.
            </motion.p>
          </div>
        </div>
      </section>

      {/* What every topic holds */}
      <section className="nl-section" id="nl-features">
        <h2 className="nl-h2">Cards, questions and a quiz for every topic</h2>
        <div className="nl-features">
          {FEATURES.map((f) => (
            <div className="nl-feature" key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              <Model name={f.art} size={92} className="nl-feature-art" />
            </div>
          ))}
        </div>
      </section>

      {/* The app itself, in three phones */}
      <section className="nl-showcase" id="nl-app">
        <div className="nl-section-head">
          <h2 className="nl-h2">The app on your phone</h2>
          <p>It runs in the browser on any phone, tablet or laptop, and your progress saves to your account.</p>
        </div>
        <div className="nl-screens">
          <div className="nl-screen a"><PhoneMock screen="cards" /></div>
          <div className="nl-screen b"><PhoneMock screen="quiz" /></div>
          <div className="nl-screen c"><PhoneMock screen="home" /></div>
        </div>
      </section>

      {/* Every course, with the specification it follows */}
      <section className="nl-section" id="nl-courses">
        <div className="nl-section-head left">
          <h2 className="nl-h2">The {SUBJECT_COUNT} courses</h2>
          <p>Each subject follows one exam board&apos;s specification.</p>
        </div>
        <ul className="nl-courses">
          {SUBJECT_ORDER.map((id) => (
            <li key={id} data-subj={id}>
              <SubjectModel subject={id} size={30} />
              <span className="nl-course-name">{SUBJECTS[id].name}</span>
              <span className="nl-course-spec">{SUBJECTS[id].spec}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Spaced review and your own cards */}
      <section className="nl-split">
        <div className="nl-panel" aria-hidden="true">
          <p className="nl-panel-title">Due for review today</p>
          {DUE.map((r) => (
            <div className="nl-due" data-subj={r.id} key={r.id}>
              <SubjectModel subject={r.id} size={30} />
              <div className="nl-due-body">
                <b>{r.topic}</b>
                <Meter known={r.known} learning={r.learning} total={r.total} label="" />
              </div>
              <span className="tag is-accent">{r.due} due</span>
            </div>
          ))}
        </div>
        <div className="nl-split-copy">
          <h2 className="nl-h2">Cards come back before you forget them</h2>
          <p className="nl-lead small">
            Every card you mark returns for review just before you would forget it. Add your own cards to any
            subject, filter a deck down to what you don&apos;t know yet, and everything saves to your account.
          </p>
        </div>
      </section>

      {/* Levels and badges */}
      <section className="nl-split reverse">
        <div className="nl-panel" aria-hidden="true">
          <Model name="trophy" size={64} className="nl-panel-art" />
          <ol className="nl-ranks">
            {RANKS.map((r, i) => (
              <li key={r.name} className={i === 1 ? "is-here" : ""}>
                <span className="nl-rank-level">Level {r.min}</span>
                <span className="nl-rank-name">{r.name}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="nl-split-copy">
          <h2 className="nl-h2">{LEADERBOARD_ON ? "Levels, badges and a leaderboard" : "Levels, badges and a shop"}</h2>
          <p className="nl-lead small">
            You earn XP and gems as you study. Climb from {RANKS[0].name} to {RANKS[RANKS.length - 1].name}, collect
            badges{LEADERBOARD_ON ? ", spend gems in the shop and see where you rank against other students." : " and spend gems in the shop."}
          </p>
        </div>
      </section>

      {/* Close */}
      <section className="nl-final brandfill">
        <Dither />
        <h2 className="nl-h2">Start revising in under a minute.</h2>
        <p>Free for {TRIAL_DAYS} days, then {PRICE_MONTHLY} a month. No card details needed.</p>
        <button type="button" className="nl-btn lg ink" onClick={signup}>Start {TRIAL_DAYS}-day free trial</button>
      </section>

      <footer className="nl-footer">
        <Brand />
        <span>© {new Date().getFullYear()} Grade Lab</span>
        <span className="nl-footer-links">
          <a href="./terms.html">Terms</a>
          <a href="./privacy.html">Privacy</a>
          <a href="./cookies.html">Cookies</a>
          <a href="./subscription.html">Subscription and refunds</a>
          <a href="./copyright.html">Copyright</a>
          <a href="./disclaimer.html">Educational disclaimer</a>
          <a href="./contact.html">Contact and support</a>
          <a href={`mailto:${SUPPORT_EMAIL}`}>Email us</a>
        </span>
        <small className="nl-footer-note">Grade Lab is an independent educational platform and is not affiliated with, endorsed by, or officially connected to AQA, Pearson Edexcel or OCR.</small>
      </footer>
    </div>
  )
}
