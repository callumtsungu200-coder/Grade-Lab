import { motion } from "motion/react"
import PhoneMock from "./PhoneMock.jsx"
import Logo from "./Logo.jsx"
import FlashWall from "./FlashWall.jsx"
import Model from "../models"
import Dither from "../ui/Dither"
import { SUBJECTS, SUBJECT_ORDER, flattenCards } from "../subjects.js"
import { questionSections } from "../questions/index.js"
import { PRICE_MONTHLY, SUPPORT_EMAIL } from "../supabaseConfig.js"
import { TRIAL_DAYS } from "../trial"
import { LEADERBOARD_ON } from "../features"

const Brand = () => <Logo />

const FEATURES = [
  { art: "cards", title: "Flashcards with real depth", text: "Exam-board-specific cards, split into the same subtopics your spec uses — not vague summaries." },
  { art: "exam", title: "Exam questions, graded 4–9", text: "Thousands of exam-style questions organised by grade, each with a mark scheme and a model answer." },
  { art: "quiz", title: "Auto-marked quizzes", text: "Mixed quiz rounds on any topic, marked the moment you answer. Choose your length and go." },
]
const BOARDS = ["AQA", "Edexcel", "OCR", "Eduqas", "WJEC"]

// Headline numbers, counted from the content itself and rounded down.
const hundreds = (n) => `${(Math.floor(n / 100) * 100).toLocaleString()}+`
const SUBJECT_COUNT = SUBJECT_ORDER.length
const CARD_COUNT = hundreds(SUBJECT_ORDER.reduce((n, id) => n + flattenCards(SUBJECTS[id]).length, 0))
const QUESTION_COUNT = hundreds(
  SUBJECT_ORDER.reduce((n, id) => n + Object.values(questionSections(id)).reduce((m, list) => m + list.length, 0), 0),
)

const reveal = (d = 0) => ({
  initial: { opacity: 0, y: 26 },
  whileInView: { opacity: 1, y: 0 },
  // amount:0.1 fires as soon as 10% of the element is on screen.
  viewport: { once: true, amount: 0.1 },
  transition: { duration: 0.6, ease: [0.2, 0.7, 0.2, 1], delay: d },
})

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
          <a href="#nl-why" onClick={go("nl-why")}>Why it works</a>
        </nav>
        <div className="nl-nav-right">
          <button type="button" className="nl-link" onClick={onStart}>Log in</button>
          <button type="button" className="nl-btn" onClick={signup}>Start free</button>
        </div>
      </header>

      {/* Hero: the words on white, beside a drifting wall of real flashcards */}
      <section className="nlx-hero">
        <FlashWall />
        <div className="nlx-hero-inner">
          <div className="nlx-hero-copy">
            <motion.span className="nl-eyebrow" {...rise(0)}>GCSE revision, done properly</motion.span>
            <motion.h1 className="nl-h1" {...rise(0.06)}>
              Everything you need to reach <em>grade 9</em>.
            </motion.h1>
            <motion.p className="nl-lead" {...rise(0.13)}>
              Flashcards, exam-style questions and auto-marked quizzes across {SUBJECT_COUNT} GCSE subjects —
              built around your exam board, with progress that follows you everywhere.
            </motion.p>
            <motion.div className="nl-cta" {...rise(0.2)}>
              <button type="button" className="nl-btn lg" onClick={signup}>Start {TRIAL_DAYS}-day free trial</button>
              <button type="button" className="nl-btn ghost lg" onClick={onDemo}>Look around as a guest</button>
            </motion.div>
            <motion.p className="nlx-note" {...rise(0.26)}>
              Free for {TRIAL_DAYS} days, then {PRICE_MONTHLY} a month. No card details needed.
            </motion.p>
            <motion.dl className="nl-stats" {...rise(0.32)}>
              <div><dt>{SUBJECT_COUNT}</dt><dd>subjects</dd></div>
              <div><dt>{CARD_COUNT}</dt><dd>flashcards</dd></div>
              <div><dt>{QUESTION_COUNT}</dt><dd>exam questions</dd></div>
            </motion.dl>
          </div>
        </div>
      </section>

      {/* Board strip */}
      <div className="nl-boards">
        <span>Built for the real specifications</span>
        <div className="nl-board-list">{BOARDS.map((b) => <span key={b} className="nl-board">{b}</span>)}</div>
      </div>

      {/* Features */}
      <section className="nl-section" id="nl-features">
        <motion.div className="nl-section-head" {...reveal()}>
          <h2>Three ways to learn each topic</h2>
          <p>Read it, test it, prove it — the same loop the best students use, for every subject.</p>
        </motion.div>
        <div className="nl-features">
          {FEATURES.map((f, i) => (
            <motion.div className="nl-feature" key={f.title} {...reveal(i * 0.08)}>
              <Model name={f.art} size={68} className="nl-feature-art" />
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Screens showcase */}
      <section className="nl-showcase" id="nl-app">
        <motion.div className="nl-section-head" {...reveal()}>
          <h2>See it in action</h2>
          <p>A focused, distraction-free app — the same on your phone and your laptop.</p>
        </motion.div>
        <div className="nl-screens">
          <motion.div className="nl-screen a" initial={{ opacity: 0, y: 60, rotate: -10 }} whileInView={{ opacity: 1, y: 0, rotate: -7 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}>
            <PhoneMock screen="cards" />
          </motion.div>
          <motion.div className="nl-screen b" initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1], delay: 0.1 }}>
            <PhoneMock screen="quiz" />
          </motion.div>
          <motion.div className="nl-screen c" initial={{ opacity: 0, y: 60, rotate: 10 }} whileInView={{ opacity: 1, y: 0, rotate: 7 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1], delay: 0.2 }}>
            <PhoneMock screen="home" />
          </motion.div>
        </div>
      </section>

      {/* Split: make it yours */}
      <section className="nl-split" id="nl-why">
        <motion.div className="nl-split-media" {...reveal()}>
          <img src="/img/student-bright.jpg" alt="A student revising at a laptop" loading="lazy" />
        </motion.div>
        <motion.div className="nl-split-copy" {...reveal(0.1)}>
          <h2>Revision that fits how you work</h2>
          <ul className="nl-checks">
            <li>Add your own flashcards to any subject</li>
            <li>Cards come back just before you'd forget them</li>
            <li>Filter to just what you don't know yet</li>
            <li>Everything saves automatically to your account</li>
          </ul>
          <button type="button" className="nl-btn" onClick={signup}>Create your free account</button>
        </motion.div>
      </section>

      {/* Motivation */}
      <section className="nl-split reverse">
        <motion.div className="nl-split-media" {...reveal()}>
          <img src="/img/student-focus.jpg" alt="A focused student studying with headphones" loading="lazy" />
        </motion.div>
        <motion.div className="nl-split-copy" {...reveal(0.1)}>
          <Model name="trophy" size={72} className="nl-feature-art" />
          <h2>Stay motivated, session after session</h2>
          <p className="nl-lead small">
            Earn XP and Gems as you study, climb from Bronze Beaker to Diamond Scholar
            {LEADERBOARD_ON ? ", unlock badges and see where you rank against other students." : " and unlock badges."}
          </p>
          <div className="nl-tags"><span>XP &amp; levels</span><span>Collectable badges</span><span>Item shop</span>{LEADERBOARD_ON && <span>Global leaderboard</span>}</div>
        </motion.div>
      </section>

      {/* CTA */}
      <section className="nl-final brandfill">
        <Dither />
        <motion.h2 {...reveal()}>Start revising in under a minute.</motion.h2>
        <motion.p {...reveal(0.06)}>Free for {TRIAL_DAYS} days, then {PRICE_MONTHLY} a month. No card details needed.</motion.p>
        <motion.div {...reveal(0.12)}><button type="button" className="nl-btn lg ink" onClick={signup}>Start {TRIAL_DAYS}-day free trial</button></motion.div>
      </section>

      <footer className="nl-footer">
        <Brand />
        <span>© {new Date().getFullYear()} Grade Lab · GCSE revision</span>
        <span className="nl-footer-links">
          <a href="./privacy.html">Privacy</a>
          <a href="./terms.html">Terms</a>
          <a href={`mailto:${SUPPORT_EMAIL}`}>Contact</a>
        </span>
      </footer>
    </div>
  )
}
